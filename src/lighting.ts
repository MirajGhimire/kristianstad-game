import * as T from 'three';
import { water } from './shaders';
const presets = [{ name: 'Day', sky: 0xaacde8, ground: 0x9b9b84, sun: 0xfff3d9, power: 3, fill: 1.6, pos: [-80, 130, 60], night: 0 }, { name: 'Golden Hour', sky: 0xe9b58e, ground: 0x88796b, sun: 0xffb36b, power: 2.4, fill: 1.0, pos: [-130, 27, 65], night: .45 }, { name: 'Night', sky: 0x172a43, ground: 0x343b45, sun: 0xa8c6fa, power: .32, fill: .48, pos: [-60, 90, 90], night: 1 }];
function skyMaterial(sky: T.Color) {
    return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sky: { value: sky.clone() }, sunDir: { value: new T.Vector3(-.4, .8, .4) }, sunTint: { value: new T.Color(0xffe6c6) }, night: { value: 0 } }, vertexShader: `varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform vec3 sky,sunDir,sunTint;uniform float night;varying vec3 direction;void main(){vec3 d=normalize(direction);float h=smoothstep(-.12,.8,d.y);vec3 horizon=mix(sky*.92+vec3(.11,.10,.08),sky*.70,night);vec3 zenith=sky*mix(vec3(.48,.68,.96),vec3(.40,.58,.85),night);vec3 col=mix(horizon,zenith,h);vec2 q=d.xz/max(.13,d.y+.2);float cloud=sin(q.x*4.+sin(q.y*3.))+sin(q.y*6.-q.x*2.)*.55+sin(q.x*11.+q.y*8.)*.23;float veil=smoothstep(.55,1.55,cloud)*smoothstep(.04,.25,d.y)*(1.-smoothstep(.65,1.,d.y));col=mix(col,vec3(.78,.82,.86),veil*.23*(1.-night));float glow=pow(max(0.,dot(d,normalize(sunDir))),32.);float disc=smoothstep(.9991,.9997,dot(d,normalize(sunDir)));col+=sunTint*(glow*.23+disc*1.1)*(1.-night*.75);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
export class Lighting {
    private skyTarget = new T.Color();
    private sunTarget = new T.Color();
    private groundTarget = new T.Color();
    private offsetTarget = new T.Vector3();
    private shadowResolution = 2048;
    private shadowExtent = 65;
    private shadowRight = new T.Vector3();
    private shadowUp = new T.Vector3();
    private shadowDirection = new T.Vector3();
    index = 0;
    night = 0;
    sun = new T.DirectionalLight();
    hemi = new T.HemisphereLight();
    pmrem: T.PMREMGenerator;
    env?: T.WebGLRenderTarget;
    elapsed = 0;
    dome: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
    offset = new T.Vector3(-80, 130, 60);
    sky = new T.Color(presets[0].sky);
    constructor(public scene: T.Scene, renderer: T.WebGLRenderer) {
        this.pmrem = new T.PMREMGenerator(renderer);
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(2048, 2048);
        Object.assign(this.sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 350 });
        this.sun.shadow.bias = -.00012;
        this.sun.shadow.normalBias = .055;
        this.sun.shadow.radius = 2;
        scene.add(this.sun, this.sun.target, this.hemi);
        scene.background = this.sky;
        this.dome = new T.Mesh(new T.SphereGeometry(1300, 40, 20), skyMaterial(this.sky));
        this.dome.frustumCulled = false;
        this.dome.renderOrder = -10;
        scene.add(this.dome);
        scene.fog = new T.FogExp2(this.sky, .0019);
        this.update(10, 0, 0);
        this.refresh();
    }
    setShadowQuality(resolution: number) {
        this.shadowResolution = resolution || 1024;
        this.shadowExtent = resolution >= 2048 ? 65 : 46;
        const c = this.sun.shadow.camera;
        Object.assign(c, { left: -this.shadowExtent, right: this.shadowExtent, top: this.shadowExtent, bottom: -this.shadowExtent, near: 1, far: 350 });
        c.updateProjectionMatrix();
    }
    get name() {
        return presets[this.index].name;
    }
    cycle() {
        this.index = (this.index + 1) % 3;
        this.elapsed = 1;
    }
    refresh() {
        const s = new T.Scene();
        s.background = this.sky.clone();
        const dome = new T.Mesh(new T.SphereGeometry(40, 24, 12), skyMaterial(this.sky));
        dome.material.uniforms.sunDir.value.copy(this.offset).normalize();
        dome.material.uniforms.sunTint.value.copy(this.sun.color);
        dome.material.uniforms.night.value = this.night;
        s.add(dome);
        const old = this.env;
        this.env = this.pmrem.fromScene(s, .12);
        this.scene.environment = this.env.texture;
        old?.dispose();
        dome.geometry.dispose();
        dome.material.dispose();
    }
    update(dt: number, x: number, z: number, wetness = 0, hour = 12, season = "Summer") {
        const p = presets[this.index], a = 1 - Math.exp(-dt * 1.5);
        this.sky.lerp(this.skyTarget.setHex(p.sky), a);
        (this.scene.fog as T.FogExp2).color.copy(this.sky);
        (this.scene.fog as T.FogExp2).density = .0019 + wetness * .004;
        this.sun.color.lerp(this.sunTarget.setHex(p.sun), a);
        this.hemi.color.lerp(this.sky, a);
        this.hemi.groundColor.lerp(this.groundTarget.setHex(p.ground), a);
        this.sun.intensity = T.MathUtils.lerp(this.sun.intensity, p.power * (1 - wetness * .6), a);
        this.hemi.intensity = T.MathUtils.lerp(this.hemi.intensity, p.fill, a);
        this.night = T.MathUtils.lerp(this.night, p.night, a);
        const latitude = 56.03 * Math.PI / 180, declination = (season === 'Winter' ? -23.4 : season === 'Summer' ? 23.4 : 0) * Math.PI / 180, angle = (hour - 12) * Math.PI / 12;
        const elevation = Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(angle);
        this.offsetTarget.set(-Math.sin(angle) * Math.cos(declination), Math.max(.1, Math.abs(elevation)), Math.sin(latitude) * Math.cos(declination) * Math.cos(angle) - Math.cos(latitude) * Math.sin(declination)).normalize().multiplyScalar(155);
        this.offset.lerp(this.offsetTarget, a);
        this.shadowDirection.copy(this.offset).normalize();
        this.shadowRight.set(0, 1, 0).cross(this.shadowDirection).normalize();
        this.shadowUp.copy(this.shadowDirection).cross(this.shadowRight).normalize();
        const target = this.sun.target.position.set(x, 0, z), texel = 2 * this.shadowExtent / this.shadowResolution;
        const u = target.dot(this.shadowRight), v = target.dot(this.shadowUp);
        target.addScaledVector(this.shadowRight, Math.round(u / texel) * texel - u).addScaledVector(this.shadowUp, Math.round(v / texel) * texel - v);
        this.sun.position.copy(target).add(this.offset);
        this.dome.position.set(x, 0, z);
        this.dome.material.uniforms.sky.value.copy(this.sky);
        this.dome.material.uniforms.sunDir.value.copy(this.offset).normalize();
        this.dome.material.uniforms.sunTint.value.copy(this.sun.color);
        this.dome.material.uniforms.night.value = this.night;
        water.uniforms.sky.value.copy(this.sky);
        water.uniforms.light.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * .4);
        if (this.elapsed > 0) {
            this.elapsed += dt;
            if (this.elapsed > 1.8) {
                this.refresh();
                this.elapsed = 0;
            }
        }
    }
    dispose() {
        this.env?.dispose();
        this.pmrem.dispose();
    }
}
