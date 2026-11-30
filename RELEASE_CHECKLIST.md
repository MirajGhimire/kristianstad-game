# Before publishing

- Confirm ownership or permission for V4 and any other contributions. This review cannot verify upstream provenance or trademark availability.
- Add a working private privacy/copyright contact to PRIVACY.md and the in-game privacy dialog. Confirm the hosting provider, privacy responsibilities and any legally required details (including controller contact and processing bases where applicable). Do not publish a private home address or personal data unnecessarily.
- Decide whether to retain project rights or grant an open-source license. No new permissive project license has been selected for you.
- Create a clean repository using only this archive. Do not upload prior ZIPs, reference photos, node_modules, .env files, credentials or private notes. If reusing an existing repository, inspect its entire Git history for those files; deletion in the latest commit does not erase history.
- Run `npm ci`, `npm test`, `npm run build`, `npm audit`, and `npm run preview`. Review any audit findings rather than applying breaking fixes blindly. Inspect `dist/licenses/three-LICENSE.txt` and policy files; verify that no other third-party runtime code requires additional notices.
- In a browser, check offline mode network requests, live map opt-in and attribution link, privacy links, menu and gameplay. Confirm provider usage limits before promoting live mode to many players. Keep offline default.
- Enable GitHub Pages through Settings > Pages > Source: GitHub Actions. The provided workflow tests before building and deploys dist. Check the actual live page before sharing it.

## v0.11.0 browser regression baseline

Run `npm ci`, `npm test`, `npm run build`, and `npm run test:browser` from the project root with Chrome installed. The browser check serves the production bundle on loopback, blocks external requests, and writes four screenshots and a JSON report under `test-results/baseline/`. Set `BROWSER_CHANNEL=msedge` to use an installed Edge channel. Keep the browser, GPU, viewport, drawing buffer, and quality tier consistent when comparing revisions.

The reference run used headless Chrome 158.0.8127.37, Node 26.13.1, Intel Arc Graphics via ANGLE D3D11, a 1920 × 1080 viewport at DPR 1, and a 1788 × 1006 drawing buffer on Balanced. The first walking session reached a rendered HUD in 5.04 s after the Start click. Later starts took 1.63–1.88 s on the same page.

| Session | Draw calls | Triangles | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: |
| Walk | 1,358 | 1,020,838 | 616 | 14 |
| Bicycle | 1,331 | 991,926 | 615 | 14 |
| Car | 1,280 | 947,864 | 650 | 14 |
| Car after failed live-map requests | 1,270 | 961,926 | 655 | 14 |

The driving sample holds forward for 600 animation-frame intervals on departure from the first parked car. Median, 95th-, and 99th-percentile intervals were 16.7, 16.8, and 16.9 ms. These are browser animation timestamps for one short fallback-town drive. Traffic choices and the visible scene can vary between runs. Resource counters describe the active renderer and do not measure process-wide GPU memory or prove leak-free teardown. The first session starts on an already loaded menu.

The Node 22 pull-request workflow repeats the numerical tests, build, and browser checks and archives the captures. Its first hosted run is pending.
