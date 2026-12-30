/* Light Dust, by ICON Studio. One body of particles, three states:
   0 hydrogen atom, 1 Ibn al-Haytham's dark room, 2 cinema. */
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const canvas = $('gl');
const gl = canvas.getContext('webgl2', {antialias:false, alpha:false, powerPreference:'high-performance'});

/* ---------- words ---------- */
const WORDS = [
  {ar:'غبار الضوء', en:'Light Dust',
   pa:'ذرّة هيدروجين واحدة، وفيها كل ما يحتاجه الضوء ليحكي. أطلِقها.',
   pe:'One hydrogen atom, holding all the light a story needs. Release it.',
   ba:'أطلِق الضوء', be:'Release the light'},
  {ar:'البيت المظلم', en:'The dark room',
   pa:'قبل ألف عام، وضع ابن الهيثم مصابيح أمام ثقب واحد يطل على مكان مظلم. غطِّ مصباحاً، فتختفي بقعته وحدها.',
   pe:'A thousand years ago, Ibn al-Haytham set lamps before one opening into a dark place. Cover a lamp, and only its own patch of light goes out.',
   ba:'حوِّله إلى سينما', be:'Turn it into cinema'},
  {ar:'السينما', en:'Cinema',
   pa:'الضوء هو نفسه. الثقب صار عدسة، والجدار صار شاشة. يُعرض الآن: «أحلام التسلل».',
   pe:'The light is the same. The opening became a lens, and the wall became a screen. Now showing: Offside Dreams, our documentary for Al Jazeera Documentary.',
   ba:'عُد إلى البيت المظلم', be:'Back to the dark room'}
];

/* ---------- geometry ---------- */
const LAMPS = [[-4, 1.02, -1.45], [-4, .02, .1], [-4, -.92, 1.5]];
const TINT = [[1, .62, .2], [1, .34, .14], [.1, .85, .95]];
const FLOOR = -2.15, R = Math.random, TAU = Math.PI*2;
const N = small ? 46000 : 110000;
const P0 = new Float32Array(N*3), P1 = new Float32Array(N*3), P2 = new Float32Array(N*3);
const C1 = new Float32Array(N*4), C2 = new Float32Array(N*4), S = new Float32Array(N*2);
const gauss = () => (R() + R() + R() + R() - 2)*.9;
const mixN = (a, b, t) => a + (b - a)*t;

/* hydrogen 2p orbital: density r^2 e^-r cos^2 */
function atom(){
  for(;;){
    const r = -Math.log(R()*R()*R()*R()*R() + 1e-12), c = R()*2 - 1;
    if (R() < c*c){ const f = R()*TAU, s = Math.sqrt(1 - c*c), k = r*.3; return [k*s*Math.cos(f), k*c, k*s*Math.sin(f)]; }
  }
}
/* surface of revolution through [radius, height] points */
function lathe(pts){
  let i = Math.floor(R()*(pts.length - 1)), t = R();
  const a = pts[i], b = pts[i+1], r = mixN(a[0], b[0], t), f = R()*TAU;
  return [r*Math.cos(f), mixN(a[1], b[1], t), r*Math.sin(f)];
}
const LAMP = [[.17,-.5],[.2,-.47],[.07,-.38],[.07,-.36],[.24,-.28],[.33,-.12],[.32,.02],[.22,.14],[.15,.2],[.2,.32],[.3,.5]];
const ROBE = [[.36,0],[.35,.25],[.3,.6],[.25,.95],[.24,1.15],[.25,1.3],[.2,1.4],[.08,1.45]];
const SEATROWS = [.5, 1.6, 2.7, 3.8];

function lampPoint(i){
  const L = LAMPS[i], c = TINT[i], q = R();
  if (q < .12){ // three chains
    const k = Math.floor(R()*3)*TAU/3, t = R(), y = mixN(.5, 3.4, t), w = t < .22 ? .3*(1 - t/.22) : 0;
    return {p:[L[0] + Math.cos(k)*w, L[1] + y, L[2] + Math.sin(k)*w], c:[.5,.4,.25,-1], s:.6};
  }
  if (q < .3){ // flame
    const h = R(), w = .085*Math.sin(Math.PI*Math.pow(h, .6));
    return {p:[L[0] + gauss()*w*1.6, L[1] - .12 + h*.42, L[2] + gauss()*w*1.6], c:[c[0]*1.3, c[1]*1.3, c[2]*1.3, i], s:1.1};
  }
  if (q < .45){ // ribs on the glass, so its form reads
    const p = lathe(LAMP), k = Math.round(Math.atan2(p[2], p[0])/(TAU/12))*(TAU/12), r = Math.hypot(p[0], p[2]);
    return {p:[L[0] + r*Math.cos(k), L[1] + p[1], L[2] + r*Math.sin(k)], c:[c[0]*.5, c[1]*.5, c[2]*.5, i], s:.8};
  }
  const p = lathe(LAMP);
  return {p:[L[0] + p[0], L[1] + p[1], L[2] + p[2]], c:[c[0]*.16, c[1]*.16, c[2]*.16, i], s:.8};
}

