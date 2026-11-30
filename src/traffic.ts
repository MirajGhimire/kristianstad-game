import { surface } from './roadSurface';
import { StreetNetwork, type Lane as Edge } from './streetNetwork';
import { Avatar, bicycle } from './avatar';
import { carMesh, animateCar } from './vehicleModel';
import * as T from 'three';
import { World, P, dist, nearest } from './types';
import { Physics, cars } from './carPhysics';
export class Traffic {
    network: StreetNetwork;
    private cycles: StreetNetwork;
    private turns = 31;
    private seconds = 0;
    private junctions = new Map<string, {
        owner: T.Group;
        expires: number;
    }>();
    agents: {
        mesh: T.Group;
        edge: Edge;
        t: number;
        speed: number;
        wait: number;
        rider?: Avatar;
        cycle?: ReturnType<typeof bicycle>;
    }[] = [];
    constructor(public world: World, scene: T.Scene, physics: Physics) {
        this.network = new StreetNetwork(world, 'car');
        this.cycles = new StreetNetwork(world, 'bike');
        for (let i = 0; i < 17; i++) {
            const riding = i >= 14;
            const edges = (riding ? this.cycles : this.network).edges;
            if (!edges.length)
                continue;
            const edge = edges[(i * 29) % edges.length], p = this.point(edge, .35);
            if (!physics.safe(p) || this.agents.some(a => Math.hypot(a.mesh.position.x - p[0], a.mesh.position.z - p[1]) < 10))
                continue;
            const cycle = riding ? bicycle() : undefined, rider = cycle ? new Avatar() : undefined, mesh = cycle?.root ?? carMesh(cars[i % cars.length]);
            if (rider)
                mesh.add(rider.root);
            mesh.position.set(p[0], surface(p), p[1]);
            mesh.rotation.y = Math.atan2(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
            scene.add(mesh);
            this.agents.push({ mesh, edge, t: .35, speed: 0, wait: 0, cycle, rider });
        }
    }
    point(e: Edge, t: number): P {
        const l = dist(e.a, e.b), o = e.width * .23;
        return [T.MathUtils.lerp(e.a[0], e.b[0], t) - (e.b[1] - e.a[1]) / l * o, T.MathUtils.lerp(e.a[1], e.b[1], t) + (e.b[0] - e.a[0]) / l * o];
    }
    update(dt: number, obstacles: P[], night: number) {
        this.seconds += dt;
        for (const [key, j] of this.junctions)
            if (j.expires <= this.seconds)
                this.junctions.delete(key);
        for (const a of this.agents) {
            const e = a.edge, l = dist(e.a, e.b), yaw = Math.atan2(e.b[0] - e.a[0], e.b[1] - e.a[1]);
            const p = this.point(e, a.t), blocked = [...obstacles, ...this.agents.filter(b => b !== a).map(b => [b.mesh.position.x, b.mesh.position.z] as P)].some(q => {
                const x = q[0] - p[0], z = q[1] - p[1], f = x * Math.sin(yaw) + z * Math.cos(yaw), side = x * Math.cos(yaw) - z * Math.sin(yaw);
                return f > -.5 && f < 5 + a.speed * .65 && Math.abs(side) < 2.1;
            });
            a.wait = Math.max(0, a.wait - dt);
            const exits = (a.cycle ? this.cycles : this.network).next(e);
            let yieldAtJunction = false;
            if (exits.length > 2 && (1 - a.t) * l < 6) {
                const slot = this.junctions.get(e.to);
                if (slot && slot.owner !== a.mesh)
                    yieldAtJunction = true;
                else if (!blocked)
                    this.junctions.set(e.to, { owner: a.mesh, expires: this.seconds + 1.8 });
            }
            const target = blocked || yieldAtJunction || a.wait > 0 ? 0 : Math.min(a.cycle ? 4.8 : 10, Math.max(2, (1 - a.t) * l * 1.5));
            a.speed = T.MathUtils.lerp(a.speed, target, 1 - Math.exp(-dt * (target < a.speed ? 5 : 1.2)));
            a.t += a.speed * dt / l;
            if (a.t >= 1) {
                const opts = exits.filter(q => dist(q.b, e.a) > .05);
                this.turns = (Math.imul(this.turns, 1664525) + 1013904223) >>> 0;
                const next = opts[this.turns % opts.length] || exits[0];
                if (next) {
                    a.edge = next;
                    a.t = 0;
                    a.wait = .6;
                }
                else {
                    a.t = 1;
                    a.speed = 0;
                }
            }
            const q = this.point(a.edge, a.t);
            a.mesh.position.set(q[0], surface(q), q[1]);
            const angle = Math.atan2(a.edge.b[0] - a.edge.a[0], a.edge.b[1] - a.edge.a[1]);
            a.mesh.rotation.y += Math.atan2(Math.sin(angle - a.mesh.rotation.y), Math.cos(angle - a.mesh.rotation.y)) * Math.min(1, dt * 6);
            if (a.cycle && a.rider) {
                const spin = a.speed * dt / .345;
                for (const w of a.cycle.wheels)
                    w.rotation.x += spin;
                a.cycle.crank.rotation.x += spin * .55;
                a.rider.update(dt, a.speed, true, 0, a.cycle.crank.rotation.x);
            }
            else
                animateCar(a.mesh, a.speed, 0, 0, blocked, night, dt);
        }
    }
}
