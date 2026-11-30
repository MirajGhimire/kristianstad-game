import {districtFixture} from './district-fixture.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const output = process.env.BASELINE_OUTPUT || 'test-results/current';
await mkdir(output, { recursive: true });
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, hasTouch: true });
  page.setDefaultTimeout(90000);
  const errors = [];
  const external = [];
  page.on('console', msg=>{if(msg.type()==='error' && /shader error|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
  page.on('pageerror', error => errors.push(error.message));
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  // Three.js exposes its inspection events before the game creates either renderer.
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
      if (detail.isWebGLRenderer) window.lastRenderer = detail;
    });
  });
  await page.goto(origin);
  const click = selector => page.locator(selector).click();
  const label = (selector, value) => page.waitForFunction(([s,v]) =>
    document.querySelector(s).textContent === v, [selector,value]);
  const capture = name => page.screenshot({ path: output + '/' + name + '.png' });
  assert.match(await page.locator('.signature').innerText(), /Miraj Ghimire/);
  assert.equal(await page.locator('#online').isChecked(), false);
  await capture('menu');
  await click('#openPrivacy');
  assert.equal(await page.locator('#privacyDialog').isVisible(), true);
  await click('#closePrivacy');
  await click('#menuAudio');
  await page.locator('#audioMute').check();
  await page.locator('#audioRadio').check();
  await click('#resetAudio');
  assert.equal(await page.locator('#audioMute').isChecked(), false);
  assert.equal(await page.locator('#audioRadio').isChecked(), false);
  await page.selectOption('#graphicsQuality', 'balanced');
  await click('#closeAudio');

  const sessions = [];
  for (const [mode, travel] of [['walk','On foot'], ['bike','City bicycle'], ['car','Volvo 240 Estate'], ['car','Volvo 240 Estate']]) {
    const restart = sessions.length === 3;
    await page.locator('input[value="' + mode + '"]').check({ force: true });
    if (restart) await page.locator('#online').check({ force: true });
    await page.locator('#start').evaluate(button => button.addEventListener('click', () => performance.mark('session-start'), { capture: true, once: true }));
    await click('#start');
    await page.waitForFunction(() => !document.querySelector('#hud').hidden &&
      window.lastRenderer?.domElement.parentElement?.id === 'game' && window.lastRenderer.info.render.frame > 0);
    const startupMs = await page.evaluate(() => performance.now() - performance.getEntriesByName('session-start').at(-1).startTime);
    await label('#travel', travel);
    assert.match(await page.locator('#credit').innerText(), /Miraj Ghimire/);
    assert.match(await page.locator('#credit').innerText(), /Fictional/);
    if (!restart) await capture(mode);
    if (mode === 'walk') {
      await page.selectOption('#destination','0');
      await page.waitForFunction(()=>document.querySelector('#remaining').textContent.includes('destination'));
      await page.selectOption('#destination','-1');
      await click('#hudAudio');
      await page.selectOption('#season','Winter');
      await page.selectOption('#weather','Precipitation');
      await click('#closeAudio');
      for (const camera of ['First person', 'Elevated', 'Follow']) {
        await page.keyboard.press('c');
        await label('#cameraMode', camera);
      }
      const before = await page.locator('#timeMode').innerText();
      await click('#timeMode');
      await page.waitForFunction(v => document.querySelector('#timeMode').textContent !== v, before);
      const button = await page.locator('[data-key="w"]').boundingBox();
      assert.ok(button);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: button.x+button.width/2, y: button.y+button.height/2 }] });
      try {
        await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 0);
      } finally {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      }
    } else {
      await page.keyboard.press('e');
      await label('#travel', 'On foot');
      await page.keyboard.press('e');
      await label('#travel', travel);
    }

    const metrics = await page.evaluate(() => {
      const renderer = window.lastRenderer;
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        viewport: [innerWidth,innerHeight], dpr: devicePixelRatio,
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        quality: document.querySelector('#graphicsQuality').value,
        calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
        ...renderer.info.memory };
    });
    sessions.push({ mode, startupMs, ...metrics });
    if (mode === 'car' && !restart) {
      // Straight departure from the same parked car on the seeded fallback map.
      await page.keyboard.down('w');
      await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>0);
      try {
        const frames = await page.evaluate(() => new Promise(resolve => {
          const samples = [];
          let last;
          function frame(now) {
            if (last !== undefined) samples.push(now-last);
            last = now;
            if (samples.length < 600) requestAnimationFrame(frame);
            else resolve(samples);
          }
          requestAnimationFrame(frame);
        }));
        const sorted = [...frames].sort((a,b) => a-b);
        sessions.at(-1).frameMs = Object.fromEntries([50,95,99].map(p =>
          ['p'+p, sorted[Math.ceil(sorted.length*p/100)-1]]));
        sessions.at(-1).samplesMs = frames;
        assert.ok(frames.every(ms => ms > 0));
      } finally { await page.keyboard.up('w'); }
    }
    await page.keyboard.press('f');
    await label('#travel', 'On foot');
    await page.keyboard.press('Escape');
    await page.locator('#menu').waitFor();
    if (!restart) assert.deepEqual(external, []);
  }
  assert.deepEqual(external.map(url => new URL(url).hostname), ['overpass-api.de','overpass.private.coffee']);
  // Exercise successful map parsing, opt-in export, local import and high-tier water.
  await page.route('https://overpass-api.de/api/interpreter',route=>route.fulfill({
    contentType:'application/json',body:districtFixture()
  }));
  await click('#menuAudio');
  await page.selectOption('#graphicsQuality','high');
  await click('#closeAudio');
  await click('#start');
  await page.waitForFunction(()=>!document.querySelector('#hud').hidden);
  await page.locator('#credit a').waitFor();
  assert.match(await page.locator('#credit a').innerText(),/OpenStreetMap/);
  await page.keyboard.press('Escape');
  await page.locator('#menu').waitFor();
  await click('#districtFiles summary');
  const downloadEvent=page.waitForEvent('download');
  await click('#saveDistrict');
  const download=await downloadEvent;
  const exported=await readFile(await download.path(),'utf8');
  assert.deepEqual(JSON.parse(exported),JSON.parse(districtFixture()));
  await page.locator('#online').uncheck({force:true});
  await page.locator('#districtFile').setInputFiles({name:'district.json',mimeType:'application/json',buffer:Buffer.from(exported)});
  await click('#start');
  await page.waitForFunction(()=>!document.querySelector('#hud').hidden);
  await page.locator('#credit a').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#menu').waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await click('#start');
  await label('#travel','On foot');
  assert.match(await page.locator('#credit').innerText(),/Fictional/);
  await capture('offline-mobile');
  assert.deepEqual(errors, []);
  const report = { browser: browser.version(), node: process.version, sessions };
  await writeFile(output+'/report.json', JSON.stringify(report,null,2));
  console.log('Browser checks passed. Captures and measurements in ' + output);
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
