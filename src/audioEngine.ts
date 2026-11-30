import {nearest,dist,type P,type Poly} from './types';
import { StreetSound } from './streetSound';
const defaults = { master: .65, ambience: .32, vehicle: .55, steps: .45, music: .32 };
type Channel = keyof typeof defaults;
export class AudioEngine {
    private waterPan?: PannerNode;
    private shoreline?: GainNode;
    private birdPan?: PannerNode;
    private birdsNearby=false;
    landscape(p:P,water:Poly[],parks:Poly[]){
        const closest=(areas:Poly[])=>{
            let distance=90,point:P|undefined;
            for(const area of areas) for(let i=0;i<area.outer.length;i++){
                const q=nearest(p,area.outer[i],area.outer[(i+1)%area.outer.length]),d=dist(p,q);
                if(d<distance){distance=d;point=q;}
            }
            return point;
        };
        const bank=closest(water),tree=closest(parks),time=this.ctx?.currentTime??0;
        if(bank)this.waterPan?.setPosition(bank[0],.25,bank[1]);
        this.shoreline?.gain.setTargetAtTime(bank?.length ? .24 : 0,time,.4);
        this.birdsNearby=!!tree;
        if(tree)this.birdPan?.setPosition(tree[0],4,tree[1]);
    }
    street?: StreetSound;
    ctx?: AudioContext;
    engine?: OscillatorNode;
    gain?: GainNode;
    levels = { ...defaults };
    muted = false;
    radio = false;
    next = 0;
    beat = 0;
    private nextStep = 0;
    private nextBird = 0;
    private buses: Partial<Record<Channel, GainNode>> = {};
    private wind?: GainNode;
    private windFilter?: BiquadFilterNode;
    save() {
        this.apply();
    }
    setLevel(k: Channel, v: number) {
        if (Number.isFinite(v)) {
            this.levels[k] = Math.max(0, Math.min(1, v));
            this.save();
        }
    }
    reset() {
        this.levels = { ...defaults };
        this.muted = false;
        this.radio = false;
        this.save();
    }
    private apply() {
        if (!this.ctx)
            return;
        for (const k of Object.keys(defaults) as Channel[])
            this.buses[k]?.gain.setTargetAtTime(k === 'master' && this.muted ? 0 : this.levels[k], this.ctx.currentTime, .045);
    }
    start() {
        if (this.ctx) {
            this.resume();
            return;
        }
        const c = this.ctx = new AudioContext();
        for (const k of Object.keys(defaults) as Channel[])
            this.buses[k] = c.createGain();
        const master = this.buses.master!;
        master.connect(c.destination);
        for (const k of ['ambience', 'vehicle', 'steps', 'music'] as Channel[])
            this.buses[k]!.connect(master);
        this.street = new StreetSound(c, this.buses.vehicle!);
        this.engine = c.createOscillator();
        this.engine.type = 'sawtooth';
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 230;
        this.gain = c.createGain();
        this.gain.gain.value = 0;
        this.engine.connect(filter).connect(this.gain).connect(this.buses.vehicle!);
        this.engine.start();
        const buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = buffer.getChannelData(0);
        let v = 0;
        for (let i = 0; i < d.length; i++) {
            v = (v + Math.random() * .04 - .02) / 1.02;
            d[i] = v * 3;
        }
        const noise = c.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        this.windFilter = c.createBiquadFilter();
        this.windFilter.type = 'lowpass';
        this.windFilter.frequency.value = 700;
        this.wind = c.createGain();
        this.wind.gain.value = 0;
        noise.connect(this.windFilter).connect(this.wind).connect(this.buses.ambience!);
        this.waterPan=c.createPanner();this.waterPan.refDistance=5;
        this.shoreline=c.createGain();this.shoreline.gain.value=0;
        const current=c.createBiquadFilter();current.type='bandpass';current.frequency.value=860;current.Q.value=.55;
        noise.connect(current).connect(this.shoreline).connect(this.waterPan).connect(this.buses.ambience!);
        this.birdPan=c.createPanner();this.birdPan.refDistance=6;this.birdPan.connect(this.buses.ambience!);
        noise.start();
        this.apply();
    }
    pause() {
        this.street?.silence();
        void this.ctx?.suspend().catch(() => { });
    }
    resume() {
        void this.ctx?.resume().catch(() => { });
    }
    tone(f: number, d: number, volume = .04, type: OscillatorType = 'triangle', end = f, channel: Channel = 'music') {
        const c = this.ctx, b = channel==='ambience' ? this.birdPan : this.buses[channel];
        if (!c || !b || c.state !== 'running')
            return;
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(end, t + d);
        g.gain.setValueAtTime(.0001, t);
        g.gain.linearRampToValueAtTime(volume, t + .008);
        g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(b);
        o.onended = () => {
            o.disconnect();
            g.disconnect();
        };
        o.start();
        o.stop(t + d + .01);
    }
    update(speed: number, motor: boolean, brake = false, bike = false, walking = false, wetness=0, night=0) {
        const c = this.ctx;
        if (!c || !this.engine || c.state !== 'running')
            return;
        const t = c.currentTime;
        this.gain?.gain.setTargetAtTime(motor ? .08 + Math.min(.06, speed * .002) : 0, t, .12);
        this.engine.frequency.setTargetAtTime(36 + speed * 3.1, t, .08);
        this.wind?.gain.setTargetAtTime(.07 + wetness*.10 + Math.min(.12, speed * .006), t, .3);
        this.windFilter?.frequency.setTargetAtTime(450 + wetness*1350 + speed * 35, t, .25);
        if (walking && speed > .3 && t >= this.nextStep) {
            this.nextStep = t + Math.max(.23, .66 - speed * .10);
            this.tone(105, .11, .14, 'triangle', 43, 'steps');
        }
        if (bike && speed > .5 && t >= this.nextStep) {
            this.nextStep = t + .14;
            this.tone(780, .045, .018, 'triangle', 350, 'vehicle');
        }
        if (this.birdsNearby && night<.5 && wetness<.7 && t >= this.nextBird) {
            this.nextBird = t + 6 + Math.random() * 9;
            this.tone(1800, .13, .025, 'sine', 2800, 'ambience');
        }
        if (t >= this.next) {
            this.next = t + .27;
            if (this.radio) {
                const notes = [110, 130.81, 164.81, 196, 98, 123.47, 146.83, 196];
                this.tone(notes[this.beat % 8] * 2, .24, .055, 'sine');
                if (this.beat % 4 === 0)
                    this.tone(notes[Math.floor(this.beat / 8) % 8], .85, .055, 'triangle');
            }
            if (brake && speed > 7)
                this.tone(900, .12, .02, 'triangle', 400, 'vehicle');
            this.beat++;
        }
    }
}
