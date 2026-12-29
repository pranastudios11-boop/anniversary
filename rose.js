// The opening scene: one rose whose petals are written with "I love you". createRose(gl, unit) returns {draw}.
const LOVE = ['I love you','Je t’aime','Te amo','Ti amo','Eu te amo','Ich liebe dich','我爱你','사랑해','愛してる','Я тебя люблю',
 'أحبك','நான் உன்னை காதலிக்கிறேன்','मैं तुमसे प्यार करता हूँ','నేను నిన్ను ప్రేమిస్తున్నాను','ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു','ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ',
 'আমি তোমাকে ভালোবাসি','माझं तुझ्यावर प्रेम आहे','હું તને પ્રેમ કરું છું','ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ','Σ’ αγαπώ','Seni seviyorum','Ik hou van jou','Jag älskar dig',
 'Jeg elsker deg','Kocham cię','Miluji tě','Volim te','Te iubesc','Aku cinta kamu','Mahal kita','Nakupenda','Anh yêu em','ฉันรักคุณ','אני אוהב אותך',
 'Minä rakastan sinua','Szeretlek','دوستت دارم','Tá grá agam duit','Rwy’n dy garu di'];

function createRose(gl){
  let seed = 11; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  //            petals r0  length open
  const LAYERS = [[3,.02,.34,.12],[3,.05,.42,.30],[4,.09,.50,.52],[5,.12,.60,.78],[5,.16,.72,.98],[6,.19,.88,1.18],[6,.21,1.06,1.36]];
  const petals = [];
  LAYERS.forEach(([n,r0,L,open],k) => { for (let p=0;p<n;p++)
    petals.push({A:[(p+k*.37)/n*Math.PI*2+rnd()*.12, k/6, Math.PI/n*1.32, rnd()*6], B:[r0,L,open,.14-k*.022]}); });

  // ---------- petals as smooth surfaces ----------
  const NU = 26, NV = 30, mesh = [], index = [];
  for (const {A,B} of petals){
    const o = mesh.length/10;
    for (let j=0;j<=NV;j++) for (let i=0;i<=NU;i++) mesh.push(i/NU*2-1, j/NV, ...A, ...B);
    for (let j=0;j<NV;j++) for (let i=0;i<NU;i++){ const a = o+j*(NU+1)+i, b = a+NU+1; index.push(a,a+1,b, b,a+1,b+1); }
  }
  // ---------- glitter: kind 0 = on a petal, 1 = stem and leaves, 2 = gold swirl ----------
  const dust = []; const put = (uv,A,B,kind) => dust.push(...uv,...A,...B,rnd(),rnd(),rnd(),kind);
  for (let i=0;i<26000;i++){ const p = petals[Math.min(petals.length-1, Math.floor(Math.pow(rnd(),.6)*petals.length))]; put([rnd()*2-1,Math.sqrt(rnd())],p.A,p.B,0); }
  const stemX = y => .15*Math.sin((.2-y)*1.5);
  const green = (p,l) => put([0,0],[...p,0],[.10+.55*l,.36+.56*l,.31+.52*l,0],1);
  for (let i=0;i<7000;i++){ const y = .2-rnd()*2.25, a = rnd()*6.283, r = .021; green([stemX(y)+Math.sin(a)*r,y,Math.cos(a)*r], .25+.6*rnd()*Math.max(0,Math.sin(a+.8))); }
  for (const [y,dir,len,rise,wid] of [[-.42,1,.86,.42,.13],[-.62,-1,.5,.5,.12],[-1.0,-1,.72,.3,.13],[-1.5,1,.66,.6,.14]])
    for (let i=0;i<6500;i++){
      const t = rnd(), s = rnd()*2-1, w = wid*Math.pow(Math.sin(Math.PI*Math.pow(t,.8)),1.15)*s, n = Math.hypot(1,rise);
      const bend = rise*(t-.25*t*t);
      green([stemX(y)+dir*(t*len/n*1.05)-dir*w*rise/n, y+bend*len/n+w/n, .1*t+.06*s*s], (Math.abs(s)<.05 ? .9 : .12+.45*rnd())+(s>0?.12:0));
    }
  for (let s=0;s<5;s++) for (let i=0;i<500;i++){   // sepals under the flower
    const a = s*1.257+.4, t = rnd(), w = (rnd()-.5)*.09*(1-t), r = .03+.3*t;
    green([Math.sin(a)*r+Math.cos(a)*w, .2-.02-.16*t*t, Math.cos(a)*r-Math.sin(a)*w], .2+.5*rnd());
  }
  for (let i=0;i<7000;i++) put([0,0],[rnd(),(rnd()+rnd()-1),(rnd()+rnd()-1),(rnd()+rnd()-1)],[0,0,0,0],2);

  const COMMON = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 uv; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec4 R;
uniform vec2 view; uniform vec3 cam; uniform float unit, zoom, yaw, pitch, roll, bloom, form, scatter, T, time, dpr, read;
vec3 petal(vec2 q){
  float u=q.x, v=q.y*(1.-.17*u*u-.04*abs(sin(u*3.5+A.w))), k=A.y;
  float o=clamp(bloom*1.5-(1.-k)*.5,0.,1.); o=o*o*(3.-2.*o);
  float r=B.x*mix(.6,1.,o), h=B.w, d=v/12.;
  for(int i=0;i<12;i++){ float x=(float(i)+.5)*d;
    float op=B.z*pow(x,.65)+smoothstep(.74,1.,x)*.42*B.z, cl=mix(.85,-.6,x)*(.3+.6*k);
    float th=mix(cl,op,o); r+=sin(th)*B.y*d; h+=cos(th)*B.y*d*mix(.85,1.,o); }
  float a=A.x+u*A.z; r+=.03*u+.03*v*sin(u*5.+A.w)*o; h+=.035*v*sin(u*4.+A.w*2.)*o;
  r=max(r,.004); return vec3(sin(a)*r,h+.2,cos(a)*r);
}
vec3 turn(vec3 p){ float c=cos(yaw),s=sin(yaw); p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); c=cos(pitch); s=sin(pitch); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
vec2 project(vec3 p, out float k){ k=7./max(1.,7.-(p.z-cam.z)); vec2 s=(p.xy-cam.xy)*k*unit*zoom; float c=cos(roll),n=sin(roll); return vec2(c*s.x-n*s.y,n*s.x+c*s.y); }
`;
  const PVS = COMMON+`out vec3 n; out vec2 q, tx; flat out float seed;
void main(){ q=uv; vec3 p=turn(petal(uv)); float e=.02;
  vec3 du=turn(petal(uv+vec2(e,0)))-turn(petal(uv-vec2(e,0))), dv=turn(petal(uv+vec2(0,e)))-turn(petal(uv-vec2(0,e)));
  n=cross(dv,du); seed=A.w+A.x*7.; float k; vec2 s=project(p,k);
  tx=vec2(uv.x*A.z*(B.x+B.y*.62)*.62+fract(A.w*3.7), uv.y*B.y*.62+fract(A.w*1.9));
  gl_Position=vec4(s/view*2.,clamp(-p.z*.2,-.99,.99),1); }`;
  const PFS = `#version 300 es
precision highp float; uniform sampler2D words; uniform float form, read, glow; in vec3 n; in vec2 q, tx; flat in float seed; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  if(hash(floor(q*vec2(110,150))+floor(seed*31.))>form) discard;
  vec3 m=normalize(n); bool inside=m.z>0.; float light=.16+1.0*pow(abs(dot(m,normalize(vec3(-.45,.75,.5)))),1.7);
  float v=q.y; vec3 c=mix(vec3(.13,0.,.025),vec3(.93,.10,.20),smoothstep(.1,1.05,v));
  c*=light*(inside?1.:.9); c+=vec3(1.,.42,.48)*(smoothstep(.82,1.,v)*.6+smoothstep(.965,1.,v)*.5);
  c+=vec3(.5,.05,.12)*pow(1.-abs(m.z),3.)*.8;
  vec4 w=texture(words,vec2(inside?tx.x:-tx.x,tx.y));
  c=mix(c,vec3(.045,.004,.018)+c*.07,read);
  c+=w.rgb*mix(.26+.2*glow,1.12,read)*(inside?1.:.6);
  o=vec4(c,1); }`;
  const DVS = COMMON+`out vec4 col;
