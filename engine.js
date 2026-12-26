// Scene renderer (WebGL2). Every scene is a pure function of u in [0,1), so a video of one loop joins end to start.
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 res; uniform float u, unit; uniform int mode; // 0 photo galaxy, 1 particle galaxy, 2 own picture
uniform sampler2D tex; uniform vec4 disc; // centre x,y  position angle  axis ratio
uniform vec4 mo;   // flow, drift, loops, direction
uniform vec4 look; // scale, offset x, star amount, brightness
uniform vec3 tint; uniform float picAsp, grain, oy;
out vec4 o;
const float TAU=6.2831853;
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+1.).x,f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 starCol(float t){ return t<.5 ? mix(vec3(1.,.72,.5),vec3(1.,.95,.88),t*2.) : mix(vec3(1.,.95,.88),vec3(.66,.8,1.),t*2.-1.); }
// one star per cell, kept away from the cell edge so its glow never gets cut
vec3 stars(vec2 p,float cells,float seed,float dens,float rad,float glow){
  vec2 g=p*cells, c=floor(g), f=fract(g); vec3 r=h3(c+seed), q=h3(c*1.7+seed+71.);
  if(r.z>dens) return vec3(0.);
  float mag=pow(q.x,5.); vec2 d=(f-(.25+.5*r.xy))/cells; float l=length(d)/unit;
  float tw=1.+.32*sin(TAU*(u*floor(2.+q.y*6.)+q.z));
  float rr=rad*(.55+1.1*mag), core=exp(-l*l/(rr*rr));
  float lim=.25/cells/unit, halo=glow*mag*pow(max(0.,1.-l/lim),4.);
  return starCol(q.y)*(core*(.16+1.5*mag)+halo)*tw;
}
vec3 sky(vec2 p,vec2 dr){
  float a=fbm(p*1.3+4.+dr*.6), b=fbm(p*2.7+a*1.6+dr);
  vec3 c=tint*.055*smoothstep(.42,.85,b)*smoothstep(.3,.75,a);
  c+=stars(p+dr*.35,70.,3.,.50,.75,0.);
  c+=stars(p+dr*.6,30.,17.,.34,1.05,.05);
  c+=stars(p+dr,9.,41.,.42,1.5,.22);
  c+=stars(p+dr*1.5+7.3,3.1,90.,.35,2.3,.4);
  return c;
}
vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
vec3 gal(vec2 uv){ return texture(tex,uv).rgb; }
// fine points that follow the light in the photo, so detail stays crisp at 4K
vec3 grit(vec2 uv,vec3 c,float k){
  float l=max(c.r,max(c.g,c.b)), m=smoothstep(.10,.55,l)*(1.-smoothstep(.75,1.,l)); if(m<=0.) return c;
  vec2 g=uv*k, ce=floor(g); vec3 r=h3(ce+9.); vec2 d=(fract(g)-(.22+.56*r.xy))/k*look.x; float q=length(d)/unit;
  float s=exp(-q*q/.75)*pow(r.z,7.);
  return c+mix(c/l,vec3(1.),.35)*s*m*.6*grain;
}
void main(){
  vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y); float mn=min(res.x,res.y);
  vec2 p=(f-.5*res)/mn-vec2(0.,oy); float w=TAU*u; vec2 dr=.018*mo.y*vec2(cos(w),sin(w));
  float zo=1.+.035*mo.y*(1.-cos(w)); vec3 c;
  if(mode==2){
    float a=res.x/res.y; vec2 q=(f/res-.5)/(1.03*zo+.03*mo.y)+dr*.5;
    q=a>picAsp?vec2(q.x,q.y*picAsp/a):vec2(q.x*a/picAsp,q.y);
    c=gal(clamp(q+.5,0.,1.))*look.w;
  } else if(mode==1){
    vec4 g=texture(tex,vec2(f.x/res.x,1.-f.y/res.y)); vec3 e=g.rgb*exp(-g.a*vec3(.7,1.,1.35))*look.w;
    vec3 b=sky(p,dr)*look.z; c=1.-exp(-e*1.25); c=mix(c,c*c*(3.-2.*c),.35); c+=b*(1.-.85*max(c.r,max(c.g,c.b)));
  } else {
    vec2 v=(p-vec2(look.y,0.))/zo; v=turn(v,.012*mo.y*sin(w));
    vec2 uv=v/look.x+disc.xy; vec3 g=vec3(0.);
    vec2 d=turn(uv-disc.xy,-disc.z); d.y/=disc.w; float r=length(d);
    float am=mo.x*mo.w*.62/(1.+r*7.)*smoothstep(0.,.03,r)*smoothstep(.62,.35,r);
    float k=mix(260.,330.,.5);
    if(abs(mo.x)>0.){
      for(int i=0;i<2;i++){ float ph=fract(u*mo.z+.5*float(i)); vec2 e=turn(d,-(ph-.5)*am); e.y*=disc.w; e=turn(e,disc.z)+disc.xy;
        g+=grit(e,gal(e),k)*(1.-abs(2.*ph-1.)); }
    } else g=grit(uv,gal(uv),k);
    vec2 ed=abs(uv-.5); g*=step(max(ed.x,ed.y),.5);
    float l=max(g.r,max(g.g,g.b)); g=mix(vec3(dot(g,vec3(.3,.59,.11))),g,1.14)*look.w*1.08; g=max(g,0.);
    c=g+sky(p,dr)*look.z*(1.-.9*smoothstep(.05,.5,l));
  }
  c=min(c,vec3(1.))+(h3(gl_FragCoord.xy).x-.5)/255.;
  o=vec4(c,1.);
}`;

const PVS = `#version 300 es
in vec4 a; in vec4 b; // a: radius, angle, height, copies   b: r,g,b, size(+)/dust(-)
uniform vec2 res; uniform float u,inc,rot,wind,ecc,size,ox,oy,spin; out vec4 col; out float soft;
float kick;
vec2 orb(float r,float t){ float e=mix(1.,ecc,smoothstep(.03,.2,r)*(1.-.6*smoothstep(.7,1.,r)));
  float k=-wind*r+kick; vec2 q=vec2(cos(t),sin(t)*e)*r; return vec2(cos(k)*q.x-sin(k)*q.y,sin(k)*q.x+cos(k)*q.y); }
