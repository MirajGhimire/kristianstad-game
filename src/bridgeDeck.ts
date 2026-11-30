import { contains, dist, type P, type World, type Road } from './types';
// Height is measured above the existing road surface. Each bridge tapers
// back to its adjoining street so tyres and road markings share a deck.
export function deckProfile(road: Road, world: World) {
    if (road.bridge === 'no' || road.bridge === '')
        return undefined;
    const lengths = [0];
    for (let i = 1; i < road.points.length; i++)
        lengths.push(lengths[i - 1] + dist(road.points[i], road.points[i - 1]));
    let start = 0, end = lengths[lengths.length - 1];
    if (world.source === 'procedural fallback') {
        start = Infinity;
        end = -Infinity;
        for (let i = 1; i < road.points.length; i++) {
            const a = road.points[i - 1], b = road.points[i], d = lengths[i] - lengths[i - 1], samples = Math.max(1, Math.ceil(d / 6));
            for (let j = 0; j <= samples; j++) {
                const t = j / samples, p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                if (world.water.some(v => contains(p, v))) {
                    start = Math.min(start, lengths[i - 1] + d * t - 15);
                    end = Math.max(end, lengths[i - 1] + d * t + 15);
                }
            }
        }
    }
    if (!(end > start))
        return undefined;
    const at = (d: number) => Math.max(0, Math.min((d - start) * .055, (end - d) * .055, 1.6));
    return { lengths, at };
}
