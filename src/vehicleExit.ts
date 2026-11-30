import { P } from './types';
// Search both sides first, then diagonals and rear; reject blocked destinations.
export function exitPosition(p: P, yaw: number, bike: boolean, free: (q: P) => boolean): P | undefined {
    const side = bike ? 1.15 : 2.7;
    for (const [x, z] of [[side, 0], [-side, 0], [side, -1.2], [-side, -1.2], [side, 1.2], [-side, 1.2], [0, bike ? -1.5 : -3.1]]) {
        const q: P = [p[0] + x * Math.cos(yaw) + z * Math.sin(yaw), p[1] - x * Math.sin(yaw) + z * Math.cos(yaw)];
        if (free(q))
            return q;
    }
}