void main(){
  kick=.42*sin(a.z*91733.)*smoothstep(.05,.3,a.x);
  float r=a.x,t=a.y+spin*6.2831853/a.w*u; vec2 p=orb(r,t);
  vec2 da=(orb(r+.012,t)-orb(max(r-.012,0.),t))/.024, dt=(orb(r,t+.02)-orb(r,t-.02))/.04;
  float J=abs(da.x*dt.y-da.y*dt.x)/max(r,.01), arm=clamp(pow(.62/max(J,.1),.95),.3,3.4);
  float inArm=smoothstep(.06,.22,r); arm=mix(1.,arm,inArm);
  float c=cos(rot),s=sin(rot); vec3 q=vec3(c*p.x-s*p.y,s*p.x+c*p.y,a.z);
  float ci=cos(inc),si=sin(inc); vec2 v=vec2(q.x,q.y*ci+q.z*si); float z=q.y*si-q.z*ci, per=1./(1.+z*.28);
  float mn=min(res.x,res.y), sc=size*mn*per;
  gl_Position=vec4((v*sc+vec2(ox*mn,-oy*mn))*2./res,0.,1.);
  float px=abs(b.w)*mn/1080.*per; float ps=max(px,1.4); gl_PointSize=ps; soft=b.w>14.||b.w<0.?1.:0.;
  float k=arm*(px*px)/(ps*ps)*(soft>.5?1.:mix(.5,1.6,fract(a.y*57.3)));
  col=b.w<0.?vec4(0.,0.,0.,b.x*arm):vec4(b.rgb*k,0.);
}`;
const PFS = `#version 300 es
precision highp float; in vec4 col; in float soft; out vec4 o;
void main(){ vec2 d=gl_PointCoord*2.-1.; float l=dot(d,d); if(l>1.) discard;
  float g=soft>.5?(1.-l)*(1.-l):exp(-l*3.2)-.04; o=col*max(g,0.); }`;

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// A model galaxy from a seed. Each orbit holds identical, evenly spaced copies, so moving one copy spacing closes the loop.
function modelFrom(seed) {
  const r = rng(seed * 2654435761 + 7), pal = [[[1, .80, .55], [.52, .68, 1], [1, .36, .50]], [[1, .72, .50], [.44, .78, .96], [1, .45, .36]], [[1, .86, .68], [.66, .64, 1], [1, .42, .66]], [[1, .78, .46], [.60, .84, .92], [1, .40, .44]]];
  return { seed, inc: .55 + r() * .65, rot: r() * 6.28, wind: 4.2 + r() * 3.4, ecc: .60 + r() * .16, core: .75 + r() * .7, pal: pal[Math.floor(r() * 4)], spin: r() < .5 ? 1 : -1 };
}
function particles(m) {
  const r = rng(m.seed + 99), A = [], B = [], [warm, cool, pink] = m.pal, mix = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t);
  const add = (R, cp, h, c, k, s) => { const t0 = r() * 6.2831853; for (let i = 0; i < cp; i++) { A.push(R, t0 + i * 6.2831853 / cp, h, cp); B.push(c[0] * k, c[1] * k, c[2] * k, s) } };
  const cp = R => Math.max(6, Math.round(8 + R * 34));
  const g = () => (r() + r() + r() - 1.5) / 1.5;
  for (let i = 0; i < 5200; i++) { const R = Math.min(1.05, .03 + -Math.log(1 - r() * .97) * .27); if (R > 1.04) continue; const t = Math.min(1, R * 2.1); add(R, cp(R), g() * .018, mix(warm, mix(cool, [1, 1, 1], r() * .55), Math.min(1, t * (.55 + r() * .6))), .26 + Math.pow(r(), 5) * 1.6, 1.5 + Math.pow(r(), 6) * 2.4) }
  for (let i = 0; i < 1300; i++) { const R = Math.pow(r(), 1.9) * .24; add(R, 8, g() * .10 * (1 - R * 3), warm, .16 + r() * .2, 1.6) }
  for (let i = 0; i < 300; i++) { const R = .05 + r() * .85; add(R, cp(R), r() * .002, mix(warm, cool, Math.min(1, R * 1.9)), .026 * Math.exp(-R * 1.2), 60 + r() * 70) }
  for (let i = 0; i < 40; i++) add(r() * .09, 6, 0, warm, .034 * m.core, 80 + r() * 150);
  for (let i = 0; i < 46; i++) { const R = .22 + r() * .62; add(R, cp(R), r() * .002, mix(pink, [1, .8, .85], r() * .3), .10, 15 + r() * 9) }
  for (let i = 0; i < 230; i++) { const R = .10 + r() * .62; add(R - .02, cp(R), r() * .002, [.035, 0, 0], 1, -(22 + r() * 40)) }
  return [new Float32Array(A), new Float32Array(B)];
}

class Engine {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw Error('no webgl2');
    this.p = this.prog(VS, FS); this.q = this.prog(PVS, PFS); this.tex = {}; this.hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.p.id, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  }
  prog(v, f) {
    const gl = this.gl, id = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(id, h) }
    gl.linkProgram(id); if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id)); const loc = {}; return { id, u: n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(id, n) };
  }
  setImage(key, img) {
    if (this.tex[key]) return; const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.tex[key] = t;
  }
  setModel(m) {
    if (this.seed === m.seed) return; const gl = this.gl, [A, B] = particles(m); this.seed = m.seed; this.n = A.length / 4; this.vao = this.vao || gl.createVertexArray(); gl.bindVertexArray(this.vao);
    [['a', A], ['b', B]].forEach(([n, d], i) => { this['b' + i] = this['b' + i] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this['b' + i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const l = gl.getAttribLocation(this.q.id, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0) });
  }
  target(w, h) {
    const gl = this.gl; if (this.fw === w && this.fh === h) return; this.fw = w; this.fh = h; this.ft = this.ft || gl.createTexture(); this.fb = this.fb || gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, this.ft);
    this.hdr ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ft, 0);
  }
  // s: {kind:'photo'|'model'|'own', key, disc, dir, flow, scale, tint, model, asp, move, spin, pos, stars, bright, loops}
  draw(s, u) {
    const gl = this.gl, w = this.cv.width, h = this.cv.height, mn = Math.min(w, h), asp = Math.max(w, h) / mn, mode = { photo: 0, model: 1, own: 2 }[s.kind], room = s.room && s.room !== 'none', oy = room ? (s.room === 'bed' ? (h > w ? -.125 : -.115) : (h > w ? -.07 : -.08)) * h / mn : 0, fit = Math.min(1.25, .66 + .26 * asp) * (room ? .84 : 1);
    const ox = (s.pos || 0) * (w > h ? (w / h - .55) * .32 : .12), up = this.u = (pr, n, ...v) => gl['uniform' + v.length + 'f'](pr.u(n), ...v);
    if (mode === 1) {
      const m = s.model; this.setModel(m); this.target(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.q.id); gl.bindVertexArray(this.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const c = Math.cos(6.2831853 * u);
      up(this.q, 'res', w, h); up(this.q, 'u', u); up(this.q, 'inc', m.inc + .05 * s.move * c); up(this.q, 'rot', m.rot + .07 * s.move * Math.sin(6.2831853 * u)); up(this.q, 'wind', m.wind); up(this.q, 'ecc', m.ecc); up(this.q, 'size', .60 * fit * (1 + .03 * s.move * (1 - c))); up(this.q, 'ox', ox); up(this.q, 'oy', oy); up(this.q, 'spin', s.spin ? m.spin * Math.max(1, Math.round(s.loops / 2)) : 0);
      gl.drawArrays(gl.POINTS, 0, this.n); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const p = this.p; gl.useProgram(p.id); gl.viewport(0, 0, w, h); gl.bindVertexArray(this.quad); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mode === 1 ? this.ft : this.tex[s.key] || null);
    gl.uniform1i(p.u('tex'), 0); gl.uniform1i(p.u('mode'), mode); up(p, 'res', w, h); up(p, 'u', u); up(p, 'unit', 1 / 1080 * Math.max(1, 900 / mn));
    const d = s.disc || [.5, .5, 0, 1]; up(p, 'disc', d[0], d[1], d[2] * Math.PI / 180, d[3]); up(p, 'mo', s.spin ? s.flow || 0 : 0, s.move, s.loops, s.dir || 1); up(p, 'look', (s.scale || 1) * fit, ox, s.stars, s.bright); up(p, 'tint', ...(s.tint || [.6, .5, .7])); up(p, 'picAsp', s.asp || 1); up(p, 'grain', 1); up(p, 'oy', oy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

// ---- Rooms drawn over the scene. The window is a hole that the sky shows through.
const rr = (c, x, y, w, h, r) => c.roundRect(x, y, w, h, r);
function drawRoom(c, w, h, kind, glow) {
  if (!kind || kind === 'none') return; const [R, G, B] = glow.map(v => Math.round(v * 255)), L = a => `rgba(${R},${G},${B},${a})`, m = Math.min(w, h), tall = h > w; c.save();
  if (kind === 'bed') {
    const X = w * (tall ? .09 : .13), W = w - 2 * X, Y = h * .075, H = h * (tall ? .60 : .62), f = m * .014;
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#17131a'); g.addColorStop(.7, '#1f1820'); g.addColorStop(1, '#0c090d'); c.fillStyle = g; c.beginPath(); c.rect(0, 0, w, h); rr(c, X, Y, W, H, m * .012); c.fill('evenodd');
    g = c.createRadialGradient(w / 2, Y + H * .6, m * .2, w / 2, Y + H * .6, Math.max(w, h) * .66); g.addColorStop(0, L(.42)); g.addColorStop(1, L(0)); c.fillStyle = g; c.beginPath(); c.rect(0, 0, w, h); rr(c, X, Y, W, H, m * .012); c.fill('evenodd');
    c.strokeStyle = '#2f2630'; c.lineWidth = f; c.beginPath(); rr(c, X, Y, W, H, m * .012); c.stroke(); c.strokeStyle = L(.45); c.lineWidth = f * .18; c.beginPath(); rr(c, X + f * .5, Y + f * .5, W - f, H - f, m * .008); c.stroke();
    c.fillStyle = '#2a212b'; for (const k of tall ? [1 / 2] : [1 / 3, 2 / 3]) c.fillRect(X + W * k - f * .35, Y, f * .7, H);
    // sill
    c.fillStyle = '#3a2f3a'; c.fillRect(X - f * 2, Y + H + f * .3, W + f * 4, f * 1.7); c.fillStyle = L(.35); c.fillRect(X - f * 2, Y + H + f * .3, W + f * 4, f * .3);
    // curtains
    for (const s of [-1, 1]) { c.save(); if (s > 0) { c.translate(w, 0); c.scale(-1, 1) } const cw = X * 1.12, by = Y + H + m * .05; c.beginPath(); c.moveTo(0, 0); c.lineTo(cw, 0); c.bezierCurveTo(cw * 1.02, by * .45, cw * .62, by * .62, cw * .80, by); c.lineTo(0, by * 1.02); c.closePath(); g = c.createLinearGradient(0, 0, cw, 0); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, i % 2 ? '#3b2833' : '#241820'); c.fillStyle = g; c.fill(); g = c.createLinearGradient(cw * .4, 0, cw, 0); g.addColorStop(0, L(0)); g.addColorStop(1, L(.3)); c.fillStyle = g; c.fill(); c.restore() }
    c.fillStyle = '#4a3b46'; c.fillRect(0, Y * .28, w, f * .5);
    // bed
    const by = h * .80, bx = w * (tall ? .04 : .20), bw = w - 2 * bx; c.fillStyle = '#120d13'; c.fillRect(0, h * .93, w, h * .07);
    for (const k of tall ? [.08, .52] : [.07, .53]) { const px = bx + bw * k, pw = bw * .40, py = by - m * .095, ph = m * .15; g = c.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#77697a'); g.addColorStop(1, '#30262f'); c.fillStyle = g; c.beginPath(); c.moveTo(px + pw * .06, py + ph * .12); c.quadraticCurveTo(px + pw * .5, py - ph * .1, px + pw * .94, py + ph * .12); c.quadraticCurveTo(px + pw * 1.03, py + ph * .5, px + pw * .97, py + ph); c.lineTo(px + pw * .03, py + ph); c.quadraticCurveTo(px - pw * .03, py + ph * .5, px + pw * .06, py + ph * .12); c.fill() }
    c.beginPath(); c.moveTo(bx - m * .02, h); c.lineTo(bx, by + m * .05); c.bezierCurveTo(bx + bw * .2, by - m * .012, bx + bw * .42, by + m * .055, bx + bw * .6, by + m * .02); c.bezierCurveTo(bx + bw * .8, by - m * .01, bx + bw * .95, by + m * .02, bx + bw, by + m * .05); c.lineTo(bx + bw + m * .02, h); c.closePath(); g = c.createLinearGradient(0, by, 0, h); g.addColorStop(0, '#5c4a5a'); g.addColorStop(.35, '#33283a'); g.addColorStop(1, '#17111a'); c.fillStyle = g; c.fill(); g = c.createLinearGradient(0, by, 0, by + m * .1); g.addColorStop(0, L(.34)); g.addColorStop(1, L(0)); c.fillStyle = g; c.fill();
    // plant on the sill
    const qx = X + W * .93, qy = Y + H + f * .4; c.fillStyle = '#0f1512'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .27, l = m * (.13 + .03 * Math.sin(i * 2.3)); c.save(); c.translate(qx, qy - m * .045); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .55, -l * .16, l, 0); c.quadraticCurveTo(l * .55, l * .16, 0, 0); c.fill(); c.restore() } c.fillStyle = '#5a3a36'; c.beginPath(); c.moveTo(qx - m * .035, qy - m * .06); c.lineTo(qx + m * .035, qy - m * .06); c.lineTo(qx + m * .026, qy); c.lineTo(qx - m * .026, qy); c.fill(); c.fillStyle = L(.3); c.fillRect(qx - m * .035, qy - m * .06, m * .07, m * .008);
  } else {
    const X = w * (tall ? .08 : .10), W = w - 2 * X, Y = h * (tall ? .10 : .09), H = h * (tall ? .66 : .66), r = Math.min(W, H) * .24, f = m * .03;
    const hole = () => { c.beginPath(); c.rect(0, 0, w, h); rr(c, X, Y, W, H, r) };
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#262b33'); g.addColorStop(.75, '#1a1e25'); g.addColorStop(1, '#0c0e12'); c.fillStyle = g; hole(); c.fill('evenodd');
    c.strokeStyle = '#11141a'; c.lineWidth = m * .003; for (const x of [.055, .945]) { c.beginPath(); c.moveTo(w * x, 0); c.lineTo(w * x, h); c.stroke() } c.beginPath(); c.moveTo(0, h * .045); c.lineTo(w, h * .045); c.stroke();
    g = c.createRadialGradient(w / 2, Y + H / 2, m * .3, w / 2, Y + H / 2, Math.max(w, h) * .62); g.addColorStop(0, L(.5)); g.addColorStop(1, L(0)); c.fillStyle = g; hole(); c.fill('evenodd');
    c.beginPath(); rr(c, X, Y, W, H, r); c.strokeStyle = '#3c434e'; c.lineWidth = f; c.stroke(); c.strokeStyle = '#12151a'; c.lineWidth = f * .22; c.beginPath(); rr(c, X + f * .42, Y + f * .42, W - f * .84, H - f * .84, r - f * .42); c.stroke(); c.strokeStyle = L(.55); c.lineWidth = f * .07; c.beginPath(); rr(c, X - f * .42, Y - f * .42, W + f * .84, H + f * .84, r + f * .42); c.stroke();
    c.fillStyle = '#5b6573'; const n = 22; for (let i = 0; i < n; i++) { const top = i % 2, k = (Math.floor(i / 2) + .5) / (n / 2); c.beginPath(); c.arc(X + r + (W - 2 * r) * k, top ? Y : Y + H, f * .11, 0, 7); c.fill() }
    // glass reflection
    c.save(); c.beginPath(); rr(c, X, Y, W, H, r); c.clip(); c.fillStyle = 'rgba(255,255,255,.028)'; c.beginPath(); c.moveTo(X + W * .10, Y); c.lineTo(X + W * .24, Y); c.lineTo(X + W * .05, Y + H); c.lineTo(X - W * .09, Y + H); c.fill(); c.restore();
    // console
    const cy = h * .85; c.beginPath(); c.moveTo(-1, h); c.lineTo(-1, cy + m * .05); c.quadraticCurveTo(w / 2, cy - m * .06, w + 1, cy + m * .05); c.lineTo(w + 1, h); c.closePath(); g = c.createLinearGradient(0, cy - m * .03, 0, h); g.addColorStop(0, '#353c47'); g.addColorStop(.2, '#1c2027'); g.addColorStop(1, '#090b0e'); c.fillStyle = g; c.fill(); c.strokeStyle = L(.5); c.lineWidth = m * .002; c.beginPath(); c.moveTo(0, cy + m * .05); c.quadraticCurveTo(w / 2, cy - m * .06, w, cy + m * .05); c.stroke();
    const rn = rng(5), k = tall ? 14 : 34; for (let j = 0; j < 2; j++) for (let i = 0; i < k; i++) { const x = w * (.05 + .9 * i / (k - 1)), t = x / w * 2 - 1, y = cy + m * (.035 + .032 * j) + m * .055 * (t * t) * .9; if (Math.abs(t) < .17) continue; const v = rn(); c.fillStyle = v < .12 ? '#ff7a8a' : v < .5 ? L(.8) : '#39414c'; c.beginPath(); rr(c, x, y, m * .015, m * .008, m * .002); c.fill() }
    c.fillStyle = '#0a0d12'; c.beginPath(); rr(c, w / 2 - m * .11, cy + m * .012, m * .22, m * .09, m * .008); c.fill(); c.strokeStyle = L(.6); c.lineWidth = m * .0015; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(w / 2, cy + m * .057, m * .03 * i, m * .011 * i, 0, 0, 7); c.stroke() } c.fillStyle = '#ff7a8a'; c.beginPath(); c.arc(w / 2 + m * .058, cy + m * .050, m * .004, 0, 7); c.fill();
  }
  c.restore();
}