void main(){
  float g=clamp((T-R.x*1.3)/2.6,0.,1.); g=1.-pow(1.-g,3.); float k,size,a=1.; vec3 p,c;
  vec3 drift=(R.xyz-.5)*vec3(1.,1.,1.);
  if(R.w<.5){ p=petal(uv); c=mix(vec3(.8,.08,.22),vec3(1.,.55,.66),uv.y*R.y); a=mix(1.,.0,smoothstep(.55,1.,form))+scatter; a=min(a,1.)*smoothstep(0.,.5,T);
    p+=drift*(1.-g)*1.5; size=.012; }
  else if(R.w<1.5){ p=A.xyz; c=B.rgb*(.75+.35*sin(time*2.+R.x*40.)); p+=drift*(1.-g)*.8; p.xy+=vec2(sin(R.y*30.),cos(R.z*30.))*.12*(1.-g); size=.0115; a=smoothstep(0.,.6,T); }
  else { float t=A.x, h=t*12.6+time*.5; float w=.05+.05*sin(t*9.); p=vec3(sin(h)*1.05,-1.75+2.9*t,cos(h)*1.05)+A.yzw*w*1.6;
    c=vec3(1.,.66,.34); a=(.25+.75*pow(.5+.5*sin(time*3.+R.x*60.),3.))*smoothstep(.2,1.6,T-t*1.6)*(1.-.75*smoothstep(7.,10.,T))*(1.-read); size=.010; }
  vec2 s=project(turn(p),k); vec3 q=turn(p);
  float d=clamp(scatter*1.5-R.x*.5,0.,1.);
  float an=R.y*6.283+time*.3, rr=sqrt(R.z)*min(view.x,view.y)*.62;
  s=mix(s,vec2(cos(an),sin(an))*rr,d*d); a*=1.-smoothstep(.35,1.,d);
  float px=clamp(size*unit*min(zoom,1.6)*k,1.,3.2)*dpr;
  if(a<.01) { gl_Position=vec4(2,2,2,1); gl_PointSize=0.; col=vec4(0); return; }
  col=vec4(c*a,1); gl_PointSize=px;
  gl_Position=vec4(s/view*2.,clamp(-q.z*.2-.004,-.99,.99)*(1.-step(.001,d)*.999),1); }`;
  const DFS = `#version 300 es
