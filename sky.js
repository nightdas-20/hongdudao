// Positions of the Sun, Moon, planets and stars, and the sky map. Times are Date objects (UT inside).
const RD = Math.PI / 180, sind = a => Math.sin(a * RD), cosd = a => Math.cos(a * RD), n360 = a => ((a % 360) + 360) % 360;
const jd = t => t.getTime() / 864e5 + 2440587.5;
const gmst = t => n360(280.46061837 + 360.98564736629 * (jd(t) - 2451545));
const PL = {
  mercury: [48.3313, 3.24587e-5, 7.0047, 5e-8, 29.1241, 1.01444e-5, .387098, 0, .205635, 5.59e-10, 168.6562, 4.0923344368],
  venus: [76.6799, 2.4659e-5, 3.3946, 2.75e-8, 54.8910, 1.38374e-5, .72333, 0, .006773, -1.302e-9, 48.0052, 1.6021302244],
  mars: [49.5574, 2.11081e-5, 1.8497, -1.78e-8, 286.5016, 2.92961e-5, 1.523688, 0, .093405, 2.516e-9, 18.6021, .5240207766],
  jupiter: [100.4542, 2.76854e-5, 1.3030, -1.557e-7, 273.8777, 1.64505e-5, 5.20256, 0, .048498, 4.469e-9, 19.8950, .0830853001],
  saturn: [113.6634, 2.3898e-5, 2.4886, -1.081e-7, 339.3939, 2.97661e-5, 9.55475, 0, .055546, -9.499e-9, 316.9670, .0334442282]
};
const PN = { mercury: ['ดาวพุธ', '#d9c7b4', 0], venus: ['ดาวศุกร์', '#fff4d8', -4], mars: ['ดาวอังคาร', '#ff9a78', .5], jupiter: ['ดาวพฤหัสบดี', '#ffe6c2', -2.3], saturn: ['ดาวเสาร์', '#f4dfa8', .7] };
function kepler(M, e) { M = n360(M); let E = M + e / RD * sind(M) * (1 + e * cosd(M)); for (let i = 0; i < 6; i++) E -= (E - e / RD * sind(E) - M) / (1 - e * cosd(E)); return E }
function helio(o, d) { const N = o[0] + o[1] * d, i = o[2] + o[3] * d, w = o[4] + o[5] * d, a = o[6], e = o[8] + o[9] * d, E = kepler(o[10] + o[11] * d, e), x = a * (cosd(E) - e), y = a * Math.sqrt(1 - e * e) * sind(E), v = Math.atan2(y, x) / RD, r = Math.hypot(x, y); return { N, i, r, l: v + w, x: r * (cosd(N) * cosd(v + w) - sind(N) * sind(v + w) * cosd(i)), y: r * (sind(N) * cosd(v + w) + cosd(N) * sind(v + w) * cosd(i)), z: r * sind(v + w) * sind(i) } }
const dayNo = t => jd(t) - 2451543.5;
function sun(t) { const d = dayNo(t), w = 282.9404 + 4.70935e-5 * d, e = .016709 - 1.151e-9 * d, M = 356.0470 + .9856002585 * d, E = kepler(M, e), x = cosd(E) - e, y = Math.sqrt(1 - e * e) * sind(E); return { lon: n360(Math.atan2(y, x) / RD + w), r: Math.hypot(x, y), M: n360(M), L: n360(w + M) } }
function moon(t) {
  const d = dayNo(t), o = [125.1228, -.0529538083, 5.1454, 0, 318.0634, .1643573223, 60.2666, 0, .0549, 0, 115.3654, 13.0649929509], p = helio(o, d); let lon = Math.atan2(p.y, p.x) / RD, lat = Math.atan2(p.z, Math.hypot(p.x, p.y)) / RD;
  const s = sun(t), Mm = o[10] + o[11] * d, Lm = o[0] + o[1] * d + o[4] + o[5] * d + Mm, D = Lm - s.L, F = Lm - (o[0] + o[1] * d), S = s.M;
  lon += -1.274 * sind(Mm - 2 * D) + .658 * sind(2 * D) - .186 * sind(S) - .059 * sind(2 * Mm - 2 * D) - .057 * sind(Mm - 2 * D + S) + .053 * sind(Mm + 2 * D) + .046 * sind(2 * D - S) + .041 * sind(Mm - S) - .035 * sind(D) - .031 * sind(Mm + S) - .015 * sind(2 * F - 2 * D) + .011 * sind(Mm - 4 * D);
  lat += -.173 * sind(F - 2 * D) - .055 * sind(Mm - F - 2 * D) - .046 * sind(Mm + F - 2 * D) + .033 * sind(F + 2 * D) + .017 * sind(2 * Mm + F); return { lon: n360(lon), lat, phase: n360(lon - s.lon) };
}
function eq(lon, lat, t) { const e = 23.4393 - 3.563e-7 * dayNo(t), x = cosd(lon) * cosd(lat), y0 = sind(lon) * cosd(lat), z0 = sind(lat), y = y0 * cosd(e) - z0 * sind(e), z = y0 * sind(e) + z0 * cosd(e); return [n360(Math.atan2(y, x) / RD), Math.asin(z) / RD] }
function planet(k, t) { const d = dayNo(t), p = helio(PL[k], d), s = sun(t), x = p.x + s.r * cosd(s.lon), y = p.y + s.r * sind(s.lon); return { lon: n360(Math.atan2(y, x) / RD), lat: Math.atan2(p.z, Math.hypot(x, y)) / RD } }
// ecliptic longitude counted from the J2000 equinox, for the real constellation the Sun stands in
const lonJ2000 = (lon, t) => n360(lon - 50.29 / 3600 * (jd(t) - 2451545) / 365.25);
const ayanamsa = t => 23.853 + 50.29 / 3600 * (jd(t) - 2451545) / 365.25;
const signOf = lon => Math.floor(n360(lon) / 30);
function realSign(t) { const l = lonJ2000(sun(t).lon, t); let r = ZOD[ZOD.length - 1]; for (const z of ZOD) if (l >= z.s) r = z; return r }
function altaz(ra, dec, lst, lat) { const h = lst - ra, sa = sind(dec) * sind(lat) + cosd(dec) * cosd(lat) * cosd(h), alt = Math.asin(sa) / RD, az = n360(Math.atan2(-cosd(dec) * sind(h), sind(dec) * cosd(lat) - cosd(dec) * cosd(h) * sind(lat)) / RD); return [alt, az] }
const MNAME = p => { const n = Math.round(p / 12.1907); if (p < 6 || p > 354) return 'เดือนดับ'; if (Math.abs(p - 180) < 6) return 'เดือนเพ็ญ'; return p < 180 ? `ข้างขึ้น ราว ${Math.max(1, Math.min(15, n))} ค่ำ` : `ข้างแรม ราว ${Math.max(1, Math.min(15, n - 15))} ค่ำ` };
// month whose evenings (21:00) carry this right ascension highest
const bestMonth = ra => { const d = new Date(2026, 0, 1); d.setDate(1 + Math.round(((ra - 56.3 + 360) % 360) / .98565)); return d };
function starRGB(b) { return b < -.05 ? '170,196,255' : b < .3 ? '214,226,255' : b < .7 ? '255,248,236' : b < 1.2 ? '255,222,178' : '255,186,136' }

