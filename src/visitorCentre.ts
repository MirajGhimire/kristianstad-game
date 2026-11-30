import * as T from 'three';
import type { Poly } from './types';
import { surfaceTexture } from './surfaceMaterials';
import { mergeRigidChildren } from './meshBatch';
// Original interpretation of the timber visitor centre for the fictional offline town.
// The visitor coordinate is published. The footprint and elevations are illustrative.
export function visitorCentre(b: Poly) {
    const g = new T.Group();
    const timber = new T.MeshStandardMaterial({ map: surfaceTexture('timber'), color: 0x987456, roughness: .76 });
    const concrete = new T.MeshStandardMaterial({ color: 0x878781, roughness: .98 });
    const glass = new T.MeshPhysicalMaterial({ color: 0x546d75, metalness: .4, roughness: .14, clearcoat: .9 });
    const trim = new T.MeshStandardMaterial({ color: 0x49443e, roughness: .64 });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material, yaw = 0) => {
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m);
        mesh.position.set(x, y, z);
        mesh.rotation.y = yaw;
        mesh.castShadow = mesh.receiveShadow = true;
        g.add(mesh);
    };
    const [ox, oz] = b.outer[0];
    g.position.set(ox, 0, oz);
    const outline = new T.Shape();
    b.outer.forEach(([x, z], i) => i ? outline.lineTo(x - ox, oz - z) : outline.moveTo(x - ox, oz - z));
    const volume = new T.ExtrudeGeometry(outline, { depth: 4.2, bevelEnabled: false });
    volume.rotateX(-Math.PI / 2);
    const lower = new T.Mesh(volume, timber);
    lower.position.y = 1.45;
    lower.castShadow = lower.receiveShadow = true;
    g.add(lower);
    for (let x = 2; x < 24; x += 5)
        for (let z = 2; z <= 10; z += 8)
            box(.54, 1.5, .54, x, .75, z, concrete);
    box(16, 3.2, 10, 10, 7.25, 6, timber);
    box(13.8, 2.25, .13, 10, 7.18, .92, glass);
    for (let x = 3.2; x < 17; x += 1.5)
        box(.10, 2.35, .19, x, 7.18, .84, trim);
    for (let i = 0; i < b.outer.length; i++) {
        const [ax, az] = b.outer[i], [bx, bz] = b.outer[(i + 1) % b.outer.length];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx);
        const px = (ax + bx) / 2 - ox, pz = (az + bz) / 2 - oz;
        box(len, .18, .16, px, 6.65, pz, trim, yaw);
        for (let d = 0; d < len; d += 1.6)
            box(.095, 1.05, .095, ax - ox + dx * d / len, 6.12, az - oz + dz * d / len, trim);
        if (len > 12) {
            box(len * .72, 2.45, .24, px, 3.55, pz, glass, yaw);
            for (let d = len * .14; d < len * .86; d += 1.45)
                box(.12, 2.55, .28, ax - ox + dx * d / len, 3.55, az - oz + dz * d / len, timber, yaw);
        }
    }
    mergeRigidChildren(g);
    return g;
}
