let App;
{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bySel = k => GAL.find(g => g.k === k), mly = v => v >= 1e6 ? `${(v / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 1 })} ล้านปีแสง` : `${v.toLocaleString('th-TH')} ปีแสง`;
const now = new Date(), TH = 7 * 36e5, p2 = n => String(n).padStart(2, '0');
const S = Object.assign({ g: 'm31', motion: REDUCE ? 'still' : 'spin', room: 'none', pos: 1, text: 0, bright: 1, stars: 1, seed: 12, tilt: null, an: 'arm', city: 0, sel: 'Ori', b: null });
let own = null, sky = { t: now, lines: true, names: true, mw: true, play: false }, DB = null;

// ---------- images
const IMG = {}, load = src => IMG[src] || (IMG[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src }));

// ---------- scene
const LOOP = 40;
function scene(loops = 4) {
  const base = { move: S.motion === 'still' ? 0 : 1, spin: S.motion === 'spin', pos: +S.pos, stars: S.stars, bright: S.bright, room: S.room, loops };
  if (S.g === 'model') { const m = modelFrom(S.seed); if (S.tilt != null) m.inc = S.tilt; return { ...base, kind: 'model', model: m, tint: m.pal[1].map(v => v * .7), glow: m.pal[0] } }
  if (S.g === 'own' && own) return { ...base, kind: 'own', key: own.key, img: own.img, asp: own.img.width / own.img.height, glow: own.glow };
  const g = bySel(S.g) || GAL[0]; return { ...base, kind: 'photo', key: g.k, src: `img/${g.k}_s.jpg`, disc: g.disc, dir: g.dir, flow: g.flow, scale: g.scale, tint: g.tint, glow: g.glow, bright: S.bright * (g.bright || 1) };
}
const ready = async (e, s) => { if (s.kind === 'photo') e.setImage(s.key, await load(s.src)); else if (s.kind === 'own') e.setImage(s.key, s.img) };
function caption(c, w, h) {
  if (!+S.text) return; const g = bySel(S.g), m = Math.min(w, h), x = w * .045, W = w * .9; let t, a, b = '';
  if (g) { t = g.th; a = `${g.en}  ·  กลุ่มดาว${CON[g.con][0]}  ·  ห่าง ${mly(g.ly)}`; b = `ภาพ: ${g.by} (${g.lic}) ดัดแปลง` } else if (S.g === 'model') { t = 'กาแล็กซีจำลอง'; a = `หมายเลข ${S.seed}` } else return;
  const y = h * (S.room === 'none' ? .93 : .965), ft = (z, f) => { c.font = f(z); const k = W / c.measureText(c._s).width; if (k < 1) c.font = f(z * k) }; c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.shadowColor = '#000'; c.shadowBlur = m * .02;
  c._s = b; ft(m * .0125, z => `400 ${z}px Anuphan, sans-serif`); c.fillStyle = '#ffffff9c'; c.fillText(b, x, y + m * .012); c._s = a; ft(m * .023, z => `500 ${z}px Anuphan, sans-serif`); c.fillStyle = '#a9c6f0'; c.fillText(a, x, y - m * .018); c._s = t; ft(m * .058, z => `600 ${z}px "Noto Serif Thai", serif`); c.fillStyle = '#f6eee4'; c.fillText(t, x, y - m * .062); c.restore();
}

// ---------- live view
const cv = $('gl'), ov = $('over'); let E = null, q = 1, phase = .12, last = 0, vis = true, slow = 0, cur = null, dirty = true, busy = false;
try { E = new Engine(cv) } catch (e) { console.warn(e); cv.hidden = true }
function size() { const r = $('stage').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * d), H = Math.round(r.height * d); ov.width = W; ov.height = H; const k = Math.min(1, 1920 / Math.max(W, H)) * q; cv.width = Math.max(2, W * k | 0); cv.height = Math.max(2, H * k | 0); overlay(); dirty = true }
function overlay() { const c = ov.getContext('2d'); c.clearRect(0, 0, ov.width, ov.height); if (cur) { drawRoom(c, ov.width, ov.height, S.room, cur.glow); if (document.body.classList.contains('amb')) caption(c, ov.width, ov.height) } }
let turnNo = 0;
async function show() { const n = ++turnNo, s = scene(); if (E) { try { await ready(E, s) } catch { return } } if (n !== turnNo) return; cur = s; $('hero').style.backgroundImage = E ? 'none' : ''; overlay(); dirty = true }
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(100, t - last); last = t; if (!E || !cur || !vis || busy || document.hidden) return; const mv = S.motion !== 'still'; if (!mv && !dirty) return;
  if (mv) phase = (phase + dt / 1000 / LOOP) % 1; E.draw(cur, phase); dirty = false; if (mv) { slow = slow * .95 + dt * .05; if (slow > 42 && q > .45) { q *= .8; slow = 16; size() } }
}
new ResizeObserver(size).observe($('stage')); const seen = new IntersectionObserver(e => vis = e[0].isIntersecting); seen.observe($('hero'));

