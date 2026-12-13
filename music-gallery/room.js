import * as T from './three.js';
import * as shader from './materials.js';
import { sleeve } from './sleeve.js';

const side = 2.2, distance = 6.4, recess = 3.55, height = 1.48;
const rgb = hex => new T.Color(hex).convertLinearToSRGB();
const u = value => ({value});
const material = (frag,uniforms,extra={}) => new T.ShaderMaterial({
  uniforms, vertexShader:shader.vertex, fragmentShader:frag, ...extra
});
const glow = {transparent:true, blending:T.AdditiveBlending, depthWrite:false};
const plane = (w,h) => new T.PlaneGeometry(w,h);
function mesh(parent,geometry,mat,x=0,y=0,z=0) {
  const shape = new T.Mesh(geometry,mat);
  shape.position.set(x,y,z);
  parent.add(shape);
  return shape;
}

function booth(parent,index,countVisible) {
  const root = new T.Group(), moving = new T.Group(), record = new T.Group();
  parent.add(root); root.add(moving); moving.add(record);
  const lighting = {lightColor:u(new T.Color()),focus:u(0)};
  const wallUniforms={...lighting,span:u(1)};
  const wall=mesh(root,plane(1,10),material(shader.wall,wallUniforms),0,5,-8.5);
  const fog=mesh(moving,plane(9.4,8),material(shader.beam,lighting,glow),0,4,-1.62);
  const strips = [-1,1].map(dir => mesh(moving,plane(1.6,4.8),
    material(shader.strip,lighting,glow),dir*2.37,2.4,-1.5));
  const box = new T.MeshStandardMaterial({color:0x706276,metalness:.45,roughness:.5});
  const black = new T.MeshStandardMaterial({color:0x242033,metalness:.5,roughness:.38});
  const plinth = new T.Group(); moving.add(plinth);
  mesh(plinth,new T.CylinderGeometry(1.76,1.8,.115,80),black,0,.063);
  mesh(plinth,new T.CircleGeometry(1.76,96),material(shader.podium,lighting),0,.122).rotation.x=-Math.PI*.5;
  const edge = new T.MeshBasicMaterial({color:0xffffff});
  mesh(plinth,new T.TorusGeometry(1.756,.009,6,96),edge,0,.118).rotation.x=Math.PI*.5;
  const sleeveMat = material(shader.print,{...lighting,art:u(null)});
  const discMat = material(shader.vinyl,{...lighting,art:u(null),angle:u(0)});
  mesh(record,new T.BoxGeometry(side,side,.072),box,-.405,0,.04);
  mesh(record,plane(side,side),sleeveMat,-.405,0,.077);
  // Real disc and jacket thickness, independent of the printed surfaces.
  mesh(record,new T.CylinderGeometry(1.064,1.064,.024,112),black,.445,0,-.015).rotation.x=Math.PI*.5;
  mesh(record,new T.RingGeometry(.012,1.064,112),discMat,.445,0,-.002);
  const light = new T.PointLight(0xffffff,1,6,2);
  light.position.set(.4,3.8,1.35);
  moving.add(light);
  let current;
  return function place(n, offset, spacing, time, textures, tint, enabled) {
    root.visible=countVisible(index);
    const delta = n-offset;
    const focus = 1-T.MathUtils.smoothstep(Math.abs(delta),.08,1.05);
    const item = textures.track;
    const shift = time*.56 + n*1.1;
    root.position.x=n*spacing;
    wall.scale.x=wallUniforms.span.value=spacing+.01;
    moving.position.z=-recess*(1-focus);
    record.position.y=height+(enabled ? .029*Math.sin(shift) : 0);
    record.rotation.y=-.062+T.MathUtils.clamp(delta,-1,1)*.29+(enabled ? Math.sin(shift)*.032 : 0);
    record.rotation.x=-.028+(enabled ? Math.sin(shift*.65)*.012 : 0);
    discMat.uniforms.angle.value=time*.32;
    if (item!==current || discMat.uniforms.art.value!==textures.image) {
      current=item;
      discMat.uniforms.art.value=textures.image;
      sleeveMat.uniforms.art.value=textures.print;
    }
    const half = Math.min(2.42,spacing*.46);
    strips[0].position.x = -half; strips[1].position.x = half;
    fog.scale.x=Math.min(1,spacing*.19);
    plinth.scale.x=Math.min(1,spacing/3.62);
    lighting.focus.value=focus;
    const col = lighting.lightColor.value.copy(textures.color).lerp(tint,.09);
    edge.color.copy(col).lerp(new T.Color(1,1,1),.33).multiplyScalar(.64+.46*focus);
    light.color.copy(col); light.intensity=2.5+focus*4;
    record.visible = plinth.visible = fog.visible = Math.abs(delta)<1.9;
    // Keep shader light counts stable when a station enters the frustum.
    light.visible = index>0 && index<4;

  };
}

