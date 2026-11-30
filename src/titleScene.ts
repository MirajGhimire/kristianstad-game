import * as T from 'three';
// A self-contained, locally rendered title sequence. No map requests or photographs.
export function titleScene(host: HTMLElement, menu: HTMLElement) {
    let renderer: T.WebGLRenderer;
    try {
        renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
    }
    catch {
        return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    host.append(renderer.domElement);
    const scene = new T.Scene();
    scene.background = new T.Color(0x9b8695);
    scene.fog = new T.FogExp2(0x9b8695, .008);
    const camera = new T.PerspectiveCamera(48, 1, .1, 350);
    scene.add(new T.HemisphereLight(0xbdd8ff, 0x806455, 2.1));
    const sun = new T.DirectionalLight(0xffbf79, 3.2);
    sun.position.set(-35, 25, -35);
    scene.add(sun);
    const materials = new Map<number, T.MeshStandardMaterial>();
    const mat = (c: number) => {
        let m = materials.get(c);
        if (!m) {
            m = new T.MeshStandardMaterial({ color: c, roughness: .83 });
            materials.set(c, m);
        }
        return m;
    };
    const cube = new T.BoxGeometry(1, 1, 1), sphere = new T.SphereGeometry(1, 12, 8), cone = new T.ConeGeometry(1, 1, 4);
    function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, parent: T.Object3D = scene) {
        const m = new T.Mesh(cube, mat(c));
        m.position.set(x, y, z);
        m.scale.set(w, h, d);
        parent.add(m);
        return m;
    }
    function ball(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
        const m = new T.Mesh(sphere, mat(c));
        m.position.set(x, y, z);
        m.scale.set(w, h, d);
        scene.add(m);
        return m;
    }
    box(0, -.18, 0, 180, .3, 180, 0x79766d);
    box(0, .01, 0, 12, .06, 160, 0x44464e);
    box(0, .025, -14, 150, .06, 9, 0x4d4d52);
    for (let i = -70; i < 70; i += 5)
        if (Math.abs(i + 14) > 5)
            box(0, .057, i, .11, .015, 2.2, 0xd4c9a7);
    for (const s of [-1, 1]) {
        box(s * 8, .09, 0, 4, .2, 160, 0x9c9284);
        for (let z = -68; z < 70; z += 3)
            box(s * 6, .21, z, .15, .12, 2.95, 0xc0ad98);
    }
    const colors = [0xb78260, 0xd9bd90, 0xa05f4d, 0xc6b7a0, 0x9d9a83];
    function building(x: number, z: number, w: number, d: number, h: number, c: number) {
        box(x, h / 2, z, w, h, d, c);
        box(x, h + .12, z, w + .5, .25, d + .5, 0xd9c9b5);
        const roof = new T.Mesh(cone, mat(0x4a4248));
        roof.position.set(x, h + 1.6, z);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w * .72, 3.1, d * .72);
        scene.add(roof);
        for (let y = 2; y < h - 1; y += 2.8) {
            box(x, y - 1.05, z + d / 2 + .03, w, .13, .14, 0xd1c1ab);
            for (let xx = -w / 2 + 1.3; xx < w / 2 - .6; xx += 2.3) {
                if (y === 2 && Math.abs(xx) < 1.2)
                    continue;
                box(x + xx, y, z + d / 2 + .06, 1.33, 1.85, .13, 0xe3cfb4);
                box(x + xx, y, z + d / 2 + .14, 1.08, 1.59, .08, 0x566373);
                box(x + xx, y, z + d / 2 + .2, .07, 1.59, .05, 0xcfc3b1);
                box(x + xx, y + .2, z + d / 2 + .213, 1.08, .06, .05, 0xcfc3b1);
            }
        }
        box(x, 1.25, z + d / 2 + .15, 1.55, 2.5, .18, 0x453b36);
        box(x, 2.6, z + d / 2 + .24, 1.8, .15, .4, 0xe3cfb4);
        for (const s of [-1, 1])
            for (let y = 2; y < h - 1; y += 2.8)
                for (let zz = -d / 2 + 1.5; zz < d / 2 - 1; zz += 2.6) {
                    box(x + s * (w / 2 + .07), y, z + zz, .12, 1.8, 1.25, 0xe1cdb1);
                    box(x + s * (w / 2 + .15), y, z + zz, .08, 1.5, 1.02, 0x586579);
                }
    }
    for (let i = 0; i < 7; i++) {
        const z = -30 - i * 15;
        if (i !== 2 && i !== 3)
            building(17, z, 13, 12, 9 + (i % 3) * 3, colors[i % 5]);
        building(-18, z, 15, 12, 10 + (i % 2) * 3, colors[(i + 2) % 5]);
    }
    for (let i = 0; i < 4; i++)
        building(32 + i * 15, -42, 13, 12, 11 + (i % 2) * 3, colors[(i + 1) % 5]);
    // Church-inspired silhouette, not a surveyed landmark model.
    box(15, 9, -65, 11, 18, 14, 0xb39c82);
    box(15, 17, -59, 6, 34, 6, 0xc3ac91);
    const spire = new T.Mesh(new T.ConeGeometry(4.5, 15, 8), mat(0x464d51));
    spire.position.set(15, 41, -59);
    scene.add(spire);
    box(15, 49, -59, .13, 2, .13, 0xd7b67a);
    box(15, 49.5, -59, 1.1, .12, .12, 0xd7b67a);
    for (let i = 0; i < 13; i++) {
        const z = 12 - i * 7;
        for (const s of [-1, 1]) {
            const x = s * 9.5;
            box(x, 1.55, z, .3, 3.1, .3, 0x67513e);
            ball(x, 3.8, z, 1.8, 2.2, 1.7, i % 2 ? 0x697b55 : 0x465f49);
            if (i % 2 === 0) {
                box(s * 6.8, 2.5, z + 2, .11, 5, .11, 0x30363c);
                box(s * 6.8, 5, z + 2, .55, .18, .55, 0xeabf78);
            }
        }
    }
    // Batch static facade and street meshes by shared geometry and material.
    scene.updateMatrixWorld(true);
    const batches = new Map<string, T.Mesh[]>();
    for (const child of [...scene.children])
        if (child instanceof T.Mesh && (child.geometry === cube || child.geometry === sphere || child.geometry === cone)) {
            const key = child.geometry.uuid + ':' + (child.material as T.Material).uuid;
            const batch = batches.get(key) || [];
            batch.push(child);
            batches.set(key, batch);
        }
    for (const batch of batches.values()) {
        const first = batch[0];
        const instances = new T.InstancedMesh(first.geometry, first.material, batch.length);
        batch.forEach((mesh, i) => {
            instances.setMatrixAt(i, mesh.matrixWorld);
            scene.remove(mesh);
        });
        instances.instanceMatrix.needsUpdate = true;
        instances.computeBoundingSphere();
        scene.add(instances);
    }
    const cars: T.Group[] = [];
    for (let i = 0; i < 4; i++) {
        const g = new T.Group();
        box(0, .65, 0, 1.8, .75, 4.1, [0x344653, 0x9c5744, 0xc4bdb2, 0x65746a][i], g);
        box(0, 1.18, -.3, 1.55, .65, 2.1, 0x45596b, g);
        for (const s of [-1, 1])
            for (const z of [-1.25, 1.25])
                box(s * .88, .32, z, .34, .65, .65, 0x25272c, g);
        for (const s of [-1, 1])
            box(s * .63, .65, -2.06, .38, .16, .08, 0xbc4b38, g);
        scene.add(g);
        cars.push(g);
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let visible = false;
    let origin = 0;
    let lastDraw = 0;
    function resize() {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    function render(now: number) {
        raf = 0;
        if (!visible || document.hidden)
            return;
        if (!reduced.matches && now - lastDraw < 32) {
            raf = requestAnimationFrame(render);
            return;
        }
        lastDraw = now;
        const t = reduced.matches ? 0 : (now - origin) / 1000;
        camera.position.set(-5 + Math.sin(t * .12) * 1.8, 4.4 + Math.sin(t * .16) * .35, 22 - Math.sin(t * .09) * 3);
        camera.lookAt(12, 7, -46);
        cars.forEach((g, i) => {
            g.position.set(i % 2 ? 3 : -3, .07, ((t * (i % 2 ? 4 : -4) + i * 28) % 125 + 125) % 125 - 85);
            g.rotation.y = i % 2 ? 0 : Math.PI;
        });
        renderer.render(scene, camera);
        if (!reduced.matches)
            raf = requestAnimationFrame(render);
    }
    function sync() {
        visible = !menu.hidden;
        if (raf)
            cancelAnimationFrame(raf);
        raf = 0;
        if (visible && !document.hidden) {
            resize();
            origin = performance.now();
            raf = requestAnimationFrame(render);
        }
    }
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', () => {
        if (visible) {
            resize();
            if (reduced.matches)
                sync();
        }
    });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    sync();
}
