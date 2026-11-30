import { dist, type P, type World } from './types';
export type TravelMode = 'walk' | 'bike' | 'car';
export interface Lane {
    a: P;
    b: P;
    width: number;
    layer: string;
    from: string;
    to: string;
}
const key = (p: P) => p.join(',');
export class StreetNetwork {
    readonly edges: Lane[] = [];
    readonly outgoing = new Map<string, Lane[]>();
    constructor(world: World, mode: TravelMode) {
        const add = (a: P, b: P, width: number, layer: string, from: string, to: string) => {
            const edge = { a, b, width, layer, from, to };
            this.edges.push(edge);
            const id = from;
            if (!this.outgoing.has(id))
                this.outgoing.set(id, []);
            this.outgoing.get(id)!.push(edge);
        };
        for (const road of world.roads) {
            if (road.tunnel !== 'no' || road.highway === 'construction')
                continue;
            if (mode === 'car' && !road.driveable)
                continue;
            if (mode !== 'car' && /^(motorway|trunk)(_link)?$/.test(road.highway))
                continue;
            if (mode === 'walk' && road.foot === 'no')
                continue;
            if (mode === 'bike' && (road.highway === 'steps' || road.bicycle === 'no' || (['footway', 'pedestrian'].includes(road.highway) && !['yes', 'designated', 'permissive'].includes(road.bicycle || ''))))
                continue;
            const dir = mode === 'walk' ? 'no' : road.oneway;
            for (let i = 1; i < road.points.length; i++) {
                const a = road.points[i - 1], b = road.points[i];
                if (dist(a, b) < .05)
                    continue;
                const id = (i: number) => road.nodes ? 'node:' + road.nodes[i] : key(road.points[i]) + ':' + road.layer;
                if (dir !== '-1')
                    add(a, b, road.width, road.layer, id(i - 1), id(i));
                if (!['yes', '1', 'true'].includes(dir))
                    add(b, a, road.width, road.layer, id(i), id(i - 1));
            }
        }
    }
    next(edge: Lane) {
        return this.outgoing.get(edge.to) ?? [];
    }
    route(from: P, to: P): P[] {
        if (!this.edges.length)
            return [];
        // Snap both endpoints to graph vertices, including one-way dead ends.
        const snap = (p: P) => {
            let best = { p: this.edges[0].a, id: this.edges[0].from }, distance = Infinity;
            for (const edge of this.edges)
                for (const v of [{ p: edge.a, id: edge.from }, { p: edge.b, id: edge.to }]) {
                    const d = dist(p, v.p);
                    if (d < distance) {
                        best = v;
                        distance = d;
                    }
                }
            return best;
        };
        const start = snap(from), goal = snap(to), end = goal.id;
        const parents = new Map<string, {
            p: P;
            id: string;
        }>(), costs = new Map([[start.id, 0]]);
        const open = [{ ...start, score: dist(start.p, goal.p) }];
        while (open.length) {
            open.sort((a, b) => b.score - a.score);
            const { p, id } = open.pop()!;
            if (id === end) {
                const path = [p];
                let cursor = id;
                while (parents.has(cursor)) {
                    const parent = parents.get(cursor)!;
                    path.unshift(parent.p);
                    cursor = parent.id;
                }
                return path;
            }
            for (const edge of this.outgoing.get(id) ?? []) {
                const n = edge.to, cost = costs.get(id)! + dist(p, edge.b);
                if (cost >= (costs.get(n) ?? Infinity))
                    continue;
                costs.set(n, cost);
                parents.set(n, { p, id });
                open.push({ p: edge.b, id: n, score: cost + dist(edge.b, goal.p) });
            }
        }
        return [];
    }
}
