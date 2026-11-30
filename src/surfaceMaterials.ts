import * as T from 'three';
// Original seamless procedural surface maps; no downloads or external assets.
export type Surface = 'asphalt' | 'grass' | 'plaster' | 'brick' | 'roof' | 'paving' | 'timber' | 'rough' | 'bump';
export function surfaceTexture(kind: Surface) {
    const size = 256, c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!, im = ctx.createImageData(size, size);
    let seed = kind.split('').reduce((a, b) => a + b.charCodeAt(0), 123);
    const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
            const i = (y * size + x) * 4, u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
            const broad = Math.sin(u * 3 + Math.sin(v * 2)) * Math.cos(v * 3) + .5 * Math.sin(u * 7 - v * 5), grain = rand() - .5;
            let r = 205, g = 205, b = 205, n = grain * 22 + broad * 7;
            switch (kind) {
                case 'asphalt':
                    r = 102;
                    g = 103;
                    b = 105;
                    n = grain * 42 + broad * 8;
                    if (rand() < .045)
                        n += 35;
                    break;
                case 'grass':
                    r = 166;
                    g = 179;
                    b = 140;
                    n = grain * 48 + broad * 19;
                    break;
                case 'plaster':
                    r = g = b = 224;
                    n = grain * 16 + broad * 8;
                    break;
                case 'brick': {
                    const row = Math.floor(y / 16), xx = (x + (row % 2) * 16) % 32;
                    const mortar = y % 16 < 2 || xx < 2;
                    r = g = b = mortar ? 145 : 222;
                    n = grain * 18 + broad * 7;
                    break;
                }
                case 'roof': {
                    const row = Math.floor(y / 16), xx = (x + (row % 2) * 8) % 16;
                    r = g = b = xx < 1 || y % 16 < 2 ? 135 : 218;
                    n = grain * 18 + Math.sin(xx / 16 * Math.PI) * 18;
                    break;
                }
                case 'paving': {
                    const xx = (x + (Math.floor(y / 32) % 2) * 32) % 64;
                    r = g = b = xx < 2 || y % 32 < 2 ? 123 : 203;
                    n = grain * 16 + broad * 8;
                    break;
                }
                case 'timber': {
                    const plank = Math.floor(x / 16);
                    r = 208;
                    g = 191;
                    b = 168;
                    n = (x % 16 < 1 ? -62 : 0) + Math.sin(plank * 9) * 10 + 8 * Math.sin(x * 1.4 + Math.sin(v * 2)) + grain * 12;
                    break;
                }
                case 'rough':
                    r = g = b = 218;
                    n = grain * 28 + broad * 8;
                    break;
                case 'bump':
                    r = g = b = 128;
                    n = grain * 50 + broad * 8;
                    break;
            }
            im.data[i] = r + n;
            im.data[i + 1] = g + n;
            im.data[i + 2] = b + n;
            im.data[i + 3] = 255;
        }
    ctx.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    t.colorSpace = kind === 'rough' || kind === 'bump' ? T.NoColorSpace : T.SRGBColorSpace;
    return t;
}