precision highp float; in vec4 col; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; o=vec4(col.rgb*(1.-.6*r),1); }`;
  // ---------- night sky and the glow behind the flower ----------
  const SVS = `#version 300 es
precision highp float; precision highp int; uniform vec2 view; uniform float time, dpr, amount; out vec3 c; 
float hash(uint n){ n=(n^61u)^(n>>16); n*=9u; n^=n>>4; n*=0x27d4eb2du; n^=n>>15; return float(n>>8)/16777216.; }
void main(){ uint i=uint(gl_VertexID)*5u; float a=hash(i),b=hash(i+1u),s=hash(i+2u),h=hash(i+3u),w=hash(i+4u);
  gl_Position=vec4(a*2.-1.,fract(b+time*.0012*(1.+s))*2.-1.,.99,1); gl_PointSize=(3.+17.*pow(s,5.))*dpr;
  c=mix(vec3(1.,.8,.62),vec3(.72,.85,1.),step(.35,h))*(.45+.55*sin(time*(.6+w)+h*40.)*.8+.2)*amount; }`;
  const SFS = `#version 300 es
precision highp float; in vec3 c; out vec4 o; void main(){ vec2 q=abs(gl_PointCoord*2.-1.); float r=length(q);
  float a=exp(-r*r*22.)+.5*max(0.,1.-r)*(exp(-q.x*22.)+exp(-q.y*22.)); o=vec4(max(vec3(0),c)*a,0); }`;
  const AVS = `#version 300 es
out vec2 q; void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(q,.999,1); }`;
  const AFS = `#version 300 es
