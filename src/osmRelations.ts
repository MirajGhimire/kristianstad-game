import { ring, type P, type Poly } from './types';
export interface Coordinate {
    lat: number;
    lon: number;
}
export interface OsmMember {
    type: string;
    role: string;
    ref: number;
    geometry?: Coordinate[];
}
export interface Feature {
    id: number;
    type?: string;
    nodes?: number[];
    tags?: Record<string, string>;
    geometry?: Coordinate[];
    members?: OsmMember[];
}
export function relationAreas(feature: Feature, project: (p: Coordinate) => P): Poly[] {
    if (!Array.isArray(feature.members) || feature.members.length > 1024)
        return [];
    function rings(role: string): P[][] {
        const parts: P[][] = [];
        for (const m of feature.members!) {
            if (m?.type !== 'way' || (m.role || 'outer') !== role)
                continue;
            if (!Array.isArray(m.geometry) || m.geometry.length < 2 || m.geometry.length > 8192)
                return [];
            const points = m.geometry.map(project);
            if (points.some(p => p.some(v => !Number.isFinite(v) || Math.abs(v) > 2500)))
                return [];
            parts.push(points);
        }
        const result: P[][] = [];
        const same = (a: P, b: P) => a[0] === b[0] && a[1] === b[1];
        while (parts.length) {
            const chain = parts.pop()!;
            while (!same(chain[0], chain[chain.length - 1])) {
                const tail = chain[chain.length - 1];
                const i = parts.findIndex(part => same(part[0], tail) || same(part[part.length - 1], tail));
                if (i < 0)
                    return [];
                const part = parts.splice(i, 1)[0];
                if (!same(part[0], tail))
                    part.reverse();
                if (chain.length + part.length > 8192)
                    return [];
                chain.push(...part.slice(1));
            }
            if (chain.length >= 4)
                result.push(chain.slice(0, -1));
        }
        return result;
    }
    const holes = rings('inner');
    return rings('outer').map((outer, i) => ({ id: 'relation-' + feature.id + '-' + i, name: feature.tags?.name || '', outer, holes: holes.filter(h => ring(h[0], outer)) }));
}
