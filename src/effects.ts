import * as T from 'three';
import type { State } from './carPhysics';
/** Bounded pools: no meshes or textures are allocated during driving. */
export class DrivingEffects {
    private dummy = new T.Object3D();
    private marks: T.InstancedMesh;
    private dust: T.InstancedMesh;
    private cursor = 0;
    private particle = 0;
    private distance = 0;
    private clock = 0;
    private particles = Array.from({ length: 64 }, () => ({ p: new T.Vector3(), v: new T.Vector3(), life: 0, max: 1 }));
    constructor(scene: T.Scene) {
        this.marks = new T.InstancedMesh(new T.PlaneGeometry(.18, .75), new T.MeshBasicMaterial({ color: 0x303033, transparent: true, opacity: .58, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 800);
        this.dust = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 1), new T.MeshBasicMaterial({ color: 0xc2c0b9, transparent: true, opacity: .13, depthWrite: false }), 64);
        this.marks.frustumCulled = this.dust.frustumCulled = false;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        for (let i = 0; i < 800; i++)
            this.marks.setMatrixAt(i, this.dummy.matrix);
        for (let i = 0; i < 64; i++)
            this.dust.setMatrixAt(i, this.dummy.matrix);
        scene.add(this.marks, this.dust);
    }
    update(dt: number, s: State | undefined, braking: boolean, y: number) {
        if (s) {
            const speed = Math.hypot(s.vx, s.vz), slip = Math.abs(s.vx * Math.cos(s.yaw) - s.vz * Math.sin(s.yaw));
            this.distance += speed * dt;
            this.clock += dt;
            if (speed > 5 && (slip > 2.3 || braking) && this.distance > .5) {
                this.distance = 0;
                for (const side of [-.77, .77]) {
                    this.dummy.position.set(s.x + Math.cos(s.yaw) * side - Math.sin(s.yaw) * 1.4, y + .023, s.z - Math.sin(s.yaw) * side - Math.cos(s.yaw) * 1.4);
                    this.dummy.rotation.set(-Math.PI / 2, 0, -s.yaw);
                    this.dummy.scale.setScalar(1);
                    this.dummy.updateMatrix();
                    this.marks.setMatrixAt(this.cursor++ % 800, this.dummy.matrix);
                }
                this.marks.instanceMatrix.needsUpdate = true;
                if (this.clock > .08) {
                    this.clock = 0;
                    const p = this.particles[this.particle++ % 64];
                    p.p.set(s.x - Math.sin(s.yaw) * 1.4, y + .32, s.z - Math.cos(s.yaw) * 1.4);
                    p.v.set((Math.random() - .5) * .8 - s.vx * .12, .7, (Math.random() - .5) * .8 - s.vz * .12);
                    p.life = p.max = .8 + Math.random() * .5;
                }
            }
            else if (speed > 1 && this.clock > .22) {
                this.clock = 0;
                const p = this.particles[this.particle++ % 64];
                p.p.set(s.x - Math.sin(s.yaw) * 2.25, y + .35, s.z - Math.cos(s.yaw) * 2.25);
                p.v.set(-Math.sin(s.yaw) * .6, .35, -Math.cos(s.yaw) * .6);
                p.life = p.max = .45;
            }
        }
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.life = Math.max(0, p.life - dt);
            p.p.addScaledVector(p.v, dt);
            this.dummy.position.copy(p.p);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(p.life > 0 ? (1 - p.life / p.max) * 1.8 + .25 : 0);
            this.dummy.updateMatrix();
            this.dust.setMatrixAt(i, this.dummy.matrix);
        }
        this.dust.instanceMatrix.needsUpdate = true;
    }
}
