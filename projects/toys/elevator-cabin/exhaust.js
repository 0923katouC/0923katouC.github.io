import { T, parts } from './kit.js';
// Viewer-only engine light. Use a hollow 3D exhaust cone with a bright centerline, no sprites.
export function exhaust(scene) {
  const jets = [];
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.FrontSide,
    vertexShader:
      'varying vec3 p;varying vec3 n;varying vec2 vUv;void main(){vec4 q=modelViewMatrix*vec4(position,1.0); p=q.xyz;n=normalize(normalMatrix*normal);vUv=uv;gl_Position=projectionMatrix*q;}',
    fragmentShader:
      'varying vec3 p;varying vec3 n;varying vec2 vUv;void main(){float f=1.0-vUv.y;float rim=max(0.,dot(normalize(-p),normalize(n)));float core=pow(rim,2.)*(1.-pow(f,.8));float shock=.89+.11*cos(39.*f);vec3 c=mix(vec3(1.,.47,.12),vec3(1.,.92,.66),smoothstep(.04,.29,core));c=mix(c,vec3(.93,.974,1.),smoothstep(.22,.52,core*shock));gl_FragColor=vec4(c, min(1.,3.6*pow(rim,.84)*pow(1.-f,1.72)));}',
  });
  const geo = new T.CylinderGeometry(0.828, 1.231, 11, 42, 1, true);
  geo.translate(0, -5.5, 0);
  for (let f of parts.filter((x) => x.name.includes('_Ignition'))) {
    const m = new T.Mesh(geo, shader);
    m.visible = false;
    scene.add(m);
    jets.push([m, f]);
  }
  return () => {
    for (let [m, f] of jets) {
      let v = f.scale.x;
      m.visible = v > 0.015 && f.children.some((o) => o.visible);
      if (!m.visible) continue;
      f.getWorldPosition(m.position);
      m.position.y -= 0.24;
      m.scale.set(0.54 + v * 0.46, v, 0.54 + v * 0.46);
    }
  };
}
