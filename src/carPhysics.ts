import { kernel } from './physicsBridge';
import { World, P, Poly, contains, nearest, dist } from './types';
export const cars = [{ name: 'Volvo 240 Estate', color: 0xc6a06a, acc: 3.8, max: 25, grip: 8, turn: 1.55, armor: 150 }, { name: 'Saab 900 Turbo', color: 0xd9e1eb, acc: 4.5, max: 27, grip: 9, turn: 1.7, armor: 100 }, { name: 'Touring Coupe', color: 0xffffff, acc: 5.2, max: 32, grip: 9, turn: 1.8, armor: 110 }];
export type CarSpec = typeof cars[number];
export type State = {
    x: number;
    z: number;
    yaw: number;
    vx: number;
    vz: number;
    hp: number;
    impact: number;
    wet: boolean;
    steering?: number;
};
export class Grid {
    cells = new Map<string, Poly[]>();
    constructor(polys: Poly[]) {
        for (const p of polys) {
            const xs = p.outer.map(q => q[0]), zs = p.outer.map(q => q[1]);
            for (let x = Math.floor(Math.min(...xs) / 32); x <= Math.floor(Math.max(...xs) / 32); x++)
                for (let z = Math.floor(Math.min(...zs) / 32); z <= Math.floor(Math.max(...zs) / 32); z++) {
                    const k = x + ',' + z;
                    if (!this.cells.has(k))
                        this.cells.set(k, []);
                    this.cells.get(k)!.push(p);
                }
        }
    }
    near(x: number, z: number) {
        const a = new Set<Poly>();
        for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++)
                for (const p of this.cells.get((Math.floor(x / 32) + i) + ',' + (Math.floor(z / 32) + j)) || [])
                    a.add(p);
        return a;
    }
}
export class Physics {
    walls: Grid;
    water: Grid;
    constructor(public world: World) {
        this.walls = new Grid(world.buildings);
        this.water = new Grid(world.water);
    }
    safe(p: P, radius = 2) {
        return ![...this.walls.near(...p)].some(b => contains(p, b) || [b.outer, ...b.holes].some(r => r.some((a, i) => dist(p, nearest(p, a, r[(i + 1) % r.length])) < radius))) && !this.wet(p);
    }
    wet(p: P) {
        return [...this.water.near(...p)].some(b => contains(p, b)) && !this.world.roads.some(r => r.bridge !== 'no' && r.bridge !== '' && r.points.some((a, i) => i > 0 && dist(p, nearest(p, a, r.points[i - 1])) < r.width / 2));
    }
    step(s: State, c: CarSpec, gas: number, steer: number, brake: boolean, dt: number, radius = 1.6, traction = 1) {
        s.impact = 0;
        let f = s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw);
        const bike = radius < 1;
        const requested = Math.max(-1, Math.min(1, steer));
        s.steering = (s.steering || 0) + (requested - (s.steering || 0)) * (1 - Math.exp(-dt * (requested ? 8 : 11)));
        const wheelbase = bike ? 1.52 : 2.7;
        const maxAngle = (bike ? .55 : .58) / (1 + Math.abs(f) * (bike ? .06 : .085));
        const yawRate = f * Math.tan(s.steering * maxAngle) / wheelbase;
        s.yaw -= Math.max(-c.turn, Math.min(c.turn, yawRate)) * (brake && !bike ? 1.18 : 1) * dt;
        const x = Math.sin(s.yaw), z = Math.cos(s.yaw);
        f = s.vx * x + s.vz * z;
        let side = s.vx * z - s.vz * x;
        f = kernel.longitudinal(f, gas, c.acc, c.max, Number(brake), brake ? dt * traction : dt);
        side = kernel.lateral(side, c.grip * traction, Number(brake), dt);
        s.vx = x * f + z * side;
        s.vz = z * f - x * side;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        for (let pass = 0; pass < 3; pass++)
            for (const offset of (bike ? [0] : [-1.05, 0, 1.05]))
                for (const b of this.walls.near(s.x, s.z)) {
                    const p: P = [s.x + x * offset, s.z + z * offset];
                    const inside = contains(p, b);
                    let best = Infinity, q: P = p;
                    for (const r of [b.outer, ...b.holes])
                        for (let i = 0; i < r.length; i++) {
                            const n = nearest(p, r[i], r[(i + 1) % r.length]), d = dist(p, n);
                            if (d < best) {
                                best = d;
                                q = n;
                            }
                        }
                    if (inside || best < radius) {
                        let nx = (p[0] - q[0]) / (best || 1), nz = (p[1] - q[1]) / (best || 1);
                        if (inside) {
                            nx = -nx;
                            nz = -nz;
                        }
                        if (best < .00001) {
                            nx = 1;
                            nz = 0;
                        }
                        s.x += q[0] + nx * (radius + .01) - p[0];
                        s.z += q[1] + nz * (radius + .01) - p[1];
                        const dot = kernel.contact(s.vx, s.vz, nx, nz);
                        if (dot < 0) {
                            s.impact = Math.max(s.impact, -dot);
                            s.vx -= dot * nx;
                            s.vz -= dot * nz;
                            s.hp -= Math.max(0, -dot - 3) * .65;
                        }
                    }
                }
        const len = Math.hypot(s.x, s.z);
        if (len > this.world.radius - 2) {
            s.x *= (this.world.radius - 2) / len;
            s.z *= (this.world.radius - 2) / len;
            s.vx *= .3;
            s.vz *= .3;
        }
        s.wet = this.wet([s.x, s.z]);
    }
}