// ---------- picker and controls
const strip = $('strip');
strip.innerHTML = GAL.map(g => `<button data-g="${g.k}"><img src="img/${g.k}.jpg" alt="" loading="lazy"><span>${g.th}</span></button>`).join('') + `<button data-g="model"><canvas width="208" height="156"></canvas><span>สร้างกาแล็กซีเอง</span></button><button data-g="own"><span class="up" aria-hidden="true">+</span><span>ภาพของฉัน</span></button>`;
{ const c = strip.querySelector('canvas').getContext('2d'), r = rng(4); c.fillStyle = '#000'; c.fillRect(0, 0, 208, 156); for (let i = 0; i < 5200; i++) { const a = r() * 5.4, k = Math.exp(-a * .1) * (r() < .5 ? 1 : -1), d = 7 + a * 13, j = (r() + r() - 1) * 12, x = Math.cos(a) * d * k * 1.5 + j, y = Math.sin(a) * d * k * .85 + j * .6; c.fillStyle = a < 1.1 ? '#ffd9a455' : `rgba(150,185,255,${.25 + r() * .5})`; c.fillRect(104 + x, 78 + y, 1.4, 1.4) } }
function info() {
  const g = bySel(S.g); strip.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === S.g)); $('modelCtl').hidden = S.g !== 'model';
  if (g) { $('gname').textContent = g.th; $('gline').innerHTML = `<b>${g.en}</b> ในกลุ่มดาว${CON[g.con][0]} แสงที่เห็นออกเดินทางมาแล้ว ${(g.ly / 1e6).toLocaleString('th-TH')} ล้านปี ตั้งแต่${g.then}` } else if (S.g === 'model') { $('gname').textContent = 'กาแล็กซีจำลองของคุณ'; $('gline').textContent = `หมายเลข ${S.seed} ดาวราวแสนดวงโคจรรอบใจกลาง แขนกังหันเกิดจากวงโคจรที่เบียดกันเหมือนรถติด` } else { $('gname').textContent = 'ภาพของฉัน'; $('gline').textContent = 'เลื่อนและซูมช้าๆ จากไฟล์ของคุณ ความคมขึ้นกับภาพต้นฉบับ' }
  document.querySelectorAll('.seg[data-k]').forEach(s => s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(S[s.dataset.k]) === b.dataset.v))); $('bright').value = S.bright; $('starsR').value = S.stars; if (S.g === 'model') $('tilt').value = S.tilt ?? modelFrom(S.seed).inc;
}
function pick(k, quiet) { if (k === 'own' && !own) { $('file').click(); return } S.g = k; info(); show(); if (k !== 'model') { anKey = k; if (!quiet) analysis() } save() }
strip.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g === 'own') { $('file').click(); return } pick(b.dataset.g) };
document.querySelectorAll('.seg[data-k]').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; S[s.dataset.k] = b.dataset.v; info(); show(); save() });
$('bright').oninput = e => { S.bright = +e.target.value; show(); save() }; $('starsR').oninput = e => { S.stars = +e.target.value; show(); save() }; $('tilt').oninput = e => { S.tilt = +e.target.value; show(); save() };
$('dice').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 99998); S.tilt = null; info(); show(); save() };
async function take(f) { if (!f || !f.type.startsWith('image/')) return; let im; try { const b = await createImageBitmap(f), k = Math.min(1, 4096 / Math.max(b.width, b.height)); im = document.createElement('canvas'); im.width = Math.round(b.width * k); im.height = Math.round(b.height * k); im.getContext('2d').drawImage(b, 0, 0, im.width, im.height) } catch { $('gline').textContent = 'เปิดไฟล์นี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'; return }
  const d = pixels(im, 24); let g = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) g[j] += d[i + j]; const m = Math.max(...g, 1); own = { key: 'own' + Date.now(), img: im, glow: g.map(v => .25 + .6 * v / m) }; pick('own') }
$('file').onchange = e => { take(e.target.files[0]); e.target.value = '' }; $('ownBtn').onclick = () => $('file').click(); document.addEventListener('dragover', e => e.preventDefault()); document.addEventListener('drop', e => { e.preventDefault(); take(e.dataTransfer.files[0]) });

// ---------- ambient full screen
let idle, wake, auto = true, nextAt = 0; const amb = () => document.body.classList.contains('amb'), poke = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 3500) };
function tick() { const d = new Date(); $('hm').textContent = `${p2(d.getHours())}:${p2(d.getMinutes())}`; $('dm').textContent = d.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' }); if (amb() && auto && Date.now() > nextAt) { nextAt = Date.now() + 6e4; const i = GAL.findIndex(g => g.k === S.g); cv.style.opacity = 0; setTimeout(async () => { S.g = GAL[(i + 1) % GAL.length].k; info(); await show(); cv.style.opacity = 1 }, 850) } }
setInterval(tick, 1000);
$('ambIn').onclick = async () => { document.body.classList.add('amb'); vis = true; nextAt = Date.now() + 6e4; poke(); try { await document.documentElement.requestFullscreen() } catch { } try { wake = await navigator.wakeLock.request('screen') } catch { } size() };
const out = () => { if (!amb()) return; document.body.classList.remove('amb', 'idle'); clearTimeout(idle); wake?.release?.().catch(() => { }); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); cv.style.opacity = 1; size(); anKey = S.g === 'model' ? anKey : S.g; analysis() };
$('ambOut').onclick = out; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) out() }); document.addEventListener('keydown', e => { if (e.key === 'Escape') out() }); $('hero').addEventListener('pointermove', () => amb() && poke()); $('hero').addEventListener('pointerdown', () => amb() && poke());
$('autoBtn').onclick = e => { auto = !auto; nextAt = Date.now() + 6e4; e.target.textContent = `สลับภาพเอง: ${auto ? 'เปิด' : 'ปิด'}`; e.target.setAttribute('aria-pressed', auto) }; $('clockBtn').onclick = e => { const o = $('clock').classList.toggle('on'); e.target.setAttribute('aria-pressed', o) };

