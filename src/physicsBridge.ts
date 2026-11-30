interface Kernel {
    longitudinal(f: number, gas: number, acc: number, max: number, brake: number, dt: number): number;
    lateral(side: number, grip: number, brake: number, dt: number): number;
    contact(vx: number, vz: number, nx: number, nz: number): number;
}
const approach = (a: number, b: number, d: number) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);
export const kernel: Kernel = { longitudinal: (f, g, a, m, b, dt) => {
        const reverse = Math.min(5, m * .35);
        if (b)
            return approach(f, 0, (10 + Math.abs(f) * .18) * dt);
        if (Math.abs(g) < .01)
            return approach(f, 0, (.65 + Math.abs(f) * .075) * dt);
        if (g * f < -.12)
            return approach(f, 0, 9 * dt);
        const cap = g > 0 ? m : reverse;
        const drive = a * (g > 0 ? 1 : .65) * Math.max(.15, 1 - Math.abs(f) / cap);
        return Math.max(-reverse, Math.min(m, f + g * drive * dt));
    }, lateral: (s, g, b, dt) => s * Math.exp(-dt * (b ? .85 : g)), contact: (x, z, nx, nz) => Math.min(0, x * nx + z * nz) };
export const physicsMode = 'TypeScript';
