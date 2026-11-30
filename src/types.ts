export type P = [
    number,
    number
];
export interface Poly {
    id: string;
    name: string;
    outer: P[];
    holes: P[][];
    height?: number;
}
export interface Road {
    id: string;
    name: string;
    highway: string;
    width: number;
    points: P[];
    bridge: string;
    tunnel: string;
    driveable: boolean;
    oneway: string;
    layer: string;
    nodes?: number[];
    foot?: string;
    bicycle?: string;
}
export interface World {
    city: string;
    source: string;
    attribution: string;
    radius: number;
    roads: Road[];
    buildings: Poly[];
    parks: Poly[];
    water: Poly[];
    landmarks: {
        name: string;
        position: P;
    }[];
}
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function nearest(p: P, a: P, b: P): P {
    const x = b[0] - a[0], z = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1)));
    return [a[0] + t * x, a[1] + t * z];
}
export function ring(p: P, r: P[]) {
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j];
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])
            inside = !inside;
    }
    return inside;
}
export const contains = (p: P, b: Poly) => ring(p, b.outer) && !b.holes.some(h => ring(p, h));