// ---------- analysis
let anKey = 'm31', A = null, anImg = null; const cache = {};
async function analysis() {
  const k = anKey, g = bySel(k); let im, cl; try { im = g ? await load(`img/${k}.jpg`) : own.img; cl = g ? await load(`img/${k}_s.jpg`) : im } catch { return } if (k !== anKey) return; const id = g ? k : own.key; A = cache[id] || (cache[id] = analyze(cl, !!g)); anImg = im;
  const kind = A.asym > .3 ? 'odd' : A.q < .3 ? 'edge' : A.lump < .135 && A.core - A.edge < .06 ? 'round' : 'disc', bluer = A.core - A.edge;
  $('aname').textContent = g ? `${g.th} (${g.en})` : 'ภาพของฉัน';
  $('averd').textContent = { odd: 'แสงสองฝั่งไม่สมดุลกันชัดเจน มักเกิดจากกาแล็กซีที่กำลังชนกันหรือถูกดึงจนเสียรูป', edge: 'เป็นจานแบนที่หันข้างให้เรา จึงเห็นเป็นเส้นยาวแทนที่จะเห็นแขนกังหัน', round: 'แสงเรียบและค่อยๆ จางจากกลางออกไป ไม่มีแขนชัดเจน เป็นลักษณะของกาแล็กซีทรงรี', disc: 'เป็นจานที่มีลวดลายแขนและฝุ่น ลักษณะของกาแล็กซีกังหัน' }[kind] + (bluer > .1 ? ' ใจกลางเป็นสีอุ่นจากดาวแก่ ส่วนรอบนอกออกฟ้าเพราะยังมีดาวเกิดใหม่' : bluer < -.05 ? ' ใจกลางออกฟ้ากว่ารอบนอก บอกว่าดาวกำลังเกิดอยู่ตรงกลาง' : ' สีใจกลางกับรอบนอกใกล้เคียงกัน') + (g ? ` นักดาราศาสตร์จัดเป็นกาแล็กซี${g.type}` : '');
  $('nums').innerHTML = [[`${Math.round(A.inc)}°`, `มุมเอียงที่วัดได้ (0° คือหันหน้าตรง)${g?.inc ? ` ค่าที่นักดาราศาสตร์ใช้ ราว ${g.inc}°` : ''}`], [`${Math.round(A.r50 * 100)}%`, 'ของรัศมี ก็ครอบคลุมแสงครึ่งหนึ่งของทั้งกาแล็กซีแล้ว'], [`${Math.round(Math.min(1, A.asym) * 100)}%`, 'ความไม่สมมาตร เมื่อหมุนภาพครึ่งรอบแล้วเทียบกัน'], [`${Math.round(A.lump * 100)}%`, 'ความเป็นลวดลาย ยิ่งมากแขนและฝุ่นยิ่งเด่น']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  const mx = Math.max(...A.prof.map(p => p.l), 1); $('rings').innerHTML = A.prof.map(p => { const m = Math.max(...p.rgb, 1), s = 235 / m; return `<i style="height:${Math.max(1.5, p.l / mx * 100)}%;background:rgb(${p.rgb.map(v => Math.round(v * s))})"></i>` }).join('');
  paint(); know(g);
}
function paint() { if (!A) return; $('amode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.an)); $('anote').textContent = drawAnalysis($('anv'), anImg, A, S.an) }
$('amode').onclick = e => { const b = e.target.closest('button'); if (b) { S.an = b.dataset.v; paint(); save() } };
function know(g) {
  $('know').hidden = !g; if (!g) return; const c = DB?.con.find(x => x[0] === g.con), m = c ? MON[bestMonth(c[2]).getMonth()] : '';
  $('know').innerHTML = `<p class="wide">${esc(g.fact)}</p>` + [['วันที่ถูกค้นพบ', g.born], ['แสงออกเดินทางเมื่อ', `${(g.ly / 1e6).toLocaleString('th-TH')} ล้านปีก่อน ${g.then}`], ['ดูจากไทยดีที่สุด', m ? `หัวค่ำช่วงเดือน${m} ในกลุ่มดาว${CON[g.con][0]}` : ''], ['ต้องใช้อะไรดู', g.mag < 4 ? 'ตาเปล่าในที่มืดสนิท' : g.mag < 7 ? 'กล้องสองตาในที่มืด' : g.mag < 9 ? 'กล้องสองตาใหญ่หรือกล้องดูดาวเล็ก' : 'กล้องดูดาวขนาด 6–8 นิ้วขึ้นไป']].map(([a, b]) => `<div><span class="lab">${a}</span>${esc(b)}</div>`).join('');
}

// ---------- sky map
const sel = $('csel'), map = $('map'); let hit = null;
$('city').innerHTML = $('bc').innerHTML = CITY.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('');
sel.innerHTML = Object.entries(CON).sort((a, b) => a[1][0].localeCompare(b[1][0], 'th')).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
const thai = t => new Date(t.getTime() + TH), dateTxt = t => { const d = thai(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear() + 543}` }, timeTxt = t => { const d = thai(t); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}` };
const skyOpt = (x = {}) => ({ t: sky.t, lat: CITY[S.city][1], lon: CITY[S.city][2], lines: sky.lines, names: sky.names, mw: sky.mw, sel: S.sel, ...x });
function fit(c) { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(200, Math.round(r.width * d)); if (c.width !== w) c.width = c.height = w }
function drawMap() { if (!DB) return; fit(map); hit = drawSky(map.getContext('2d'), map.width, map.height, skyOpt({ px: map.width / map.clientWidth }), DB); const d = thai(sky.t); $('sdate').value = `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`; $('stime').value = d.getUTCHours() * 60 + d.getUTCMinutes(); const s = sun(sky.t), a = altaz(...eq(s.lon, 0, sky.t), n360(gmst(sky.t) + CITY[S.city][2]), CITY[S.city][1])[0]; $('tlab').textContent = `เวลา ${timeTxt(sky.t)} น. ${a > -1 ? '(ยังเป็นกลางวัน แสดงดาวให้เห็นแม้มีแดด)' : a > -14 ? '(โพล้เพล้)' : '(ฟ้ามืดแล้ว)'}` }
function setT() { const [y, m, d] = $('sdate').value.split('-').map(Number), v = +$('stime').value; if (!y) return; sky.t = new Date(Date.UTC(y, m - 1, d, 0, v) - TH); drawMap(); card() }
$('sdate').onchange = setT; $('stime').oninput = setT; $('city').onchange = e => { S.city = +e.target.value; drawMap(); card(); save() };
$('nowB').onclick = () => { sky.t = new Date(); drawMap(); card() }; $('playB').onclick = e => { sky.play = !sky.play; e.target.textContent = sky.play ? 'หยุด' : 'ให้ฟ้าหมุน'; if (sky.play) { let l = performance.now(); const go = t => { if (!sky.play) { card(); return } if (t - l > 45) { sky.t = new Date(sky.t.getTime() + (t - l) * 1200); l = t; drawMap() } requestAnimationFrame(go) }; requestAnimationFrame(go) } };
$('skc').addEventListener('click', e => { const k = e.target.dataset.t; if (!k) return; sky[k] = !sky[k]; e.target.setAttribute('aria-pressed', sky[k]); drawMap() });
map.onclick = e => { if (!hit) return; const r = map.getBoundingClientRect(), x = (e.clientX - r.left) * map.width / r.width, y = (e.clientY - r.top) * map.height / r.height; let b = null, bd = 1e9; const near = (k, p, w) => { if (!p) return; const d = Math.hypot(p[0] - x, p[1] - y) * w; if (d < bd) { bd = d; b = k } }; for (const c of DB.con) if (CON[c[0]]) near(c[0], hit.pt(c[2], c[3]), 1); for (const k in DB.lines) for (const l of DB.lines[k]) for (let i = 1; i < l.length; i++) { const p = hit.pt(...l[i - 1]), q = hit.pt(...l[i]); if (p && q) for (let j = 0; j <= 4; j++) near(k, [p[0] + (q[0] - p[0]) * j / 4, p[1] + (q[1] - p[1]) * j / 4], .8) } if (b && bd < map.width * .12) choose(b) };
function choose(k) { S.sel = k; sel.value = k; drawMap(); card(); save() } sel.onchange = e => choose(e.target.value);
const brightest = k => { const s = DB.stars.filter(s => s[4] === k); return s.find(x => x[5]) || s[0] };
function card() {
  if (!DB) return; const k = S.sel, v = CON[k], c = DB.con.find(x => x[0] === k), b = brightest(k), [lat, lon] = CITY[S.city].slice(1), lst = n360(gmst(sky.t) + lon), [al, az] = altaz(c[2], c[3], lst, lat), z = ZOD.find(x => x.c === k), mx = 90 - Math.abs(lat - c[3]), gs = GAL.filter(g => g.con === k), dir = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'][Math.round(az / 45) % 8];
  $('card').innerHTML = `<h3>${v[0]}</h3><p style="margin-top:6px">${esc(v[2])}</p><dl>` + [['ชื่อสากล', c[1]], ['ที่มา', ERA[v[1]]], b ? ['ดาวเด่น', `${esc(b[5] || 'ไม่มีชื่อเฉพาะ')} ความสว่าง ${b[2]}`] : 0, ['ดูดีที่สุด', mx < 8 ? `แทบไม่พ้นขอบฟ้าที่${CITY[S.city][0]}` : `ราวสามทุ่มเดือน${MON[bestMonth(c[2]).getMonth()]} สูงสุด ${Math.round(Math.min(90, mx))}° จากขอบฟ้า`], ['เวลาที่เลือก', al > 0 ? `อยู่ทิศ${dir} สูง ${Math.round(al)}°` : 'อยู่ใต้ขอบฟ้า'], z ? ['ราศี', z.el ? `ราศี${z.n} สากล ${z.w} ไทย ${z.t}` : z.see] : 0, gs.length ? ['กาแล็กซี', gs.map(g => `<a href="#hero" data-gal="${g.k}">${g.th}</a>`).join(', ')] : 0].filter(Boolean).map(([a, d]) => `<dt>${a}</dt><dd>${d}</dd>`).join('') + '</dl>';
}
$('card').onclick = e => { const g = e.target.dataset.gal; if (g) pick(g) };

// ---------- birth
$('bd').innerHTML = Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join(''); $('bm').innerHTML = MON.map((m, i) => `<option value="${i}">${m}</option>`).join('');
let B = null; const Zt = ZOD.filter(z => z.el);
function birth() {
  let y = +$('by').value; if (!y) return; if (y > 2300) y -= 543; const m = +$('bm').value, dm = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), d = Math.min(dm, +$('bd').value); if (+$('bd').value > dm) $('bd').value = d;
  if (y < 1850 || y > 2060) { $('bnote').textContent = 'ใส่ปีเป็น พ.ศ. ระหว่าง 2393 ถึง 2603'; return } const kn = $('bt').value, [hh, mm] = (kn || '12:00').split(':').map(Number), at = (h, n = 0) => new Date(Date.UTC(y, m, d, h, n) - TH), t = at(hh, mm), ci = CITY[+$('bc').value];
  const l = sun(t).lon, w = Zt[signOf(l)], th = Zt[signOf(l - ayanamsa(t))], r = realSign(t), wd = new Date(Date.UTC(y, m, d)).getUTCDay(), dy = DAY[wd], mt = kn ? t : at(21), sa = altaz(...eq(sun(mt).lon, 0, mt), n360(gmst(mt) + ci[2]), ci[1])[0], days = Math.floor((Date.now() - at(0)) / 864e5), age = days / 365.25, nr = NEAR.reduce((a, b) => Math.abs(b[1] - age) < Math.abs(a[1] - age) ? b : a), edge = v => { const f = n360(v) % 30; return f < 1.1 || f > 28.9 };
  B = { t: mt, ci, y, m, d, seed: (y * 372 + m * 31 + d) % 99991 + 1, w, th, r };
  $('three').innerHTML = [[w.n, 'ราศีสากล'], [th.n, 'ราศีไทย'], [r.n, 'กลุ่มดาวที่ดวงอาทิตย์อยู่จริง']].map(([a, b]) => `<div>${b}<b>${a}</b></div>`).join('');
  $('bdl').innerHTML = [['เกิดวัน', `<span style="color:${dy[2]}">${dy[0]}</span> สีประจำวัน${dy[1]}`], ['ปีนักษัตร', NAK[(y + 8) % 12]], ['ดวงจันทร์', MNAME(moon(mt).phase)], ['อายุ', days >= 0 ? `${days.toLocaleString('th-TH')} วัน โลกพาคุณอ้อมดวงอาทิตย์มาแล้ว ${Math.floor(age)} รอบ` : 'ยังไม่ถึงวันนั้น'], days > 365 && age < 112 ? ['ดาววันเกิด', `${nr[0]} ห่าง ${nr[1]} ปีแสง แสงที่เห็นคืนนี้ออกเดินทาง${Math.abs(nr[1] - age) < 2 ? 'ในช่วงที่คุณเกิด' : nr[1] > age ? 'ก่อนคุณเกิดเล็กน้อย' : 'หลังคุณเกิดไม่นาน'}`] : 0].filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  const n = []; if (w !== r) n.push(`ปฏิทินสากลบอกราศี${w.n} แต่วันนั้นดวงอาทิตย์อยู่หน้ากลุ่มดาว${CON[r.c][0]}`); if (edge(l) || edge(l - ayanamsa(t))) n.push('วันเกิดอยู่ตรงรอยต่อราศี บางตำราอาจให้อีกราศีหนึ่ง'); if (m < 3 || (m === 3 && d < 16)) n.push('เกิดต้นปี บางตำราเปลี่ยนปีนักษัตรที่ตรุษจีนหรือสงกรานต์ จึงอาจนับเป็นปีก่อนหน้า'); n.push(kn ? sa > -1 ? 'เวลานั้นยังเป็นกลางวัน แผนที่จึงแสดงดาวที่อยู่หลังแสงแดด' : '' : 'แผนที่ใช้เวลาสามทุ่ม เพราะยังไม่ได้ใส่เวลาเกิด'); $('bnote').textContent = n.filter(Boolean).join(' ');
  drawB(); zod();
}
const bOpt = (x = {}) => ({ t: B.t, lat: B.ci[1], lon: B.ci[2], lines: true, names: true, mw: true, sel: B.r.c, ground: '#330c18', ...x });
function drawB() { if (!DB || !B) return; const c = $('bmap'); fit(c); drawSky(c.getContext('2d'), c.width, c.height, bOpt({ px: c.width / c.clientWidth }), DB) }
function mini(k) { const ls = DB.lines[k] || [], c = DB.con.find(x => x[0] === k), P = ls.map(l => l.map(([a, d]) => { const x = ((a - c[2] + 540) % 360 - 180); return [-x * cosd(c[3]), -(d - c[3])] })), f = P.flat(), x0 = Math.min(...f.map(p => p[0])), x1 = Math.max(...f.map(p => p[0])), y0 = Math.min(...f.map(p => p[1])), y1 = Math.max(...f.map(p => p[1])), s = Math.min(200 / (x1 - x0), 76 / (y1 - y0)), T = p => [(120 + (p[0] - (x0 + x1) / 2) * s).toFixed(1), (46 + (p[1] - (y0 + y1) / 2) * s).toFixed(1)]; return `<svg viewBox="0 0 240 92" aria-hidden="true">${P.map(l => `<polyline points="${l.map(p => T(p).join()).join(' ')}" fill="none" stroke="currentColor" stroke-opacity=".45"/>`).join('')}${f.map(p => { const [x, y] = T(p); return `<circle cx="${x}" cy="${y}" r="2.6" fill="currentColor"/>` }).join('')}</svg>` }
function zod() { if (!DB) return; $('zod').innerHTML = [...Zt, ZOD.find(z => !z.el)].map(z => { const b = brightest(z.c); return `<button data-c="${z.c}" class="${B && B.r === z ? 'me ' : ''}${z.el ? '' : 'wide'}">${mini(z.c)}<h3>${z.el ? 'ราศี' : ''}${z.n}</h3><dl><dt>สากล</dt><dd>${z.w}</dd><dt>ไทย</dt><dd>${z.t}</dd><dt>ดวงอาทิตย์อยู่จริง</dt><dd>${z.d}</dd>${z.el ? `<dt>ธาตุ</dt><dd>${z.el}</dd>` : ''}<dt>ดาวเด่น</dt><dd>${b?.[5] || '-'}</dd></dl><span class="z">${z.see} ${CON[z.c][2]}</span></button>` }).join('') }
$('zod').onclick = e => { const b = e.target.closest('button'); if (b) { choose(b.dataset.c); $('sky').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }) } };
for (const i of ['bd', 'bm', 'by', 'bt', 'bc']) $(i).addEventListener('change', () => { birth(); save() });
$('bGal').onclick = () => { S.seed = B.seed; S.tilt = null; pick('model', true); $('hero').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }) };

