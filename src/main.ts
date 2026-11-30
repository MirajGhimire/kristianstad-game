import { bindInput } from './input';
import { updateCamera } from './gameCamera';
import { releaseScene } from './releaseScene';
import { Atmosphere, type Season } from './atmosphere';
import { Navigation } from './navigation';
import { indexSurface, surface, streetName } from './roadSurface';
import { carMesh, animateCar } from './vehicleModel';
import { AdaptiveQuality, Quality, renderRatio } from './performance';
import { titleScene } from './titleScene';
import { exitPosition } from './vehicleExit';
import * as T from 'three';
import { DrivingEffects } from './effects';
import { Lighting } from './lighting';
import { Pedestrians } from './people';
import { Avatar, bicycle } from './avatar';
import { Traffic } from './traffic';
import { Physics, cars, State, CarSpec } from './carPhysics';
import { loadMap } from './mapLoader';
import { buildCity } from './cityBuilder';
import { water } from './shaders';
import { AudioEngine } from './audioEngine';
import { World, P, dist } from './types';
import '../style.css';
let atmosphere: Atmosphere, navigation: Navigation;
const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const audio = new AudioEngine(), keys = new Set<string>();
const radar = el<HTMLCanvasElement>('radar').getContext('2d')!;
const bikeSpec: CarSpec = { name: 'City bicycle', color: 0x355e57, acc: 1.8, max: 7.2, grip: 12, turn: 1.9, armor: 100 };
type Ride = {
    kind: 'Car' | 'Bicycle';
    mesh: T.Group;
    s: State;
    spec: CarSpec;
    home: P;
    bike?: ReturnType<typeof bicycle>;
    head?: T.SpotLight;
};
let world: World, physics: Physics, scene: T.Scene, renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, lighting: Lighting, city: T.Group, people: Pedestrians, traffic: Traffic, avatar: Avatar, debugGroup: T.Group;
let effects: DrivingEffects;
let rides: Ride[] = [], active: Ride | undefined, foot: State, spawn: P = [0, 0], running = false, loading = false, debug = false, mode = 0, last = 0, acc = 0, raf = 0;
let noticeUntil = 0, notice = "", audioOpen = false;
let previousSpeed = 0, radarTime = 0, streetTime = 0;
const look = new T.Vector3(), cam = new T.Vector3();
const state = (p: P, yaw = 0): State => ({ x: p[0], z: p[1], yaw, vx: 0, vz: 0, hp: 100, impact: 0, wet: false });
const position = (s: State): P => [s.x, s.z];
const current = () => active?.s || foot;
const safeNear = (p: P, radius = 1.6) => {
    for (let r = 0; r <= 120; r += 2)
        for (let a = 0; a < Math.PI * 2; a += .4) {
            const q: P = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
            if (Math.hypot(...q) < world.radius - 4 && physics.safe(q, radius) && !rides.some(r => dist(q, position(r.s)) < radius + 2))
                return q;
        }
    throw Error('No safe spawn near landmark');
};
const quality = new AdaptiveQuality();
let uiAt = 0, cityAt = 0;
function applyQuality() {
    if (!renderer || !lighting)
        return;
    const p = quality.profile;
    renderer.setPixelRatio(renderRatio(innerWidth, innerHeight, devicePixelRatio, quality.level, quality.scale));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = !!p.shadow;
    renderer.shadowMap.autoUpdate = true;
    lighting.sun.castShadow = !!p.shadow;
    if (p.shadow && lighting.sun.shadow.mapSize.x !== p.shadow) {
        lighting.sun.shadow.map?.dispose();
        lighting.sun.shadow.map = null;
        lighting.sun.shadow.mapSize.set(p.shadow, p.shadow);
    }
    lighting.setShadowQuality(p.shadow);
    renderer.shadowMap.needsUpdate = true;
}
function dispose() {
    if (!renderer)
        return;
    lighting?.dispose();
    releaseScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    renderer = undefined as unknown as T.WebGLRenderer;
}
function park(kind: Ride['kind'], spec: CarSpec, p: P) {
    const home = safeNear(p, 2), b = kind === 'Bicycle' ? bicycle() : undefined, mesh = b?.root || carMesh(spec), s = state(home);
    const ride: Ride = { kind, spec, mesh, s, home, bike: b };
    if (!b) {
        const h = new T.SpotLight(0xffeed1, 0, 60, .36, .55);
        h.position.set(0, .8, 2);
        h.target.position.set(0, 0, 20);
        mesh.add(h, h.target);
        ride.head = h;
    }
    mesh.position.set(s.x, surface(home), s.z);
    scene.add(mesh);
    rides.push(ride);
}
async function start() {
    if (loading || audioOpen)
        return;
    loading = true;
    el<HTMLButtonElement>('start').disabled = true;
    try {
        try {
            audio.start();
            audio.pause();
        }
        catch { }
        world = await loadMap('kristianstad', el<HTMLInputElement>('online').checked, t => el('status').textContent = t, el<HTMLInputElement>('districtFile').files?.[0], text => {
            const link = el<HTMLAnchorElement>('saveDistrict');
            if (link.hasAttribute('href'))
                URL.revokeObjectURL(link.href);
            link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
            link.hidden = false;
        });
        dispose();
        indexSurface(world);
        scene = new T.Scene();
        renderer = new T.WebGLRenderer({ antialias: !matchMedia('(pointer:coarse)').matches, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.25 : 1.75));
        renderer.setSize(innerWidth, innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFShadowMap;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;
        el('game').append(renderer.domElement);
        renderer.domElement.addEventListener('webglcontextlost', event => {
            event.preventDefault();
            if (!running || event.target !== renderer?.domElement)
                return;
            keys.clear();
            notice = 'Graphics context lost — return to menu and restart';
            noticeUntil = Infinity;
            el('hint').textContent = notice;
        });
        renderer.domElement.addEventListener('webglcontextrestored', () => {
            notice = 'Graphics restored';
            noticeUntil = performance.now() + 2500;
            applyQuality();
        });
        camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .45, 1800);
        lighting = new Lighting(scene, renderer);
        applyQuality();
        atmosphere = new Atmosphere(scene);
        navigation = new Navigation(world, el<HTMLSelectElement>('destination'));
        city = buildCity(world);
        scene.add(city);
        physics = new Physics(world);
        rides = [];
        spawn = safeNear([0, 0]);
        foot = state(spawn);
        avatar = new Avatar();
        scene.add(avatar.root);
        active = undefined;
        park('Car', cars[0], [spawn[0] - 5, spawn[1] + 5]);
        park('Bicycle', bikeSpec, [spawn[0] + 4, spawn[1] + 4]);
        park('Car', cars[1], [spawn[0] - 12, spawn[1] + 5]);
        park('Car', cars[2], [spawn[0] - 19, spawn[1] + 5]);
        const selected = document.querySelector<HTMLInputElement>('input[name=travelStart]:checked')?.value;
        if (selected === 'bike' || selected === 'car')
            active = rides.find(r => r.kind === (selected === 'bike' ? 'Bicycle' : 'Car'));
        traffic = new Traffic(world, scene, physics);
        effects = new DrivingEffects(scene);
        people = new Pedestrians(world, scene);
        debugGroup = new T.Group();
        const lines: number[] = [];
        for (const b of world.buildings)
            for (let i = 0; i < b.outer.length; i++) {
                const a = b.outer[i], q = b.outer[(i + 1) % b.outer.length];
                lines.push(a[0], .4, a[1], q[0], .4, q[1]);
            }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
        debugGroup.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xe5b85c })));
        debugGroup.visible = debug;
        scene.add(debugGroup);
        cam.set(current().x, 4, current().z - 7);
        look.set(current().x, 1.4, current().z);
        mode = 0;
        previousSpeed = 0;
        keys.clear();
        const credit = el('credit');
        credit.textContent = '';
        if (world.source === 'OpenStreetMap') {
            const link = document.createElement('a');
            link.href = 'https://www.openstreetmap.org/copyright';
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = '© OpenStreetMap contributors (ODbL)';
            credit.append(link, ' • Developed by Miraj Ghimire');
        }
        else
            credit.textContent = world.attribution + ' • Developed by Miraj Ghimire';
        el('menu').hidden = true;
        el('hud').hidden = false;
        running = true;
        audio.resume();
        noticeUntil = 0;
        acc = 0;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }
    catch (e) {
        el('status').textContent = 'Unable to start: ' + String(e);
        dispose();
        audio.pause();
    }
    finally {
        loading = false;
        el<HTMLButtonElement>('start').disabled = false;
    }
}
function nearestRide() {
    return rides.filter(r => dist(position(r.s), position(foot)) < 5).sort((a, b) => dist(position(a.s), position(foot)) - dist(position(b.s), position(foot)))[0];
}
function interact() {
    if (!running || audioOpen)
        return;
    if (active) {
        const r = active;
        const p = exitPosition(position(r.s), r.s.yaw, !!r.bike, q => physics.safe(q, .45) && [.25, .5, .75].every(t => physics.safe([r.s.x + (q[0] - r.s.x) * t, r.s.z + (q[1] - r.s.z) * t], .35)) && Math.hypot(...q) < world.radius - 2 && !rides.some(other => other !== r && dist(q, position(other.s)) < (other.bike ? 1 : 2.4)) && !traffic.agents.some(a => Math.hypot(q[0] - a.mesh.position.x, q[1] - a.mesh.position.z) < 2.7));
        if (!p) {
            notice = 'Exit blocked — move to a clear space';
            noticeUntil = performance.now() + 2200;
            return;
        }
        foot = state(p, r.s.yaw);
        r.s.vx = r.s.vz = 0;
        r.s.steering = 0;
        active = undefined;
        previousSpeed = 0;
        keys.clear();
        notice = 'Vehicle parked';
        noticeUntil = performance.now() + 1200;
    }
    else {
        const r = nearestRide();
        if (r) {
            active = r;
            keys.clear();
            previousSpeed = 0;
            cam.set(r.s.x - Math.sin(r.s.yaw) * 7, 4, r.s.z - Math.cos(r.s.yaw) * 7);
        }
        else {
            notice = 'Move within 5 metres of a parked ride';
            noticeUntil = performance.now() + 1600;
        }
    }
}
function reset() {
    if (active) {
        active.s = state(active.home);
        active = undefined;
    }
    foot = state(spawn);
    previousSpeed = 0;
    cam.set(foot.x, 4, foot.z - 7);
    look.set(foot.x, 1.4, foot.z);
}
function step(dt: number, gas: number, steer: number, brake: boolean) {
    const s = current();
    if (active) {
        physics.step(s, active.spec, gas, steer, brake, dt, active.bike ? .55 : 1.6, 1 - atmosphere.wetness * ((el<HTMLSelectElement>('season').value === 'Calendar' ? atmosphere.season : el<HTMLSelectElement>('season').value) === 'Winter' ? .55 : .28));
        if (s.wet || !Number.isFinite(s.x + s.z)) {
            reset();
            return;
        }
        for (const agent of traffic.agents) {
            const dx = s.x - agent.mesh.position.x, dz = s.z - agent.mesh.position.z, d = Math.hypot(dx, dz), min = active.bike ? 1.8 : 2.7;
            if (d < min && d > 0.001) {
                const q: P = [agent.mesh.position.x + dx / d * min, agent.mesh.position.z + dz / d * min];
                if (physics.safe(q, active.bike ? .55 : 1.6)) {
                    s.x = q[0];
                    s.z = q[1];
                }
                const dot = (s.vx * dx + s.vz * dz) / d;
                if (dot < 0) {
                    s.vx -= dot * dx / d;
                    s.vz -= dot * dz / d;
                }
            }
        }
        for (const r of rides) {
            if (r === active)
                continue;
            const dx = s.x - r.s.x, dz = s.z - r.s.z, d = Math.hypot(dx, dz), min = (active.bike ? .7 : 1.7) + (r.bike ? .7 : 1.7);
            if (d < min && d > 0.001) {
                const q: P = [r.s.x + dx / d * min, r.s.z + dz / d * min];
                if (physics.safe(q, active.bike ? .55 : 1.6)) {
                    s.x = q[0];
                    s.z = q[1];
                }
                const dot = (s.vx * dx + s.vz * dz) / d;
                if (dot < 0) {
                    s.vx -= dot * dx / d;
                    s.vz -= dot * dz / d;
                }
            }
        }
    }
    else {
        const turn = -steer * 2.25 * dt;
        foot.yaw += turn;
        const speed = gas * (keys.has('shift') ? 3.7 : 1.65), a = 1 - Math.exp(-dt * 7);
        foot.vx = T.MathUtils.lerp(foot.vx, Math.sin(foot.yaw) * speed, a);
        foot.vz = T.MathUtils.lerp(foot.vz, Math.cos(foot.yaw) * speed, a);
        const q: P = [foot.x + foot.vx * dt, foot.z + foot.vz * dt];
        const free = (p: P) => Math.hypot(...p) < world.radius - 2 && physics.safe(p, .38) && !rides.some(r => dist(p, position(r.s)) < (r.bike ? .65 : 1.65)) && !traffic.agents.some(r => Math.hypot(p[0] - r.mesh.position.x, p[1] - r.mesh.position.z) < 1.6);
        if (free(q)) {
            foot.x = q[0];
            foot.z = q[1];
        }
        else {
            if (free([q[0], foot.z]))
                foot.x = q[0];
            else
                foot.vx = 0;
            if (free([foot.x, q[1]]))
                foot.z = q[1];
            else
                foot.vz = 0;
        }
    }
}
function drawRadar() {
    const s = current(), c = radar;
    c.clearRect(0, 0, 200, 200);
    c.save();
    c.beginPath();
    c.arc(100, 100, 98, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#758172';
    c.fillRect(0, 0, 200, 200);
    const point = (p: P): P => [100 + (p[0] - s.x) * .5, 100 + (p[1] - s.z) * .5];
    el('remaining').textContent = navigation.draw(c, position(s), active ? (active.bike ? 'bike' : 'car') : 'walk');
    for (const r of rides) {
        const q = point(position(r.s));
        c.fillStyle = r.bike ? '#3a6555' : '#3e4c64';
        c.fillRect(q[0] - 3, q[1] - 3, 6, 6);
    }
    c.translate(100, 100);
    c.rotate(-s.yaw);
    c.fillStyle = '#202c33';
    c.beginPath();
    c.moveTo(0, 9);
    c.lineTo(-5, -5);
    c.lineTo(5, -5);
    c.fill();
    c.restore();
}
function updateModels(dt: number, s: State, speed: number, forward: number, gas: number, brake: boolean) {
    for (const r of rides) {
        r.mesh.position.x = r.s.x;
        r.mesh.position.z = r.s.z;
        r.mesh.position.y = T.MathUtils.lerp(r.mesh.position.y, surface(position(r.s)), 1 - Math.exp(-dt * 9));
        r.mesh.rotation.order = 'YXZ';
        r.mesh.rotation.y = r.s.yaw;
        const moving = r === active;
        if (r.bike) {
            for (const w of r.bike.wheels)
                w.rotation.x += (moving ? forward : 0) * dt / .345;
            r.bike.crank.rotation.x += Math.max(0, moving ? forward : 0) * dt * 1.15;
            r.bike.fork.rotation.y = T.MathUtils.lerp(r.bike.fork.rotation.y, moving ? -(r.s.steering || 0) * .4 : 0, 1 - Math.exp(-dt * 8));
            r.mesh.rotation.z = T.MathUtils.lerp(r.mesh.rotation.z, moving ? (r.s.steering || 0) * Math.min(.22, speed * .04) : 0, 1 - Math.exp(-dt * 5));
        }
        else {
            animateCar(r.mesh, moving ? forward : 0, moving ? (r.s.steering || 0) : 0, moving ? T.MathUtils.clamp((forward - previousSpeed) / Math.max(dt, .001), -10, 10) : 0, moving && (gas < 0 || brake), lighting.night, dt);
            if (r.head)
                r.head.intensity = moving ? lighting.night * 180 : 0;
        }
    }
    previousSpeed = forward;
    effects.update(dt, active?.kind === 'Car' ? s : undefined, brake, surface(position(s)));
    avatar.root.visible = mode !== 1 && (!active || !!active.bike);
    avatar.root.position.set(s.x, active?.bike ? active.mesh.position.y : surface(position(s)), s.z);
    avatar.root.rotation.set(0, s.yaw, active?.bike ? active.mesh.rotation.z : 0, 'YXZ');
    if (avatar.root.visible)
        avatar.update(dt, speed, !!active?.bike, active?.bike?.fork.rotation.y || 0, active?.bike?.crank.rotation.x || 0);
}
function updateHud(now: number, dt: number, s: State, speed: number) {
    if (now - uiAt > 100) {
        uiAt = now;
        audio.street?.update(position(s), s.yaw, traffic.agents);
        el('fpsReadout').textContent = Math.round(quality.fps) + ' FPS · ' + ['Low', 'Balanced', 'High'][quality.level] + (quality.scale < .999 ? ' · ' + Math.round(quality.scale * 100) + '%' : '');
        el('speed').textContent = Math.round(speed * 3.6) + ' km/h';
        el('travel').textContent = active?.spec.name || 'On foot';
        el('timeMode').textContent = lighting.name;
        el('cameraMode').textContent = ['Follow', 'First person', 'Elevated'][mode];
        const nearby = active ? undefined : nearestRide();
        el('hint').textContent = now < noticeUntil ? notice : active ? 'Enter · Park & exit ' + active.kind.toLowerCase() : nearby ? 'Enter · Use ' + nearby.spec.name : 'WASD · Explore  /  Shift · Run';
        el('debug').textContent = debug ? `FPS ${Math.round(quality.fps)}\nX ${s.x.toFixed(1)} Z ${s.z.toFixed(1)}\n${world.source} · ${traffic.agents.length} traffic agents` : '';
    }
    radarTime += dt;
    streetTime += dt;
    if (radarTime > .20) {
        drawRadar();
        radarTime = 0;
    }
    if (streetTime > .4) {
        el('street').textContent = streetName(position(s));
        audio.landscape(position(s),world.water,world.parks);
        streetTime = 0;
    }
}
function frame(now: number) {
    if (!running)
        return;
    raf = requestAnimationFrame(frame);
    if (audioOpen || document.hidden) {
        last = now;
        acc = 0;
        return;
    }
    if (quality.sample((now - last) / 1000))
        applyQuality();
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now;
    acc += dt;
    const gas = Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown')), steer = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')), brake = keys.has(' ');
    while (acc >= 1 / 120) {
        step(1 / 120, gas, steer, brake);
        acc -= 1 / 120;
    }
    const s = current(), speed = Math.hypot(s.vx, s.vz), forward = s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw);
    const choice = el<HTMLSelectElement>('season').value;
    const season = choice === 'Calendar' ? atmosphere.season : choice as Season;
    atmosphere.update(dt, s.x, s.z, el<HTMLSelectElement>('weather').value, season);
    const oldLight = lighting.index;
    lighting.index = atmosphere.hour >= 21 || atmosphere.hour < 5 ? 2 : atmosphere.hour >= 17 || atmosphere.hour < 8 ? 1 : 0;
    if (oldLight !== lighting.index)
        lighting.elapsed = 1;
    lighting.update(dt, s.x, s.z, atmosphere.wetness, atmosphere.hour, season);
    if (now - cityAt > 200) {
        city.userData.update(lighting.night, now / 1000, s.x, s.z, quality.profile.detail, atmosphere.wetness, season, quality.level === 2);
        cityAt = now;
    }
    people.update(dt, s.x, s.z, quality.profile.range);
    traffic.update(dt, [position(s), ...people.people.filter(p => p.root.visible).map(p => [p.root.position.x, p.root.position.z] as P), ...rides.filter(r => r !== active).map(r => position(r.s))], lighting.night);
    for (const a of traffic.agents)
        a.mesh.visible = Math.hypot(a.mesh.position.x - s.x, a.mesh.position.z - s.z) < quality.profile.range;
    updateModels(dt, s, speed, forward, gas, brake);
    updateCamera(camera, cam, look, s, mode, !!active, !!active?.bike, speed, dt, physics.walls, surface(position(s)));
    water.uniforms.time.value = now / 1000;
    audio.update(speed, active?.kind === 'Car', brake, active?.kind === 'Bicycle', !active, atmosphere.wetness, lighting.night);
    updateHud(now, dt, s, speed);
    renderer.render(scene, camera);
}
function action(k: string) {
    if (!running)
        return;
    if (k === 'audio') {
        showAudio(true);
        return;
    }
    if (audioOpen) {
        if (k === 'escape')
            showAudio(false);
        return;
    }
    if (k === 'e' || k === 'enter')
        interact();
    if (k === 't') {
        lighting.cycle();
        atmosphere.hour = [12, 18, 23][lighting.index];
    }
    if (k === 'c')
        mode = (mode + 1) % 3;
    if (k === 'h') {
        debug = !debug;
        debugGroup.visible = debug;
    }
    if (k === 'r') {
        audio.radio = !audio.radio;
        audio.save();
        syncAudio();
    }
    if (k === 'f')
        reset();
    if (k === 'escape') {
        running = false;
        cancelAnimationFrame(raf);
        keys.clear();
        el('menu').hidden = false;
        el('hud').hidden = true;
        dispose();
        audio.update(0, false);
        audio.pause();
    }
}
el('start').onclick = () => void start();
addEventListener('resize', () => {
    if (!renderer || !camera)
        return;
    applyQuality();
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
});
bindInput(keys, { running: () => running, loading: () => loading, settingsOpen: () => audioOpen, start, action, closeSettings: () => showAudio(false), visibility: () => {
        if (document.hidden) {
            audio.update(0, false);
            audio.pause();
        }
        else if (running && !audioOpen)
            audio.resume();
    } });