/* screen wall pierced with an eight-point star lattice; one round opening at its heart */
function lattice(){
  if (R() < .1){ const f = R()*TAU, q = (R() < .5 ? .3 : .36) + gauss()*.008; return [0, q*Math.sin(f), q*Math.cos(f)]; } // the opening
  for(;;){
    const cell = 1.05, a = Math.floor(R()*7) - 3, b = Math.floor(R()*5) - 2, ring = R();
    const n = Math.floor(R()*4), t = R()*2 - 1, r = .44*cell;
    let u, v;
    const turn = R() < .5 ? 0 : TAU/8, ca = Math.cos(turn + n*TAU/4), sa = Math.sin(turn + n*TAU/4);
    if (ring < .8){ u = r*.72*ca - t*r*.72*sa; v = r*.72*sa + t*r*.72*ca; }
    else { u = (R() < .5 ? -1 : 1)*cell/2*mixN(.86, 1, R()); v = 0; if (R() < .5){ v = u; u = 0; } }
    const z = a*cell + u, y = b*cell + v;
    if (Math.abs(z) > 3.1 || y > 2.15 || y < FLOOR) continue;
    if (Math.hypot(z, y) < .46) continue;
    return [gauss()*.015, y, z];
  }
}
function edge(){ // the bones of the room
  const X = [0, 6], Y = [FLOOR, 2.15], Z = [-3.1, 3.1], k = Math.floor(R()*3), a = R() < .5 ? 0 : 1, b = R() < .5 ? 0 : 1;
  if (k === 0) return [R()*6, Y[a], Z[b]];
  if (k === 1) return [X[a], mixN(Y[0], Y[1], R()), Z[b]];
  return [X[a], Y[b], mixN(Z[0], Z[1], R())];
}
function scholar(){ // a robed figure beside the wall, one arm raised to the light
  const O = [4.5, FLOOR, -2.35], q = R();
  let p;
  if (q < .62){ p = lathe(ROBE); const f = Math.atan2(p[2], p[0]), k = 1 + .07*Math.cos(f*9)*(1.3 - p[1]); p = [p[0]*k*.8, p[1], p[2]*k]; }
  else if (q < .72){ const f = R()*TAU, c = R()*2 - 1, s = Math.sqrt(1 - c*c); p = [.115*s*Math.cos(f), 1.55 + .14*c, .11*s*Math.sin(f)]; }
  else if (q < .84){ const f = R()*TAU, g = R()*TAU, r = .06; p = [(.11 + r*Math.cos(g))*Math.cos(f), 1.68 + r*Math.sin(g) + .02*Math.sin(f*2 + g), (.11 + r*Math.cos(g))*Math.sin(f)]; }
  else { const t = R(), f = R()*TAU, r = mixN(.09, .045, t) + (t > .7 && t < .85 ? .04 : 0); p = [mixN(.05, .55, t), mixN(1.28, 1.72, t) + r*Math.cos(f), mixN(.2, .5, t) + r*Math.sin(f)]; }
  return [O[0] + p[0], O[1] + p[1]*1.12, O[2] + p[2]];
}
function projector(){
  const q = R(), sgn = R() < .5 ? -1 : 1;
  if (q < .5){ // two reels, spokes and rims; kind 1 and 2 spin
    const k = R() < .5 ? 1 : 2, c = k === 1 ? [-4.55, 1.28] : [-3.3, 1.28], w = R(), z = sgn*.09;
    let r = .62, f = R()*TAU;
    if (w < .34) r = .62 + gauss()*.012;
    else if (w < .44) r = .13;
    else if (w < .74){ f = Math.floor(R()*5)*TAU/5 + gauss()*.05; r = mixN(.13, .62, R()); }
    else { r = mixN(.2, .5, Math.sqrt(R())); return {p:[c[0] + r*Math.cos(f), c[1] + r*Math.sin(f), gauss()*.05], c:[.2,.11,.04,k], s:.7}; }
    return {p:[c[0] + r*Math.cos(f), c[1] + r*Math.sin(f), z], c:[.5,.33,.14,k], s:.85};
  }
  if (q < .8){ // body, edges denser than faces
    const h = [.85, .52, .34], a = Math.floor(R()*3), p = [0,0,0];
    for (let i = 0; i < 3; i++) p[i] = (R()*2 - 1)*h[i];
    p[a] = (R() < .5 ? -1 : 1)*h[a];
    let hot = .3;
    if (R() < .6){ const b = (a + 1 + Math.floor(R()*2))%3; p[b] = (R() < .5 ? -1 : 1)*h[b]; hot = .95; }
    return {p:[-3.95 + p[0], p[1], p[2]], c:[hot*.5, hot*.34, hot*.15, 0], s:.8};
  }
  if (q < .92){ // lens
    const f = R()*TAU, t = R(), ringy = R() < .5, x = ringy ? [-3.1,-2.9,-2.7][Math.floor(R()*3)] : mixN(-3.1, -2.7, t), r = x > -2.8 ? .25 : .19;
    return {p:[x, r*Math.sin(f), r*Math.cos(f)], c:[.3,1,1.1,0], s:.9};
  }
  const l = Math.floor(R()*3), t = R(), e = [[-4.9,-.7],[-4.9,.7],[-3,0]][l];
  return {p:[mixN(-3.95, e[0], t) + gauss()*.02, mixN(-.52, FLOOR, t), mixN(0, e[1], t) + gauss()*.02], c:[.55,.45,.3,0], s:.7};
}
function audience(){
  const row = SEATROWS[Math.floor(R()*SEATROWS.length)], n = Math.floor(R()*8), z = -2.8 + n*.8 + (row%2 > 1 ? .12 : -.12), q = R(), y0 = FLOOR;
  const empty = (n*7 + Math.round(row*10)*3)%5 === 0;
  if (q < .3 && !empty){ const f = R()*TAU, c = R()*2 - 1, s = Math.sqrt(1 - c*c); return {p:[row + .13*s*Math.cos(f), y0 + .86 + .16*c, z + .13*s*Math.sin(f)], c:[.42,.5,.62,0], s:.8}; }
  if (q < .5 && !empty){ const f = R()*Math.PI; return {p:[row + gauss()*.05, y0 + .5 + .2*Math.sin(f), z + .27*Math.cos(f)], c:[.3,.38,.5,0], s:.8}; }
  const f = R(); // seat back
  const u = R()*2 - 1, v = R(), rim = f < .55;
  return {p:[row - .16, y0 + (rim ? .58 - .06*u*u : v*.55), z + (rim ? u*.31 : (R() < .4 ? Math.sign(u)*.31 : u*.31))], c:rim ? [.75,.24,.12,0] : [.3,.09,.05,0], s:.8};
}