// ---------- how far
$('fr').onclick = e => { const d = e.target.closest('[data-far]'); if (!d) return; const g = { 'ดวงจันทร์': ['moon'], 'ดวงอาทิตย์': ['sun', 2.5e-7], 'ดาวเนปจูน': ['neptune'], 'พร็อกซิมาเซนทอรี': ['Proxima Centauri', 2], 'กระจุกดาวลูกไก่': ['pleiades'], 'ใจกลางทางช้างเผือก': ['sgra'], 'กาแล็กซีแอนดรอมิดา': ['m31'], 'กระจุกกาแล็กซีหญิงสาว': ['virgo'], 'แสงแรกของจักรวาล': ['edge'] }[d.dataset.far]; $('travel').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }); Travel.go(...g) };
{ const lo = Math.log10(FAR[0][2]) - .6, hi = Math.log10(FAR[8][2]); $('fr').innerHTML = FAR.map(([n, t, v]) => `<div data-far="${n}"><b style="font-weight:500">${n}</b><span><i style="width:${((Math.log10(v) - lo) / (hi - lo) * 68).toFixed(1)}%"></i>${t}</span></div>`).join('') }
$('cred').innerHTML = GAL.map(g => `${g.en}: ${esc(g.by)} (${g.lic})`).join(' / ');

