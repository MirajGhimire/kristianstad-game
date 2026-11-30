import * as T from 'three';
import { World, P, contains, nearest, dist } from './types';
// Decorative park furniture, kept clear of roads and buildings. Batched by material.
export function streetDetails(w: World) {
    const root = new T.Group();
    type Item = {
        x: number;
        y: number;
        z: number;
        sx: number;
        sy: number;
        sz: number;
        angle: number;
    };
    const sets = new Map<string, Item[]>();
    const add = (key: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, angle = 0) => {
        if (!sets.has(key))
            sets.set(key, []);
        sets.get(key)!.push({ x, y, z, sx, sy, sz, angle });
    };
    const used: P[] = [];
    const clear = (p: P) => Math.hypot(...p) < w.radius - 5 && !w.buildings.some(b => contains(p, b) || b.outer.some((a, i) => dist(p, nearest(p, a, b.outer[(i + 1) % b.outer.length])) < 2)) && !w.water.some(b => contains(p, b) || b.outer.some((a, i) => dist(p, nearest(p, a, b.outer[(i + 1) % b.outer.length])) < 2)) && !w.roads.some(r => r.points.some((a, i) => i > 0 && dist(p, nearest(p, a, r.points[i - 1])) < r.width / 2 + 2)) && !used.some(q => dist(p, q) < 7);
    let count = 0;
    for (const park of w.parks) {
        const xs = park.outer.map(p => p[0]), zs = park.outer.map(p => p[1]);
        for (let x = Math.min(...xs) + 5; x < Math.max(...xs) && count < 80; x += 15)
            for (let z = Math.min(...zs) + 5; z < Math.max(...zs) && count < 80; z += 17) {
                const p: P = [x, z];
                if (!contains(p, park) || !clear(p))
                    continue;
                used.push(p);
                count++;
                if (count % 3 === 0) {
                    add('wood', x, .48, z, 1.9, .12, .48);
                    add('wood', x, .84, z - .23, 1.9, .32, .09);
                    for (const d of [-.7, .7])
                        add('metal', x + d, .25, z, .1, .48, .42);
                    add('metal', x + 2, .43, z, .42, .8, .42);
                }
                else if (count % 3 === 1) {
                    add('stone', x, .27, z, 1.15, .5, .75);
                    add('leaf', x, .65, z, 1, .42, .65);
                    for (let j = 0; j < 5; j++)
                        add(j % 2 ? 'pink' : 'gold', x - .4 + j * .2, .87, z, .16, .17, .16);
                }
                else {
                    add('metal', x, 1.5, z, .07, 3, .07);
                    add('blue', x, 2.7, z, .75, .32, .08);
                    add('gold', x, 2.7, z + .05, .55, .055, .025);
                }
            }
    }
    const colors: Record<string, number> = { wood: 0x8c5a37, metal: 0x303d42, stone: 0xaca498, leaf: 0x467c40, pink: 0xc66185, gold: 0xe9b84d, blue: 0x245d91 };
    const d = new T.Object3D();
    for (const [k, items] of sets) {
        const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: colors[k], roughness: .8 }), items.length);
        items.forEach((v, i) => {
            d.position.set(v.x, v.y, v.z);
            d.scale.set(v.sx, v.sy, v.sz);
            d.rotation.y = v.angle;
            d.updateMatrix();
            mesh.setMatrixAt(i, d.matrix);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        root.add(mesh);
    }
    return root;
}
