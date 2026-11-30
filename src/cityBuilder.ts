import {parkTheatre} from './parkTheatre';
import { deckProfile } from './bridgeDeck';
import { visitorCentre } from './visitorCentre';
import { riverReflection } from './riverReflection';
import { FacadeStream } from './facadeStream';
import { foliage, type Season } from './atmosphere';
import { surfaceTexture as texture } from './surfaceMaterials';
import { streetDetails } from './streetDetails';
import * as T from 'three';
import { World, Poly, P, contains, nearest, dist } from './types';
import { water } from './shaders';
function shape(p: Poly) {
    const s = new T.Shape();
    const draw = (q: T.Path, r: P[]) => {
        r.forEach(([x, z], i) => i ? q.lineTo(x, -z) : q.moveTo(x, -z));
        q.closePath();
    };
    draw(s, p.outer);
    p.holes.forEach(r => {
        const h = new T.Path();
        draw(h, r);
        s.holes.push(h);
    });
    return s;
}
function flat(p: Poly, m: T.Material, y: number) {
    const g = new T.ShapeGeometry(shape(p));
    g.rotateX(-Math.PI / 2);
    const mesh = new T.Mesh(g, m);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
}
const mat = (color: number) => new T.MeshStandardMaterial({ color, roughness: .88 });
let seed = 71;
function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
}
function append(a: number[], ...chunks: number[][]) {
    for (const chunk of chunks)
        for (const value of chunk)
            a.push(value);
}
function strips(points: P[], width: number, y: number, offset = 0) {
    const a: number[] = [];
    for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1], [u, v] = points[i], l = Math.hypot(u - x, v - z);
        if (!l)
            continue;
        const nx = -(v - z) / l, nz = (u - x) / l;
        const lft = offset + width / 2, rgt = offset - width / 2;
        a.push(x + nx * lft, y, z + nz * lft, u + nx * lft, y, v + nz * lft, u + nx * rgt, y, v + nz * rgt, x + nx * lft, y, z + nz * lft, u + nx * rgt, y, v + nz * rgt, x + nx * rgt, y, z + nz * rgt);
    }
    return a;
}
function mesh(a: number[], m: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
    const uv = [];
    for (let i = 0; i < a.length; i += 3)
        uv.push(a[i] / 7, a[i + 2] / 7);
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const obj = new T.Mesh(g, m);
    obj.receiveShadow = true;
    return obj;
}
type Item = {
    p: T.Vector3;
    s: T.Vector3;
    y?: number;
};
// Smaller spatial batches permit camera and shadow frustum culling rather than
// submitting every window and tree in the entire city on every frame.
function batch(g: T.Group, geo: T.BufferGeometry, m: T.Material, items: Item[], detail = false, shadow = true, color = false) {
    const cells = new Map<string, Item[]>();
    for (const item of items) {
        const key = Math.floor(item.p.x / 80) + ',' + Math.floor(item.p.z / 80);
        let cell = cells.get(key);
        if (!cell)
            cells.set(key, cell = []);
        cell.push(item);
    }
    const d = new T.Object3D();
    for (const cell of cells.values()) {
        const o = new T.InstancedMesh(geo, m, cell.length);
        cell.forEach((v, i) => {
            d.position.copy(v.p);
            d.scale.copy(v.s);
            d.rotation.y = v.y || 0;
            d.updateMatrix();
            o.setMatrixAt(i, d.matrix);
            if (color)
                o.setColorAt(i, new T.Color().setRGB(.72 + rand() * .28, .76 + rand() * .24, .68 + rand() * .25));
        });
        o.instanceMatrix.needsUpdate = true;
        o.computeBoundingSphere();
        o.castShadow = shadow;
        o.receiveShadow = true;
        if (detail)
            o.userData.detail = true;
        g.add(o);
    }
}
export function buildCity(w: World) {
    seed = 71;
    const group = new T.Group(), grass = texture('grass');
    grass.repeat.set(w.radius / 3, w.radius / 3);
    const ground = new T.Mesh(new T.PlaneGeometry(w.radius * 2.7, w.radius * 2.7), new T.MeshStandardMaterial({ color: 0xb8c3a2, map: grass, roughness: .98 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    const parkMaterial = new T.MeshStandardMaterial({ color: 0x789354, map: texture('grass'), roughness: 1 });
    w.parks.forEach(p => {
        const m = flat(p, parkMaterial, .025);
        const uv = m.geometry.getAttribute('uv');
        for (let i = 0; i < uv.count; i++)
            uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
        group.add(m);
    });
    let largest = 0, river: T.Mesh | undefined;
    for (const p of w.water) {
        const m = flat(p, water, .05);
        group.add(m);
        const area = Math.abs(T.ShapeUtils.area(p.outer.map(([x, z]) => new T.Vector2(x, z))));
        if (area > largest) {
            largest = area;
            river = m;
        }
    }
    const reflect = river ? riverReflection(group, river) : undefined;
    const asphalt = new T.MeshStandardMaterial({ color: 0xb8bec7, map: texture('asphalt'), roughnessMap: texture('rough'), bumpMap: texture('bump'), bumpScale: .025, roughness: .9, side: T.DoubleSide });
    const road: number[] = [], curb: number[] = [], curbSides: number[] = [], dash: number[] = [], paths: number[] = [];
    type Item = {
        p: T.Vector3;
        s: T.Vector3;
        y?: number;
    };
    const poles: Item[] = [], bulbs: Item[] = [], trees: Item[] = [], leaves: Item[] = [];
    const lampMat = new T.MeshStandardMaterial({ color: 0xe5d6b7, emissive: 0xffcb82, emissiveIntensity: 0 });
    const windowMat = new T.MeshStandardMaterial({ color: 0x526674, metalness: .28, roughness: .24, envMapIntensity: 1.15 });
    const litMat = windowMat.clone();
    litMat.emissive.setHex(0xffbe6b);
    litMat.emissiveIntensity = 0;
    const roadSegments = new Map<string, {
        id: string;
        a: P;
        b: P;
        width: number;
    }[]>();
    for (const r of w.roads) {
        if (!r.driveable || r.tunnel === 'yes')
            continue;
        for (let i = 1; i < r.points.length; i++) {
            const a = r.points[i - 1], b = r.points[i], pad = r.width / 2 + 3;
            for (let x = Math.floor((Math.min(a[0], b[0]) - pad) / 40); x <= Math.floor((Math.max(a[0], b[0]) + pad) / 40); x++)
                for (let z = Math.floor((Math.min(a[1], b[1]) - pad) / 40); z <= Math.floor((Math.max(a[1], b[1]) + pad) / 40); z++) {
                    const key = x + ',' + z;
                    if (!roadSegments.has(key))
                        roadSegments.set(key, []);
                    roadSegments.get(key)!.push({ id: r.id, a, b, width: r.width });
                }
        }
    }
    const crossing = (p: P, id: string) => (roadSegments.get(Math.floor(p[0] / 40) + ',' + Math.floor(p[1] / 40)) || []).some(e => e.id !== id && dist(p, nearest(p, e.a, e.b)) < e.width / 2 + .35);
    const lights: T.PointLight[] = [];
    const lampPositions: T.Vector3[] = [];
    for (const r of w.roads) {
        if (r.tunnel === 'yes')
            continue;
        if (!r.driveable) {
            append(paths, strips(r.points, r.width, .07));
            continue;
        }
        const deck = deckProfile(r, w);
        const buffers = [road, curb, curbSides, dash], starts = buffers.map(b => b.length);
        if (deck) {
            for (let i = 1; i < r.points.length; i++) {
                const a = r.points[i - 1], b = r.points[i], n = Math.ceil(dist(a, b) / 2);
                let prev = a;
                for (let j = 1; j <= n; j++) {
                    const next: P = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n];
                    append(road, strips([prev, next], r.width, .19));
                    prev = next;
                }
            }
        }
        else
            append(road, strips(r.points, r.width, .19));
        for (let j = 1; j < r.points.length; j++) {
            const a = r.points[j - 1], b = r.points[j], l = dist(a, b);
            if (l < .1)
                continue;
            const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
            for (const sign of [-1, 1]) {
                const x = -dz * r.width / 2 * sign, z = dx * r.width / 2 * sign;
                for (let d = 0; d < l; d += 2) {
                    const end = Math.min(l, d + 2), mid = (d + end) / 2;
                    const p: P = [a[0] + dx * mid - dz * (r.width / 2 + .75) * sign, a[1] + dz * mid + dx * (r.width / 2 + .75) * sign];
                    if (crossing(p, r.id))
                        continue;
                    const q: P = [a[0] + dx * d, a[1] + dz * d], u: P = [a[0] + dx * end, a[1] + dz * end];
                    append(curb, strips([q, u], 1.5, .25, (r.width / 2 + .75) * sign));
                    curbSides.push(q[0] + x, .19, q[1] + z, u[0] + x, .19, u[1] + z, u[0] + x, .25, u[1] + z, q[0] + x, .19, q[1] + z, u[0] + x, .25, u[1] + z, q[0] + x, .25, q[1] + z);
                }
            }
        }
        for (let i = 1; i < r.points.length; i++) {
            const a = r.points[i - 1], b = r.points[i], l = dist(a, b);
            if (l < .1)
                continue;
            const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, point = (d: number, o = 0): P => [a[0] + dx * d - dz * o, a[1] + dz * d + dx * o];
            if (r.width >= 6 && l > 8) {
                for (const side of [-1, 1])
                    for (let d = 2; d < l - 2; d += 4) {
                        const end = Math.min(l - 2, d + 4), o = side * (r.width / 2 - .35);
                        if (!crossing(point((d + end) / 2, o), r.id))
                            append(dash, strips([point(d, o), point(end, o)], .11, .205));
                    }
                for (let d = 5; d < l - 5; d += 10) {
                    if (!crossing(point(d + 2), r.id))
                        append(dash, strips([point(d), point(Math.min(l - 4, d + 4))], .12, .205));
                }
                if (l > 25 && !crossing(point(4), r.id)) {
                    for (let j = -r.width / 2 + .5; j < r.width / 2 - .3; j += .8)
                        append(dash, strips([point(3, j), point(5.5, j)], .42, .206));
                    dash.push(...strips([point(7, -r.width / 2 + .25), point(7, 0)], .22, .206));
                }
            }
            for (let d = 18; d < l - 8; d += 38) {
                const p = point(d, r.width / 2 + 1);
                if (w.buildings.some(b => contains(p, b)))
                    continue;
                poles.push({ p: new T.Vector3(p[0], 3.1, p[1]), s: new T.Vector3(.11, 6.2, .11) });
                bulbs.push({ p: new T.Vector3(p[0], 6.15, p[1]), s: new T.Vector3(.7, .19, .3) });
                lampPositions.push(new T.Vector3(p[0], 5.9, p[1]));
            }
        }
        if (deck) {
            for (const [index, buffer] of buffers.entries()) {
                for (let k = starts[index]; k < buffer.length; k += 3) {
                    const p: P = [buffer[k], buffer[k + 2]];
                    let best = Infinity, along = 0;
                    for (let i = 1; i < r.points.length; i++) {
                        const a = r.points[i - 1], q = nearest(p, a, r.points[i]), d = dist(q, p);
                        if (d < best) {
                            best = d;
                            along = deck.lengths[i - 1] + dist(a, q);
                        }
                    }
                    buffer[k + 1] += deck.at(along);
                }
            }
        }
    }
    group.add(mesh(curbSides, new T.MeshStandardMaterial({ color: 0x777c81, side: T.DoubleSide })), mesh(curb, new T.MeshStandardMaterial({ color: 0xc2bdb2, map: texture('paving'), roughness: .96, side: T.DoubleSide })), mesh(road, asphalt), mesh(dash, new T.MeshStandardMaterial({ color: 0xf0f0e5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), mesh(paths, new T.MeshStandardMaterial({ color: 0xa49b85, side: T.DoubleSide })));
    const roofMap = texture('roof'), plaster = texture('plaster'), brick = texture('brick');
    const roof = new T.MeshStandardMaterial({ color: 0x64646a, map: roofMap, roughness: .85 }), roofMaterials = [0x49494a, 0x64554e, 0x815b4b].map(color => new T.MeshStandardMaterial({ color, map: roofMap, side: T.DoubleSide, roughness: .86 })), palette = [0xd6c6a9, 0xc0a16c, 0xb47c65, 0xa0ad98, 0x939da2, 0x965c48];
    const walls = palette.map((c, i) => new T.MeshStandardMaterial({ color: c, roughness: .9, map: i === 5 || i === 2 ? brick : plaster }));
    const chunks = new Map<string, {
        material: T.Material;
        positions: number[];
        normals: number[];
        uvs: number[];
    }>();
    function store(geo: T.BufferGeometry, materials: T.Material[], x: number, z: number) {
        const pos = geo.getAttribute('position'), norm = geo.getAttribute('normal'), uv = geo.getAttribute('uv');
        for (const part of geo.groups.length ? geo.groups : [{ start: 0, count: pos.count, materialIndex: 0 }]) {
            const material = materials[part.materialIndex || 0], key = Math.floor(x / 100) + ',' + Math.floor(z / 100) + ':' + material.uuid;
            let bucket = chunks.get(key);
            if (!bucket) {
                bucket = { material, positions: [], normals: [], uvs: [] };
                chunks.set(key, bucket);
            }
            for (let i = part.start; i < part.start + part.count; i++) {
                const j = geo.index ? geo.index.getX(i) : i;
                bucket.positions.push(pos.getX(j), pos.getY(j), pos.getZ(j));
                bucket.normals.push(norm.getX(j), norm.getY(j), norm.getZ(j));
                bucket.uvs.push(uv.getX(j) / 3, uv.getY(j) / 3);
            }
        }
        geo.dispose();
    }
    for (const b of w.buildings) {
        if(b.id==="offline-theatre"){group.add(parkTheatre(b));continue;}
        if (b.id === "offline-naturum") {
            group.add(visitorCentre(b));
            continue;
        }
        const h = b.height || 12;
        const g = new T.ExtrudeGeometry(shape(b), { depth: h, bevelEnabled: false });
        g.rotateX(-Math.PI / 2);
        store(g, [roof, walls[Math.floor(rand() * walls.length)]], b.outer[0][0], b.outer[0][1]);
        if (b.outer.length === 4 && !b.holes.length) {
            const [a, c, d, e] = b.outer;
            const mid = (p: P, q: P): P => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
            const m = mid(a, e), n = mid(c, d), r = Math.min(3, dist(a, e) * .23);
            const tri: number[] = [];
            const add = (p: P, y: number, q: P, z: number, t: P, k: number) => tri.push(p[0], y, p[1], q[0], z, q[1], t[0], k, t[1]);
            add(a, h, c, h, n, h + r);
            add(a, h, n, h + r, m, h + r);
            add(e, h, m, h + r, n, h + r);
            add(e, h, n, h + r, d, h);
            add(a, h, m, h + r, e, h);
            add(c, h, d, h, n, h + r);
            const cap = mesh(tri, roofMaterials[Math.floor(rand() * roofMaterials.length)]);
            store(cap.geometry, [cap.material], a[0], a[1]);
        }
    }
    for (const b of chunks.values()) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(b.uvs, 2));
        g.computeBoundingSphere();
        const m = new T.Mesh(g, b.material);
        m.castShadow = m.receiveShadow = true;
        group.add(m);
    }
    for (const park of w.parks) {
        const xs = park.outer.map(p => p[0]), zs = park.outer.map(p => p[1]);
        for (let i = 0; i < Math.min(180, Math.max(15, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) / 90)); i++) {
            const p: P = [T.MathUtils.lerp(Math.min(...xs), Math.max(...xs), rand()), T.MathUtils.lerp(Math.min(...zs), Math.max(...zs), rand())];
            if (!contains(p, park) || w.roads.some(r => r.points.some((a, i) => i > 0 && dist(p, nearest(p, a, r.points[i - 1])) < r.width / 2 + 2)))
                continue;
            const h = 4 + rand() * 5;
            trees.push({ p: new T.Vector3(p[0], h * .3, p[1]), s: new T.Vector3(.35, h * .6, .35) });
            for (let j = 0; j < 3; j++)
                leaves.push({ p: new T.Vector3(p[0] + (j - 1) * .8, h * .68 + j * .5, p[1]), s: new T.Vector3(h * .36, h * .34, h * .36) });
        }
    }
    const box = new T.BoxGeometry(1, 1, 1);
    batch(group, box, mat(0x353b3b), poles);
    batch(group, box, lampMat, bulbs);
    const trim = mat(0xc9c6bc), wood = mat(0x514438), sill = mat(0xb4b3a5), stone = mat(0xc8bba4), base = mat(0x797b75);
    const stream = new FacadeStream(w.buildings.filter(b => !b.id.startsWith("offline-")), group, buildings => {
        const tile = new T.Group();
        const windows: Item[] = [], lit: Item[] = [], frames: Item[] = [], doors: Item[] = [], sills: Item[] = [], mullions: Item[] = [], cornices: Item[] = [], plinths: Item[] = [], transoms: Item[] = [];
        for (const b of buildings) {
            const h = b.height || 12;
            seed = b.id.split('').reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 71);
            for (let i = 0; i < b.outer.length; i++) {
                const a = b.outer[i], q = b.outer[(i + 1) % b.outer.length], l = dist(a, q);
                if (l < 3)
                    continue;
                const dx = (q[0] - a[0]) / l, dz = (q[1] - a[1]) / l;
                let nx = -dz, nz = dx;
                const mid: P = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2];
                if (contains([mid[0] + nx * .3, mid[1] + nz * .3], b)) {
                    nx = -nx;
                    nz = -nz;
                }
                const yaw = Math.atan2(nx, nz);
                if (l > 4) {
                    plinths.push({ p: new T.Vector3(mid[0] + nx * .06, .48, mid[1] + nz * .06), s: new T.Vector3(l, .9, .13), y: yaw });
                    cornices.push({ p: new T.Vector3(mid[0] + nx * .09, h - .18, mid[1] + nz * .09), s: new T.Vector3(l, .26, .24), y: yaw });
                    for (let floor = 3.35; floor < h - 1; floor += 3.1)
                        cornices.push({ p: new T.Vector3(mid[0] + nx * .055, floor, mid[1] + nz * .055), s: new T.Vector3(l, .10, .13), y: yaw });
                }
                for (let d = 1.6; d < l - 1; d += 3.1) {
                    for (let y = 2; y < h - 1; y += 3.1) {
                        if (y < 3.25 && Math.abs(d - l / 2) < 1.55)
                            continue;
                        const p = new T.Vector3(a[0] + dx * d + nx * .07, y, a[1] + dz * d + nz * .07);
                        frames.push({ p: p.clone(), s: new T.Vector3(1.46, 1.62, .12), y: yaw });
                        sills.push({ p: new T.Vector3(p.x + nx * .11, y - .81, p.z + nz * .11), s: new T.Vector3(1.58, .10, .26), y: yaw });
                        p.x += nx * .08;
                        p.z += nz * .08;
                        mullions.push({ p: new T.Vector3(p.x + nx * .043, y, p.z + nz * .043), s: new T.Vector3(.045, 1.36, .055), y: yaw });
                        transoms.push({ p: new T.Vector3(p.x + nx * .044, y + .23, p.z + nz * .044), s: new T.Vector3(1.22, .045, .055), y: yaw });
                        (rand() < .32 ? lit : windows).push({ p, s: new T.Vector3(1.22, 1.36, .06), y: yaw });
                    }
                }
                if (h >= 2.6) {
                    frames.push({ p: new T.Vector3(mid[0] + nx * .07, 1.23, mid[1] + nz * .07), s: new T.Vector3(1.38, 2.46, .12), y: yaw });
                    doors.push({ p: new T.Vector3(mid[0] + nx * .15, 1.18, mid[1] + nz * .15), s: new T.Vector3(1.15, 2.36, .10), y: yaw });
                    mullions.push({ p: new T.Vector3(mid[0] + dx * .4 + nx * .23, 1.08, mid[1] + dz * .4 + nz * .23), s: new T.Vector3(.13, .045, .08), y: yaw });
                }
            }
        }
        batch(tile, box, trim, frames, false, false);
        batch(tile, box, windowMat, windows, false, false);
        batch(tile, box, litMat, lit, false, false);
        batch(tile, box, wood, doors, false, false);
        batch(tile, box, sill, sills, true, false);
        batch(tile, box, trim, mullions, true, false);
        batch(tile, box, trim, transoms, true, false);
        batch(tile, box, stone, cornices, true, false);
        batch(tile, box, base, plinths, true, false);
        return tile;
    });
    stream.update(0, 0, 140);
    batch(group, new T.CylinderGeometry(.34, .55, 1, 7), mat(0x68533e), trees);
    const leafMaterial = mat(foliage.Summer);
    batch(group, new T.IcosahedronGeometry(1, 2), leafMaterial, leaves, false, true, true);
    for (let i = 0; i < 6; i++) {
        const l = new T.PointLight(0xffc88a, 0, 24, 2);
        group.add(l);
        lights.push(l);
    }
    const detailMeshes = group.children.filter(o => o.userData.detail) as T.InstancedMesh[];
    group.userData.update = (night: number, _time: number, x: number, z: number, detailRange = 140, wet = 0, season: Season = "Summer", high = false) => {
        reflect?.(high, x, z, _time);
        stream.update(x, z, detailRange);
        asphalt.roughness = .9 - wet * .64;
        asphalt.color.setScalar(.82 - wet * .32);
        leafMaterial.color.setHex(foliage[season]);
        for (const o of detailMeshes) {
            const b = o.boundingSphere;
            if (b)
                o.visible = Math.hypot(b.center.x - x, b.center.z - z) < detailRange + b.radius;
        }
        lampMat.emissiveIntensity = night * 2;
        litMat.emissiveIntensity = night * .8;
        if (night < .015) {
            lights.forEach(l => l.intensity = 0);
            return;
        }
        const near = lampPositions.slice().sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2);
        lights.forEach((l, i) => {
            if (near[i])
                l.position.copy(near[i]);
            l.intensity = near[i] ? night * 80 : 0;
        });
    };
    group.add(streetDetails(w));
    return group;
}