// ---------- export
const SIZES = [['3840x2160', 'จอคอมหรือทีวี 4K'], ['2560x1440', 'จอคอม QHD'], ['1920x1080', 'จอคอม Full HD'], ['3440x1440', 'จอโค้งกว้าง'], ['1440x3120', 'มือถือ'], ['1080x1920', 'แนวตั้ง 9:16'], ['2732x2048', 'แท็บเล็ต'], ['2160x2160', 'จัตุรัส']];
let job = null, file = null, stop = false; const say = s => $('msg').textContent = s;
function gfx(kind) {
  if (kind === 'cos') return Travel.source();
  if (kind === 'gal') { let e, s; const g = bySel(S.g); return { name: `galaxy_${g ? g.en.replace(/[^A-Za-z0-9]+/g, '') : S.g === 'model' ? 'model_' + S.seed : 'mypicture'}`, async open(w, h, dur) { const c = document.createElement('canvas'); c.width = w; c.height = h; e = new Engine(c); if (e.gl.drawingBufferWidth < w || e.gl.drawingBufferHeight < h) throw Error('size'); s = scene(Math.max(1, Math.round((dur || 10) / 10))); await ready(e, s); const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'); drawRoom(x, w, h, S.room, s.glow); caption(x, w, h); this.top = o }, draw(c, w, h, u) { e.draw(s, u); c.drawImage(e.cv, 0, 0); c.drawImage(this.top, 0, 0) }, close() { e?.free() } } }
  const b = kind === 'birth'; return { name: b ? 'birth_sky' : 'star_map', async open() { }, draw(c, w, h, u) { const base = b ? B.t : sky.t, t = new Date(base.getTime() + u * 86164090), o = b ? bOpt({ t, sel: B.r.c, title: `ฟ้าคืน ${B.d} ${MON[B.m]} ${B.y + 543}`, sub: `${B.ci[0]}  ·  ราศีสากล${B.w.n}  ·  ราศีไทย${B.th.n}  ·  ดวงอาทิตย์อยู่กลุ่ม${CON[B.r.c][0]}` }) : skyOpt({ t, title: `ฟ้าเหนือ${CITY[S.city][0]}`, sub: `${dateTxt(t)}  ${timeTxt(t)} น.` }); drawSky(c, w, h, o, DB) }, close() { } };
}
function openD(kind, vid) { job = { kind, vid }; file = null; stop = false; $('dt').textContent = vid ? 'บันทึกวิดีโอ' : 'บันทึกภาพ'; const own4 = SIZES.map(([v, n]) => `<option value="${v}">${n} ${v.replace('x', '×')}</option>`).join(''); $('xsize').innerHTML = own4; $('xsize').value = vid ? '1920x1080' : innerWidth < 600 ? '1440x3120' : '3840x2160'; $('lf').hidden = vid; $('ld').hidden = $('lp').hidden = !vid; $('prev').hidden = $('bar').hidden = $('keep').hidden = true; $('prev').innerHTML = ''; $('go').hidden = false; say(vid ? kind !== 'sky' ? 'ได้ไฟล์ MP4 ที่ต้นกับท้ายต่อกันพอดี เล่นวนได้ไม่สะดุด 4K ใช้เวลาสร้างนานกว่าหลายเท่า' : 'ได้วิดีโอฟ้าหมุนครบหนึ่งรอบ เล่นวนได้ไม่สะดุด' : 'วาดใหม่ตามขนาดที่เลือก ไม่ได้ขยายจากหน้าจอ'); $('dlg').showModal() }
$('saveImg').onclick = () => openD('gal', false); $('saveVid').onclick = () => openD('gal', true); $('cosImg').onclick = () => Travel.init().then(() => openD('cos', false)); $('cosVid').onclick = () => Travel.init().then(() => openD('cos', true)); $('skImg').onclick = () => openD('sky', false); $('skVid').onclick = () => openD('sky', true); $('bImg').onclick = () => openD('birth', false);
$('dclose').onclick = () => $('dlg').close(); $('dlg').addEventListener('close', () => { stop = true; const v = $('prev').firstChild; if (v?.src) URL.revokeObjectURL(v.src); $('prev').innerHTML = ''; file = null }); $('xsize').onchange = $('xfmt').onchange = $('xdur').onchange = $('xfps').onchange = () => { if (file) { file = null; $('keep').hidden = $('prev').hidden = true; $('go').hidden = false } };
const lib = src => new Promise((ok, no) => { if (window.Mp4Muxer) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) }), rest = () => new Promise(r => setTimeout(r));
async function codec(w, h, fps, br) { if (!window.VideoEncoder) return null; for (const [c, m] of [['avc1.640034', 'avc'], ['avc1.640033', 'avc'], ['avc1.64002a', 'avc'], ['avc1.4d0034', 'avc'], ['avc1.42003e', 'avc'], ['hvc1.1.6.L153.B0', 'hevc'], ['vp09.00.51.08', 'vp9'], ['av01.0.13M.08', 'av1']]) { const cfg = { codec: c, width: w, height: h, bitrate: br, framerate: fps, ...(m === 'avc' ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return [cfg, m] } catch { } } return null }
async function video(src, w, h, dur, fps, on) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }), n = dur * fps, br = Math.min(80e6, Math.max(12e6, Math.round(w * h * fps * (fps > 30 ? .22 : .34)))), k = await codec(w, h, fps, br);
  if (k) {
    await lib('https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.js'); const [cfg, m] = k, tg = new Mp4Muxer.ArrayBufferTarget(), mx = new Mp4Muxer.Muxer({ target: tg, video: { codec: m, width: w, height: h, frameRate: fps }, fastStart: 'in-memory' }); let bad = null; const en = new VideoEncoder({ output: (a, b) => mx.addVideoChunk(a, b), error: e => bad = e }); en.configure(cfg);
    for (let i = 0; i < n; i++) { if (bad) throw bad; if (stop) { en.close(); return null } src.draw(x, w, h, i / n); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); en.encode(f, { keyFrame: i === 0 }); f.close(); on(i / n); while (en.encodeQueueSize > 3 && !bad) await new Promise(r => setTimeout(r, 4)); await rest() }
    await en.flush(); if (bad) throw bad; en.close(); mx.finalize(); return [new Blob([tg.buffer], { type: 'video/mp4' }), 'mp4'];
  }
  const ty = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!ty) throw Error('video'); const st = c.captureStream(fps), rc = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: br }), parts = []; rc.ondataavailable = e => parts.push(e.data); const done = new Promise(r => rc.onstop = r); src.draw(x, w, h, 0); rc.start(); const t0 = performance.now(); let u = 0; while (u < 1 && !stop) { u = (performance.now() - t0) / 1000 / dur; src.draw(x, w, h, u % 1); on(Math.min(1, u)); await new Promise(requestAnimationFrame) } rc.stop(); await done; return stop ? null : [new Blob(parts, { type: ty.split(';')[0] }), ty.includes('mp4') ? 'mp4' : 'webm'];
}
$('go').onclick = async () => {
  const [w, h] = $('xsize').value.split('x').map(Number), { kind, vid } = job, src = gfx(kind), t0 = performance.now(); $('go').hidden = true; $('bar').hidden = !vid; stop = false; busy = true; for (const i of ['xsize', 'xfmt', 'xdur', 'xfps']) $(i).disabled = true; say('กำลังสร้าง…');
  try {
    await document.fonts.ready; await src.open(w, h, vid ? +$('xdur').value : 0); let blob, ext;
    if (vid) { const r = await video(src, w, h, +$('xdur').value, +$('xfps').value, p => { $('bar').firstChild.style.width = p * 100 + '%'; const el = (performance.now() - t0) / 1000; say(`กำลังสร้าง ${Math.round(p * 100)}%${p > .04 ? ` เหลืออีกราว ${Math.max(1, Math.round(el / p - el))} วินาที` : ''}`) }); if (!r) return;[blob, ext] = r } else { ext = $('xfmt').value; const c = document.createElement('canvas'); c.width = w; c.height = h; src.draw(c.getContext('2d', { alpha: false }), w, h, kind === 'gal' ? phase : 0); blob = await new Promise(r => c.toBlob(r, ext === 'png' ? 'image/png' : 'image/jpeg', .95)); if (!blob) throw Error('blob') }
    if (!$('dlg').open) return; file = { filename: `${src.name}_${w}x${h}.${ext}`, data: blob }; const el = document.createElement(vid ? 'video' : 'img'); if (vid) Object.assign(el, { loop: true, muted: true, autoplay: true, controls: true, playsInline: true }); else el.alt = 'ภาพที่สร้างเสร็จ'; el.src = URL.createObjectURL(blob); $('prev').replaceChildren(el); $('prev').hidden = false; $('bar').hidden = true; $('keep').hidden = false; say(`เสร็จแล้ว ${w}×${h} ขนาด ${(blob.size / 1048576).toFixed(1)} MB`);
  } catch (e) { console.warn(e); say(e.message === 'size' ? 'เครื่องนี้วาดขนาดนี้ไม่ไหว ลองเลือกขนาดเล็กลง' : e.message === 'video' ? 'เบราว์เซอร์นี้สร้างวิดีโอไม่ได้ ลองเปิดด้วย Chrome หรือ Edge รุ่นใหม่' : 'สร้างไฟล์ไม่สำเร็จ ลองเลือกขนาดเล็กลงแล้วกดใหม่'); $('go').hidden = false; $('bar').hidden = true } finally { src.close(); busy = false; dirty = true; for (const i of ['xsize', 'xfmt', 'xdur', 'xfps']) $(i).disabled = false }
};
let dl; const dlP = window.claude?.use ? window.claude.use('downloads').then(d => dl = d, () => { }) : 0;
$('keep').onclick = async () => { if (!file) return; const f = file; if (!dl) { if (window.claude?.use) { say('ถ้าปุ่มนี้ไม่ทำงาน ให้คลิกขวาหรือกดค้างที่ภาพด้านบน แล้วเลือกบันทึก'); await Promise.race([dlP, new Promise(r => setTimeout(r, 1500))]) } if (!dl) { const a = document.createElement('a'); a.href = URL.createObjectURL(f.data); a.download = f.filename; a.click(); return } }
  try { await dl.save(f); say('ส่งไฟล์ไปที่เครื่องแล้ว ดูในโฟลเดอร์ดาวน์โหลด') } catch (e) { say({ declined: 'ยังไม่ได้บันทึก กดอีกครั้งเมื่อพร้อม', rate_limited: 'มีหน้าต่างยืนยันเปิดอยู่ รอสักครู่แล้วกดใหม่', too_large: 'ไฟล์ใหญ่เกินไปสำหรับแอปนี้ ลองขนาดเล็กลง', host_unavailable: 'แอปนี้บันทึกไฟล์ไม่ได้ เปิดหน้านี้ในเบราว์เซอร์บนคอมแทน' }[e?.code] || 'บันทึกไม่ได้ในหน้านี้ ลองคลิกขวาหรือกดค้างที่ภาพ แล้วเลือกบันทึก') } };

