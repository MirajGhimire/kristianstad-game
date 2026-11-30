import * as T from 'three';
import type { Grid, State } from './carPhysics';
import { contains, type P } from './types';
import { segmentDistance } from './roadSurface';
const desiredCamera = new T.Vector3(), targetCamera = new T.Vector3();
export function updateCamera(camera: T.PerspectiveCamera, cam: T.Vector3, look: T.Vector3, s: State, mode: number, active: boolean, bike: boolean, speed: number, dt: number, walls: Grid, height: number) {
    const distance = active ? bike ? 5.8 : 8.5 + Math.min(3, speed * .09) : 4.5, desired = desiredCamera.set(s.x - Math.sin(s.yaw) * distance, active ? bike ? 3.3 : 4.2 : 2.8, s.z - Math.cos(s.yaw) * distance), target = targetCamera.set(s.x + Math.sin(s.yaw) * 1.5, 1.35, s.z + Math.cos(s.yaw) * 1.5);
    if (mode === 1) {
        desired.set(s.x + Math.sin(s.yaw) * (active ? 1.2 : .1), active ? 1.65 : 1.75, s.z + Math.cos(s.yaw) * (active ? 1.2 : .1));
        target.set(s.x + Math.sin(s.yaw) * 25, 1.6, s.z + Math.cos(s.yaw) * 25);
    }
    if (mode === 2) {
        desired.set(s.x - Math.sin(s.yaw) * 12, 22, s.z - Math.cos(s.yaw) * 12);
    }
    desired.y += height;
    target.y += height;
    if (mode !== 1) {
        for (let t = .15; t <= 1; t += .1) {
            const q: P = [target.x + (desired.x - target.x) * t, target.z + (desired.z - target.z) * t];
            if ([...walls.near(...q)].some(b => (target.y + (desired.y - target.y) * t) < (b.height || 12) + 1 && (contains(q, b) || b.outer.some((_, i) => segmentDistance(q, b.outer[i], b.outer[(i + 1) % b.outer.length]) < .5)))) {
                desired.lerp(target, 1 - Math.max(.15, t - .12));
                break;
            }
        }
    }
    cam.lerp(desired, 1 - Math.exp(-dt * (mode === 1 ? 20 : 5)));
    look.lerp(target, 1 - Math.exp(-dt * (mode === 1 ? 20 : 8)));
    camera.position.copy(cam);
    camera.lookAt(look);
    camera.fov = T.MathUtils.lerp(camera.fov, (mode === 1 ? 70 : 60) + Math.min(8, speed * .22), 1 - Math.exp(-dt * 3));
    camera.updateProjectionMatrix();
}