for (let i = 0; i < N; i++){
  const g = i/N; let a, b;
  if (g < .24){ a = lampPoint(i%3); b = projector(); }
  else if (g < .38){ a = {p:lattice(), c:[.5,.36,.17,-1], s:.7}; b = audience(); }
  else if (g < .44){ a = {p:edge(), c:[.34,.38,.48,-1], s:.7}; b = {p:edge(), c:[.12,.15,.2,0], s:.7};
    if (R() < .5){ const t = R()*2 - 1, sd = R() < .5; b = {p:[5.98, sd ? t*1.83 : (R() < .5 ? -1 : 1)*1.83, sd ? (R() < .5 ? -1 : 1)*3.18 : t*3.18], c:[.8,.72,.5,0], s:.8}; } }
  else if (g < .66){ const y = (R()*2 - 1), z = (R()*2 - 1); a = {p:[6, y*2.1, z*3.1], c:[.05,.07,.1,3], s:.9}; b = {p:[6, y*1.75, z*3.1], c:[1,1,1,3], s:.95}; }
  else if (g < .8){ // dust hanging in the light; w 4 marks beam dust
    const x = R(), y = R()*2 - 1, z = R()*2 - 1;
    const xx = -4 + x*10, k = Math.floor(R()*3), L = LAMPS[k], m = -xx/4, sp = .05 + .05*Math.abs(m);
    a = {p:[xx, L[1]*m + gauss()*sp, L[2]*m + gauss()*sp], c:[TINT[k][0]*.8, TINT[k][1]*.8, TINT[k][2]*.8, k], s:.55};
    b = {p:[mixN(-2.7, 6, x), y*1.75*x, z*3.1*x], c:[.7,.8,.8,4], s:.55}; }
  else if (g < .87){ a = {p:scholar(), c:[.2,.2,.22,-1], s:.7}; b = audience(); }
  else { const x = mixN(-6, 7, R()), z = gauss()*3.6; // floor and drifting air
    if (R() < .7){ a = {p:[x, FLOOR + Math.abs(gauss())*.03, z], c:[.2,.2,.24,-1], s:.7}; b = {p:[x, FLOOR + Math.abs(gauss())*.03, z], c:[.16,.17,.2,0], s:.7}; }
    else { const p = [x*1.2, gauss()*3, z*1.5]; a = {p, c:[.3,.4,.5,-1], s:.6}; b = {p, c:[.25,.3,.36,0], s:.6}; } }
  P0.set(atom(), i*3); P1.set(a.p, i*3); P2.set(b.p, i*3); C1.set(a.c, i*4); C2.set(b.c, i*4);
  S[i*2] = R(); S[i*2+1] = (a.s + b.s)/2*(.7 + R()*.6);
}

/* ---------- sound: synthesised, starts on the first press ----------
   No held tones anywhere: the projector's mechanism is the sound of the piece. */
