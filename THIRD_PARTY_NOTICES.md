# Third-party notices and asset provenance

## Runtime
- Three.js 0.187.0 — MIT; https://threejs.org/license/. The production build copies the complete license from the actual installed package to `dist/licenses/three-LICENSE.txt`. Retain that file when distributing the build.
- OpenStreetMap contributors — live map data under the Open Database License (ODbL) 1.0; https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The HUD displays linked attribution on live maps. Offline street layouts are procedurally generated and use supplied landmark coordinates. No OSM extract is bundled. If distributing an OSM-derived database, review ODbL attribution, share-alike and access obligations separately.
- Optional Overpass services — https://overpass-api.de and https://overpass.private.coffee/. Respect provider usage policies and capacity limits; do not use public instances for high-volume deployment without reviewing their terms.

## Assets
Current archive contains two local SVG illustrations, procedural Three.js geometry, shaders and Web Audio synthesis. No photographs, external character models, recorded songs, downloaded textures or custom font binaries are included. The project uses system fonts. Earlier reference photos are not included. Development was AI-assisted; this inventory is not proof of originality or title clearance.

## Development dependencies
The table below records license metadata from the supplied lockfile, not a substitute for the full notices of installed packages. Development packages are not intentionally shipped as part of the browser runtime. When redistributing node_modules or tooling, retain its full license and notice files. Vite itself includes additional third-party notices in its distributed package.

| Package | Locked version | Declared license |
|---|---|---|
| `@dimforge/rapier3d-compat` | 0.12.0 | Apache-2.0 |
| `@esbuild/aix-ppc64` | 0.28.2 | MIT |
| `@esbuild/android-arm` | 0.28.2 | MIT |
| `@esbuild/android-arm64` | 0.28.2 | MIT |
| `@esbuild/android-x64` | 0.28.2 | MIT |
| `@esbuild/darwin-arm64` | 0.28.2 | MIT |
| `@esbuild/darwin-x64` | 0.28.2 | MIT |
| `@esbuild/freebsd-arm64` | 0.28.2 | MIT |
| `@esbuild/freebsd-x64` | 0.28.2 | MIT |
| `@esbuild/linux-arm` | 0.28.2 | MIT |
| `@esbuild/linux-arm64` | 0.28.2 | MIT |
| `@esbuild/linux-ia32` | 0.28.2 | MIT |
| `@esbuild/linux-loong64` | 0.28.2 | MIT |
| `@esbuild/linux-mips64el` | 0.28.2 | MIT |
| `@esbuild/linux-ppc64` | 0.28.2 | MIT |
| `@esbuild/linux-riscv64` | 0.28.2 | MIT |
| `@esbuild/linux-s390x` | 0.28.2 | MIT |
| `@esbuild/linux-x64` | 0.28.2 | MIT |
| `@esbuild/netbsd-arm64` | 0.28.2 | MIT |
| `@esbuild/netbsd-x64` | 0.28.2 | MIT |
| `@esbuild/openbsd-arm64` | 0.28.2 | MIT |
| `@esbuild/openbsd-x64` | 0.28.2 | MIT |
| `@esbuild/openharmony-arm64` | 0.28.2 | MIT |
| `@esbuild/sunos-x64` | 0.28.2 | MIT |
| `@esbuild/win32-arm64` | 0.28.2 | MIT |
| `@esbuild/win32-ia32` | 0.28.2 | MIT |
| `@esbuild/win32-x64` | 0.28.2 | MIT |
| `@rollup/rollup-android-arm-eabi` | 4.69.0 | MIT |
| `@rollup/rollup-android-arm64` | 4.69.0 | MIT |
| `@rollup/rollup-android-x64` | 4.69.0 | MIT |
| `@rollup/rollup-darwin-arm64` | 4.69.0 | MIT |
| `@rollup/rollup-darwin-x64` | 4.69.0 | MIT |
| `@rollup/rollup-freebsd-arm64` | 4.69.0 | MIT |
| `@rollup/rollup-freebsd-x64` | 4.69.0 | MIT |
| `@rollup/rollup-linux-arm-gnueabihf` | 4.69.0 | MIT |
| `@rollup/rollup-linux-arm-musleabihf` | 4.69.0 | MIT |
| `@rollup/rollup-linux-arm64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-arm64-musl` | 4.69.0 | MIT |
| `@rollup/rollup-linux-loong64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-loong64-musl` | 4.69.0 | MIT |
| `@rollup/rollup-linux-ppc64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-ppc64-musl` | 4.69.0 | MIT |
| `@rollup/rollup-linux-riscv64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-riscv64-musl` | 4.69.0 | MIT |
| `@rollup/rollup-linux-s390x-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-x64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-linux-x64-musl` | 4.69.0 | MIT |
| `@rollup/rollup-openbsd-x64` | 4.69.0 | MIT |
| `@rollup/rollup-openharmony-arm64` | 4.69.0 | MIT |
| `@rollup/rollup-win32-arm64-msvc` | 4.69.0 | MIT |
| `@rollup/rollup-win32-ia32-msvc` | 4.69.0 | MIT |
| `@rollup/rollup-win32-x64-gnu` | 4.69.0 | MIT |
| `@rollup/rollup-win32-x64-msvc` | 4.69.0 | MIT |
| `@tweenjs/tween.js` | 23.1.3 | MIT |
| `@types/estree` | 1.0.11 | MIT |
| `@types/stats.js` | 0.17.4 | MIT |
| `@types/three` | 0.187.0 | MIT |
| `@types/webxr` | 0.5.24 | MIT |
| `esbuild` | 0.28.2 | MIT |
| `fdir` | 6.5.0 | MIT |
| `fflate` | 0.8.3 | MIT |
| `fsevents` | 2.3.3 | MIT |
| `meshoptimizer` | 1.1.1 | MIT |
| `nanoid` | 3.3.20 | MIT |
| `picocolors` | 1.1.1 | ISC |
| `picomatch` | 4.0.7 | MIT |
| `postcss` | 8.5.34 | MIT |
| `rollup` | 4.69.0 | MIT |
| `source-map-js` | 1.2.4 | BSD-3-Clause |
| `three` | 0.187.0 | MIT |
| `tinyglobby` | 0.2.17 | MIT |
| `typescript` | 5.9.3 | Apache-2.0 |
| `vite` | 7.3.8 | MIT |

