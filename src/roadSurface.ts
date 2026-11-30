import { deckProfile } from './bridgeDeck';
import { dist, nearest } from './types';
import type { P, World } from './types';
let surfaceGrid = new Map<string, {
    a: P;
    b: P;
    width: number;
    name: string;
    deck?: ReturnType<typeof deckProfile>;
    offset: number;
    driveable: boolean;
}[]>();
export function indexSurface(world: World) {
    surfaceGrid.clear();
    for (const r of world.roads) {
        if (r.tunnel === 'yes')
            continue;
        const deck = deckProfile(r, world);
        for (let i = 1; i < r.points.length; i++) {
            const a = r.points[i - 1], b = r.points[i], pad = r.width / 2 + 1.5;
            const edge = { a, b, width: r.width, driveable: r.driveable, name: r.name || r.highway, deck, offset: deck?.lengths[i - 1] ?? 0 };
            for (let x = Math.floor((Math.min(a[0], b[0]) - pad) / 32); x <= Math.floor((Math.max(a[0], b[0]) + pad) / 32); x++)
                for (let z = Math.floor((Math.min(a[1], b[1]) - pad) / 32); z <= Math.floor((Math.max(a[1], b[1]) + pad) / 32); z++) {
                    const k = x + ',' + z;
                    let v = surfaceGrid.get(k);
                    if (!v)
                        surfaceGrid.set(k, v = []);
                    v.push(edge);
                }
        }
    }
}
export function surface(p: P) {
    let height = .025, roadHeight = 0;
    for (const r of surfaceGrid.get(Math.floor(p[0] / 32) + ',' + Math.floor(p[1] / 32)) || []) {
        const d = segmentDistance(p, r.a, r.b);
        if (d < r.width / 2) {
            if (r.driveable) roadHeight=Math.max(roadHeight,.19+(r.deck?.at(r.offset+dist(r.a,nearest(p,r.a,r.b)))??0));
            else height=Math.max(height,.07);
        }
        else if (r.driveable && d < r.width / 2 + 1.5)
            height = Math.max(height, .25 + (r.deck?.at(r.offset+dist(r.a,nearest(p,r.a,r.b)))??0));
    }
    return roadHeight || height;
}
export function segmentDistance(p: P, a: P, b: P) {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}
export function streetName(p: P) {
    let best = 25, name = 'Open ground';
    const x = Math.floor(p[0] / 32), z = Math.floor(p[1] / 32);
    for (let i = x - 1; i <= x + 1; i++)
        for (let j = z - 1; j <= z + 1; j++)
            for (const r of surfaceGrid.get(i + ',' + j) || []) {
                const d = segmentDistance(p, r.a, r.b);
                if (d < best) {
                    name = r.name;
                    best = d;
                }
            }
    return name;
}