const LEVEL = .7;
const snd = {ctx:null, on:true};
/* two seconds of a projector gate at 24 frames a second: claw, shutter blade, sprocket teeth, belt */
function gateBuffer(c){
  const sr = c.sampleRate, b = c.createBuffer(1, sr*2, sr), d = b.getChannelData(0), n = d.length;
  const knock = (at, amp, parts) => { for (const [f, a, tau] of parts){ const w = TAU*f*(.94 + R()*.12)/sr, ph = R()*TAU, m = Math.floor(tau*sr*6);
    for (let i = 0; i < m; i++) d[(at + i)%n] += amp*a*Math.min(1, i/12)*Math.sin(w*i + ph)*Math.exp(-i/(tau*sr)); } };
  const hiss = (at, amp, tau) => { const m = Math.floor(tau*sr*5); let y = 0; for (let i = 0; i < m; i++){ y += ((R()*2 - 1) - y)*.35; d[(at + i)%n] += amp*y*Math.exp(-i/(tau*sr)); } };
  for (let f = 0; f < 48; f++){
    const t = Math.floor((f + (R() - .5)*.035)*sr/24 + sr)%n, k = .8 + R()*.4;
    knock(t, .42*k, [[210,.8,.010],[640,.6,.006],[1250,.35,.004],[2300,.16,.0025]]); hiss(t, .5*k, .006);
    knock((t + Math.floor(sr/48))%n, .17*k, [[330,.7,.007],[900,.5,.004],[1900,.2,.002]]); hiss((t + Math.floor(sr/48))%n, .22*k, .005);
    for (let q = 1; q < 4; q++) hiss((t + Math.floor(sr*q/96))%n, .09*k, .003);
  }
  let y = 0, z = 0; // belt and air, breathing with each frame
  for (let i = 0; i < n; i++){ y += ((R()*2 - 1) - y)*.09; z += (y - z)*.02; d[i] += (y - z)*.16*(1 + .5*Math.cos(TAU*24*i/sr))*Math.min(1, i/2000, (n - i)/2000); }
  return b;
}
function startSound(){
  if (snd.ctx) return;
  const AC = self.AudioContext || self.webkitAudioContext; if (!AC) return;
  const c = snd.ctx = new AC(), out = snd.out = c.createGain(); out.gain.value = snd.on ? LEVEL : 0; out.connect(c.destination);
  const len = Math.floor(c.sampleRate*.9), ir = c.createBuffer(2, len, c.sampleRate); // a small, dry room
  for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < len; i++){ y += ((R()*2 - 1) - y)*.4; d[i] = y*Math.pow(1 - i/len, 4); } }
  const verb = snd.verb = c.createConvolver(); verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .3; verb.connect(vg).connect(out);
  const nb = snd.noise = c.createBuffer(1, c.sampleRate*2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R()*2 - 1;
  const g = snd.gate = c.createGain(), low = c.createBiquadFilter(), high = c.createBiquadFilter(), src = snd.motor = c.createBufferSource();
  g.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 3800; low.Q.value = .5; high.type = 'highpass'; high.frequency.value = 95;
  src.buffer = gateBuffer(c); src.loop = true; src.playbackRate.value = .25; src.connect(high).connect(low).connect(g); g.connect(out); g.connect(verb); src.start();
}
const glide = (p, v, t) => { const n = snd.ctx.currentTime; p.cancelScheduledValues(n); p.setTargetAtTime(v, n, t/3); };
function mixSound(){
  if (!snd.ctx) return; const run = state === 2;
  glide(snd.gate.gain, run ? .34 : 0, run ? 3 : 1.6); glide(snd.motor.playbackRate, run ? 1 : .25, run ? 3.2 : 2); // the motor spins up, and winds down
}
/* covering a lamp: a soft wooden tap, then silence */
function tap(down){
  if (!snd.ctx) return; const c = snd.ctx, n = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = down ? 190 : 260;
  o.frequency.setValueAtTime(f*1.5, n); o.frequency.exponentialRampToValueAtTime(f, n + .03);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.09, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + .16);
  o.connect(g); g.connect(snd.out); g.connect(snd.verb); o.start(n); o.stop(n + .2);
}
/* the dust moving: a breath of sand */
function sweep(){
  if (!snd.ctx) return; const c = snd.ctx, n = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = snd.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .5; f.frequency.setValueAtTime(260, n); f.frequency.exponentialRampToValueAtTime(1300, n + 1.6); f.frequency.exponentialRampToValueAtTime(240, n + 3.3);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.05, n + 1.4); g.gain.exponentialRampToValueAtTime(.0001, n + 3.4);
  s.connect(f).connect(g); g.connect(snd.out); g.connect(snd.verb); s.start(n); s.stop(n + 3.5);
}

/* ---------- state ---------- */
let state = 0, T = 0, from = 0, began = -1e9, busy = false;
const cover = [0,0,0], coverS = [0,0,0], DUR = calm ? 400 : 3600;
function words(){
  const w = WORDS[state];
  $('text').classList.add('off');
  setTimeout(() => { $('hAr').textContent = w.ar; $('hEn').textContent = w.en; $('pAr').textContent = w.pa; $('pEn').textContent = w.pe; $('text').classList.remove('off'); }, calm ? 0 : 500);
  $('goAr').textContent = w.ba; $('goEn').textContent = w.be;
  $('lamps').hidden = state !== 1; $('cta').hidden = state !== 2;
}
function go(s, now = performance.now()){
  if (busy) return; busy = true; from = T; state = s; began = now; $('go').setAttribute('aria-disabled', 'true');
  words(); mixSound(); sweep(); snd.film?.(s === 2);
}
function toggleLamp(i){ cover[i] = cover[i] ? 0 : 1; $('lamp' + i).setAttribute('aria-pressed', !!cover[i]); tap(cover[i]); }
$('go').onclick = () => { startSound(); snd.ctx?.resume(); go(state === 1 ? 2 : 1); };
$('snd').onclick = () => { snd.on = !snd.on; $('snd').setAttribute('aria-pressed', snd.on); if (snd.ctx) glide(snd.out.gain, snd.on ? LEVEL : 0, .3); };
for (let i = 0; i < 3; i++) $('lamp' + i).onclick = () => toggleLamp(i);

