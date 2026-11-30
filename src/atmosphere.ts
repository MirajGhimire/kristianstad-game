import * as T from 'three';
export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export const foliage = { Spring: 0x80a451, Summer: 0x527b3e, Autumn: 0xad692d, Winter: 0x73796a };
export class Atmosphere {
    hour = 12;
    day = 0;
    get season(): Season {
        return (['Summer', 'Autumn', 'Winter', 'Spring'] as const)[Math.floor(this.day / 3) % 4];
    }
    wetness = 0;
    private seconds = 0;
    private readonly drops: T.Points;
    private readonly coords = new Float32Array(720 * 3);
    private amount = 0;
    constructor(scene: T.Scene) {
        for (let i = 0; i < this.coords.length; i++)
            this.coords[i] = Math.random() * 40 - 20;
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(this.coords, 3).setUsage(T.DynamicDrawUsage));
        this.drops = new T.Points(geo, new T.PointsMaterial({ color: 0xdde9ee, size: .06, transparent: true, opacity: .7, depthWrite: false }));
        this.drops.frustumCulled = false;
        scene.add(this.drops);
    }
    update(dt: number, x: number, z: number, weather: string, season: Season) {
        this.hour += dt / 25;
        if (this.hour >= 24) {
            this.day++;
            this.hour -= 24;
        }
        this.seconds += dt;
        const snow = season === 'Winter';
        const target = weather === 'Clear' ? 0 : weather === 'Precipitation' ? 1 :
            T.MathUtils.smoothstep(Math.sin(this.seconds / 90 - .9) + .3 * Math.sin(this.seconds / 31), -.15, .72);
        this.amount = T.MathUtils.damp(this.amount, target, .9, dt);
        this.wetness = T.MathUtils.damp(this.wetness, this.amount, this.amount > this.wetness ? .24 : .035, dt);
        this.drops.visible = this.amount > .01;
        if (!this.drops.visible)
            return;
        const material = this.drops.material as T.PointsMaterial;
        material.size = snow ? .13 : .055;
        this.drops.position.set(x, 8, z);
        const count = Math.round(720 * this.amount);
        this.drops.geometry.setDrawRange(0, count);
        for (let i = 0; i < count * 3; i += 3) {
            this.coords[i + 1] -= dt * (snow ? 1.3 : 16);
            this.coords[i] += dt * (snow ? Math.sin(this.seconds + i) * .6 : .85);
            if (this.coords[i + 1] < -8.2)
                this.coords[i + 1] += 28;
            if (this.coords[i] > 20)
                this.coords[i] -= 40;
        }
        this.drops.geometry.attributes.position.needsUpdate = true;
    }
}
