import * as T from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
const shader = {
    uniforms: { color: { value: new T.Color() }, tDiffuse: { value: null }, textureMatrix: { value: new T.Matrix4() }, time: { value: 0 } },
    vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 reflection;
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      reflection=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    varying vec4 reflection;
    varying vec3 world;
    void main(){
      vec2 wave=vec2(sin(world.z*.8+time)+.35*sin(world.x*1.7-time*1.6),
                     cos(world.x*.6-time)+.3*cos(world.z*1.9+time));
      vec3 normal=normalize(vec3(wave.x*.075,1.,wave.y*.06));
      float fresnel=pow(1.-clamp(dot(normal,normalize(cameraPosition-world)),0.,1.),4.);
      vec2 uv=clamp(reflection.xy/reflection.w+wave*.002,0.002,.998);
      gl_FragColor=vec4(mix(vec3(.029,.061,.053),texture2D(tDiffuse,uv).rgb,.22+fresnel*.72),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
};
// One planar pass covers the largest water polygon. Smaller surfaces use the sky shader.
export function riverReflection(scene: T.Group, surface: T.Mesh) {
    const geo = surface.geometry.clone().rotateX(Math.PI / 2);
    const mirror = new Reflector(geo, { shader, textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: .003 });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.y = surface.position.y;
    mirror.visible = false;
    scene.add(mirror);
    geo.computeBoundingBox();
    const bounds = new T.Box3().setFromObject(surface);
    return (high: boolean, x: number, z: number, time: number) => {
        const dx = Math.max(bounds.min.x - x, 0, x - bounds.max.x);
        const dz = Math.max(bounds.min.z - z, 0, z - bounds.max.z);
        mirror.visible = high && Math.hypot(dx, dz) < 160;
        surface.visible = !mirror.visible;
        (mirror.material as T.ShaderMaterial).uniforms.time.value = time;
    };
}