App = { pick, birth: () => B, load, dateTxt };
// ---------- start; choices survive a page update
const F = ['bd', 'bm', 'by', 'bt', 'bc']; function save() { try { localStorage.setItem('hongdudao', JSON.stringify({ ...S, g: S.g === 'own' ? 'm31' : S.g })) } catch { } }
function start(d) { let o = null; try { o = JSON.parse(localStorage.getItem('hongdudao')) } catch { } Object.assign(S, o || {}, d?.S || {}); if (S.g === 'own' || !(bySel(S.g) || S.g === 'model')) S.g = 'm31'; if (!CON[S.sel]) S.sel = 'Ori'; if (REDUCE) S.motion = 'still'; { const h = thai(now); if (h.getUTCHours() > 4 && h.getUTCHours() < 19) sky.t = new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth(), h.getUTCDate(), 20) - TH) } $('bd').value = 15; $('bm').value = 7; $('by').value = 2540; if (d?.f) F.forEach((i, k) => $(i).value = d.f[k]); $('city').value = S.city; sel.value = S.sel; anKey = S.g === 'model' ? 'm31' : S.g; info(); size(); show(); requestAnimationFrame(frame); analysis(); birth();
  fetch('stars.json').then(r => r.json()).then(async j => { DB = j; try { await document.fonts.load('500 16px Anuphan', 'ก') } catch { } drawMap(); card(); drawB(); zod(); know(bySel(anKey)); const ro = new ResizeObserver(() => { drawMap(); drawB() }); ro.observe(map); ro.observe($('bmap')) }).catch(() => $('card').textContent = 'โหลดข้อมูลดาวไม่สำเร็จ ลองเปิดหน้านี้ใหม่') }
window.claude?.hot?.snapshot(() => ({ S: { ...S }, f: F.map(i => $(i).value) }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

}