function dust(group) {
  const points = new T.BufferGeometry(), vertices=[], randoms=[];
  for(let i=0;i<1250;i++){
    vertices.push(Math.random(),Math.random(),Math.random());
    randoms.push(Math.random());
  }
  points.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  points.setAttribute('seed',new T.Float32BufferAttribute(randoms,1));
  const uniforms={time:u(0), eye:u(0), extent:u(30), pixel:u(1)};
  const mat = new T.ShaderMaterial({
    uniforms,...glow,
    vertexShader:`
      attribute float seed;
      uniform float time, eye, extent, pixel;
      varying float strength;
      void main(){
        vec3 p=position;
        p.x=mod(p.x*extent-eye+.5*extent,extent)-.5*extent+eye+.08*sin(seed*22.+time*.35);
        p.y=fract(p.y+time*(.003+.002*seed))*6.5;
        p.z=p.z*10.-7.;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(pixel*(.9+seed*1.75)*7./-v.z,1.,4.);
        strength=(.12+.54*seed*seed)*(.74+.26*sin(time*.8+seed*32.));
      }`,
    fragmentShader:`
      varying float strength;
      void main() {
        vec2 p=gl_PointCoord-.5;
        float a=1.-smoothstep(.03,.25,dot(p,p));
        gl_FragColor=vec4(1.,.85,.88,a*strength);
      }`
  });
  const field = new T.Points(points,mat); field.frustumCulled=false;
  group.add(field);
  return uniforms;
}