Naturum Vattenriket uses the published WGS 84 visitor coordinate (56.02809, 14.14560). Source: [Naturum Vattenriket visitor brochure](https://vattenriket.kristianstad.se/wp-content/uploads/2012/02/naturum_skane_uppslag.pdf). Only the numeric location is used.
The offline visitor centre is an original procedural interpretation. Its piled foundation, timber cladding, upper floor and roof terrace draw on descriptions from the [visitor centre](https://vattenriket.kristianstad.se/naturum/) and [construction project](https://vattenriket.kristianstad.se/naturumbygget/). Its dimensions and outline are illustrative.

The station pin uses the [station operator's visitor coordinates](https://www.jernhusen.se/hitta-din-station/kristianstad-centralstation/karta-over-stationsomradet/). The local projection is centred on the [published Stora Torg visitor point](https://trippa.se/stora-torg). The theatre pin follows the [Wikimedia Commons location](https://commons.wikimedia.org/wiki/Category:Kristianstads_teater). The original offline theatre interprets the pale curved frontage and large windows depicted in [Visit Kristianstad’s city guide](https://visitkristianstad.se/download/18.5f93da08196f6c8b46e1155/1747916834558/rivkarta_krstd_2023_se_webb.pdf). No reference photographs or guide artwork are bundled.

The five colour textures in src/assets/materials were generated for this project with OpenAI ImageGen. The asphalt, brick and paving normal maps were derived locally from those colour textures. The prompts requested seamless overhead asphalt and a four-material atlas of Swedish brick, cream plaster, granite paving and park grass. No stock photography was imported.
