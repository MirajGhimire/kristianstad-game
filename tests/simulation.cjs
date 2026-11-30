const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const ts=require('typescript');
// Physics and projection do not use Three.js at runtime. Reject accidental renderer access.
const rendering=new Proxy({}, {get(){throw Error('Numerical test touched rendering API')}});const cache={};function load(name){if(cache[name])return cache[name].exports;const module={exports:{}};cache[name]=module;const src=fs.readFileSync(path.join(__dirname,'..','src',name+'.ts'),'utf8');const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInThisContext('(function(require,module,exports){'+js+'\n})',{filename:name+'.ts'})(x=>x==='three'?rendering:load(x.replace(/^\.\//,'')),module,module.exports);return module.exports}
const {Physics,cars}=load('carPhysics'),{fallback,project}=load('mapLoader');const make=()=>({city:'test',source:'test',attribution:'',radius:850,roads:[],buildings:[],parks:[],water:[],landmarks:[]});const s=(yaw=0)=>({x:0,z:0,yaw,vx:0,vz:12,hp:150,impact:0,wet:false});const rect=(x,z,w,h)=>({id:'rectangle',name:'',outer:[[x,z],[x+w,z],[x+w,z+h],[x,z+h]],holes:[]});const run=(p,c,gas,steer,brake,n=120)=>{for(let i=0;i<n;i++)p.step(c,cars[0],gas,steer,brake,1/120)};let count=0;function test(name,fn){fn();count++;console.log('PASS',name)}
test('Right turn moves toward camera-right (-X at +Z heading)',()=>{const p=new Physics(make()),c=s();run(p,c,1,1,false);assert(c.x<-.2);assert(c.yaw<0)});
test('Left turn mirrors right',()=>{const p=new Physics(make()),a=s(),b=s();run(p,a,1,1,false);run(p,b,1,-1,false);assert(Math.abs(a.x+b.x)<1e-8);assert(Math.abs(a.z-b.z)<1e-8)});
test('Reverse steering has opposite yaw response',()=>{const p=new Physics(make()),c=s();c.vz=-6;run(p,c,-1,1,false);assert(c.yaw>0)});
test('Braking decreases speed',()=>{const p=new Physics(make()),c=s();run(p,c,0,0,true);assert(Math.hypot(c.vx,c.vz)<4)});
test('Wall collision prevents penetration and retains tangential motion',()=>{const w=make();w.buildings=[rect(-20,5,40,10)];const p=new Physics(w),c=s();c.vx=5;run(p,c,1,0,false,70);assert(c.z<3.41);assert(Number.isFinite(c.x));assert(c.x>0)});
test('Water is hazardous but a bridge is safe',()=>{const w=make();w.water=[rect(-10,-10,20,20)];let p=new Physics(w);assert(p.wet([0,0]));w.roads=[{id:'bridge',name:'',highway:'residential',width:8,points:[[-20,0],[20,0]],bridge:'yes',tunnel:'no',driveable:true,oneway:'no',layer:'0'}];assert(!p.wet([0,0]));assert(p.wet([0,8]))});
test('Fallback deterministic and Stora Torg origin clear',()=>{const a=fallback('kristianstad'),b=fallback('kristianstad');assert.equal(JSON.stringify(a),JSON.stringify(b));assert(a.buildings.length>100);assert(a.roads.length>20);assert(new Physics(a).safe([0,0],.4));assert.deepEqual(project(56.03152,14.15491,[56.03152,14.15491]).map(x=>x+0),[0,0])});
test('City speed limits and reverse speed caps',()=>{const p=new Physics(make()),c=s();c.vz=0;run(p,c,1,0,false,3600);assert(c.vz<=cars[0].max+.001);const r=s();r.vz=0;run(p,r,-1,0,false,3600);assert(r.vz>=-5.001)});
test('Steering ramps in and returns to center',()=>{const p=new Physics(make()),c=s();run(p,c,1,1,false,1);assert(c.steering>0&&c.steering<.15);run(p,c,1,1,false,120);assert(c.steering>.9);run(p,c,1,0,false,120);assert(Math.abs(c.steering)<.01)});
test('Reverse input brakes before reversing',()=>{const p=new Physics(make()),c=s();run(p,c,-1,0,false,60);assert(c.vz>0&&c.vz<12);run(p,c,-1,0,false,300);assert(c.vz<0)});
test('Bicycle speed stays within its own cap',()=>{const p=new Physics(make()),c=s();c.vz=0;const spec={...cars[0],acc:1.8,max:7.2,grip:12,turn:1.9};for(let i=0;i<2400;i++)p.step(c,spec,1,0,false,1/120,.55);assert(c.vz>5&&c.vz<=7.201)});
const {exitPosition}=load('vehicleExit');
test('Vehicle exit chooses opposite side if blocked',()=>{assert.deepEqual(exitPosition([0,0],0,false,p=>p[0]<0),[-2.7,0])});
test('Vehicle exit refuses fully blocked space',()=>{assert.equal(exitPosition([0,0],0,false,()=>false),undefined)});
test('Bicycle exit is close to rider',()=>{assert.deepEqual(exitPosition([4,8],0,true,()=>true),[5.15,8])});
const {AdaptiveQuality}=load('performance');
test('Auto quality lowers at sustained low FPS',()=>{const q=new AdaptiveQuality();for(let i=0;i<80;i++)q.sample(1/30);assert.equal(q.level,0)});
test('Auto quality increases only after sustained high FPS',()=>{const q=new AdaptiveQuality();for(let i=0;i<120;i++)q.sample(1/60);assert.equal(q.level,1);for(let i=0;i<650;i++)q.sample(1/60);assert.equal(q.level,2)});
test('Manual quality remains fixed and ignores long pauses',()=>{const q=new AdaptiveQuality();q.set('high');for(let i=0;i<100;i++)q.sample(1/20);assert.equal(q.level,2);assert.equal(q.sample(2),false)});
test('Automatic quality does not repeatedly retry a failing shadow tier',()=>{const q=new AdaptiveQuality();for(let i=0;i<800;i++)q.sample(1/60);assert.equal(q.level,2);for(let i=0;i<180&&q.level===2;i++)q.sample(1/30);assert.equal(q.level,1);for(let i=0;i<1500;i++)q.sample(1/60);assert.equal(q.level,1);q.set('auto');for(let i=0;i<800;i++)q.sample(1/60);assert.equal(q.level,2)});
const {renderRatio}=load('performance');
test('Pixel budget bounds high DPI and 4K rendering',()=>{for(const [w,h,dpr] of [[390,844,3],[3840,2160,2],[1920,1080,1]]){const r=renderRatio(w,h,dpr,2);assert(r<=dpr);assert(w*h*r*r<=4200000+.001)}});
test('Auto can reduce resolution below low tier on slow devices',()=>{const q=new AdaptiveQuality();for(let i=0;i<600;i++)q.sample(1/25);assert.equal(q.level,0);assert(q.scale<1&&q.scale>=.65)});
test('Manual profiles reset adaptive resolution',()=>{const q=new AdaptiveQuality();for(let i=0;i<600;i++)q.sample(1/25);q.set('high');assert.equal(q.scale,1);assert.equal(q.level,2)});
const {StreetNetwork}=load('streetNetwork');
const road=(points,options={})=>({points,driveable:true,width:7,highway:'residential',oneway:'no',layer:'0',tunnel:'no',bridge:'no',name:'Test street',...options});
test('One-way routing retains short connectors and walking can return',()=>{
  const world=make();world.roads=[road([[0,0],[4,0],[9,0]],{oneway:'yes'})];
  assert.deepEqual(new StreetNetwork(world,'car').route([0,0],[9,0]),[[0,0],[4,0],[9,0]]);
  assert.deepEqual(new StreetNetwork(world,'car').route([9,0],[0,0]),[]);
  assert.equal(new StreetNetwork(world,'walk').route([9,0],[0,0]).length,3);
});
test('Coincident nodes on separate levels retain separate routes',()=>{
  const world=make();world.roads=[road([[0,0],[9,0]],{nodes:[1,2]}),road([[9,0],[9,9]],{nodes:[3,4],layer:'1'})];
  assert.deepEqual(new StreetNetwork(world,'car').route([0,0],[9,9]),[]);
});
test('Bicycle graph honors cycleways and excludes steps',()=>{
  const world=make();world.roads=[road([[0,0],[10,0]],{driveable:false,highway:'cycleway'}),road([[10,0],[20,0]],{driveable:false,highway:'steps'})];
  assert.equal(new StreetNetwork(world,'bike').edges.length,2);
  assert.equal(new StreetNetwork(world,'car').edges.length,0);
});
const {relationAreas}=load('osmRelations');
test('Split, reversed outer members assemble around a courtyard',()=>{
  const member=(role,points)=>({type:'way',role,geometry:points.map(([lat,lon])=>({lat,lon}))});
  const p=relationAreas({id:10,members:[member('outer',[[0,0],[10,0],[10,10]]),member('outer',[[0,0],[0,10],[10,10]]),member('inner',[[2,2],[4,2],[4,4],[2,2]])]},v=>[v.lat,v.lon]);
  assert.equal(p.length,1);assert.equal(p[0].outer.length,4);assert.equal(p[0].holes.length,1);
});
test('Open relation cannot create a fabricated closing wall',()=>{
  assert.deepEqual(relationAreas({id:4,members:[{type:'way',role:'outer',geometry:[{lat:1,lon:1},{lat:2,lon:2}]}]},v=>[v.lat,v.lon]),[]);
});
test('Road deck climbs continuously from the approach',()=>{
  const {indexSurface,surface,streetName}=load('roadSurface'), world=make();
  world.roads=[road([[-50,0],[50,0]],{bridge:'yes'})];indexSurface(world);
  assert.equal(surface([-50,0]),.19);assert(surface([0,0])>1.6);
  assert(surface([-45,0])<surface([-40,0]));assert.equal(streetName([0,20]),'Test street');
});
test('Low traction lengthens braking distance',()=>{
  const p=new Physics(make()),dry=s(),ice=s();
  for(let i=0;i<120;i++){p.step(dry,cars[0],0,0,true,1/120);p.step(ice,cars[0],0,0,true,1/120,1.6,.48);}
  assert(ice.z>dry.z+1);assert(ice.vz>dry.vz);
});
test('Malformed district and missing street geometry fail before building a scene',()=>{
  const {readExtract}=load('mapLoader');
  assert.throws(()=>readExtract('kristianstad','null'),/Invalid/);
  assert.throws(()=>readExtract('kristianstad','{"elements":[]}'),/Incomplete/);
});
console.log(`${count} numerical tests passed`);
