import * as T from 'three';
import type { Poly } from './types';
interface Cell {
    x: number;
    z: number;
    buildings: Poly[];
    model?: T.Group;
}
export class FacadeStream {
    private cells = new Map<string, Cell>();
    constructor(buildings: Poly[], private parent: T.Group, private build: (items: Poly[]) => T.Group) {
        for (const b of buildings) {
            const x = Math.floor(b.outer[0][0] / 80), z = Math.floor(b.outer[0][1] / 80), key = x + ',' + z;
            let cell = this.cells.get(key);
            if (!cell) {
                cell = { x: (x + .5) * 80, z: (z + .5) * 80, buildings: [] };
                this.cells.set(key, cell);
            }
            cell.buildings.push(b);
        }
    }
    update(x: number, z: number, range: number) {
        let closest: Cell | undefined, best = Infinity;
        for (const cell of this.cells.values()) {
            const d = Math.hypot(cell.x - x, cell.z - z);
            if (cell.model && d > range + 140) {
                this.parent.remove(cell.model);
                cell.model.traverse(o => {
                    if (o instanceof T.InstancedMesh)
                        o.dispose();
                });
                cell.model = undefined;
            }
            if (!cell.model && d < range + 62 && d < best) {
                closest = cell;
                best = d;
            }
        }
        if (closest) {
            closest.model = this.build(closest.buildings);
            this.parent.add(closest.model);
        }
    }
}
