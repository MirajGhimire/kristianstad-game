import * as T from 'three';
import { World, P, dist, contains } from './types';
export class Pedestrians {
    private exits = new Map<string, P[]>();
    people: {
        root: T.Group;
        limbs: T.Group[];
        a: P;
        b: P;
        t: number;
        phase: number;
        speed: number;
    }[] = [];
    constructor(world: World, scene: T.Scene) {
        const routes: {
            a: P;
            b: P;
        }[] = [];
        for (const r of world.roads)
            for (let i = 1; i < r.points.length; i++) {
                const a = r.points[i - 1], b = r.points[i], l = dist(a, b);
                if (l < 1 || r.tunnel === 'yes' || r.bridge === 'yes' || /^(motorway|trunk)/.test(r.highway))
                    continue;
                const o = r.driveable ? r.width / 2 + .9 : 0;
                const p: P = [a[0] - (b[1] - a[1]) / l * o, a[1] + (b[0] - a[0]) / l * o], q: P = [b[0] - (b[1] - a[1]) / l * o, b[1] + (b[0] - a[0]) / l * o];
                if (!world.buildings.some(v => contains(p, v) || contains(q, v))) {
                    routes.push({ a: p, b: q });
                    for (const [start, end] of [[p, q], [q, p]]) {
                        const key = start.map(v => Math.round(v * 2)).join();
                        const exits = this.exits.get(key) || [];
                        exits.push(end);
                        this.exits.set(key, exits);
                    }
                }
            }
        for (let i = 0; i < Math.min(36, routes.length); i++) {
            const { a, b } = routes[(i * 19) % routes.length], root = new T.Group();
            const coat = [0x414c58, 0x89705a, 0x666d4e, 0x474044][i % 4], skin = [0xd0a17e, 0x986d52, 0xe0b597][i % 3];
            const part = (parent: T.Group, geo: T.BufferGeometry, col: number, x: number, y: number, z: number) => {
                const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: .9 }));
                m.position.set(x, y, z);
                m.castShadow = true;
                parent.add(m);
            };
            part(root, new T.CapsuleGeometry(.22, .37, 4, 8), coat, 0, 1.22, 0);
            part(root, new T.SphereGeometry(.13, 10, 8), skin, 0, 1.69, 0);
            part(root, new T.SphereGeometry(.135, 8, 6), 0x554539, 0, 1.75, -.025);
            const limbs: T.Group[] = [];
            for (const side of [-1, 1]) {
                const arm = new T.Group(), leg = new T.Group();
                arm.position.set(side * .24, 1.4, 0);
                leg.position.set(side * .11, .91, 0);
                part(arm, new T.CapsuleGeometry(.075, .35, 3, 6), coat, 0, -.23, 0);
                part(arm, new T.SphereGeometry(.065, 8, 6), skin, 0, -.48, 0);
                part(leg, new T.CapsuleGeometry(.09, .55, 3, 6), 0x333d47, 0, -.33, 0);
                part(leg, new T.BoxGeometry(.15, .12, .26), 0x302d28, 0, -.76, .045);
                root.add(arm, leg);
                limbs.push(arm, leg);
            }
            scene.add(root);
            this.people.push({ root, limbs, a, b, t: (i * .137) % 1, phase: i, speed: 1.05 + i % 4 * .13 });
        }
    }
    update(dt: number, x: number, z: number, range = 160) {
        for (const p of this.people) {
            const near = Math.hypot(p.root.position.x - x, p.root.position.z - z) < 6;
            const speed = near ? 0 : p.speed;
            p.t += dt * speed / dist(p.a, p.b);
            if (p.t >= 1) {
                const options = (this.exits.get(p.b.map(v => Math.round(v * 2)).join()) || []).filter(next => dist(next, p.a) > .5);
                const next = options[Math.floor(p.phase) % Math.max(1, options.length)] || p.a;
                p.a = p.b;
                p.b = next;
                p.t = 0;
            }
            p.root.position.set(T.MathUtils.lerp(p.a[0], p.b[0], p.t), .18, T.MathUtils.lerp(p.a[1], p.b[1], p.t));
            p.root.visible = Math.hypot(p.root.position.x - x, p.root.position.z - z) < range;
            if (!p.root.visible)
                continue;
            const yaw = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]);
            p.root.rotation.y += Math.atan2(Math.sin(yaw - p.root.rotation.y), Math.cos(yaw - p.root.rotation.y)) * Math.min(1, dt * 5);
            p.phase += dt * speed * 6;
            const swing = near ? 0 : Math.sin(p.phase) * .45;
            p.limbs.forEach((v, i) => v.rotation.x = T.MathUtils.lerp(v.rotation.x, swing * (i === 0 || i === 3 ? 1 : -1), Math.min(1, dt * 12)));
        }
    }
}
