import * as T from 'three'

// A single turntable for every chassis. All dimensions are in metres.
// The turntable is independent of the car graph: no selectable stage meshes,
// no extra GLB nodes, and no surface under the car when looking from below.
export function turntable(scene,car) {
  const stand=new T.Group()
  stand.name='Studio'
  scene.add(stand)
  const extent=new T.Box3().setFromObject(car,true)
  const span=extent.getSize(new T.Vector3())
  const pivot=extent.getCenter(new T.Vector3());pivot.y=0
  const R=Math.hypot(span.x,span.z)*.532
  stand.position.set(pivot.x,-.003,pivot.z)
  const fade={value:1},night={value:0}
  const vert=`
    varying vec3 point;
    varying vec3 norm;
    varying vec3 eye;
    void main() {
      point = position;
      norm = normal;
      vec4 world = modelMatrix * vec4(position,1.);
      eye = cameraPosition - world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`
  const material=(frag,alpha=true)=>new T.ShaderMaterial({
    uniforms:{fade,night,rad:{value:R}},
    transparent:alpha,depthWrite:false,toneMapped:false,
    vertexShader:vert,fragmentShader:`
      varying vec3 point;
      varying vec3 norm;
      varying vec3 eye;
      uniform float rad,fade,night;
      float grain(vec2 coord){
        return fract(52.982 * fract(dot(coord,vec2(.06711,.005837)))) - .5;
      }
      void main(){
        vec2 uv=point.xz/rad;
        float r=length(uv);
        vec3 view=normalize(eye);
        vec2 dir=normalize(eye.xz+point.xz+vec2(.000001));
        float u=dot(dir,uv),v=dot(vec2(dir.y,-dir.x),uv);
        float n=grain(gl_FragCoord.xy);
        ${frag}
      }`
  })
  // The metallic shoulder has a narrow rolled lip and an inset lower seam.
  const edge=[
    [R-.011,-.043],[R-.003,-.040],[R,-.034],[R,-.0085],
    [R-.0008,-.0055],[R-.003,-.0023],[R-.005,-.0008],[R-.009,0],[R-.015,0]
  ]
  const rim=new T.Mesh(new T.LatheGeometry(edge.map(a=>new T.Vector2(...a)),384),
    material(`
      float a=atan(point.z,point.x);
      float band=.32+.23*sin(5.*a-.78)+.17*sin(12.*a+.21)+.095*sin(21.*a);
      float gleam=pow(abs(sin(3.*a+.52)),30.);
      float light=.59+.215*band+.097*gleam+.211*max(norm.y,0.)-.25*max(-norm.y,0.);
      light*=.74+.26*smoothstep(-.043,-.031,point.y);
      vec3 base=mix(vec3(light*.993,light,light*1.015),vec3(.17,.19,.22)*light,night);
      gl_FragColor=vec4(base+n*.006,fade);
    `))
  const surface=new T.CircleGeometry(R-.0145,384)
  surface.rotateX(-Math.PI*.5)
  const top=new T.Mesh(surface,material(`
      float A=(u+.66)*2.1,B=(v-.16)*2.;
      float bright=.907-.028*u-.034*pow(r,3.)+
        .051*exp(-(A*A)-v*v*.81) +
        .015*exp(-(B*B));
      // A fine bevel highlights the edge closest to the camera.
      float aa=clamp(fwidth(r),.0004,.018);
      bright+=.066*smoothstep(.993-aa,.994+aa,r);
      vec3 dayColor=vec3(bright-.006,bright,bright+.009);
      vec3 nightColor=vec3(.136,.149,.17) + vec3((bright-.86)*.68);
      gl_FragColor=vec4(mix(dayColor,nightColor,night)+n*.004,fade);
  `))
  const ground=new T.PlaneGeometry(R*2.52,R*2.52);ground.rotateX(-Math.PI*.5)
  const foot=new T.Mesh(ground,material(`
     float dist=max(.0,r-.987);
     float a=.204*exp(-dist*79.)+.11*exp(-dist*24.)+.055*exp(-dist*12.);
     gl_FragColor=vec4(.08,.10,.139,a*fade*(1.-smoothstep(1.19,1.25,r)));
  `))
  foot.position.y=-.044
  foot.renderOrder=-48;rim.renderOrder=-47;top.renderOrder=-46
  stand.add(foot,rim,top)
  return {R,pivot,stand,show(amount,dark){
    fade.value=amount;night.value=dark
    stand.visible=amount>.001
  }}
}
