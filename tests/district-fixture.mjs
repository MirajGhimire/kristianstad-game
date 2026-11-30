export function districtFixture(){
  const coordinate=([x,z])=>({lat:56.03152-z/110540,lon:14.15491+x/(111320*Math.cos(56.03152*Math.PI/180))});
  const way=(id,tags,points)=>({type:'way',id,tags,geometry:points.map(coordinate)});
  const building=(id,x,z)=>way(id,{building:'yes'},[[x,z],[x+10,z],[x+10,z+8],[x,z+8],[x,z]]);
  return JSON.stringify({elements:[
    way(1,{highway:'residential',name:'Test approach'},[[0,-60],[0,0],[0,60]]),
    way(2,{highway:'residential'},[[-50,0],[0,0],[50,0]]),
    way(3,{highway:'cycleway'},[[0,60],[50,60],[50,0]]),
    way(4,{natural:'water'},[[-35,12],[-12,12],[-12,50],[-35,50],[-35,12]]),
    building(5,20,18),building(6,20,38),building(7,-35,-40)
  ]});
}
