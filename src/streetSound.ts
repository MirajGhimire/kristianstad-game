import type { P } from './types';
interface Voice {
    pan: PannerNode;
    pitch: OscillatorNode;
    gain: GainNode;
}
export class StreetSound {
    private voices: Voice[] = [];
    constructor(private ctx: AudioContext, output: AudioNode) {
        for (let i = 0; i < 4; i++) {
            const pitch = ctx.createOscillator(), gain = ctx.createGain(), pan = ctx.createPanner(), filter = ctx.createBiquadFilter();
            pitch.type = 'triangle';
            filter.type = 'lowpass';
            filter.frequency.value = 260;
            pan.panningModel = 'HRTF';
            pan.distanceModel = 'inverse';
            pan.refDistance = 2;
            pan.maxDistance = 85;
            gain.gain.value = 0;
            pitch.connect(filter).connect(gain).connect(pan).connect(output);
            pitch.start();
            this.voices.push({ pitch, gain, pan });
        }
    }
    update(p: P, yaw: number, agents: {
        mesh: {
            position: {
                x: number;
                z: number;
            };
        };
        speed: number;
        cycle?: unknown;
    }[]) {
        const t = this.ctx.currentTime, l = this.ctx.listener;
        l.setPosition(p[0], 1.65, p[1]);
        l.setOrientation(Math.sin(yaw), 0, Math.cos(yaw), 0, 1, 0);
        const nearby = agents.filter(a => !a.cycle).map(a => ({ a, d: Math.hypot(a.mesh.position.x - p[0], a.mesh.position.z - p[1]) })).filter(o => o.d < 85).sort((a, b) => a.d - b.d);
        this.voices.forEach((v, i) => {
            const item = nearby[i];
            v.gain.gain.setTargetAtTime(item ? .055 + item.a.speed * .003 : 0, t, .08);
            if (!item)
                return;
            const { position } = item.a.mesh;
            v.pan.setPosition(position.x, .7, position.z);
            v.pitch.frequency.setTargetAtTime(38 + item.a.speed * 4, t, .1);
        });
    }
    silence() {
        for (const v of this.voices)
            v.gain.gain.setTargetAtTime(0, this.ctx.currentTime, .05);
    }
}
