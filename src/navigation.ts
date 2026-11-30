import type { World, P } from './types';
import { dist } from './types';
import { StreetNetwork, type TravelMode } from './streetNetwork';
export class Navigation {
    private readonly map = document.createElement('canvas');
    private readonly networks = new Map<TravelMode, StreetNetwork>();
    private route: P[] = [];
    private anchor: P = [Infinity, Infinity];
    private lastMode?: TravelMode;
    private destination = -1;
    constructor(private world: World, private picker: HTMLSelectElement) {
        picker.replaceChildren(new Option('Free exploration', '-1'), ...world.landmarks.map((l, i) => new Option(l.name, String(i))));
        const canvas = this.map, size = canvas.width = canvas.height = world.radius * 2 + 2;
        const c = canvas.getContext('2d')!;
        c.translate(size / 2, size / 2);
        const path = (p: P[]) => p.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z));
        for (const [areas, color] of [[world.parks, '#83a177'], [world.water, '#648fa4'], [world.buildings, '#8b897f']] as const) {
            c.fillStyle = color;
            for (const area of areas) {
                c.beginPath();
                for (const ring of [area.outer, ...area.holes]) {
                    path(ring);
                    c.closePath();
                }
                c.fill('evenodd');
            }
        }
        for (const road of world.roads) {
            c.beginPath();
            path(road.points);
            c.strokeStyle = road.driveable ? '#e4e0d7' : '#b8bea9';
            c.lineWidth = road.width;
            c.stroke();
        }
    }
    draw(c: CanvasRenderingContext2D, p: P, mode: TravelMode) {
        c.drawImage(this.map, 100 - (this.map.width / 2 + p[0]) * .5, 100 - (this.map.height / 2 + p[1]) * .5, this.map.width * .5, this.map.height * .5);
        const id = Number(this.picker.value), goal = this.world.landmarks[id]?.position;
        if (!goal) {
            this.destination = -1;
            return '';
        }
        if (this.destination !== id || this.lastMode !== mode || dist(p, this.anchor) > 20) {
            let network = this.networks.get(mode);
            if (!network) {
                network = new StreetNetwork(this.world, mode);
                this.networks.set(mode, network);
            }
            this.route = network.route(p, goal);
            this.anchor = p;
            this.lastMode = mode;
            this.destination = id;
        }
        c.save();
        c.translate(100 - p[0] * .5, 100 - p[1] * .5);
        c.scale(.5, .5);
        c.beginPath();
        this.route.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
        c.lineWidth = 5;
        c.strokeStyle = '#146591';
        c.stroke();
        c.fillStyle = '#ffce65';
        c.beginPath();
        c.arc(...goal, 6, 0, Math.PI * 2);
        c.fill();
        c.restore();
        const meters = Math.round(dist(p, goal));
        return meters < 12 ? 'Arrived' : (this.route.length ? '' : 'No connected route · ') + meters + ' m to destination';
    }
}