/* ---------- drawing ---------- */
const noGL = () => { $('still').src = 'still.jpg'; document.documentElement.classList.add('nogl'); };
if (!gl) noGL();
else {
const H = '#version 300 es\nprecision highp float;precision highp int;\n';
const program = (vs, fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]){ const o = gl.createShader(t); gl.shaderSource(o, H + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++){ const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
  return {p, u};
};
const FULL = 'out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}';
const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

/* what the light carries: three flames, or a film */
const pImg = program(FULL, NOISE + `
in vec2 v;out vec4 o;uniform float uT,uMode;uniform vec3 uOn;
const vec2 L[3]=vec2[3](vec2(-1.45,1.02),vec2(.1,.02),vec2(1.5,-.92));
const vec3 K[3]=vec3[3](vec3(1.,.62,.2),vec3(1.,.34,.14),vec3(.1,.85,.95));
float dune(float x,float s,float k){return n2(vec2(x*k+s,s))*.5+n2(vec2(x*k*2.3+s,s*2.))*.16;}
void main(){
  if(uMode<.5){
    vec2 p=(v*2.-1.)*vec2(2.067,1.4);vec3 c=vec3(0);
    for(int i=0;i<3;i++){vec2 q=p-L[i];float fl=n2(vec2(uT*5.,float(i)*9.))-.5;q.x+=fl*.05*(q.y+.2);
      float w=.12*(1.-smoothstep(-.1,.34,q.y))+.01;float d=length(vec2(q.x/w,(q.y-.02)/.26));
      c+=K[i]*uOn[i]*(exp(-d*d*.9)*1.6+exp(-dot(q,q)*14.)*.35)*(1.+fl*.25);}
    o=vec4(c,1);return;}
  vec2 p=v;float t=uT;
  float rise=.5+.17*sin(t*.12-1.2);vec2 s=vec2((p.x-.62)*1.77,p.y-rise);float d=length(s);
  vec3 c=mix(vec3(.95,.46,.16),vec3(.02,.2,.34),smoothstep(.2,.95,p.y));
  c+=vec3(1.,.55,.2)*exp(-d*4.)*.8;c=mix(c,vec3(1.6,1.25,.75),1.-smoothstep(.125,.135,d));
  float x=p.x+t*.012;
  float a=.34+dune(x,3.,2.2)*.30;c=mix(c,vec3(.55,.24,.12),smoothstep(.004,-.004,p.y-a));
  float b=.20+dune(x*1.6,8.,2.)*.30;vec3 bc=mix(vec3(.26,.09,.06),vec3(.75,.34,.14),smoothstep(.05,0.,b-p.y));c=mix(c,bc,smoothstep(.004,-.004,p.y-b));
  // palm
  vec2 q=vec2((p.x-.24)*1.77,p.y-.08);float bend=.05*q.y*q.y*4.+.006*sin(t);
  float tr=smoothstep(.013,.009,abs(q.x-bend))*step(q.y,.56)*step(0.,q.y);
  vec2 f=q-vec2(.05*.56*.56*4.+.006*sin(t),.56);float ang=atan(f.y,f.x),r=length(f),fr=0.;
  for(int i=0;i<9;i++){float A=-.75+float(i)*.58,sw=.03*sin(t*1.3+float(i));vec2 e=vec2(cos(A+sw),sin(A+sw)*.8);float al=dot(f,e);
    float dr=dot(f,vec2(-e.y,e.x))*1.+0.;vec2 g=f-e*al;g.y=f.y-e.y*al+al*al*1.9;float l=length(vec2(f.x-e.x*al,g.y));
    fr=max(fr,smoothstep(.03*(1.-al/.26),.0,l)*step(0.,al)*step(al,.26));}
  c=mix(c,vec3(.03,.02,.03),max(tr,min(fr*2.,1.)));
  float g0=.07+dune(x*2.4,15.,1.6)*.2;c=mix(c,vec3(.05,.025,.03),smoothstep(.004,-.004,p.y-g0));
  float fr24=floor(t*24.);c*=.94+.1*h(vec2(fr24,1.));c+=.03*(h(floor(p*vec2(320,180))+fr24)-.5);
  c*=1.-smoothstep(.0,.002,h(vec2(fr24,7.))*.0+abs(p.x-h(vec2(floor(t*3.),4.)))-.0008)*0.;
  vec2 e=abs(p-.5);c*=smoothstep(.5,.485,e.x)*smoothstep(.5,.475,e.y);o=vec4(max(c,0.),1);
}`);

const pClip = program(FULL, `in vec2 v;out vec4 o;uniform sampler2D uTex;void main(){vec3 c=pow(texture(uTex,v).rgb,vec3(2.2));
  vec2 e=abs(v-.5);c=c/(1.+.75*dot(c,vec3(.3,.5,.2)));o=vec4(c*vec3(1.05,1.,.94)*1.05*smoothstep(.5,.49,e.x)*smoothstep(.5,.485,e.y),1);}`);

const pSky = program(FULL, NOISE + `
in vec2 v;out vec4 o;uniform vec2 uTan;uniform mat3 uR;uniform float uT,uDim;
void main(){vec3 d=normalize(uR*vec3((v*2.-1.)*uTan,-1.));
  vec3 c=mix(vec3(.0035,.008,.014),vec3(.0008,.001,.002),smoothstep(-.02,.42,d.y));c+=vec3(.009,.0045,.0015)*exp(-abs(d.y)*9.);
  float az=atan(d.z,d.x);vec2 g=vec2(az*60.,asin(clamp(d.y,-1.,1.))*60.),i=floor(g),f=fract(g)-.5;float r=h(i);
  vec2 off=vec2(h(i+3.),h(i+7.))*.7-.35;
  c+=vec3(.75,.87,1.)*step(.83,r)*exp(-dot(f-off,f-off)*(130.+500.*h(i+11.)))*(.1+.9*pow(h(i+5.),5.))*(.75+.25*sin(uT*1.6+r*90.))*smoothstep(.0,.16,d.y);
  float a1=.055*n2(vec2(az*2.2+9.,1.))+.02*n2(vec2(az*7.,4.))-.012;
  float m=smoothstep(.0015,-.0015,d.y-a1);vec3 sand=mix(vec3(.0022,.002,.0024),vec3(.009,.006,.004),smoothstep(.05,0.,a1-d.y));c=mix(c,sand*smoothstep(-.5,.05,d.y),m);
  o=vec4(c*uDim,1);}`);

const pDust = program(`
layout(location=0) in vec3 a0;layout(location=1) in vec3 a1;layout(location=2) in vec3 a2;
layout(location=3) in vec4 c1;layout(location=4) in vec4 c2;layout(location=5) in vec2 s;
uniform mat4 uVP;uniform vec3 uEye,uOn;uniform float uM,uT,uPx,uFlip,uCalm;uniform sampler2D uFilm,uFlames;out vec3 vC;out float vS;
vec3 swirl(vec3 p,float t){return vec3(sin(p.y*1.3+t)+cos(p.z*1.7-t*.7),sin(p.z*1.1+t*.8)+cos(p.x*1.4+t*.5),sin(p.x*1.2-t*.6)+cos(p.y*1.6+t));}
float ease(float t){t=clamp(t,0.,1.);return t*t*t*(t*(t*6.-15.)+10.);}
void main(){
  float f1=ease(clamp(uM,0.,1.)*1.55-s.x*.55),f2=ease(clamp(uM-1.,0.,1.)*1.55-s.x*.55);
  // atom, slowly turning and breathing
  float an=uT*.22;vec3 A=a0;A.xy=mat2(.92,.39,-.39,.92)*A.xy;A.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*A.xz;A*=1.+.05*sin(uT*.9+s.x*6.);A+=vec3(1.,.0,0.);
  // room: what belongs to light drifts, what belongs to matter stays
  vec3 B=a1;float k1=c1.w;bool air=s.y<.62;B+=swirl(a1*2.+s.x*9.,uT*.6)*.006*uCalm;
  vec3 C=a2;float k2=c2.w;
  if(k2>.5&&k2<2.5){vec2 o=vec2(k2<1.5?-4.55:-3.3,1.28);float r=-uT*2.4*uCalm;C.xy=o+mat2(cos(r),sin(r),-sin(r),cos(r))*(C.xy-o);}
  if(k2>3.5){float q=fract((a2.x+2.7)/8.7+uT*.012*(.4+s.x));vec2 e=vec2(a2.y,a2.z)/max((a2.x+2.7)/8.7,.02);C=vec3(-2.7+q*8.7,e*q)+swirl(vec3(s.x*40.),uT*.4)*.03;}
  vec3 p=mix(mix(A,B,f1),C,f2);
  float g1=4.*f1*(1.-f1),g2=4.*f2*(1.-f2);
  p+=normalize(a0+1e-4)*g1*1.9*(.4+s.x)+swirl(p*.55+s.x*2.,uT*.5)*(g1*.5+g2*.75);
  // colour
  vec3 cA=mix(vec3(.05,.75,.95),vec3(1.,.62,.24),smoothstep(-.25,.25,a0.y))*(.2+.55*smoothstep(.4,3.,length(a0)));
  vec3 cB=c1.rgb;float on=1.;if(k1>-.5&&k1<2.5){on=uOn[int(k1+.5)];cB*=mix(a1.x<-3.6?.10:0.,1.,on);}
  if(k1>2.5){cB+=texture(uFlames,vec2(.5-a1.z/6.2,.5-a1.y/4.2)).rgb*1.0;}
  vec3 cC=c2.rgb;if(k2>2.5&&k2<3.5)cC=texture(uFilm,vec2(.5+a2.z/6.2,.5+a2.y/3.5)).rgb*.2;
  if(k2>3.5){float q=max((C.x+2.7)/8.7,.02);cC*=.25+1.1*texture(uFilm,vec2(.5+C.z/q/6.2,.5+C.y/q/3.5)).rgb;}
  vec3 col=mix(mix(cA,cB,f1),cC,f2);col+=mix(vec3(.05,.55,.65),vec3(.9,.5,.15),step(.5,s.x))*(g1+g2)*.35;
  if(p.y<${FLOOR.toFixed(2)}-.02)col*=.15;
  if(uFlip<0.){p.y=2.*${FLOOR.toFixed(2)}-p.y;col*=.16*smoothstep(3.2,0.,${FLOOR.toFixed(2)}-p.y)*clamp(f1,0.,1.);}
  gl_Position=uVP*vec4(p,1);float d=max(gl_Position.w,.1);float z=s.y*uPx/d;
  float lo=1.35;vC=col*min(1.,z*z/(lo*lo));gl_PointSize=clamp(max(z,lo)*2.,1.,40.);vS=s.x;
}`, `in vec3 vC;in float vS;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC*exp(-r*3.6)*.62,1);}`);

/* the light in the air: thin slices of the picture between the opening and the wall */
const pBeam = program(`
uniform mat4 uVP;uniform float uA,uB,uN,uJ,uFlip;uniform vec2 uH;out vec2 v;out float vK;
void main(){int i=gl_VertexID%6;vec2 q=vec2(i==1||i==2||i==4?1.:0.,i==2||i==4||i==5?1.:0.);
  float k=(float(gl_InstanceID)+uJ)/uN;vK=k;v=q;vec2 e=(q*2.-1.)*uH*k*(uFlip<0.?vec2(-1.):vec2(1.));
  gl_Position=uVP*vec4(mix(uA,uB,k),e.y,e.x,1);}`, NOISE + `
in vec2 v;in float vK;out vec4 o;uniform sampler2D uTex;uniform float uGain,uT,uSoft;
void main(){vec3 c=textureLod(uTex,v,uSoft).rgb;float d=.6+.8*n2(v*vec2(5.,3.)*vK*2.+vec2(vK*6.-uT*.25,uT*.12));
  o=vec4(c*uGain*d/(.10+vK),1);}`);
const pWall = program(`uniform mat4 uVP;uniform vec2 uH;uniform float uFlip,uMir;out vec2 v;out float vY;void main(){int i=gl_VertexID;vec2 q=vec2(i&1,i>>1);v=uFlip<0.?1.-q:q;
  vec3 p=vec3(6.,(q.y*2.-1.)*uH.y,(q.x*2.-1.)*uH.x);if(uMir>0.)p.y=2.*${FLOOR.toFixed(2)}-p.y;vY=q.y;gl_Position=uVP*vec4(p,1);}`,
  `in vec2 v;in float vY;out vec4 o;uniform sampler2D uTex;uniform float uGain,uMir;void main(){o=vec4(texture(uTex,v).rgb*uGain*(uMir>0.?.2*(1.-vY):1.),1);}`);

const pDown = program(FULL, `in vec2 v;out vec4 o;uniform sampler2D uTex;uniform vec2 uPix;void main(){vec3 c=texture(uTex,v).rgb*4.;
  for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uTex,v+d*uPix).rgb;}o=vec4(min(c/8.,vec3(24.)),1);}`);
const pUp = program(FULL, `in vec2 v;out vec4 o;uniform sampler2D uTex;uniform vec2 uPix;uniform float uK;void main(){vec3 c=vec3(0);
  for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uTex,v+d*uPix).rgb*2.;}
  c+=texture(uTex,v+vec2(2,0)*uPix).rgb+texture(uTex,v-vec2(2,0)*uPix).rgb+texture(uTex,v+vec2(0,2)*uPix).rgb+texture(uTex,v-vec2(0,2)*uPix).rgb;o=vec4(c/12.*uK,1);}`);
const pOut = program(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D uTex,uGlow;uniform float uT;void main(){vec3 c=texture(uTex,v).rgb+texture(uGlow,v).rgb*.5;
  c*=1.15;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.05));vec2 e=v-.5;c*=1.-dot(e,e)*.55;c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014;o=vec4(c,1);}`);

const vao = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(vao);
[[P0,3],[P1,3],[P2,3],[C1,4],[C2,4],[S,2]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });

const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
function target(w, h, mip){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (HDR) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return {t, f, w, h};
}
const flames = target(256, 172, true), film = target(960, 540, true);
let W = 0, Hh = 0, dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), main, chain = [];
function resize(){
  const w = Math.max(2, Math.round(innerWidth*dpr)), h = Math.max(2, Math.round(innerHeight*dpr)); if (w === W && h === Hh) return;
  for (const x of [main, ...chain]) if (x){ gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
  W = canvas.width = w; Hh = canvas.height = h; main = target(w, h); chain = [];
  for (let i = 1; i <= 6; i++) chain.push(target(Math.max(2, w >> i), Math.max(2, h >> i)));
}
const use = (P, t) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : Hh); };
const tex = (u, x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(u, i); };

/* the film on the screen: a clip from Offside Dreams; the drawn sunset stands in until it plays */
const clip = document.createElement('video');
clip.muted = true; clip.loop = true; clip.playsInline = true; clip.preload = 'auto'; clip.src = 'offside-dreams.mp4';
const clipTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, clipTex);
for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
let clipReady = false;
if (calm) clip.addEventListener('loadedmetadata', () => { clip.currentTime = 5.6; }, {once:true});   // reduced motion: hold on the sea
snd.film = on => { if (calm) return; if (on) clip.play().catch(() => {}); else clip.pause(); };
function feedClip(){
  if (clip.readyState < 2) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, clipTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, clip); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); clipReady = true;
}

/* camera: stands behind the light, looking where it falls */
let yaw = 0, pitch = 0, yawT = 0, pitchT = 0, VP = null, hold = null;
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a)/(b - a))); return x*x*(3 - 2*x); };
function camera(t){
  const asp = W/Hh, tall = smooth(1.25, .55, asp);
  yaw += (yawT - yaw)*.08; pitch += (pitchT - pitch)*.08;
  const drift = calm ? 0 : Math.sin(t*.13)*.05, az = mixN(.86, .40, tall) + yaw + drift, el = mixN(.17, .25, tall) + pitch, fov = .30;
  const fit = mixN(14.2/Math.max(asp, .9), 9.6/asp, tall), dist = Math.max(fit, 9.2)/Math.tan(fov)*.5 + 3, tx = [mixN(.9, 1.0, tall), -.1, 0];
  const e = [tx[0] - Math.cos(az)*Math.cos(el)*dist, tx[1] + Math.sin(el)*dist, tx[2] + Math.sin(az)*Math.cos(el)*dist];
  const f = tx.map((x, i) => x - e[i]), fl = Math.hypot(...f), F = f.map(x => x/fl), rl = Math.hypot(F[0], F[2]), r = [-F[2]/rl, 0, F[0]/rl];
  const u = [r[1]*F[2] - r[2]*F[1], r[2]*F[0] - r[0]*F[2], r[0]*F[1] - r[1]*F[0]], k = 1/Math.tan(fov), nr = .1, fr = 100;
  const d = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], lift = mixN(-.2, -.02, tall), A = (fr + nr)/(nr - fr), B = 2*fr*nr/(nr - fr);
  const row = [[...r, -d(r, e)], [...u, -d(u, e)], F.map(x => -x).concat(d(F, e))];
  VP = new Float32Array(16);
  for (let c = 0; c < 4; c++){ const z = row[2][c]; VP[c*4] = row[0][c]*k/asp; VP[c*4+1] = row[1][c]*k - lift*z; VP[c*4+2] = A*z + (c === 3 ? B : 0); VP[c*4+3] = -z; }
  return {e, k, rot:new Float32Array([...r, ...u, -F[0], -F[1], -F[2]]), tan:[Math.tan(fov)*asp, Math.tan(fov)]};
}
const screenOf = p => { const w = VP[3]*p[0] + VP[7]*p[1] + VP[11]*p[2] + VP[15]; return [(VP[0]*p[0] + VP[4]*p[1] + VP[8]*p[2] + VP[12])/w*.5*innerWidth + innerWidth/2, innerHeight/2 - (VP[1]*p[0] + VP[5]*p[1] + VP[9]*p[2] + VP[13])/w*.5*innerHeight]; };
canvas.onpointerdown = e => { hold = {x:e.clientX, y:e.clientY, a:yawT, b:pitchT, moved:0}; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.moved = Math.max(hold.moved, Math.hypot(dx, dy));
  yawT = Math.max(-.7, Math.min(.65, hold.a + dx*.004)); pitchT = Math.max(-.13, Math.min(.5, hold.b + dy*.003)); };
canvas.onpointerup = e => { if (hold && hold.moved < 8 && state === 1 && !busy){ let best = -1, bd = 60; LAMPS.forEach((L, i) => { const s = screenOf(L), d = Math.hypot(s[0] - e.clientX, s[1] - e.clientY); if (d < bd){ bd = d; best = i; } }); if (best >= 0) toggleLamp(best); } hold = null; };
canvas.onpointercancel = () => hold = null;

function beam(img, a, b, hz, hy, gain, flip, n, t, soft){
  if (gain < .002) return; gl.useProgram(pBeam.p); const u = pBeam.u;
  gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uA, a); gl.uniform1f(u.uB, b); gl.uniform1f(u.uN, n); gl.uniform1f(u.uJ, .5); gl.uniform1f(u.uFlip, flip); gl.uniform2f(u.uH, hz, hy);
  tex(u.uTex, img, 0); gl.uniform1f(u.uGain, gain/n); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSoft, soft); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
}
function wall(img, hz, hy, gain, flip){
  if (gain < .002) return; gl.useProgram(pWall.p); const u = pWall.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform2f(u.uH, hz, hy); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uGain, gain); tex(u.uTex, img, 0);
  for (const m of [0, 1]){ gl.uniform1f(u.uMir, m); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
function draw(now){
  resize(); const t = now/1000;
  if (busy){ const k = Math.min(1, (now - began)/DUR); T = from + (state - from)*k; if (k >= 1){ T = state; busy = false; $('go').removeAttribute('aria-disabled'); } }
  for (let i = 0; i < 3; i++) coverS[i] += (cover[i] - coverS[i])*.12;
  const on = coverS.map(x => 1 - x), cam = camera(t), room = smooth(.72, 1, T)*(1 - smooth(1, 1.3, T)), cine = smooth(1.7, 2, T);
  gl.disable(gl.BLEND); gl.bindVertexArray(none);
  if (T > 1) feedClip();
  if (clipReady && T > 1){ use(pClip, film); tex(pClip.u.uTex, {t:clipTex}, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, film.t); gl.generateMipmap(gl.TEXTURE_2D); }
  for (const [img, m] of clipReady && T > 1 ? [[flames, 0]] : [[flames, 0], [film, 1]]){ use(pImg, img); gl.uniform1f(pImg.u.uT, calm ? 3 : t); gl.uniform1f(pImg.u.uMode, m); gl.uniform3fv(pImg.u.uOn, on); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, img.t); gl.generateMipmap(gl.TEXTURE_2D); }
  use(pSky, main); gl.uniform2fv(pSky.u.uTan, cam.tan); gl.uniformMatrix3fv(pSky.u.uR, false, cam.rot); gl.uniform1f(pSky.u.uT, t); gl.uniform1f(pSky.u.uDim, 1 - .5*cine); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const n = small ? 90 : 190;
  beam(flames, 0, -4, 2.067, 1.4, .5*room, 1, n >> 1, t, 1.5); beam(flames, 0, 6, 3.1, 2.1, .9*room, -1, n, t, 1.5);
  beam(film, -2.7, 6, 3.1, 1.75, .95*cine, 1, n, t, 2.5);
  wall(flames, 3.1, 2.1, 1.0*room, -1); wall(film, 3.1, 1.75, .62*cine, 1);
  gl.bindVertexArray(vao); gl.useProgram(pDust.p); const u = pDust.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uOn, on); gl.uniform1f(u.uM, T); gl.uniform1f(u.uT, t); gl.uniform1f(u.uCalm, calm ? 0 : 1);
  gl.uniform1f(u.uPx, Hh*cam.k*.0145*(small ? 1.25 : 1)); tex(u.uFilm, film, 0); tex(u.uFlames, flames, 1);
  for (const f of [1, -1]){ if (f < 0 && T < .3) break; gl.uniform1f(u.uFlip, f); gl.drawArrays(gl.POINTS, 0, N); }
  gl.bindVertexArray(none); gl.disable(gl.BLEND);
  let src = main; for (const c of chain){ use(pDown, c); tex(pDown.u.uTex, src, 0); gl.uniform2f(pDown.u.uPix, 1/src.w, 1/src.h); gl.drawArrays(gl.TRIANGLES, 0, 3); src = c; }
  gl.enable(gl.BLEND); for (let i = chain.length - 1; i > 0; i--){ use(pUp, chain[i-1]); tex(pUp.u.uTex, chain[i], 0); gl.uniform2f(pUp.u.uPix, .5/chain[i].w, .5/chain[i].h); gl.uniform1f(pUp.u.uK, .62); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.BLEND); use(pOut, null); tex(pOut.u.uTex, main, 0); tex(pOut.u.uGlow, chain[0], 1); gl.uniform1f(pOut.u.uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
let last = 0, slow = 0, lost = false;
function loop(now){
  if (lost) return; requestAnimationFrame(loop);
  const dt = now - last; last = now; if (dt < 200) slow = slow*.95 + dt*.05;      // heavy device: draw fewer pixels
  if (slow > 30 && dpr > .8){ dpr = Math.max(.8, dpr*.85); slow = 16; }
  draw(now);
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; noGL(); });
self.LIGHT_DUST = {draw, clip, jump(s, now){ state = s; T = from = s; busy = false; words(); }};
if (!/[?&]test/.test(location.search)) requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (state === 2) snd.film?.(!document.hidden); if (snd.ctx) document.hidden ? snd.ctx.suspend() : snd.ctx.resume(); });
}