export async function createRoom(canvas,context,get,count,refresh) {
  const renderer = new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setClearColor(.0,1);
  let failed=false;
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    failed=true;
    console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));
  };
  const scene=new T.Scene(), set=new T.Group();
  scene.add(set);
  scene.background = rgb('#070610');
  const camera = new T.PerspectiveCamera(46,1,.1,65);
  camera.position.set(0,.925,distance);
  const mirror = new T.WebGLRenderTarget(1,1,{
    minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,
  });
  const ambient = new T.HemisphereLight(0xffe6ff,0x645182,1.35);
  set.add(ambient);
  const lighting = {lightColor:u(new T.Color()),resolution:u(new T.Vector2()),reflection:u(mirror.texture),spacing:u(1),depth:u(0)};
  const ground=mesh(scene,plane(110,25),material(shader.floor,lighting),0,0,3.99);
  ground.rotation.x=-Math.PI*.5;
  const stars=dust(set);
  const slots=Array.from({length:5},(_,i)=>booth(set,i,index=>count>1 || index===2));
  const loader=new T.TextureLoader(), cache=new Map();
  let disposed=false, spacing, geometry, dpr, lastTime=0, slow=0;
  const temp = new T.DataTexture(new Uint8Array([36,19,45,255]),1,1);
  temp.needsUpdate=true;
  const textures = track => {
    if (cache.has(track)) return cache.get(track);
    const data={track,image:temp,print:temp,color:rgb(track.accent)};
    data.ready=loader.loadAsync(track.cover).then(texture=>{
      if(disposed || cache.get(track)!==data) {texture.dispose();return;}
      data.image=texture;
      data.print=track.demo ? new T.CanvasTexture(sleeve(texture.image,track)) : texture;
      data.print.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      data.print.needsUpdate=true;
      refresh?.();
    }).catch(()=>{ /* Keep the rest of the room usable if a cover goes missing. */ });
    cache.set(track,data);
    return data;
  };
  await Promise.all([-1,0,1].map(i=>textures(get(i)).ready));

  function sizeBuffers() {
    renderer.setPixelRatio(dpr);
    renderer.setSize(geometry.w,geometry.h,false);
    renderer.getDrawingBufferSize(lighting.resolution.value);
    const scale=Math.min(.48,800/geometry.w);
    mirror.setSize(Math.ceil(geometry.w*scale),Math.ceil(geometry.h*scale));
    stars.pixel.value=dpr;
  }

  function resize(layout) {
    if (geometry && Object.keys(layout).every(k=>layout[k]===geometry[k])) return;
    geometry=layout;
    const {w,h,x,y,spread,size}=layout;
    dpr=Math.min(devicePixelRatio,1.65,Math.sqrt(2350000/(w*h)));
    sizeBuffers();
    const px = size / side;
    const horizon = y+(height-camera.position.y)*px;
    camera.aspect=w/h;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*distance*px)));
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=1-2*x/w;
    camera.projectionMatrix.elements[9]=2*horizon/h-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    spacing=spread/px*(distance+recess)/distance;
    lighting.spacing.value=spacing;
    stars.extent.value=Math.max(16,3.2*spacing);
  }
  function draw(position, time, motion, now) {
    // Limit pixel fill on high-DPI phones, then adapt if sustained frames are slow.
    if (lastTime && now-lastTime>24 && now-lastTime<220) slow++;
    else slow=Math.max(0,slow-1);
    lastTime=now;
    if(slow>30 && dpr>.8){dpr=Math.max(.8,dpr*.8);slow=0;sizeBuffers();}
    const nearest=Math.round(position), p=position-Math.floor(position);
    camera.position.x=position*spacing;
    camera.position.z=distance+.36*Math.sin(p*Math.PI)**2;
    stars.eye.value=camera.position.x;
    stars.time.value=time;
    const tint=lighting.lightColor.value;
    tint.copy(textures(get(Math.floor(position))).color).lerp(textures(get(Math.ceil(position))).color,p);
    lighting.depth.value=recess*T.MathUtils.smoothstep(Math.abs(position-nearest),.08,1.05);
    const loaded=new Set();
    for(let i=0;i<slots.length;i++){
      const n=nearest+i-2;
      const item=get(n);
      loaded.add(item);
      slots[i](n,position,spacing,time,textures(item),tint,motion);
    }
    for(const [item,data] of cache) if(!loaded.has(item)){
      if(data.image!==temp) data.image.dispose();
      if(data.print!==temp) data.print.dispose();
      cache.delete(item);
    }
    ground.position.x=camera.position.x;
    // A lower-resolution mirrored geometry pass captures every live exhibit,
    // its lights and edge highlights, then blurs them over the rough floor.
    ground.visible=false;
    set.scale.y=-1;
    renderer.setRenderTarget(mirror);
    renderer.render(scene,camera);
    set.scale.y=1;
    ground.visible=true;
    renderer.setRenderTarget(null);
    renderer.render(scene,camera);
    if (failed) throw Error('A gallery shader failed to compile');
  }

  function dispose() {
    disposed=true;
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    for(const data of cache.values()){data.image.dispose();data.print.dispose();}
    temp.dispose();mirror.dispose();renderer.dispose();
  }
  return {resize,draw,dispose};
}