function syncAudio() {
    for (const input of document.querySelectorAll<HTMLInputElement>('[data-volume]')) {
        const k = input.dataset.volume as keyof typeof audio.levels;
        input.value = String(audio.levels[k] * 100);
        el(k + 'Value').textContent = input.value + '%';
    }
    el<HTMLInputElement>('audioMute').checked = audio.muted;
    el<HTMLInputElement>('audioRadio').checked = audio.radio;
}
function showAudio(open: boolean) {
    audioOpen = open;
    el('audioPanel').hidden = !open;
    keys.clear();
    if (open) {
        audio.pause();
        syncAudio();
        el('closeAudio').focus();
    }
    else {
        if (running && !document.hidden)
            audio.resume();
        el(running ? 'hudAudio' : 'menuAudio').focus();
    }
}
for (const input of document.querySelectorAll<HTMLInputElement>('[data-volume]'))
    input.oninput = () => {
        audio.setLevel(input.dataset.volume as keyof typeof audio.levels, Number(input.value) / 100);
        syncAudio();
    };
el<HTMLInputElement>('audioMute').onchange = e => {
    audio.muted = (e.target as HTMLInputElement).checked;
    audio.save();
};
el<HTMLInputElement>('audioRadio').onchange = e => {
    audio.radio = (e.target as HTMLInputElement).checked;
    audio.save();
};
el('menuAudio').onclick = () => showAudio(true);
el('closeAudio').onclick = () => showAudio(false);
el('resetAudio').onclick = () => {
    audio.reset();
    syncAudio();
};
syncAudio();
const privacy = el<HTMLDialogElement>('privacyDialog');
el('openPrivacy').onclick = () => privacy.showModal();
el('closePrivacy').onclick = () => privacy.close();
const qualitySelect = el<HTMLSelectElement>('graphicsQuality');
quality.set(qualitySelect.value as Quality);
qualitySelect.onchange = () => {
    quality.set(qualitySelect.value as Quality);
    applyQuality();
};
titleScene(el('titleScene'), el('menu'));
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => { });
}
