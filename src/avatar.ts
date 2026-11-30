import * as T from 'three';
const material = (color: number) => new T.MeshStandardMaterial({ color, roughness: .78 });
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const up = v(0, 1, 0);
function add(p: T.Group, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.castShadow = true;
    a.receiveShadow = true;
    p.add(a);
    return a;
}
// A rounded, tapered silhouette for clothing and limbs; no external model assets.
function profile(points: number[][], radial = 24) {
    return new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), radial);
}
function segment(mesh: T.Mesh, a: T.Vector3, b: T.Vector3) {
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    const delta = b.clone().sub(a);
    mesh.scale.y = Math.max(.001, delta.length());
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
}
type Limb = {
    upper: T.Mesh;
    lower: T.Mesh;
    joint: T.Mesh;
    end: T.Mesh;
};
export class Avatar {
    root = new T.Group();
    body = new T.Group();
    phase = 0;
    private gait = 0;
    private arms: Limb[] = [];
    private legs: Limb[] = [];
    constructor() {
        const shirt = material(0xf0f0eb), pants = material(0xb2b5b9), shoe = material(0xe9e9e4), skin = material(0xc58b65), hair = material(0x211c20), trim = material(0xd0d0cb), glasses = new T.MeshStandardMaterial({ color: 0x111823, roughness: .36, metalness: .18 });
        this.root.add(this.body);
        // The shirt has a defined hem, waist, chest and shoulder line rather than a capsule.
        const torso = add(this.body, profile([[0, .01], [.16, .01], [.203, .024], [.207, .065], [.195, .17], [.188, .31], [.218, .42], [.222, .49], [.19, .535], [.125, .56], [.082, .565], [0, .565]]), shirt);
        torso.scale.z = .66;
        const collar = add(this.body, new T.TorusGeometry(.081, .012, 8, 24), trim, 0, .567, 0);
        collar.rotation.x = Math.PI / 2;
        collar.scale.y = .8;
        collar.castShadow = false;
        add(this.body, new T.CylinderGeometry(.065, .077, .14, 20), skin, 0, .61, 0);
        const head = add(this.body, profile([[0, .628], [.052, .635], [.086, .66], [.109, .70], [.121, .755], [.121, .808], [.105, .855], [.065, .883], [0, .89]], 32), skin);
        head.scale.z = .95;
        const cap = add(this.body, new T.SphereGeometry(.125, 24, 16), hair, 0, .842, -.012);
        cap.scale.set(1.05, .68, 1.05);
        // Small overlapping curls share a single draw call and do not cast tiny noisy shadows.
        const curlGeo = new T.SphereGeometry(.037, 10, 8), curls = new T.InstancedMesh(curlGeo, hair, 40), dummy = new T.Object3D();
        for (let i = 0; i < 40; i++) {
            const a = i * 2.39996, y = .04 + .96 * (i + .5) / 40, r = Math.sqrt(1 - y * y);
            dummy.position.set(Math.cos(a) * r * .126, .833 + y * .077, Math.sin(a) * r * .119 - .013);
            dummy.scale.set(1.02, .85, 1.05);
            dummy.rotation.set(a * .7, a, a * .3);
            dummy.updateMatrix();
            curls.setMatrixAt(i, dummy.matrix);
        }
        curls.instanceMatrix.needsUpdate = true;
        curls.computeBoundingSphere();
        this.body.add(curls);
        const nose = add(this.body, new T.SphereGeometry(.025, 16, 12), skin, 0, .743, .115);
        nose.scale.set(.72, 1.25, 1.05);
        nose.castShadow = false;
        const mouth = add(this.body, new T.SphereGeometry(.025, 12, 8), material(0x85513f), 0, .682, .096);
        mouth.scale.set(1, .17, .42);
        mouth.castShadow = false;
        const moustache = add(this.body, new T.SphereGeometry(.025, 12, 8), hair, 0, .697, .103);
        moustache.scale.set(1, .20, .46);
        moustache.castShadow = false;
        const bridge = add(this.body, new T.BoxGeometry(.033, .011, .021), glasses, 0, .775, .121);
        bridge.castShadow = false;
        for (const side of [-1, 1]) {
            const ear = add(this.body, new T.SphereGeometry(.026, 14, 10), skin, side * .116, .746, -.002);
            ear.scale.set(.62, 1.22, .84);
            ear.castShadow = false;
            const lens = add(this.body, new T.SphereGeometry(1, 20, 12), glasses, side * .055, .772, .112);
            lens.scale.set(.051, .032, .014);
            lens.rotation.y = side * .19;
            lens.castShadow = false;
            const temple = add(this.body, new T.BoxGeometry(.012, .012, .105), glasses, side * .107, .776, .061);
            temple.castShadow = false;
            const upperArm = add(this.root, profile([[0, -.55], [.070, -.55], [.078, -.43], [.075, .23], [.066, .47], [0, .55]]), shirt);
            const forearm = add(this.root, profile([[0, -.56], [.039, -.56], [.052, -.30], [.055, .18], [.053, .52], [0, .56]]), skin);
            const elbow = add(this.root, new T.SphereGeometry(.052, 16, 12), skin);
            const hand = add(this.root, new T.SphereGeometry(.043, 16, 12), skin);
            hand.scale.set(.79, 1.25, .84);
            this.arms.push({ upper: upperArm, lower: forearm, joint: elbow, end: hand });
            const shorts = add(this.root, profile([[0, -.55], [.092, -.55], [.096, -.48], [.103, .18], [.104, .40], [.085, .55], [0, .55]]), pants);
            const calf = add(this.root, profile([[0, -.56], [.048, -.56], [.056, -.25], [.072, .09], [.074, .34], [.066, .54], [0, .56]]), skin);
            const knee = add(this.root, new T.SphereGeometry(.067, 16, 12), skin);
            const sneaker = add(this.root, new T.SphereGeometry(1, 24, 14), shoe);
            sneaker.scale.set(.082, .060, .145);
            this.legs.push({ upper: shorts, lower: calf, joint: knee, end: sneaker });
        }
        this.update(0, 0, false);
    }
    update(dt: number, speed: number, riding = false, steering = 0, crank = 0) {
        this.gait = dt === 0 ? 0 : T.MathUtils.lerp(this.gait, Math.min(1.45, speed / 1.65), 1 - Math.exp(-dt * 9));
        this.phase = (this.phase + dt * speed * 5.2) % (Math.PI * 2);
        const f = this.gait, bob = riding ? 0 : Math.sin(this.phase * 2) * .012 * f;
        this.body.position.set(0, riding ? 1.08 : .93 + bob, riding ? -.35 : 0);
        this.body.rotation.set(riding ? .30 : -Math.min(.11, speed * .027), riding ? 0 : Math.sin(this.phase) * .055 * f, riding ? 0 : Math.sin(this.phase) * .022 * f);
        this.body.updateMatrix();
        for (let i = 0; i < 2; i++) {
            const side = i === 0 ? -1 : 1, phase = this.phase + i * Math.PI;
            const hip = v(side * .108, riding ? 1.075 : .92 + bob, riding ? -.35 : 0);
            let knee: T.Vector3, foot: T.Vector3, elbow: T.Vector3, hand: T.Vector3;
            const shoulder = v(side * .206, .48, 0).applyMatrix4(this.body.matrix);
            if (riding) {
                const a = crank + (i === 0 ? Math.PI : 0);
                foot = v(side * .17, .53 + .14 * Math.cos(a), -.10 + .14 * Math.sin(a));
                knee = v(side * .15, .80 + .06 * Math.cos(a), .18 + .07 * Math.sin(a));
                const hx = side * .29, hz = -.28;
                hand = v(hx * Math.cos(steering) + hz * Math.sin(steering), 1.18, .76 - hx * Math.sin(steering) + hz * Math.cos(steering));
                elbow = shoulder.clone().lerp(hand, .52).add(v(side * .04, -.10, .01));
            }
            else {
                const stride = Math.sin(phase) * .24 * f, lift = Math.max(0, Math.cos(phase)) * .095 * f;
                foot = v(side * .111, .063 + lift, stride + .035);
                knee = v(side * .11, .48 + bob, stride * .55 + .04 + lift * .55);
                hand = v(side * .25, .94 + bob, -stride * .72);
                elbow = shoulder.clone().lerp(hand, .54).add(v(side * .02, 0, -.025));
            }
            const l = this.legs[i], a = this.arms[i];
            segment(l.upper, hip, knee);
            segment(l.lower, knee, foot);
            l.joint.position.copy(knee);
            l.end.position.copy(foot).add(v(0, 0, .046));
            segment(a.upper, shoulder, elbow);
            segment(a.lower, elbow, hand);
            a.joint.position.copy(elbow);
            a.end.position.copy(hand);
            a.end.quaternion.copy(a.lower.quaternion);
        }
    }
}
export function bicycle() {
    const root = new T.Group(), frame = material(0x355e57), rubber = material(0x222326), metal = new T.MeshStandardMaterial({ color: 0xb8bec3, metalness: .8, roughness: .35 });
    const tube = (a: T.Vector3, b: T.Vector3, r: number, m: T.Material, parent = root) => {
        const mesh = new T.Mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 12), m);
        mesh.position.copy(a).add(b).multiplyScalar(.5);
        mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
        parent.add(mesh);
    };
    const wheels: T.Group[] = [], fork = new T.Group();
    fork.position.set(0, .35, .76);
    root.add(fork);
    for (const z of [-.76, .76]) {
        const wheel = new T.Group();
        if (z > 0)
            fork.add(wheel);
        else {
            wheel.position.set(0, .35, z);
            root.add(wheel);
        }
        const tire = new T.Mesh(new T.TorusGeometry(.31, .035, 12, 48), rubber);
        tire.rotation.y = Math.PI / 2;
        wheel.add(tire);
        const rim = new T.Mesh(new T.TorusGeometry(.283, .012, 8, 48), metal);
        rim.rotation.y = Math.PI / 2;
        wheel.add(rim);
        for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8;
            tube(v(0, 0, 0), v(0, Math.sin(a) * .28, Math.cos(a) * .28), .004, metal, wheel);
        }
        wheels.push(wheel);
    }
    const a = v(0, .53, -.1), b = v(0, 1.02, -.35), c = v(0, .94, .48), d = v(0, .35, -.76);
    for (const [p, q] of [[a, b], [b, c], [c, a], [d, b], [d, a]])
        tube(p, q, .035, frame);
    for (const side of [-1, 1])
        tube(v(side * .045, 0, 0), v(side * .035, .64, -.28), .024, metal, fork);
    tube(v(0, .59, -.28), v(0, .83, -.28), .026, metal, fork);
    tube(v(-.29, .83, -.28), v(.29, .83, -.28), .023, metal, fork);
    for (const side of [-1, 1])
        tube(v(side * .21, .83, -.28), v(side * .30, .83, -.28), .032, rubber, fork);
    add(root, new T.BoxGeometry(.19, .07, .29), rubber, 0, 1.06, -.35);
    const crank = new T.Group();
    crank.position.set(0, .53, -.1);
    root.add(crank);
    for (const side of [-1, 1]) {
        tube(v(side * .12, 0, 0), v(side * .15, side * .14, 0), .017, metal, crank);
        add(crank, new T.BoxGeometry(.12, .027, .09), rubber, side * .17, side * .14, 0);
    }
    const lamp = add(fork, new T.SphereGeometry(.055, 12, 8), new T.MeshStandardMaterial({ color: 0xf9eed6, emissive: 0xffe6bf, emissiveIntensity: .3 }), 0, .63, -.18);
    lamp.scale.z = .55;
    root.traverse(o => {
        if (o instanceof T.Mesh)
            o.castShadow = true;
    });
    return { root, wheels, fork, crank };
}
