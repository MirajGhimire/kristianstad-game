import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import * as T from 'three';
// Shared materials and geometry appear in multiple batches and animated rigs.
export function releaseScene(scene: T.Scene) {
    const geometries = new Set<T.BufferGeometry>();
    const materials = new Set<T.Material>();
    const textures = new Set<T.Texture>();
    scene.traverse(object => {
        if (object instanceof Reflector)
            object.getRenderTarget().dispose();
        if (object instanceof T.InstancedMesh)
            object.dispose();
        if (object instanceof T.Light && 'shadow' in object)
            (object.shadow as T.LightShadow)?.dispose();
        if (!(object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Points))
            return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material])
            materials.add(material);
    });
    for (const mat of materials) {
        for (const value of Object.values(mat))
            if (value instanceof T.Texture)
                textures.add(value);
        mat.dispose();
    }
    for (const geo of geometries)
        geo.dispose();
    for (const texture of textures)
        texture.dispose();
    scene.clear();
}
