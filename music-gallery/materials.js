// The room uses a display-referred palette. These materials write the same
// colors in the planar reflection pass and in the main view.
export const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 world;
  varying vec3 local;
  void main() {
    vUv = uv;
    local = position;
    vec4 p = modelMatrix * vec4(position,1.);
    world = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
const common = /* glsl */ `
  varying vec2 vUv;
  varying vec3 world;
  varying vec3 local;
  uniform vec3 lightColor;
  uniform float focus;
  float sq(float x) {return x*x;}
  float hash(vec2 p) {
    vec3 u = fract(p.xyx * vec3(.1031, .11369, .13787));
    u += dot(u,u.yzx+19.19);
    return fract((u.x+u.y)*u.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
`;

export const wall = common + /* glsl */ `
  uniform float span;
  void main(){
    float x=local.x, y=local.y+5.;
    float d=abs(x)/span;
    float haze = .65 + noise(vec2(x*.94,y*.77))*.30 + noise(local.xy*4.)*.09;
    float grad = exp(-sq((y-.4)/4.3));
    vec3 bg = mix(vec3(.021,.017,.043), vec3(.057,.038,.105),grad);
    vec3 lamp=lightColor*(.78+.22*focus);
    float arch = .082*exp(-sq(x/3.5)-sq((y-1.6)/3.3));
    arch += .115*exp(-sq(x/4.5)-sq((y-.38)/1.28));
    // Vertical fins, with a narrow edge facing the lamp.
    float fold = fract((abs(x)+.3)*2.1);
    float fins=pow(1.-fold,6.)+smoothstep(.97,.999,fold);
    float edge=smoothstep(.15,.43,d);
    vec3 col=bg+lamp*arch*haze;
    col+=lamp*edge*grad*.05*fins;
    col*=1.-edge*.42*fold;
    col+=lamp*.13*exp(-y*4.)*(.25+.75*haze);
    col+=.014*(hash(gl_FragCoord.xy)-.5);
    gl_FragColor=vec4(col,1.);
  }`;

export const beam = common + /* glsl */ `
  void main() {
    float x=local.x;
    float y=local.y+4.;
    float q = abs(x)/max(.18,3.8-y*.52);
    float mist = .7+.24*noise(vec2(x*.8,y*1.6))+.13*noise(vec2(x*4.,y*5.));
    float rays = .75+.18*noise(vec2(q*22.,3.))+.07*noise(vec2(q*82.,.2));
    float cone = (.095+.095*focus)*exp(-2.*sq(q))*rays;
    cone += .035*(1.-smoothstep(.63,.8,q));
    float fog = .15*exp(-sq(x/3.)-sq((y-1.35)/1.3));
    float bounce = .20*exp(-sq(x/2.5)-sq(y/.57));
    float falloff = (1.-smoothstep(3.2,6.1,y)) * (1.-smoothstep(3.,4.7,abs(x)));
    gl_FragColor=vec4(lightColor*(cone+fog+bounce)*falloff*mist,1.);
  }`;

export const strip = common + /* glsl */ `
  void main() {
    float x=abs(local.x), y=vUv.y;
    float core=1.-smoothstep(.006,.021,x);
    float halo=.38*exp(-x*16.)+.13*exp(-x*4.);
    float f = (1.-smoothstep(.5,.99,y))*(.36+.64*exp(-sq(y/.5)));
    vec3 c = (mix(lightColor,vec3(1),.6)*core + lightColor*halo)*f;
    gl_FragColor=vec4(c*(.63+.19*focus),1.);
  }`;

export const floor = common + /* glsl */ `
  uniform vec2 resolution;
  uniform sampler2D reflection;
  uniform float spacing;
  uniform float camX;
  uniform float depth;
  void main() {
    vec2 p = world.xz;
    vec2 uv=gl_FragCoord.xy/resolution;
    float nearV= smoothstep(-3.,4.,p.y);
    float grain = hash(floor(p*vec2(220.,630.)));
    float streak = noise(p*vec2(11.,220.));
    float rough = noise(p*vec2(2.,33.));
    vec2 bend = vec2(grain-.5, (streak-.5)*1.3 + rough*.64-.28);
    uv+=bend*(.004+.028*nearV);
    vec3 reflected=texture2D(reflection,uv,.7+nearV*2.7).rgb;
    float fresnel=1.-smoothstep(-2.,5.,p.y);
    vec3 base = vec3(.047,.036,.078)+lightColor*.035;
    vec3 color=base + reflected*(.24+.42*fresnel)*(.72+.42*streak);
    // Satin stone flecks, perspective joints and small reflected light pools.
    float glint = (.45*grain+.55*streak);
    vec2 line=abs(fract(p*vec2(.45,.65)+.5)-.5);
    float joints=1.-smoothstep(.0,.006,min(line.x,line.y));
    color *= 1.-.5*joints;
    float sx=mod(p.x+spacing*.5,spacing)-spacing*.5;
    float z=p.y+depth;
    float ao=exp(-sq(sx/1.94)-sq(z/1.91));
    float pool=exp(-sq(sx/2.78)-sq((z+.65)/3.4));
    color += lightColor*pool*.13*(glint+.51);
    color *= 1.-.86*ao;
    color += (glint-.5)*.056;
    gl_FragColor=vec4(color,1.);
  }`;

export const vinyl = common + /* glsl */ `
  uniform sampler2D art;
  uniform float angle;
  void main() {
    vec2 p=local.xy/1.064;
    float r=length(p);
    float a=atan(p.y,p.x);
    vec3 color;
    float rotation=angle*.12;
    if (r<.321) {
      vec2 uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
      color = texture2D(art,uv*1.5+.5).rgb*.88+lightColor*.08;
      color+=.26*(1.-smoothstep(.0,.006,abs(r-.297)));
      color+=.3*(1.-smoothstep(.0,.011,abs(r-.068)));
      if(r<.036)color=vec3(.039);
    } else {
      float fan=cos(2.*a+1.53+sin(rotation)*.3);
      float streak=.095*pow(.5+.5*fan,3.)+.31*pow(.5+.5*fan,28.);
      streak+=.13*pow(.5+.5*cos(a*3.+.81),17.);
      float grooves=.5+.5*sin(r*738.+sin(a+angle)*.98);
      float fine=.5+.5*sin(r*349.+.67);
      float tracks=pow(.5+.5*cos(r*62.),32.);
      color = vec3(.042,.038,.058) + vec3(.024)*fine;
      color += (.62*vec3(1.)+.38*lightColor)*streak*(.7+grooves*.41);
      color += lightColor*(.06*grooves+.07*tracks+.075*r);
      if(r<.385)color*=.55;
      if(r>.971)color=vec3(.025)+lightColor*(.14+.34*streak);
      color+=mix(lightColor,vec3(1.),.4)*smoothstep(.986,1.,r)*.64;
      color*=smoothstep(-.04,.28,p.x+.43);
    }
    gl_FragColor=vec4(color*(.68+focus*.36),1.);
  }`;

export const print = common + /* glsl */ `
  uniform sampler2D art;
  void main(){
    vec2 p=vUv;
    vec3 image = texture2D(art,p).rgb;
    float e = min(min(p.x,1.-p.x),min(p.y,1.-p.y));
    vec3 rim = mix(vec3(1.),lightColor,.46)*(1.-smoothstep(.0,.005,e));
    float sheen = pow(max(.0,1.-abs(p.x-p.y+.52)),12.);
    vec3 color = image*(.69+.36*focus) + lightColor*(.018+sheen*.063);
    color += rim*(.19+.45*p.y);
    gl_FragColor=vec4(color,1.);
  }`;

export const podium = common + /* glsl */ `
  void main(){
    vec2 st = local.xy / 1.76;
    float radius=length(st);
    vec3 color=vec3(.029,.023,.046) + lightColor*(.067+.04*radius);
    float ao=exp(-sq(st.x/.7)-sq((st.y-.02)/.27));
    color *= 1.-ao*.95;
    color += lightColor*(.22+.24*focus)*pow(radius,19.);
    color += lightColor*.22*pow(radius,75.);
    color+=.028*(hash(gl_FragCoord.xy)-.5);
    gl_FragColor=vec4(color,1.);
  }`;