precision highp float; in vec2 q; uniform vec2 view, at; uniform float amount, size; out vec4 o;
void main(){ vec2 p=(q*view*.5-at)/size; float a=exp(-dot(p,p)*1.5)*amount; float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)/255.;
  o=vec4(vec3(.30,.02,.10)*a+n*step(.01,a),0); }`;

  const P = makeProgram(gl,PVS,PFS), D = makeProgram(gl,DVS,DFS), S = makeProgram(gl,SVS,SFS), G = makeProgram(gl,AVS,AFS);
  const vaoOf = (arr, sizes) => {
    const v = gl.createVertexArray(), total = sizes.reduce((a,b) => a+b); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    sizes.reduce((o,n,i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,gl.FLOAT,false,total*4,o*4); return o+n; }, 0);
    return v;
  };
  const dustVao = vaoOf(dust,[2,4,4,4]), dustN = dust.length/14, meshVao = vaoOf(mesh,[2,4,4]), empty = gl.createVertexArray();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  // The words, as a seamless sheet that wraps around every petal.
  (function sheet(){
    const W = 2048, rows = 14, H = W/rows, c = document.createElement('canvas'); c.width = c.height = W;
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0,0,W,W); x.textBaseline = 'middle';
    x.font = `700 ${H*.56}px Georgia,"Times New Roman",serif`;
    const tint = ['#ff5f78','#ff86a0','#ffb0cf','#f6a6ff','#ffd9c2','#ff6f86'], bag = []; let last = -1;
    const next = () => { if (!bag.length) bag.push(...LOVE.map((_,i) => [rnd(),i]).sort((a,b) => a[0]-b[0]).map(q => q[1])); return bag.pop(); };
    for (let r=0;r<rows;r++){
      const line = []; let used = 0;
      for (let tries=0;tries<40;tries++){ const s = r%4===1 && !line.length ? LOVE[0] : LOVE[next()], w = x.measureText(s).width; if (used+w+30 > W) continue; line.push([s,w]); used += w; }
      const gap = (W-used)/line.length; let at = r*311%W;
      for (const [s,w] of line){ x.fillStyle = s===LOVE[0] ? '#fff0dc' : tint[Math.floor(rnd()*tint.length)];
        for (const o of [0,-W]) x.fillText(s, at%W+o, (r+.5)*H); at += w+gap; }
    }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  })();

  // Where the camera dives: a spot on the outer petal nearest the viewer.
  const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
  const hero = petals.filter(p => p.A[1]===1).sort((a,b) => Math.abs(wrap(a.A[0]))-Math.abs(wrap(b.A[0])))[0], heroYaw = -wrap(hero.A[0]);
  const spot = (() => { const [r0,L,open,h0] = hero.B, v = .55; let r = r0, h = h0;
    for (let i=0;i<40;i++){ const x = (i+.5)*v/40, th = open*Math.pow(x,.65); r += Math.sin(th)*L*v/40; h += Math.cos(th)*L*v/40; } return [0,h+.2,r]; })();
  const ease = x => { x = Math.min(1,Math.max(0,x)); return x*x*x*(x*(x*6-15)+10); }, mix = (a,b,t) => a+(b-a)*t;

  return {
    sky({view, dpr, time, amount}){
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(S.program); gl.bindVertexArray(empty); gl.uniform2f(S.u.view,...view);
      gl.uniform1f(S.u.time,time); gl.uniform1f(S.u.dpr,dpr); gl.uniform1f(S.u.amount,amount);
      gl.drawArrays(gl.POINTS,0,Math.round(Math.min(260,90+view[0]*view[1]/6000)));
    },
    // T = seconds since the tap; dive 0..1 = from the whole rose into the words; scatter 0..1 = turning to dust
    draw({view, dpr, T, time, dive, scatter, calm}){
      if (T < 0) return;
      const near = ease(dive*1.7), z = ease((dive-.12)/.7), bloom = Math.max(ease((T-2.4)/5), Math.min(1,dive*6));
      const form = Math.max(Math.min(1,Math.max(0,(T-1.6)/2.4)), Math.min(1,dive*12))*(1-Math.min(1,scatter*2.2));
      const wide = view[0] > view[1], unit = Math.min(view[1]*(wide?.70:.74)/3.5, view[0]*.93/2.3);
      const yaw = mix(calm ? .2 : .2+.38*Math.sin(T*.32), heroYaw, near), pitch = mix(mix(.16,.62,ease((T-4)/6)), 1.02, near), roll = -.13*z;
      const c = Math.cos(pitch), s = Math.sin(pitch), home = [0, mix(-.52,-.34,ease((T-4)/6))+(wide?.26:0), 0];
      const goal = [spot[0], c*spot[1]-s*spot[2], s*spot[1]+c*spot[2]];
      const cam = home.map((h,i) => mix(h, goal[i], near)), read = ease((dive-.45)/.4);
      const zoom = Math.pow(Math.min(view[0],view[1]*.7)/unit/.55, z);   // about a third of a petal fills the screen
      const vals = {unit, zoom, yaw, pitch, roll, bloom, form, scatter, T, time, dpr, read, glow:.5+.5*Math.sin(time*.8)};
      gl.useProgram(G.program); gl.bindVertexArray(empty); gl.uniform2f(G.u.view,...view);
      gl.uniform2f(G.u.at, 0, (c*.55-cam[1])*unit*Math.min(zoom,2)); gl.uniform1f(G.u.size, unit*1.25*Math.min(zoom,2));
      gl.uniform1f(G.u.amount, Math.min(1,T/3)*(1-read)*(1-scatter)); gl.drawArrays(gl.TRIANGLES,0,3);

      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      for (const [prog,v] of [[P,meshVao],[D,dustVao]]){
        if (prog===P && form<=0) continue;
        gl.useProgram(prog.program); gl.bindVertexArray(v);
        gl.uniform2f(prog.u.view,...view); gl.uniform3f(prog.u.cam,...cam);
        for (const k in vals) gl.uniform1f(prog.u[k], vals[k]);
        if (prog===P){ gl.uniform1i(P.u.words,4); gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0); }
        else { gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.depthMask(false); gl.drawArrays(gl.POINTS,0,dustN); gl.depthMask(true); }
      }
      gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
    }
  };
}
function makeProgram(gl, vs, fs){
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  return {program, u: new Proxy({}, {get:(m,k) => m[k] ??= gl.getUniformLocation(program,k)})};
}