// Draws the whole visible sky. o: {t, lat, lon, lines, names, mw, sel, title, sub, ground}
function drawSky(c, w, h, o, DB) {
  const lst = n360(gmst(o.t) + o.lon), m = Math.min(w, h), wide = w > h * 1.15, foot = o.title ? h * (wide ? 0 : .13) : 0, R = (wide ? h * .455 : Math.min(w * .455, (h - foot) * .455)), cx = w / 2, cy = wide || !o.title ? h / 2 : (h - foot) * .5, U = R / 400;
  const pt = (ra, dec) => { const [a, z] = altaz(ra, dec, lst, o.lat); if (a < -1) return null; const r = R * Math.tan((90 - a) / 2 * RD); return [cx - r * sind(z), cy - r * cosd(z), a] };
  c.fillStyle = o.ground || '#0b1524'; c.fillRect(0, 0, w, h);
  if (wide && o.title !== undefined) { const r = rng(3); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(200,215,255,${.05 + r() * .3})`; const s = (.4 + r() * .9) * U; c.fillRect(r() * w, r() * h, s, s) } }
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#0a1020'); g.addColorStop(.7, '#0d1830'); g.addColorStop(1, '#1b3350'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  if (o.mw) for (const [ra, d, v] of DB.mw) { const p = pt(ra, d); if (!p) continue; const s = R * .062 * (1 + (90 - p[2]) / 130), k = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], s); k.addColorStop(0, `rgba(196,190,214,${.035 + .03 * v})`); k.addColorStop(1, 'rgba(196,190,214,0)'); c.fillStyle = k; c.fillRect(p[0] - s, p[1] - s, 2 * s, 2 * s) }
  c.lineCap = 'round'; const path = (ls, step) => { c.beginPath(); for (const l of ls) { let q = null; for (const [a, d] of l) { const p = pt(a, d); if (p && q) { c.moveTo(q[0], q[1]); c.lineTo(p[0], p[1]) } q = p } } };
  if (o.lines) { c.strokeStyle = 'rgba(150,186,232,.34)'; c.lineWidth = .9 * U; for (const k in DB.lines) if (k !== o.sel) { path(DB.lines[k]); c.stroke() } }
  if (o.sel && DB.lines[o.sel]) { c.strokeStyle = '#ff7a8a'; c.lineWidth = 2 * U; path(DB.lines[o.sel]); c.stroke() }
  if (o.lines) { const ec = []; for (let i = 0; i <= 120; i++) ec.push(eq(i * 3, 0, o.t)); c.setLineDash([2 * U, 6 * U]); c.strokeStyle = 'rgba(255,170,180,.5)'; c.lineWidth = 1 * U; path([ec]); c.stroke(); c.setLineDash([]) }
  for (const s of DB.stars) { const p = pt(s[0], s[1]); if (!p || p[2] < 0) continue; const mg = s[2], r = Math.max(.62, 4.7 * Math.pow(10, -.15 * (mg + 1))) * U, al = Math.min(1, 1.35 - mg * .15) * Math.min(1, .45 + p[2] / 18); if (mg < 1.8) { const k = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5); k.addColorStop(0, `rgba(${starRGB(s[3])},.5)`); k.addColorStop(1, `rgba(${starRGB(s[3])},0)`); c.fillStyle = k; c.beginPath(); c.arc(p[0], p[1], r * 4.5, 0, 7); c.fill() } c.fillStyle = `rgba(${starRGB(s[3])},${al})`; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill() }
  const LS = Math.max(1, (o.px || 0) * 1.1 / U), boxes = [], F = (s, wt = 500) => c.font = `${wt} ${s * U * LS}px Anuphan, "Noto Sans Thai", sans-serif`;
  const label = (s, x, y, sz, col, wt, dy = 0) => { F(sz, wt); const tw = c.measureText(s).width, b = [x - tw / 2 - 2 * U, y + dy - sz * U * LS * .7, x + tw / 2 + 2 * U, y + dy + sz * U * LS * .7]; if (Math.hypot(x - cx, y + dy - cy) > R * .985 || boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return; boxes.push(b); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3 * U * LS; c.strokeStyle = 'rgba(10,16,32,.75)'; c.lineJoin = 'round'; c.strokeText(s, x, y + dy); c.fillStyle = col; c.fillText(s, x, y + dy) };
  // Moon and planets
  const mo = moon(o.t), me = pt(...eq(mo.lon, mo.lat, o.t));
  if (me && me[2] > 0) { const r = 11 * U, f = mo.phase; c.save(); c.translate(me[0], me[1]); c.fillStyle = '#2b3448'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#fff6e2'; c.beginPath(); const k = Math.cos(f * RD); const lit = f < 180 ? 1 : -1; c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, lit < 0); c.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, lit > 0 ? k > 0 : k < 0); c.fill(); c.restore(); if (o.names) label('ดวงจันทร์', me[0], me[1], 11, '#fff6e2', 600, 11 * U + 9 * U * LS) }
  for (const k in PL) { const q = planet(k, o.t), p = pt(...eq(q.lon, q.lat, o.t)); if (!p || p[2] < 0) continue; const [n, col, mg] = PN[k], r = Math.max(2.4, 3.9 * Math.pow(10, -.11 * (mg + 1))) * U; c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.strokeStyle = col; c.globalAlpha = .4; c.lineWidth = .8 * U; c.beginPath(); c.arc(p[0], p[1], r + 3 * U, 0, 7); c.stroke(); c.globalAlpha = 1; if (o.names) label(n, p[0], p[1], 11, col, 600, 5 * U + 9 * U * LS) }
  if (o.names) {
    const cs = DB.con.filter(k => CON[k[0]]).map(k => [k, pt(k[2], k[3])]).filter(a => a[1] && a[1][2] > 4), big = 'Ori Sco UMa Leo Cyg Cas Sgr Tau Gem Vir CMa Cen Cru Peg And Boo Aql Lyr Per Aur'.split(' ');
    const sel = cs.find(a => a[0][0] === o.sel); if (sel) label(CON[o.sel][0], sel[1][0], sel[1][1], 14, '#ffb1ba', 600);
    cs.sort((a, b) => (big.includes(b[0][0]) - big.includes(a[0][0]))); for (const [k, p] of cs) if (k[0] !== o.sel) label(CON[k[0]][0], p[0], p[1], 10.5, 'rgba(178,204,240,.92)', 500);
  }
  c.restore();
  c.strokeStyle = 'rgba(190,214,245,.55)'; c.lineWidth = 1.4 * U; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  F(LS > 1 ? 12 : 14, 600); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#cfe0f7'; for (const [s, x, y] of [['เหนือ', 0, -1], ['ใต้', 0, 1], ['ตะวันออก', -1, 0], ['ตะวันตก', 1, 0]]) { c.save(); c.translate(cx + x * R * (LS > 1 ? 1.06 : 1.045), cy + y * R * (LS > 1 ? 1.06 : 1.045)); if (x) c.rotate(x * Math.PI / 2); c.fillText(s, 0, 0); c.restore() }
  if (o.title) { const tx = wide ? w * .04 : w / 2, ty = wide ? h * .86 : h - foot * .72; c.textAlign = wide ? 'left' : 'center'; c.fillStyle = '#f6eee4'; let s = m * (wide ? .042 : .05); const mw = wide ? cx - R * .80 - tx : w * .9; const ft = z => c.font = `600 ${z}px "Noto Serif Thai", serif`; ft(s); s *= Math.min(1, mw / c.measureText(o.title).width); ft(s); c.fillText(o.title, tx, ty); let z = m * (wide ? .02 : .026); c.font = `500 ${z}px Anuphan, sans-serif`; z *= Math.min(1, mw / c.measureText(o.sub).width); c.font = `500 ${z}px Anuphan, sans-serif`; c.fillStyle = '#a9c6f0'; c.fillText(o.sub, tx, ty + s * .75 + z) }
  return { pt, cx, cy, R };
}
