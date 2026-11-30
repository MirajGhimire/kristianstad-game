export type Quality = 'auto' | 'low' | 'balanced' | 'high';
// Keep geometry and simulation independent of pixel density. The pixel budget also
// protects high-DPI phones and 4K monitors against excessive framebuffer sizes.
export const profiles = [{ ratio: 1, shadow: 0, range: 105, detail: 85, pixels: 900000 }, { ratio: 1.35, shadow: 1024, range: 170, detail: 140, pixels: 1800000 }, { ratio: 2, shadow: 2048, range: 260, detail: 220, pixels: 4200000 }];
export function renderRatio(width: number, height: number, dpr: number, level: number, scale = 1) {
    const p = profiles[level];
    return Math.max(.25, Math.min(dpr, p.ratio, Math.sqrt(p.pixels / Math.max(1, width * height))) * scale);
}
export class AdaptiveQuality {
    level = 1;
    fps = 60;
    scale = 1;
    private seconds = 0;
    private frames = 0;
    private good = 0;
    private bad = 0;
    private ceiling = 2;
    constructor(public mode: Quality = 'auto') { }
    sample(dt: number) {
        if (dt <= 0 || dt > .5)
            return false;
        this.seconds += dt;
        this.frames++;
        if (this.seconds < 2)
            return false;
        this.fps = this.frames / this.seconds;
        this.seconds = 0;
        this.frames = 0;
        if (this.mode !== 'auto')
            return false;
        const old = this.level, oldScale = this.scale;
        if (this.fps < 43) {
            this.good = 0;
            this.bad++;
            if (this.level > 0) {
                this.level--;
                this.ceiling = Math.min(this.ceiling, this.level);
                this.scale = 1;
            }
            else if (this.bad >= 2) {
                this.scale = Math.max(.65, this.scale - .1);
                this.bad = 0;
            }
        }
        else if (this.fps > 57) {
            this.bad = 0;
            if (++this.good >= 5) {
                if (this.scale < 1)
                    this.scale = Math.min(1, this.scale + .05);
                else
                    this.level = Math.min(this.ceiling, this.level + 1);
                this.good = 0;
            }
        }
        else {
            this.good = 0;
            this.bad = 0;
        }
        return old !== this.level || oldScale !== this.scale;
    }
    set(mode: Quality) {
        this.mode = mode;
        this.ceiling = 2;
        this.level = mode === 'low' ? 0 : mode === 'high' ? 2 : 1;
        this.scale = 1;
        this.good = 0;
        this.bad = 0;
        this.seconds = 0;
        this.frames = 0;
    }
    get profile() {
        return profiles[this.level];
    }
}
