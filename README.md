# Kristianstad Freeworld · Edition 10

A peaceful, browser-only, procedural Three.js exploration demo centered on Stora Torg (56.0294, 14.1567). No pursuit, wanted system, cash, missions, weapons, or time limits. No external media or backend. OpenStreetMap is optional; the fallback is a fictional approximation.

## Windows / VS Code

Extract the ZIP into a new empty directory. This archive puts `package.json` directly in the extracted directory, not inside another project subfolder. Open that directory in VS Code. In PowerShell:

```powershell
Get-Location
Test-Path .\package.json
npm ci
npm run dev
```

`Test-Path` should print `True`. Open the URL Vite prints (usually http://localhost:5173). Node.js 22.12+ recommended. If a live map is slow, return to the menu and disable the checkbox on the next launch. Both requests have a nine-second timeout. The browser does not need your location permission.

## Controls

| Key | Action |
| --- | --- |
| W / Up | Walk forward, accelerate, pedal |
| S / Down | Walk backward, brake/reverse |
| A / Left | Turn left |
| D / Right | Turn right |
| Shift | Run on foot |
| Enter / E | Use nearest parked vehicle / park and exit |
| Space | Handbrake (car) / brake (bicycle) |
| C | Follow, first-person, elevated camera |
| T | Day, golden hour, night |
| F | Return to Stora Torg, reset current ride |
| H | FPS, coordinates, building collision outlines |
| R | Toggle synthesized radio |
| Esc | Return to menu |

Choose on foot, bicycle or car on the welcome screen. On foot, walk within five meters of a parked vehicle and press Enter (or E). Exit at any speed: the game parks the ride immediately if a clear exit is available; otherwise move to a clear space. Mobile uses on-screen buttons. Left/right are turn controls, not strafe. Steering reverses naturally in reverse gear. The bicycle is a pedal bicycle with an approximate rider animation, not a motorcycle.

## Build and deploy

```sh
npm test
npm run build
npm run preview
```

Deploy `dist/` to a static host. Vite uses `base: './'`. A GitHub Pages Actions workflow is included; choose GitHub Actions under repository Settings > Pages. Vercel framework preset: Vite, output directory `dist`. For an existing repository, copy files over while retaining `.git`; remove the obsolete `src/aiAndMissions.ts` and `src/physicsAndAI.ts` if still present.

## Changes and checks

- Player avatar in a navy jacket, shirt, trousers, and shoes; animated arms and legs, bicycle riding posture.
- Three parked car variants and bicycle. Camera follows player or active ride. Added safe exits, return-to-square reset, collision checks for parked vehicles and moving traffic.
- Corrected left/right steering signs for the +Z-forward vehicle model, front wheel visual steering and right-hand traffic offsets. Fixed-step physics, braking, tire marks and bounded particle pools.
- Natural gradient sky, sun/moon direction, environment reflection updates, textured ground, smaller varied fallback townhouses, roof color variation, curb side geometry and varied foliage.
- Map inputs validated and bounded, HTTPS allowlisted endpoints, omitted credentials/referrer, text-only UI updates, CSP restricts scripts and connections. No account data or geolocation collection. These are defense-in-depth measures, not a security audit. For production remove the localhost WebSocket allowances from the CSP if desired, and run `npm audit` after installation.
- Automated numerical tests exercise steering symmetry, reversing, braking, wall sliding, bridges/water, projection, and deterministic fallback generation. They use a rendering adapter and do not test WebGL.

## Limitations

The npm registry was inaccessible in the authoring environment (EAI_AGAIN). Full dependency installation, production build, GPU shader compilation, interactive controls, live map fetches and browser playtesting remain unverified. TypeScript syntax checks passed; the eleven numerical tests passed. This is a procedural demo rather than a photorealistic simulator. Rider/character animations are stylized; traffic uses simple road-edge routing and spacing, not a complete Swedish traffic simulator. OSM processing uses ways rather than multipolygon relations. Live data is contemporary and supplied landmark coordinates are retained; fallback geography is fictional. No security guarantee is provided.

Map attribution: © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright. When using live maps the game shows attribution in the HUD. The fallback is generated independently.

## Edition 04

Developed by Miraj Ghimire. The welcome page is a responsive paper/forest-green editorial layout with an illustrative procedural city plan, three starting modes and an explicit project disclaimer. The map artwork is not a surveyed map. This edition introduces progressive self-centering steering, lower vehicle speed caps (90 / 97 / 115 km/h), brake-before-reverse, a 26 km/h bicycle cap, improved seated and walking limb posing, linked crank and pedals, more restrained chassis movement, revised follow camera, intersection curb gaps and additional facade/vehicle trim. Eleven numerical tests cover the original physics regressions and the new speed, braking and steering behavior.

## Edition 05 — Nordic sunset update

- Replaces the welcome screen with a dark navy/gold visual theme, supplied character art, skyline and Kristianstad labels. Art is illustrative.
- Original 3D Three.js engine retained, including live OSM and offline fallback. Avatar now has curly hair, sunglasses, white shirt, grey shorts and bare lower limbs; original walking and cycling rig retained.
- Adds up to 80 decorative park furniture clusters: benches, bins, planters and Swedish-color signs. Furniture is decorative, not a physics obstacle.
- Enter or E boards a nearby parked vehicle or parks and exits at any speed when the exit space is clear. Checks other parked rides, traffic, walls, water and world bounds. Clears held movement keys after switching.
- Audio panel available on welcome screen and in-game HUD; opening it pauses simulation. Master, ambience, vehicle, footsteps and radio levels, mute and radio toggles persist locally. Audio synthesized, not real recordings.
- Validation in this environment: 14 numerical tests passed (11 existing plus 3 exit-position tests); TypeScript syntax diagnostics zero. npm ci failed (npm exit handler error / dependencies unavailable), so full type-check, Vite build, actual WebGL rendering, live OSM and audio playback were not verified. Run npm ci, npm test and npm run build on your machine before publishing. The prior Edition 04 notes above are historical except where still applicable.

## Edition 06 — Nordic welcome

- New welcome layout inspired by the supplied editorial introduction: project notice, travel options, privacy and disclaimer dialog, and developer credit.
- Original cityscape SVG inspired by Kristianstad church architecture and the Helge å river; not a photograph or exact geographic view. Personal reference artwork removed from the project.
- Offline map is the default; live map requests are optional. Audio preferences remain local. See the in-game privacy notice for the external providers and hosting caveat.
- Ground-floor facade windows are omitted around doorways; doors have trim and handles. Updated HUD surfaces and reduced-motion support.
- All 14 numerical tests passed and TypeScript transpilation syntax diagnostics were zero. Full dependency installation, type checking with Three.js, production build and browser rendering are not verified.

## Edition 08
The title menu now uses a separate animated Three.js scene with a slow camera drift, moving cars, warm lighting, and fictional Swedish streets inspired by Kristianstad. It makes no map requests, stops rendering when the menu is hidden, and respects reduced-motion preferences. The supplied photo has been removed. The gameplay engine and privacy controls are retained. The title scene is stylized, not a geographic reconstruction. Browser rendering and production build need local verification.

## Edition 09 — performance update
Auto graphics quality (default) starts at Balanced, lowers quality below 43 measured FPS, and only raises it after sustained performance above 57 FPS. Settings offers Low, Balanced and High overrides. Render resolution caps at 0.75/1/1.5 device pixel ratio respectively; Low disables dynamic shadows, Balanced updates 1024 shadows about every 100 ms, High updates 2048 shadows about every 33 ms. The HUD shows sampled FPS. Building geometry is batched spatially by material, road-height queries use a spatial grid, distant pedestrians and traffic are hidden (simulation continues), foliage is static, street lighting and HUD updates are throttled, and the animated title is limited to approximately 30 FPS. Graphics preferences are stored locally. Physics stays at 120 Hz. Low settings trade image sharpness and shadows for speed; measured FPS depends on hardware and map size. Numerical and syntax checks do not replace browser/GPU benchmarking.

## Edition 10 — graphics stability and character refinement

- Replaced Edition 09's intermittently refreshed shadow map with synchronized per-render shadow updates in Balanced and High. The light-space shadow camera center is snapped to its texel grid, and bias, filter radius and coverage have been adjusted. Low still disables dynamic shadows. These changes address plausible causes of shadow swimming, acne and flicker; they are not a measured GPU fix.
- Increased the camera near plane to improve depth precision; added depth offsets for road markings and tire marks, rejected intersecting road markings and short-segment markings, separated overlapping intro geometry, and reduced aggressive specular/bump highlights. Tiny facade details no longer cast shadows.
- Auto quality remembers a failed quality tier until the user reselects quality or reloads, avoiding repeated visual jumps. Manual modes remain available. This trades automatic upward recovery after a downgrade for visual stability.
- Refined procedural avatar: tapered shirt and limbs, rounded joints, shaped head, sunglasses, instanced curls, rounded shoes, damped gait and torso motion. Still a stylized procedural model, not a scanned or rigged photorealistic character.
- All previous privacy, audio, map and vehicle systems retained. Full browser rendering, shadow appearance, production build and FPS benchmarks require local testing.

## 0.10.1 — publication review

See [privacy notice](PRIVACY.md), [disclaimer](DISCLAIMER.md), [copyright and permissions](COPYRIGHT.md), [third-party notices](THIRD_PARTY_NOTICES.md) and [pre-publication checklist](RELEASE_CHECKLIST.md). These supersede older privacy and settings-persistence descriptions above. Preferences now remain in memory only, reset on reload and are not written to local storage. Offline maps remain the default. Live map attribution is clickable. The build copies the actual installed Three.js license and project notices into `dist`; CI runs tests before deployment. No new open-source project license was selected. Add a private maintainer contact before deploying. This is a preliminary source review, not a legal or security audit. Full dependency installation and browser verification remain necessary.

## 0.11.0 — Nordic visual and performance upgrade

- Original locally generated surface maps for asphalt, grass, masonry, plaster, roof tiles and paving; new facade bands, foundations and window crossbars.
- Spatially chunked instancing for trees, lights and facade details; distant trim is hidden based on graphics quality, while core buildings and collisions are retained.
- Rounded car shell, clearcoat paint and merged rigid car geometry; original driving, steering and animated wheels retained.
- Higher desktop pixel-density limits, explicit framebuffer pixel budgets, desktop multisampling and adaptive resolution below Low for slower hardware. Auto retains its anti-oscillation shadow tier ceiling.
- Refined sky, distance haze and water ripples; no new external assets or runtime services.
- Netlify configuration included; build with Node 22, `npm run build`, output `dist`. Upload all folders and files, not just individual root files.
- Validation: 21 numerical tests and TypeScript transpilation syntax checks passed using locally available TypeScript. Locked npm dependencies were not available in the local cache; full type checking, production build, visual verification and FPS benchmarking are outstanding. No claim of zero lag or photorealism.
- Before public deployment, provide a working maintainer contact in the privacy notice and in-game dialog, and confirm the actual host's privacy practices.
