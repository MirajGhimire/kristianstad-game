import { fallback } from './mapLoader';
// Deliberately an illustrative plan, not a claim of surveyed street geometry.
export function drawIntro() {
    const canvas = document.getElementById('introMap') as HTMLCanvasElement | null;
    const c = canvas?.getContext('2d');
    if (!canvas || !c)
        return;
    const w = canvas.width, h = canvas.height, world = fallback('kristianstad');
    c.fillStyle = '#dce4d8';
    c.fillRect(0, 0, w, h);
    const scale = .68;
    const point = (p: number[]) => [w * .57 + p[0] * scale, h * .48 + p[1] * scale] as [
        number,
        number
    ];
    const path = (p: number[][], close = false) => {
        c.beginPath();
        p.forEach((v, i) => {
            const [x, y] = point(v);
            i ? c.lineTo(x, y) : c.moveTo(x, y);
        });
        if (close)
            c.closePath();
    };
    c.strokeStyle = '#cbd5c8';
    c.lineWidth = 1;
    for (let i = 0; i < w; i += 40) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, h);
        c.stroke();
    }
    for (let i = 0; i < h; i += 40) {
        c.beginPath();
        c.moveTo(0, i);
        c.lineTo(w, i);
        c.stroke();
    }
    for (const p of world.parks) {
        path(p.outer, true);
        c.fillStyle = '#a8bda2';
        c.fill();
    }
    for (const p of world.water) {
        path(p.outer, true);
        c.fillStyle = '#8faeaf';
        c.fill();
    }
    for (const r of world.roads) {
        path(r.points);
        c.strokeStyle = r.driveable ? '#f8f6ec' : '#b8c5b2';
        c.lineWidth = Math.max(2, r.width * scale + 3);
        c.lineJoin = 'round';
        c.stroke();
    }
    for (const b of world.buildings) {
        path(b.outer, true);
        c.fillStyle = '#a4b3a5';
        c.fill();
        c.strokeStyle = '#879b8b';
        c.lineWidth = .6;
        c.stroke();
    }
    for (const l of world.landmarks) {
        const [x, y] = point(l.position);
        c.fillStyle = '#345649';
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.fill();
        c.font = '15px Georgia';
        c.fillText(l.name, x + 10, y - 9);
    }
    c.save();
    c.translate(55, h * .55);
    c.rotate(-Math.PI / 2);
    c.fillStyle = '#466f72';
    c.font = 'italic 20px Georgia';
    c.fillText('Helge å', 0, 0);
    c.restore();
}
