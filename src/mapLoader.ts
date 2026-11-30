import { relationAreas, type Feature } from './osmRelations';
import { World, P, Poly, Road, dist, contains, nearest } from './types';
const centers: Record<string, [
    number,
    number
]> = { kristianstad: [56.03152, 14.15491], nasby: [56.0485, 14.1455], gothenburg: [57.7089, 11.9746] };
const pins: [
    string,
    number,
    number
][] = [['Centralstationen', 56.03166, 14.15126], ['Stora Torg', 56.03152, 14.15491], ['Tivoliparken Teatern', 56.02741, 14.15306], ['Naturum Vattenriket', 56.02809, 14.14560]];
export function project(lat: number, lon: number, c: [
    number,
    number
]): P {
    return [(lon - c[1]) * 111320 * Math.cos(c[0] * Math.PI / 180), -(lat - c[0]) * 110540];
}
function landmarks(city: string, c: [
    number,
    number
]) {
    return city === 'kristianstad' ? pins.map(([name, lat, lon]) => ({ name, position: project(lat, lon, c) })) : [{ name: city === 'nasby' ? 'HKR Campus' : 'City center', position: [0, 0] as P }, { name: 'North checkpoint', position: [0, -300] as P }, { name: 'East checkpoint', position: [300, 0] as P }, { name: 'South checkpoint', position: [0, 300] as P }];
}
function base(city: string): World {
    return { city, source: 'procedural fallback', attribution: 'Fictional procedural streets; supplied landmark coordinates', radius: 850, roads: [], buildings: [], parks: [], water: [], landmarks: landmarks(city, centers[city]) };
}
const rect = (id: string, x: number, z: number, w: number, h: number): Poly => ({ id, name: '', outer: [[x, z], [x + w, z], [x + w, z + h], [x, z + h]], holes: [] });
function road(id: string, points: P[], name: string, highway = 'residential', width = 9, bridge = 'no'): Road {
    return { id, points, name, highway, width, bridge, tunnel: 'no', layer: '0', driveable: !['footway', 'cycleway', 'path', 'steps', 'pedestrian', 'bridleway', 'corridor', 'construction', 'proposed', 'platform'].includes(highway), oneway: 'no' };
}
export function fallback(city: string): World {
    const w = base(city);
    let seed = city.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    w.water.push(rect('river', -650, -850, 65, 1700));
    w.parks.push(city==='kristianstad'?rect('park',-285,315,195,205):rect('park', -390, 210, 175, 180));
    const names = ['Östra Storgatan', 'Västra Storgatan', 'Kanalgatan'];
    for (let i = -8; i <= 8; i++) {
        const a = i * 100;
        const lim = Math.floor(Math.sqrt(850 ** 2 - a * a) / 100) * 100;
        const pts: P[] = [];
        for (let j = -lim; j <= lim; j += 100)
            pts.push([a, j]);
        if (a < -650 || a > -585)
            w.roads.push(road('v' + i, pts, names[(i + 9) % 3] + ' (fictional)'));
        for (let j = 1; j < pts.length; j++) {
            const p = pts[j - 1];
            for (let ix = 0; ix < 3; ix++)
                for (let iz = 0; iz < 2; iz++) {
                    const x = p[0] + 12 + ix * 25, z = p[1] + 13 + iz * 39;
                    const q = rect('b' + i + '-' + j + '-' + ix + '-' + iz, x, z, 15 + rand() * 6, 25 + rand() * 8);
                    q.height = 6 + Math.floor(rand() * 4) * 3;
                    if (q.outer.every(v => Math.hypot(...v) < 840) && !w.water.some(b => q.outer.some(v => contains(v, b)) || b.outer.some(v => contains(v, q)) || (x < -585 && x + 21 > -650)) && !w.parks.some(b => q.outer.some(v => contains(v, b)) || b.outer.some(v => contains(v, q))) && !w.landmarks.some(l => dist(l.position, [x + 10, z + 16]) < 35))
                        w.buildings.push(q);
                }
        }
        const horizontal = pts.map(([x, z]) => [z, x] as P);
        w.roads.push(road('h' + i, horizontal, 'Grid street ' + i, 'residential', 9, horizontal.some(p => p[0] < -650) && horizontal.some(p => p[0] > -585) ? 'yes' : 'no'));
    }
    if (city === 'kristianstad') {
        const [tx,tz]=w.landmarks[2].position;
        w.buildings.push({...rect('offline-theatre',tx-12,tz-16,24,32),name:'Kristianstads teater',height:12});
        const [x, z] = w.landmarks[3].position;
        const offsets: P[] = [[-14, -7], [13, -7], [16, 3], [8, 8], [-13, 7]];
        w.buildings.push({ id: 'offline-naturum', name: 'Naturum Vattenriket', outer: offsets.map(([dx, dz]) => [x + dx, z + dz]), holes: [], height: 9 });
    }
    w.roads.push(road('parkpath', city==='kristianstad'?[[-200,300],[-220,365],[-180,425],[-130,440],[-100,400]]:[[-375, 240], [-350, 300], [-270, 350], [-230, 380]], 'Tivoliparken path', 'footway', 2));
    return w;
}
export function parse(city: string, ways: Feature[]): World {
    const w = base(city), c = centers[city];
    w.source = 'OpenStreetMap';
    w.attribution = '© OpenStreetMap contributors • ODbL';
    const members = new Set<number>();
    let vertices = 0;
    for (const e of ways) {
        if (e?.type !== 'relation' || e.tags?.type !== 'multipolygon')
            continue;
        const target = e.tags.building ? w.buildings : e.tags.natural === 'water' ? w.water : e.tags.leisure === 'park' ? w.parks : undefined;
        if (!target)
            continue;
        const polys = relationAreas(e, v => project(v.lat, v.lon, c));
        if (!polys.length)
            continue;
        for (const p of polys) {
            vertices += p.outer.length + p.holes.reduce((sum, h) => sum + h.length, 0);
            if (vertices > 65000)
                throw Error('District exceeds vertex budget');
            if (e.tags.building)
                p.height = Math.min(80, Math.max(3, parseFloat(e.tags.height) || parseFloat(e.tags['building:levels']) * 3.1 || 9));
            target.push(p);
        }
        for (const m of e.members || [])
            if (m.type === 'way' && m.role !== 'inner')
                members.add(m.ref);
    }
    for (const e of ways) {
        if (!e || !Array.isArray(e.geometry) || e.geometry.length > 10000 || !e.geometry.every(v => v && Number.isFinite(v.lat) && Number.isFinite(v.lon)))
            continue;
        vertices += e.geometry.length;
        if (vertices > 65000)
            throw Error('District exceeds vertex budget');
        const t = e.tags || {}, p = e.geometry.map(v => project(v.lat, v.lon, c));
        if (p.length < 2 || p.length > 10000 || p.some(v => !v.every(n => Number.isFinite(n) && Math.abs(n) < 2500)))
            continue;
        const id = 'way-' + e.id;
        const closed = p.length > 3 && dist(p[0], p[p.length - 1]) < .1;
        if (typeof t.highway === 'string' && t.highway) {
            const width = ({ motorway: 14, primary: 12, secondary: 10, tertiary: 9, residential: 7, service: 5, footway: 2, cycleway: 2, path: 2 } as Record<string, number>)[t.highway] || 6;
            const r = road(id, p, typeof t.name === 'string' ? t.name.slice(0, 120) : '', t.highway, width, t.bridge || 'no');
            r.tunnel = t.tunnel || 'no';
            r.layer = t.layer || '0';
            r.nodes = Array.isArray(e.nodes) && e.nodes.length === p.length && e.nodes.every(Number.isSafeInteger) ? e.nodes : undefined;
            r.foot = t.foot;
            r.bicycle = t.bicycle;
            if (['no', 'private'].includes(t.motor_vehicle || t.vehicle || t.access || ''))
                r.driveable = false;
            r.oneway = t.oneway || (t.junction === 'roundabout' ? 'yes' : 'no');
            w.roads.push(r);
        }
        if (!members.has(e.id) && closed && (t.building || t.leisure === 'park' || t.natural === 'water')) {
            const b: Poly = { id, name: t.name || '', outer: p.slice(0, -1), holes: [] };
            if (t.building) {
                const h = parseFloat(t.height || '') || parseFloat(t['building:levels'] || '') * 3.1 || 8 + (e.id % 1600) / 100;
                b.height = Math.max(3, Math.min(100, h));
                w.buildings.push(b);
            }
            if (t.leisure === 'park')
                w.parks.push(b);
            if (t.natural === 'water')
                w.water.push(b);
        }
        else if (t.waterway && ['river', 'canal', 'stream'].includes(t.waterway)) {
            const width = Math.max(1, Math.min(150, parseFloat(t.width) || (t.waterway === 'river' ? 22 : t.waterway === 'canal' ? 10 : 3)));
            for (let i = 1; i < p.length; i++) {
                const a = p[i - 1], b = p[i], d = dist(a, b);
                if (d < .1)
                    continue;
                const x = -(b[1] - a[1]) / d * width / 2, z = (b[0] - a[0]) / d * width / 2;
                w.water.push({ id: id + '-' + i, name: t.name || '', outer: [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], holes: [] });
            }
        }
    }
    let perimeter = 0, indexCells = 0;
    for (const road of w.roads) {
        for (let i = 1; i < road.points.length; i++) {
            const a = road.points[i - 1], b = road.points[i];
            perimeter += dist(a, b);
            indexCells += (2 + Math.ceil(Math.abs(a[0] - b[0]) / 32)) * (2 + Math.ceil(Math.abs(a[1] - b[1]) / 32));
        }
    }
    for (const building of [...w.buildings, ...w.water, ...w.parks]) {
        const xs = building.outer.map(p => p[0]), zs = building.outer.map(p => p[1]);
        indexCells += (2 + (Math.max(...xs) - Math.min(...xs)) / 32) * (2 + (Math.max(...zs) - Math.min(...zs)) / 32);
        for (let i = 0; i < building.outer.length; i++)
            perimeter += dist(building.outer[i], building.outer[(i + 1) % building.outer.length]);
    }
    if (indexCells > 600000 || perimeter > 500000 || w.buildings.length > 4500)
        throw Error('District exceeds geometry budget');
    if (w.roads.length < 3 || w.buildings.length < 3)
        throw Error('Incomplete map');
    return w;
}
async function boundedResponse(r: Response) {
    if (!r.body)
        throw Error('Missing map response');
    const reader = r.body.getReader(), decoder = new TextDecoder();
    let size = 0, text = '';
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            size += value.byteLength;
            if (size > 20000000)
                throw Error('Map too large');
            text += decoder.decode(value, { stream: true });
        }
        return text + decoder.decode();
    }
    finally {
        await reader.cancel().catch(() => { });
        reader.releaseLock();
    }
}
export async function loadMap(city: string, online: boolean, status: (s: string) => void, file?: File, onExtract?: (data: string) => void): Promise<World> {
    city = centers[city] ? city : 'kristianstad';
    if (file) {
        if (file.size > 20000000)
            throw Error('District file exceeds 20 MB');
        return readExtract(city, await file.text());
    }
    if (online && navigator.onLine) {
        const [lat, lon] = centers[city], a = `(around:850,${lat},${lon})`;
        const query = `[out:json][timeout:15];(way["highway"]${a};way["building"]${a};way["leisure"="park"]${a};way["natural"="water"]${a};way["waterway"]${a};relation["type"="multipolygon"]["building"]${a};relation["type"="multipolygon"]["natural"="water"]${a};relation["type"="multipolygon"]["leisure"="park"]${a};);out geom;`;
        for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) {
            status('Loading live streets: ' + new URL(url).hostname);
            try {
                const r = await fetch(url, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(9000) });
                if (!r.ok)
                    throw Error(String(r.status));
                const text = await boundedResponse(r);
                const world = readExtract(city, text);
                onExtract?.(text);
                return world;
            }
            catch {
                status('Live map unavailable; trying fallback…');
            }
        }
    }
    return fallback(city);
}
export function readExtract(city: string, text: string): World {
    const data = JSON.parse(text);
    if (!Array.isArray(data?.elements) || data.elements.length > 30000)
        throw Error('Invalid district extract');
    return parse(city, data.elements);
}
