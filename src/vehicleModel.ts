import * as T from 'three';
import type { CarSpec } from './carPhysics';
import { mergeRigidChildren } from './meshBatch';
export function carMesh(c: CarSpec) {
    const g = new T.Group(), body = new T.Group();
    g.add(body);
    g.userData.body = body;
    const paint = new T.MeshPhysicalMaterial({ color: c.color, roughness: .31, metalness: .48, clearcoat: .72, clearcoatRoughness: .22 });
    const glass = new T.MeshStandardMaterial({ color: 0x344c5b, roughness: .32, metalness: .35 });
    const trim = new T.MeshStandardMaterial({ color: 0x282c30, roughness: .65 });
    const chrome = new T.MeshStandardMaterial({ color: 0xaab0b5, metalness: .8, roughness: .3 });
    const box = (x: number, y: number, z: number, w: number, h: number, l: number, m: T.Material, parent = body) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, l), m);
        o.position.set(x, y, z);
        parent.add(o);
        return o;
    };
    const coupe = c.name.includes('Coupe'), estate = c.name.includes('Estate');
    const outline = new T.Shape();
    outline.moveTo(-.78, -.22);
    outline.lineTo(.78, -.22);
    outline.quadraticCurveTo(.87, -.22, .87, -.12);
    outline.lineTo(.87, .12);
    outline.quadraticCurveTo(.87, .22, .76, .22);
    outline.lineTo(-.76, .22);
    outline.quadraticCurveTo(-.87, .22, -.87, .12);
    outline.lineTo(-.87, -.12);
    outline.quadraticCurveTo(-.87, -.22, -.78, -.22);
    const shell = new T.Mesh(new T.ExtrudeGeometry(outline, { depth: 4.34, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .045, bevelThickness: .075, curveSegments: 5 }), paint);
    shell.position.set(0, .64, -2.17);
    body.add(shell);
    box(0, .4, 0, 1.86, .18, 4.42, trim);
    box(0, .98, 1.42, 1.76, .13, 1.43, paint);
    const cabinH = coupe ? .43 : .63;
    const verts = [-0.8, 0, -1.15, .8, 0, -1.15, .8, 0, 1.05, -.8, 0, 1.05, -.65, cabinH, estate ? -1.05 : -.78, .65, cabinH, estate ? -1.05 : -.78, .65, cabinH, .42, -.65, cabinH, .42];
    const cg = new T.BufferGeometry();
    cg.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    cg.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7]);
    cg.computeVertexNormals();
    glass.side = T.DoubleSide;
    const cgmesh = new T.Mesh(cg, glass);
    cgmesh.position.set(0, .91, -.32);
    body.add(cgmesh);
    box(0, .94 + cabinH, estate ? -.63 : -.48, 1.34, .08, estate ? 1.52 : 1.16, paint);
    for (const x of [-.87, .87]) {
        box(x, 1.08, .38, .28, .14, .24, paint);
        box(x, .92, -.45, .035, .075, .22, chrome);
    }
    for (const z of [-2.27, 2.27]) {
        box(0, .49, z, 1.82, .15, .13, trim);
        box(0, .65, z * 1.012, .44, .12, .025, new T.MeshStandardMaterial({ color: 0xe8e8d9 }));
    }
    for (const x of [-.918, .918]) {
        box(x, .74, 0, .026, .035, 3.8, trim);
        for (const z of [-.75, .65]) {
            box(x, .9, z, .035, .035, .19, chrome);
        }
        box(x, .63, -.08, .025, .5, .018, trim);
    }
    box(0, .75, 2.29, .8, .2, .04, trim);
    for (let i = 0; i < 4; i++)
        box(0, .69 + i * .04, 2.318, .76, .012, .02, chrome);
    const head = new T.MeshStandardMaterial({ color: 0xf6e9c9, emissive: 0xffe6bf, emissiveIntensity: 0 }), tail = new T.MeshStandardMaterial({ color: 0x9e1917, emissive: 0xd3291e, emissiveIntensity: .1 });
    g.userData.head = head;
    g.userData.tail = tail;
    g.userData.wheels = [];
    for (const x of [-.67, .67]) {
        box(x, .77, 2.29, .38, .18, .04, head);
        box(x, .76, -2.29, .4, .18, .04, tail);
    }
    for (const x of [-.92, .92])
        for (const z of [-1.43, 1.43]) {
            const pivot = new T.Group(), spin = new T.Group();
            pivot.position.set(x, .36, z);
            pivot.add(spin);
            g.add(pivot);
            const tire = new T.Mesh(new T.CylinderGeometry(.36, .36, .25, 20), trim);
            tire.rotation.z = Math.PI / 2;
            spin.add(tire);
            const rim = new T.Mesh(new T.CylinderGeometry(.23, .23, .265, 12), chrome);
            rim.rotation.z = Math.PI / 2;
            spin.add(rim);
            for (let i = 0; i < 5; i++) {
                const spoke = box(x > 0 ? .14 : -.14, 0, 0, .025, .035, .38, trim, spin);
                spoke.rotation.x = i * Math.PI / 5;
            }
            mergeRigidChildren(spin);
            g.userData.wheels.push({ pivot, spin, front: z > 0 });
        }
    mergeRigidChildren(body);
    g.traverse(o => {
        if (o instanceof T.Mesh) {
            o.castShadow = true;
            o.receiveShadow = true;
        }
    });
    return g;
}
export function animateCar(g: T.Group, speed: number, steer: number, acceleration: number, braking: boolean, night: number, dt: number) {
    const body = g.userData.body as T.Group;
    const a = 1 - Math.exp(-dt * 7);
    body.rotation.x = T.MathUtils.lerp(body.rotation.x, -acceleration * .006, a);
    body.rotation.z = T.MathUtils.lerp(body.rotation.z, -steer * Math.min(.065, Math.abs(speed) * .003), a);
    body.position.y = T.MathUtils.lerp(body.position.y, Math.sin(performance.now() * .009) * Math.min(.012, Math.abs(speed) * .0006), a);
    for (const w of g.userData.wheels as {
        pivot: T.Group;
        spin: T.Group;
        front: boolean;
    }[]) {
        w.spin.rotation.x += speed * dt / .36;
        w.pivot.rotation.y = T.MathUtils.lerp(w.pivot.rotation.y, w.front ? -steer * .58 / (1 + Math.abs(speed) * .085) : 0, a);
        w.pivot.position.y = .36 + body.position.y * .5;
    }
    g.userData.head.emissiveIntensity = night * 2.2;
    g.userData.tail.emissiveIntensity = braking ? 2.5 : night * .65 + .1;
}
