import * as T from 'three';
export const water = new T.ShaderMaterial({ uniforms: { time: { value: 0 }, sky: { value: new T.Color(0x9ebbd0) }, light: { value: new T.Color(0xffffff) } }, vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float time;uniform vec3 sky,light;varying vec3 p;void main(){vec2 q=p.xz;vec3 n=normalize(vec3(.12*cos(q.x*.6+q.y*.3+time)+.035*cos(q.x*2.7-q.y*1.9+time*2.),1.,.16*cos(q.y*.8-q.x*.2-time*1.3)+.04*sin(q.y*3.1+q.x*1.6-time*1.7)));vec3 v=normalize(cameraPosition-p);float f=pow(1.-max(0.,dot(n,v)),4.);float shine=pow(max(0.,dot(reflect(-normalize(vec3(-.6,.7,.3)),n),v)),90.);vec3 c=mix(vec3(.035,.085,.075)*sky*2.,sky,.22+.65*f)+light*shine*.6;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
