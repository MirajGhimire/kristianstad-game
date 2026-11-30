import * as T from 'three';
/** Merge rigid sibling meshes by material, without touching animated groups. */
export function mergeRigidChildren(parent: T.Group) {
    const sets = new Map<T.Material, T.Mesh[]>();
    for (const child of parent.children) {
        if (!(child instanceof T.Mesh) || Array.isArray(child.material))
            continue;
        const g = child.geometry;
        if (!g.getAttribute('position') || !g.getAttribute('normal') || !g.getAttribute('uv'))
            continue;
        const items = sets.get(child.material) || [];
        items.push(child);
        sets.set(child.material, items);
    }
    for (const [material, items] of sets) {
        if (items.length < 2)
            continue;
        const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
        let offset = 0;
        for (const item of items) {
            item.updateMatrix();
            const g = item.geometry.clone().applyMatrix4(item.matrix), p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
            for (let i = 0; i < p.count; i++) {
                positions.push(p.getX(i), p.getY(i), p.getZ(i));
                normals.push(n.getX(i), n.getY(i), n.getZ(i));
                uvs.push(u.getX(i), u.getY(i));
            }
            if (g.index) {
                for (let i = 0; i < g.index.count; i++)
                    indices.push(offset + g.index.getX(i));
            }
            else
                for (let i = 0; i < p.count; i++)
                    indices.push(offset + i);
            offset += p.count;
            g.dispose();
            item.geometry.dispose();
            parent.remove(item);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        g.setIndex(indices);
        g.computeBoundingSphere();
        const merged = new T.Mesh(g, material);
        merged.castShadow = items.some(i => i.castShadow);
        merged.receiveShadow = items.some(i => i.receiveShadow);
        parent.add(merged);
    }
}
