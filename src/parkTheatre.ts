import * as T from 'three';
import {mergeRigidChildren} from './meshBatch';
import type {Poly} from './types';

// An original scale interpretation for the offline park, with a bowed foyer,
// rendered masonry and tall arch-headed openings.
export function parkTheatre(footprint:Poly){
    const root=new T.Group(),[x,z]=footprint.outer[0];
    root.position.set(x+12,0,z+16);
    const plaster=new T.MeshStandardMaterial({color:0xe2d9c3,roughness:.83});
    const stone=new T.MeshStandardMaterial({color:0xbdb4a0,roughness:.88});
    const metal=new T.MeshStandardMaterial({color:0x595d56,roughness:.57,metalness:.34});
    const glass=new T.MeshPhysicalMaterial({color:0x546875,roughness:.18,metalness:.38});
    function add(g:T.BufferGeometry,m:T.Material,px:number,y:number,pz:number){
        const part=new T.Mesh(g,m);
        part.position.set(px,y,pz);part.castShadow=part.receiveShadow=true;root.add(part);return part;
    }
    add(new T.BoxGeometry(24,10,22),plaster,0,5,4);
    add(new T.BoxGeometry(24.6,.65,22.6),stone,0,10.15,4);
    add(new T.BoxGeometry(22,2,18),metal,0,11.1,4);
    add(new T.CylinderGeometry(9,9,8.5,32),plaster,0,4.25,-7);
    add(new T.CylinderGeometry(9.35,9.4,.48,32),stone,0,8.55,-7);
    add(new T.ConeGeometry(9.35,2.4,32),metal,0,9.95,-7);
    const arch=new T.Shape();
    arch.moveTo(-1.1,0);arch.lineTo(1.1,0);arch.lineTo(1.1,3);
    arch.absarc(0,3,1.1,0,Math.PI,false);arch.closePath();
    for(let i=-3;i<=3;i++){
        const angle=Math.PI+i*.39,dx=Math.sin(angle),dz=Math.cos(angle);
        const panel=add(new T.ShapeGeometry(arch,12),glass,dx*9.01,2.3,-7+dz*9.01);
        panel.rotation.y=angle;
        const sill=add(new T.BoxGeometry(2.5,.16,.4),stone,dx*9.04,2.25,-7+dz*9.04);
        sill.rotation.y=angle;
        add(new T.CylinderGeometry(.21,.29,6.8,10),stone,Math.sin(angle+.17)*9.05,3.7,-7+Math.cos(angle+.17)*9.05);
    }
    mergeRigidChildren(root);
    return root;
}
