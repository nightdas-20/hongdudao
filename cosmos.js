// Travel through the universe: one continuous zoom from a planet's surface to the edge of the observable universe.
// World frame: equatorial J2000, light years, Sun at the origin. Doubles on the CPU, distances divided by the view width before they reach the GPU.
const AU = 1.58125e-5, KM = 1.057e-13, V3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a), nrm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] } };
const dirOf = (ra, dec) => [cosd(dec) * cosd(ra), cosd(dec) * sind(ra), sind(dec)], OBL = 23.4393, ecl = (x, y, z) => [x, y * cosd(OBL) - z * sind(OBL), y * sind(OBL) + z * cosd(OBL)];
const FARP = { uranus: d => [74.0005 + 1.3978e-5 * d, .7733, 96.6612 + 3.0565e-5 * d, 19.18171, .047318, 142.5905 + .011725806 * d], neptune: d => [131.7806 + 3.0173e-5 * d, 1.77, 272.8461, 30.05826, .008606, 260.2471 + .005995147 * d], pluto: d => [110.30347, 17.14175, 113.76329, 39.48168677, .24880766, 14.86 + .0039757 * (d - 1.5)] };
const elems = (k, d) => { if (FARP[k]) return FARP[k](d); const o = PL[k]; return [o[0] + o[1] * d, o[2] + o[3] * d, o[4] + o[5] * d, o[6], o[8] + o[9] * d, o[10] + o[11] * d] };
function onOrbit([N, i, w, a, e], E) { const x = a * (cosd(E) - e), y = a * Math.sqrt(1 - e * e) * sind(E), v = Math.atan2(y, x) / RD + w, r = Math.hypot(x, y); return ecl(r * (cosd(N) * cosd(v) - sind(N) * sind(v) * cosd(i)), r * (sind(N) * cosd(v) + cosd(N) * sind(v) * cosd(i)), r * sind(v) * sind(i)) }
const earthEl = d => [0, 0, 282.9404 + 4.70935e-5 * d, 1, .016709, 356.0470 + .9856002585 * d + 180 * 0];
function bodyPos(k, t) {
  const d = dayNo(t); if (k === 'sun') return [0, 0, 0]; if (k === 'earth') { const s = sun(t); return V3.mul(ecl(-s.r * cosd(s.lon), -s.r * sind(s.lon), 0), AU) }
  if (k === 'moon') { const m = moon(t), r = 385000 * (1 - .0549 * cosd(115.3654 + 13.0649929509 * d)) * KM; return V3.add(bodyPos('earth', t), V3.mul(ecl(cosd(m.lon) * cosd(m.lat), sind(m.lon) * cosd(m.lat), sind(m.lat)), r)) }
  const e = elems(k, d); return V3.mul(onOrbit(e, kepler(e[5], e[4])), AU);
}
function orbitPts(k, t, n = 256) { const d = dayNo(t), o = []; if (k === 'moon') { const e = bodyPos('earth', t); for (let i = 0; i <= 96; i++) o.push(V3.sub(bodyPos('moon', new Date(t.getTime() + (i / 96 - .5) * 27.32 * 864e5)), bodyPos('earth', new Date(t.getTime() + (i / 96 - .5) * 27.32 * 864e5)))); return o.map(p => V3.add(p, e)) } const e = k === 'earth' ? earthEl(d) : elems(k, d); for (let i = 0; i <= n; i++) { const p = V3.mul(onOrbit(e, i * 360 / n), AU); o.push(k === 'earth' ? V3.mul(p, -1) : p) } return o }

// ---- things you can visit. r = radius km, pole = [ra, dec], spin = [W0, deg per day]
const BODY = {
  sun: { n: 'ดวงอาทิตย์', r: 696000, pole: [286.1, 63.9], spin: [84.2, 14.18], col: '#ffe9c4', f: 'ดาวฤกษ์ธรรมดาดวงหนึ่ง แต่มีมวล 99.8% ของทั้งระบบ ผิวร้อนราว 5,500 °C แสงใช้เวลา 8.3 นาทีมาถึงโลก' },
  mercury: { n: 'ดาวพุธ', r: 2440, pole: [281, 61.4], spin: [329.5, 6.1385], col: '#c9beb2', f: 'เล็กที่สุดและวิ่งเร็วที่สุด หนึ่งปียาว 88 วันโลก กลางวันร้อนกว่า 400 °C กลางคืนเย็นถึง −180 °C' },
  venus: { n: 'ดาวศุกร์', r: 6052, pole: [272.8, 67.2], spin: [160.2, -1.4814], col: '#f6dfae', f: 'ร้อนที่สุดในระบบ ราว 465 °C เพราะเมฆหนาเก็บความร้อน และหมุนกลับทางกับดาวอื่น คนไทยเรียกดาวประกายพรึกกับดาวประจำเมือง' },
  earth: { n: 'โลก', r: 6371, pole: [0, 90], spin: [190.147, 360.9856235], col: '#8fc1ff', f: 'บ้านของเรา ดาวดวงเดียวที่รู้แน่ว่ามีสิ่งมีชีวิต กำลังวิ่งรอบดวงอาทิตย์ด้วยความเร็วราว 30 กิโลเมตรต่อวินาที' },
  moon: { n: 'ดวงจันทร์', r: 1737, pole: [270, 66.5], spin: [38.32, 13.17636], col: '#d8d5cf', f: 'ห่างจากโลกเฉลี่ย 384,400 กิโลเมตร วางดาวเคราะห์อีกเจ็ดดวงเรียงกันลงในช่องว่างนั้นได้พอดี' },
  mars: { n: 'ดาวอังคาร', r: 3390, pole: [317.7, 52.9], spin: [176.6, 350.89198], col: '#ff9a72', f: 'สีแดงมาจากสนิมเหล็ก มีภูเขาไฟโอลิมปัสสูงราว 22 กิโลเมตร สูงที่สุดในบรรดาดาวเคราะห์' },
  jupiter: { n: 'ดาวพฤหัสบดี', r: 69911, pole: [268.1, 64.5], spin: [284.95, 870.536], col: '#f0d3ad', f: 'ใหญ่ที่สุด หนักกว่าดาวเคราะห์ดวงอื่นรวมกันสองเท่าครึ่ง จุดแดงใหญ่เป็นพายุที่กว้างกว่าโลก' },
  saturn: { n: 'ดาวเสาร์', r: 58232, pole: [40.6, 83.5], spin: [38.9, 810.79], col: '#f3dfae', f: 'วงแหวนเป็นก้อนน้ำแข็งนับไม่ถ้วน กว้างกว่า 270,000 กิโลเมตร แต่ส่วนใหญ่หนาเพียงหลักสิบเมตร' },
  uranus: { n: 'ดาวยูเรนัส', r: 25362, pole: [257.3, -15.2], spin: [203.8, -501.16], col: '#b5e6ec', f: 'เอียงตัว 98 องศาเหมือนกลิ้งไปตามวงโคจร แต่ละขั้วจึงมีกลางวันยาวราว 42 ปี' },
  neptune: { n: 'ดาวเนปจูน', r: 24622, pole: [299.4, 43], spin: [253.2, 536.31], col: '#8db4ff', f: 'ถูกพบด้วยการคำนวณก่อนจะเห็นผ่านกล้องใน ค.ศ. 1846 ลมแรงที่สุดในระบบ เกิน 2,000 กิโลเมตรต่อชั่วโมง' },
  pluto: { n: 'ดาวพลูโต', r: 1188, pole: [133, -6.2], spin: [302.7, -56.3625], col: '#e2c9ae', f: 'ดาวเคราะห์แคระ ยานนิวฮอไรซันส์ถ่ายภาพใกล้ใน ค.ศ. 2015 เห็นที่ราบน้ำแข็งไนโตรเจนรูปหัวใจ' }
};
const CRAFT = { v1: ['ยานวอยเอเจอร์ 1', 258.9, 12.2, 172.7, 3.57, 'ยานที่ไปไกลที่สุดของมนุษย์ เมื่อ 18 พฤศจิกายน 2569 อยู่ห่างโลกครบหนึ่งวันแสงเป็นลำแรก'], v2: ['ยานวอยเอเจอร์ 2', 302.5, -59.6, 144.5, 3.2, 'ยานลำเดียวที่เคยผ่านทั้งดาวยูเรนัสและเนปจูน ตอนนี้อยู่นอกฟองลมสุริยะแล้ว'], nh: ['ยานนิวฮอไรซันส์', 290.5, -20.4, 66.2, 2.9, 'ผ่านดาวพลูโตใน ค.ศ. 2015 แล้วมุ่งหน้าต่อไปในแถบไคเปอร์'] };
const STAR_TH = { 'Proxima Centauri': ['พร็อกซิมาเซนทอรี', 'ดาวฤกษ์ที่ใกล้ดวงอาทิตย์ที่สุด เป็นดาวแคระแดง มีดาวเคราะห์อย่างน้อยหนึ่งดวงในระยะที่น้ำอาจเป็นของเหลว'], 'Rigil Kentaurus': ['อัลฟาเซนทอรี', 'ระบบดาวสามดวง ดวงหลักคล้ายดวงอาทิตย์มาก'], "Barnard's Star": ['ดาวของบาร์นาร์ด', 'เคลื่อนที่บนฟ้าเร็วกว่าดาวดวงอื่นทั้งหมด'], 'Wolf 359': ['วูล์ฟ 359', 'ดาวแคระแดงที่มืดมากจนต้องใช้กล้องจึงเห็น'], 'Sirius': ['ซิริอุส (ดาวโจร)', 'สว่างที่สุดบนฟ้ากลางคืน มีดาวแคระขาวขนาดเท่าโลกเป็นคู่'], 'Ran': ['เอปซิลอนเอริดานี', 'ดาวอายุน้อยที่ยังมีจานฝุ่นล้อมรอบ'], 'Procyon': ['โปรซิออน', 'มุมหนึ่งของสามเหลี่ยมฤดูหนาว มีดาวแคระขาวเป็นคู่'], 'Altair': ['อัลแทร์', 'หนุ่มเลี้ยงวัวในตำนาน หมุนรอบตัวเองครบใน 9 ชั่วโมงจนตัวป่อง'], 'Vega': ['เวกา', 'สาวทอผ้าในตำนาน อีกราว 12,000 ปีจะเป็นดาวเหนือ'], 'Fomalhaut': ['โฟมัลฮอต', 'ดาวสว่างที่อยู่โดดเดี่ยวปลายปี มีวงฝุ่นล้อมรอบ'], 'Pollux': ['พอลลักซ์', 'ดาวยักษ์สีส้มที่มีดาวเคราะห์โคจรรอบ'], 'Arcturus': ['อาร์คตุรุส', 'ดาวยักษ์สีส้ม สว่างที่สุดในฟ้าซีกเหนือ'], 'Capella': ['คาเพลลา', 'เห็นเป็นดวงเดียว แต่ที่จริงคือดาวสี่ดวง'], 'Castor': ['คาสเตอร์', 'ดาวหกดวงโคจรกันเป็นระบบเดียว'], 'Aldebaran': ['อัลดิบารัน', 'ตาแดงของวัว กว้างกว่าดวงอาทิตย์ราว 45 เท่า'], 'Regulus': ['เรกูลัส', 'หัวใจสิงโต หมุนเร็วจนเกือบแตก'], 'Dubhe': ['ดูเบ', 'ดาวจระเข้ดวงที่ใช้ชี้ไปหาดาวเหนือ'], 'Achernar': ['อะเคอร์นาร์', 'ปลายแม่น้ำ แบนที่สุดดวงหนึ่งที่รู้จัก'], 'Spica': ['สไปกา (ดาวรวงข้าว)', 'ดาวร้อนสองดวงโคจรชิดกันครบรอบใน 4 วัน'], 'Canopus': ['คาโนปัส', 'สว่างเป็นอันดับสองของฟ้า ยานอวกาศใช้เล็งทิศ'], 'Polaris': ['ดาวเหนือ', 'อยู่เกือบตรงขั้วฟ้าเหนือ จึงแทบไม่ขยับทั้งคืน'], 'Betelgeuse': ['บีเทลจุส', 'ดาวยักษ์แดงบนไหล่นายพราน วันหนึ่งจะระเบิดเป็นซูเปอร์โนวา'], 'Antares': ['แอนทาเรส (ดาวปาริชาต)', 'หัวใจแมงป่อง ถ้าอยู่แทนดวงอาทิตย์จะกลืนถึงดาวอังคาร'], 'Rigel': ['ไรเจล', 'เท้านายพราน สว่างกว่าดวงอาทิตย์ราวแสนเท่า'], 'Deneb': ['เดเนบ', 'ไกลมากแต่ยังสว่าง เพราะส่องแสงแรงกว่าดวงอาทิตย์หลายหมื่นเท่า'], 'Alnilam': ['อัลนิลัม', 'ดวงกลางของเข็มขัดนายพราน'], 'Acrux': ['อะครักซ์', 'ปลายล่างของกางเขนใต้'], 'Mizar': ['ไมซาร์', 'กลางหางดาวจระเข้ มีดาวแอลคอร์อยู่ข้างกันให้ทดสอบสายตา'] };
const DEEP = [['pleiades', 'กระจุกดาวลูกไก่', 56.75, 24.12, 444, 'ดาวเกิดใหม่กว่าพันดวง อายุราวร้อยล้านปี ตาเปล่าเห็นหกถึงเจ็ดดวง', '#b9d2ff'], ['orion', 'เนบิวลานายพราน', 83.82, -5.39, 1344, 'แหล่งเกิดดาวขนาดใหญ่ที่ใกล้โลกที่สุด เห็นเป็นฝ้าใต้เข็มขัดนายพราน', '#ff9fb2'], ['lagoon', 'เนบิวลาทะเลสาบ', 270.9, -24.38, 4100, 'เมฆไฮโดรเจนกว้างกว่าร้อยปีแสงในกลุ่มดาวคนยิงธนู', '#ff9fb2'], ['eagle', 'เนบิวลานกอินทรี', 274.7, -13.8, 5700, 'ที่ตั้งของเสาแห่งการก่อกำเนิด', '#ff9fb2'], ['crab', 'เนบิวลาปู', 83.63, 22.01, 6500, 'ซากดาวที่ระเบิดใน ค.ศ. 1054 ใจกลางมีพัลซาร์หมุน 30 รอบต่อวินาที', '#ffd2a8'], ['sgra', 'หลุมดำใจกลางทางช้างเผือก', 266.42, -29.01, 26700, 'ซาจิทาเรียส เอสตาร์ หนักราว 4 ล้านเท่าของดวงอาทิตย์ มีภาพถ่ายแล้วใน ค.ศ. 2022', '#ffe0b0'], ['omega', 'กระจุกโอเมกาเซนทอรี', 201.7, -47.48, 17000, 'ดาวราวสิบล้านดวงอัดกันเป็นทรงกลม อาจเป็นใจกลางของกาแล็กซีที่ถูกกลืน', '#ffe6c0']];
const GALX = [['lmc', 'เมฆแมเจลแลนใหญ่', 80.9, -69.75, 163e3, 32e3, 'กาแล็กซีบริวารของทางช้างเผือก เห็นด้วยตาเปล่าจากซีกโลกใต้', '#cfd8ff'], ['smc', 'เมฆแมเจลแลนเล็ก', 13.2, -72.8, 203e3, 19e3, 'กาแล็กซีเล็กที่ถูกแรงดึงดูดของทางช้างเผือกยืดออก', '#cfd8ff'], ['m32', 'M32', 10.67, 40.87, 2.49e6, 6500, 'กาแล็กซีเล็กข้างแอนดรอมิดา', '#ffe6c8'], ['n6822', 'กาแล็กซีของบาร์นาร์ด', 296.2, -14.8, 1.63e6, 7000, 'กาแล็กซีแคระรูปร่างไม่แน่นอนในกลุ่มท้องถิ่น', '#cfd8ff'], ['m81', 'M81', 148.9, 69.07, 11.8e6, 90e3, 'กาแล็กซีกังหันใหญ่ในกลุ่มดาวหมีใหญ่', '#ffe9d2'], ['m82', 'M82 กาแล็กซีซิการ์', 148.97, 69.68, 11.9e6, 40e3, 'สร้างดาวเร็วกว่าทางช้างเผือกราวสิบเท่า', '#ffb9a8'], ['m101', 'M101 กาแล็กซีกังหันลม', 210.8, 54.35, 21e6, 170e3, 'กว้างกว่าทางช้างเผือก หันหน้าตรงมาทางเรา', '#cfe0ff'], ['m51', 'M51 กาแล็กซีน้ำวน', 202.47, 47.2, 28e6, 76e3, 'กาแล็กซีแรกที่มนุษย์เห็นแขนกังหัน ใน ค.ศ. 1845', '#d8dcff'], ['m104', 'M104 กาแล็กซีหมวกปีก', 190, -11.62, 31e6, 95e3, 'แถบฝุ่นล้อมใจกลางสว่างเหมือนหมวกซอมเบรโร', '#ffe9d2'], ['m87', 'M87', 187.7, 12.39, 53.5e6, 130e3, 'กาแล็กซียักษ์ใจกลางกระจุกหญิงสาว หลุมดำของมันคือภาพหลุมดำภาพแรกใน ค.ศ. 2019', '#ffe2b8'], ['n1365', 'NGC 1365', 53.4, -36.14, 56e6, 200e3, 'กาแล็กซีมีคานขนาดใหญ่ในกระจุกเตาหลอม', '#d8dcff']];
function buildObjects(st) {
  const O = []; const put = o => (O.push(o), o);
  for (const k in BODY) { const b = BODY[k]; put({ id: k, kind: 'body', name: b.n, text: b.f, col: b.col, rad: b.r * KM, pos: t => bodyPos(k, t), D: b.r * KM * (k === 'saturn' ? 7 : 4.2), lab: k === 'moon' ? [0, 4e-7] : k === 'sun' ? [0, 9e4] : [0, k === 'pluto' ? .012 : .008], pri: { sun: 9, earth: 8, jupiter: 7, saturn: 7, mars: 6 }[k] || 5 }) }
  for (const k in CRAFT) { const c = CRAFT[k]; put({ id: k, kind: 'craft', name: c[0], text: c[5], col: '#ff7a8a', pos: t => V3.mul(dirOf(c[1], c[2]), Math.max(1, c[3] + c[4] * (jd(t) - 2461363) / 365.25) * AU), D: 4e-3, lab: [1e-3, .05], pri: 4 }) }
  for (const k in STAR_TH) { const s = st.names[k]; if (!s) continue; const i = s[0] * 5, p = [st.s[i] / 10, st.s[i + 1] / 10, st.s[i + 2] / 10], ci = st.s[i + 4] / 10, T = Math.round(4600 * (1 / (.92 * ci + 1.7) + 1 / (.92 * ci + .62)) / 100) * 100, near = s[1]; put({ id: k, kind: 'star', name: STAR_TH[k][0], text: STAR_TH[k][1], col: tempCol(ci), T, ly: near, pos: () => p, D: Math.max(.25, near * .02), lab: [near < 20 ? .15 : near * .06, near < 13 ? 45 : near < 60 ? 400 : 2600], pri: near < 13 ? 6 : 5 - Math.min(3, s[4]) }) }
  for (const [id, name, ra, de, ly, text, col] of DEEP) { const p = V3.mul(dirOf(ra, de), ly); put({ id, kind: 'deep', name, text, col, ly, pos: () => p, D: id === 'sgra' ? 5e3 : ly * .25, lab: [ly * .25, id === 'sgra' ? 9e4 : ly * 18], pri: id === 'sgra' ? 7 : 5 }) }
  const c = V3.mul(dirOf(266.42, -29.01), 26700); put({ id: 'mw', kind: 'gal', name: 'ทางช้างเผือก', text: 'กาแล็กซีของเรา กว้างราวแสนปีแสง มีดาวอย่างน้อยแสนล้านดวง ดวงอาทิตย์อยู่ห่างใจกลางราว 26,700 ปีแสง และใช้เวลาราว 230 ล้านปีวนครบหนึ่งรอบ ภาพนี้เป็นแบบจำลอง เพราะยังไม่มีใครถ่ายจากข้างนอกได้', col: '#f6eee4', pos: () => c, D: 1.35e5, lab: [6e4, 4e7], pri: 9 });
  for (const g of GAL) { const p = V3.mul(dirOf(g.at[0], g.at[1]), g.ly); put({ id: g.k, kind: 'gal', name: g.th, text: g.fact, col: '#dfe4ff', ly: g.ly, gal: g, size: 2 * g.ly * Math.tan(g.at[2] / 2 * RD), pos: () => p, D: 2 * g.ly * Math.tan(g.at[2] / 2 * RD) * .95, lab: [2e5, g.ly * 9], pri: g.k === 'm31' ? 8 : g.k === 'm33' ? 6 : 4 }) }
  for (const [id, name, ra, de, ly, size, text, col] of GALX) { const p = V3.mul(dirOf(ra, de), ly); put({ id, kind: 'gal', name, text, col, ly, size: size * 1.4, soft: 1, pos: () => p, D: size * 4, lab: [ly < 3e5 ? 6e4 : 6e5, ly * 9], pri: ly < 3e5 ? 6 : 3 }) }
  put({ id: 'virgo', kind: 'gal', name: 'กระจุกกาแล็กซีหญิงสาว', text: 'กาแล็กซีกว่าพันแห่งอยู่รวมกัน แรงดึงดูดของมันดึงกลุ่มของเราเข้าหาด้วย', col: '#ffe2b8', ly: 54e6, pos: () => V3.mul(dirOf(187.7, 12.4), 54e6), D: 6e7, lab: [1.6e8, 1.6e9], pri: 5 });
  put({ id: 'web', kind: 'web', name: 'ใยเอกภพ', text: 'กาแล็กซีไม่ได้กระจายสม่ำเสมอ แต่เรียงเป็นเส้นใยล้อมช่องว่างมหึมา จุดในภาพนี้เป็นแบบจำลองจากสมการแรงโน้มถ่วง ไม่ใช่ตำแหน่งกาแล็กซีจริง', col: '#f6eee4', pos: () => [0, 0, 0], D: 3.4e9, lab: [9e8, 1e10], pri: 9, top: 1 });
  put({ id: 'edge', kind: 'web', name: 'ขอบจักรวาลที่มองเห็นได้', text: 'แสงแรกของจักรวาลเดินทางมาแล้ว 13,800 ล้านปี แต่อวกาศขยายตัวไประหว่างทาง ขอบนี้จึงอยู่ห่างราว 46,000 ล้านปีแสงแล้วในวันนี้ ยิ่งไกลแสงยิ่งยืดเป็นสีแดง', col: '#ffb1a0', pos: () => [0, 0, 0], D: 1.12e11, lab: [3e10, 1e13], pri: 9, top: 1 });
  return O;
}
function tempRGB(b) { const P = [[-.35, [.61, .72, 1]], [0, [.79, .86, 1]], [.3, [.96, .97, 1]], [.6, [1, .95, .87]], [1, [1, .84, .66]], [1.5, [1, .7, .45]], [2.2, [1, .52, .3]]]; if (b <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (b < P[i][0]) { const k = (b - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i][1].map((v, j) => P[i - 1][1][j] + (v - P[i - 1][1][j]) * k) } return P[6][1] }
const tempCol = b => `rgb(${tempRGB(b).map(v => Math.round(v * 255))})`;

// ---- shaders
const C_CAM = `uniform vec3 R,U,F,off; uniform float sc,foc,D,unit; uniform vec2 res;
vec3 cam(vec3 p){ vec3 q=p*sc+off; return vec3(dot(R,q),dot(U,q),dot(F,q)+1.); }
vec4 proj(vec3 c){ float mn=min(res.x,res.y); return vec4(c.xy*foc*2.*mn/res,0.,c.z); }`;
const C_STAR = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; ${C_CAM}
uniform float lim,amp; out vec3 col;
void main(){ vec3 q=cam(p); gl_Position=proj(q); gl_PointSize=1.; if(q.z<=length(q)*.02){ gl_Position=vec4(2.,2.,0.,1.); return; }
  float d=length(q)*D, m=c.w+5.*log(max(d,1e-9)/32.6156)/2.302585, b=pow(10.,.24*(lim-m));
  float s=1.55+1.15*log2(1.+max(b-1.,0.)); gl_PointSize=min(s*unit*1.9,40.*unit); col=c.rgb*min(b,1.)*amp*1.5; }`;
const C_DOT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; ${C_CAM}
uniform float amp,big; out vec3 col;
void main(){ vec3 q=cam(p); gl_Position=proj(q); gl_PointSize=1.; if(q.z<=.004){ gl_Position=vec4(2.,2.,0.,1.); return; }
  float mn=min(res.x,res.y), px=c.w*sc/q.z*foc*mn, s=clamp(px,1.6*unit,big*unit); gl_PointSize=s; col=c.rgb*amp*min(px*px/(s*s),1.); }`;
const C_FAR = `#version 300 es
layout(location=0) in vec3 p; ${C_CAM}
uniform float amp,zscale,hole; out vec3 col;
vec3 red(float t){ vec3 a=vec3(.62,.76,1.),b=vec3(1.,.93,.74),c=vec3(1.,.55,.3),d=vec3(.62,.8,1.),e=vec3(.95,.3,.26); return t<.18?mix(a,b,t/.18):t<.42?mix(b,c,(t-.18)/.24):t<.5?mix(c,d,(t-.42)/.08):mix(d,e,(t-.5)/.5); }
void main(){ vec3 q=cam(p); gl_Position=proj(q); gl_PointSize=1.; float r=length(p); if(q.z<=.01||r<hole){ gl_Position=vec4(2.,2.,0.,1.); return; }
  float h=fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); float s=(1.+1.5*h*h)*unit*clamp(1.15/q.z,.75,3.); gl_PointSize=max(s*1.7,1.5); col=red(clamp(r*zscale,0.,1.))*amp*(.35+.9*h)*clamp(1.2/q.z,.3,1.6)*smoothstep(1.,.93,r); }`;
const C_PF = `#version 300 es
precision highp float; in vec3 col; out vec4 o; void main(){ vec2 d=gl_PointCoord*2.-1.; float l=dot(d,d); if(l>1.) discard; o=vec4(col*(exp(-l*4.)-.018),0.); }`;
const C_LV = `#version 300 es
layout(location=0) in vec3 p; uniform vec2 res; uniform float foc; out float a; layout(location=1) in float w;
void main(){ float mn=min(res.x,res.y); gl_Position=vec4(p.xy*foc*2.*mn/res,0.,p.z); a=w; }`;
const C_LF = `#version 300 es
precision highp float; in float a; uniform vec3 tint; out vec4 o; void main(){ o=vec4(tint*a,0.); }`;
// quad around a centre given in camera space: planets, the Sun, galaxy photos, soft glows
const C_QV = `#version 300 es
layout(location=0) in vec2 p; uniform vec3 at; uniform float rad,foc; uniform vec2 res; out vec2 v;
void main(){ v=p; float mn=min(res.x,res.y); gl_Position=vec4((at.xy+p*rad)*foc*2.*mn/res,0.,at.z); }`;
const C_QF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform int kind; uniform sampler2D tex,ring; uniform mat3 B; uniform vec3 L,tint; uniform float amp,ext,time,sun0;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=i.xy+i.z*vec2(37.,17.), b=a+vec2(37.,17.); return mix(mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y),mix(mix(h(b),h(b+vec2(1,0)),f.x),mix(h(b+vec2(0,1)),h(b+1.),f.x),f.y),f.z); }
vec3 surf(vec3 b){ vec2 uv=vec2(atan(b.y,b.x)/6.2831853+.5,.5-asin(clamp(b.z,-1.,1.))/3.14159265); vec2 dx=dFdx(uv),dy=dFdy(uv); if(abs(dx.x)>.5)dx.x-=sign(dx.x); if(abs(dy.x)>.5)dy.x-=sign(dy.x); return textureGrad(tex,uv,dx,dy).rgb; }
void main(){
  if(kind==0){ vec3 c=texture(tex,vec2(v.x*.5+.5,.5-v.y*.5)).rgb; o=vec4(c*c*amp,0.); return; }
  if(kind==1){ float l=dot(v,v); if(l>1.) discard; float g=1.-l; o=vec4(tint*(pow(g,3.)*.35+exp(-l*22.)*.9)*amp,0.); return; }
  vec2 q=v*ext; float r2=dot(q,q), aa=fwidth(length(q));
  if(kind==3){ float l=length(q); vec3 c=vec3(0.); float a=0.; if(r2<1.){ vec3 N=vec3(q,-sqrt(1.-r2)); vec3 b=N*B; vec3 s=surf(b); vec3 g=b*7.+40.; g+=.9*n3(g*1.3+3.); float gr=.34*n3(g)+.30*n3(g*3.1)+.22*n3(g*8.)+.14*n3(g*19.); float mu=-N.z; c=mix(vec3(1.,.42,.12),vec3(1.,.8,.46),pow(mu,.8))*(.25+1.4*gr)*mix(.35,1.,s.r)*1.25; a=1.; } float hg=1.-smoothstep(1.-aa,1.+aa,l); float k=max(0.,l-1.); c=c*hg+vec3(1.,.66,.34)*(1.-hg)*(.9*exp(-k*7.)+.22*exp(-k*1.7))*smoothstep(ext,ext*.35,l); o=vec4(c*amp,a*hg); return; }
  vec3 c=vec3(0.); float a=0.;
  if(r2<1.){ float z=-sqrt(1.-r2); vec3 N=vec3(q,z),b=N*B; vec3 s=surf(b); s*=s; float d=dot(N,L), li=smoothstep(-.06,.22,d)*max(d,0.)+.006; 
    if(kind==5){ vec3 pn=B[2]; float t=dot(L,pn); if(abs(t)>.001){ float k=-dot(N,pn)/t; vec3 hp=N+L*k; float rr=length(hp); if(k>0.&&rr>1.24&&rr<2.27) li*=1.-.8*texture(ring,vec2((rr-1.24)/1.03,.5)).a; } }
    c=s*li*1.9*tint; if(kind==4){ float f=pow(1.+z,2.5); c+=vec3(.3,.55,1.)*f*max(d+.15,0.)*.7; } a=1.-smoothstep(1.-aa*1.5,1.,sqrt(r2)); c*=a; }
  else if(kind==4){ float k=(sqrt(r2)-1.)*22.; c=vec3(.25,.5,1.)*exp(-k)*max(dot(normalize(q),L.xy)+.35,0.)*.55; }
  if(kind==5){ vec3 pn=B[2]; if(abs(pn.z)>.004){ float z=-(q.x*pn.x+q.y*pn.y)/pn.z; vec3 h3=vec3(q,z); float rr=length(h3); if(rr>1.24&&rr<2.27&&(r2>=1.||z<-sqrt(1.-r2))){ vec4 t=texture(ring,vec2((rr-1.24)/1.03,.5)); float al=dot(h3,L), sh=(al<0.&&length(h3-L*al)<1.)?.06:1.; float lit=sign(dot(L,pn))==sign(-pn.z)?1.:.35; vec3 rc=t.rgb*t.rgb*2.3*sh*lit; c=mix(c,rc,t.a*.96); a=max(a,t.a*.96); } } }
  o=vec4(c*amp,a);
}`;
const C_TF = `#version 300 es
precision highp float; uniform sampler2D tex; uniform vec2 res; uniform float ex; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
void main(){ vec3 c=texture(tex,gl_FragCoord.xy/res).rgb*ex; c=1.-exp(-c); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1); o=vec4(max(c,0.)+(h(gl_FragCoord.xy)-.5)/255.,1.); }`;

const GX = dirOf(266.405, -28.936), GZ = dirOf(192.859, 27.128), GY = V3.cross(GZ, GX);
function milkyWay() { // barred spiral, kly, Sun-centred, equatorial axes
  const r = rng(77), P = [], C = [], g = () => (r() + r() + r() + r() - 2), put = (x, y, z, c, k, s) => { const q = [0, 1, 2].map(i => (x + 26.7) * GX[i] + y * GY[i] + z * GZ[i]); P.push(...q); C.push(c[0] * k, c[1] * k, c[2] * k, s) }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), W = [1, .80, .55], B = [.60, .72, 1], K = [1, .36, .46], bar = -28 * RD;
  for (let i = 0; i < 26000; i++) { const R = 2 + -Math.log(1 - r() * .985) * 10.5, a = r() * 6.2832; if (R > 58) continue; put(Math.cos(a) * R, Math.sin(a) * R, g() * .55, mix(W, [1, .92, .84], r()), .75 + r() * .6, .12 + r() * .13) }
  for (let i = 0; i < 13000; i++) { const u = g() * 11, v = g() * 3.4, w = g() * 2.6 * Math.exp(-Math.abs(u) / 14); put(Math.cos(bar) * u - Math.sin(bar) * v, Math.sin(bar) * u + Math.cos(bar) * v, w, W, .5 + r() * .5, .12 + r() * .12) }
  const arm = (n, a0, wd, s0, f) => { for (let i = 0; i < n; i++) { const R = 11 + Math.pow(r(), .85) * 41, th = a0 - Math.log(R / 11) / Math.tan(12.8 * RD), j = g() * wd * (.6 + R / 45), a = th + j / R * 1.6, q = R + g() * wd * .8; f(Math.cos(a) * q, Math.sin(a) * q, R) } };
  for (let k = 0; k < 4; k++) { const a0 = bar + (k % 2 ? Math.PI * .5 : 0) + (k > 1 ? Math.PI : 0) + .25, m = k % 2 ? .75 : 1; arm(9000 * m, a0, 3.1, 0, (x, y, R) => put(x, y, g() * .35, mix(B, [1, 1, 1], r() * .6), (.55 + Math.pow(r(), 5) * 2.4) * (1.15 - R / 75), .10 + r() * .13)); arm(330 * m, a0 + .04, 1.3, 0, (x, y) => put(x, y, 0, K, .42, .5 + r() * .5)); arm(1000 * m, a0, 3.6, 0, (x, y, R) => put(x, y, 0, mix(B, W, .3), .05 * (1.2 - R / 60), 4 + r() * 4)) }
  for (let i = 0; i < 420; i++) { const R = r() * 30, a = r() * 6.28; put(Math.cos(a) * R, Math.sin(a) * R, 0, W, .075 * Math.exp(-R / 16), 6 + r() * 6) }
  for (let i = 0; i < 90; i++) put(g() * 5, g() * 3, g() * 1.6, W, .085, 3.5 + r() * 4.5);
  return [new Float32Array(P), new Float32Array(C)];
}
const b64i16 = s => { const b = atob(s), n = b.length >> 1, o = new Float32Array(n); for (let i = 0; i < n; i++) { const v = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8; o[i] = (v > 32767 ? v - 65536 : v) / 32000 } return o };
let MWDATA = null;

class Cosmos {
  constructor(cv, DATA) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2'); this.hdr = !!gl.getExtension('EXT_color_buffer_float'); this.T = {}; this.DATA = DATA;
    const pr = (v, f) => Engine.prototype.prog.call({ gl }, v, f); this.ps = pr(C_STAR, C_PF); this.pd = pr(C_DOT, C_PF); this.pf = pr(C_FAR, C_PF); this.pl = pr(C_LV, C_LF); this.pq = pr(C_QV, C_QF); this.pt = pr(VS, C_TF);
    const vao = (...a) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); a.forEach(([d, n], i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0) }); return { v, n: a[0][0].length / a[0][1] } };
    const s = DATA.st.s, N = s.length / 5, P = new Float32Array(N * 3 + 3), C = new Float32Array(N * 4 + 4); for (let i = 0; i < N; i++) { P[i * 3] = s[i * 5] / 10; P[i * 3 + 1] = s[i * 5 + 1] / 10; P[i * 3 + 2] = s[i * 5 + 2] / 10; const c = tempRGB(s[i * 5 + 4] / 10); C.set([c[0], c[1], c[2], s[i * 5 + 3] / 10], i * 4) } C.set([1, .95, .87, 4.85], N * 4); this.stars = vao([P, 3], [C, 4]);
    MWDATA = MWDATA || milkyWay(); this.mw = vao([MWDATA[0], 3], [MWDATA[1], 4]); if (DATA.web) { this.near = vao([DATA.web.near, 3]); this.far = vao([DATA.web.far, 3]) }
    this.quad = vao([new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]); this.lv = gl.createVertexArray(); gl.bindVertexArray(this.lv); this.lb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.lb); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  }
  need(src) { if (this.T[src]) return this.T[src].t; const e = this.T[src] = { t: null }; e.p = this.DATA.load(src).then(i => { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); const ph = src.startsWith('img'); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, ph ? gl.CLAMP_TO_EDGE : gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); e.t = t; this.fresh = true }).catch(() => { }); return null }
  settle() { return Promise.all(Object.values(this.T).map(e => e.p)) }
  // v: {T: target position (ly), D: view width (ly), yaw, pitch, t: Date, lines, orbits, bright}
  view(v) {
    const k = Math.max(0, Math.min(1, (Math.log10(v.D) - 1.6) / 1.9)), s = k * k * (3 - 2 * k), up = V3.nrm(V3.add(V3.mul(ecl(0, 0, 1), 1 - s), V3.mul(GZ, s))), x = V3.nrm(V3.sub([1, 0, 0], V3.mul(up, up[0]))), y = V3.cross(up, x), c = Math.cos(v.pitch), F = V3.nrm(V3.mul(V3.add(V3.add(V3.mul(x, c * Math.cos(v.yaw)), V3.mul(y, c * Math.sin(v.yaw))), V3.mul(up, Math.sin(v.pitch))), -1)), R = V3.nrm(V3.cross(F, up)), U = V3.cross(R, F); return { R, U, F };
  }
  cam(v, b, p) { const q = V3.mul(V3.sub(p, v.T), 1 / v.D); return [V3.dot(b.R, q), V3.dot(b.U, q), V3.dot(b.F, q) + 1] }
  draw(v, O) {
    const gl = this.gl, w = this.cv.width, h = this.cv.height, mn = Math.min(w, h), foc = 1, unit = Math.max(mn / 1080, .72), b = this.view(v), L = Math.log10(v.D), ss = (a, c, x) => { const t = Math.max(0, Math.min(1, (x - a) / (c - a))); return t * t * (3 - 2 * t) };
    Engine.prototype.target.call(this, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const f = (p, n, ...a) => gl['uniform' + a.length + 'f'](p.u(n), ...a), set = (p, unitLy, origin) => { gl.useProgram(p.id); f(p, 'R', ...b.R); f(p, 'U', ...b.U); f(p, 'F', ...b.F); f(p, 'off', ...V3.mul(V3.sub(origin, v.T), 1 / v.D)); f(p, 'sc', unitLy / v.D); f(p, 'foc', foc); f(p, 'D', v.D); f(p, 'unit', unit); f(p, 'res', w, h) }, O0 = [0, 0, 0], go = a => { gl.bindVertexArray(a.v); gl.drawArrays(gl.POINTS, 0, a.n) };
    const starA = 1 - ss(3.3, 4.5, L), mwA = .2 + .95 * ss(2.4, 4.5, L); 
    if (L < 9.4) { set(this.pd, 1e3, O0); f(this.pd, 'amp', mwA * (1 - .4 * ss(5.4, 7, L))); f(this.pd, 'big', L < 3.4 ? 9 + 20 * ss(2.6, 3.4, L) : 170); go(this.mw) }
    if (starA > 0) { set(this.ps, 1, O0); f(this.ps, 'lim', 6.1 + 2.6 * Math.log10(1 + v.D / 12)); f(this.ps, 'amp', starA); go(this.stars) }
    if (this.near) { const a = ss(7.6, 8.9, L) * (1 - ss(10, 10.6, L)); if (a > 0) { set(this.pf, 1.6e9, O0); f(this.pf, 'amp', a); f(this.pf, 'zscale', .4); f(this.pf, 'hole', .035); go(this.near) } const c = ss(10, 10.8, L); if (c > 0) { set(this.pf, 4.4e10, O0); f(this.pf, 'amp', c); f(this.pf, 'zscale', 1); f(this.pf, 'hole', .03); go(this.far); } }
    // quads
    const q = this.pq, quad = (at, rad) => { if (at[2] <= 1e-6) return; f(q, 'at', ...at); f(q, 'rad', rad); gl.bindVertexArray(this.quad.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }, useQ = () => { gl.useProgram(q.id); f(q, 'foc', foc); f(q, 'res', w, h); f(q, 'ext', 1); gl.uniform1i(q.u('tex'), 0); gl.uniform1i(q.u('ring'), 1); if (!this.blank) { this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) } gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.blank) }; useQ();
    const pxOf = (rad, z) => rad / z * foc * mn, rgb = c => { const m = /^#(..)(..)(..)/.exec(c); return m ? m.slice(1).map(x => parseInt(x, 16) / 255) : c.match(/\d+/g).map(x => x / 255) };
    for (const o of O) {
      if (o.kind !== 'gal' && o.kind !== 'deep' || o.id === 'mw' || !(o.size || o.kind === 'deep') || L > 9.6) continue; const c = this.cam(v, b, o.pos(v.t)); if (c[2] < .02) continue; const S = o.kind === 'deep' ? { pleiades: 14, orion: 26, lagoon: 60, eagle: 60, crab: 14, omega: 130, sgra: 90 }[o.id] : o.size, rad = S / 2 / v.D, px = pxOf(rad, c[2]), near = L > 4.3 || px > 40; let r2 = Math.max(rad, (L > 5.3 && L < 9 && o.kind === 'gal' ? 11 : 2.6) * unit * c[2] / (foc * mn)); const dim = L > 5.3 ? 1 : Math.min(1, Math.pow(px / (2.6 * unit), .7));
      if (o.gal && px > 5) { const t = this.need(`img/${o.gal.k}_s.jpg`); if (t) { gl.uniform1i(q.u('kind'), 0); gl.bindTexture(gl.TEXTURE_2D, t); f(q, 'amp', (near ? 2.2 : .5) * (o.gal.bright || 1) * (1 - ss(9, 9.6, L))); quad(c, rad); if (px > 18 || L < 5.3) continue } }
      gl.uniform1i(q.u('kind'), 1); f(q, 'tint', ...rgb(o.col)); f(q, 'amp', (o.kind === 'deep' ? .55 * (1 - ss(4.2, 5, L)) * (1 - .6 * ss(12, 60, px)) : near ? .95 * (o.soft ? 1 - .72 * ss(10, 60, px) : 1) : .16) * (.35 + .65 * dim) * (1 - ss(9, 9.6, L))); quad(c, r2 * (o.soft || o.kind === 'deep' ? 1.3 : .8));
    }
    // orbits and constellation lines
    const seg = [], line = (pts, al, fade) => { let a = null; for (let i = 0; i < pts.length; i++) { const c = this.cam(v, b, pts[i]), k = fade ? fade(i / (pts.length - 1)) : 1; if (a && a[2] > .003 && c[2] > .003) seg.push(a[0], a[1], a[2], a[3], c[0], c[1], c[2], al * k); c[3] = al * k; a = c } }, flush = tint => { if (!seg.length) return; gl.useProgram(this.pl.id); f(this.pl, 'foc', foc); f(this.pl, 'res', w, h); f(this.pl, 'tint', ...tint); gl.bindVertexArray(this.lv); gl.bindBuffer(gl.ARRAY_BUFFER, this.lb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.DYNAMIC_DRAW); gl.drawArrays(gl.LINES, 0, seg.length / 4); seg.length = 0 };
    if (v.orbits !== false && L < -1.4) { const a = .62 * (1 - ss(-2.4, -1.4, L)); for (const k of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) { const el = k === 'earth' ? 1 : elems(k, 0)[3], al = a * ss(-3.2, -1.5, Math.log10(el * AU / v.D)) * (1 - ss(1.6, 3, Math.log10(el * AU / v.D))); if (al > .01) { if (this.oT !== +v.t.toISOString().slice(0, 4)) { this.oC = {}; this.oT = +v.t.toISOString().slice(0, 4) } const pts = this.oC[k] || (this.oC[k] = orbitPts(k, v.t, 360)); line(pts, al) } } if (L < -5.6 && L > -8.6) line(orbitPts('moon', v.t), .3); flush([.62, .74, 1]) }
    if (v.lines && L < 3.6) { const al = .5 * (1 - ss(2.9, 3.6, L)), s = this.DATA.st; for (const k in s.lines) for (const l of s.lines[k]) if (k !== v.con) line(l.map(i => [s.s[i * 5] / 10, s.s[i * 5 + 1] / 10, s.s[i * 5 + 2] / 10]), al); flush([.5, .66, 1]); if (s.lines[v.con]) { for (const l of s.lines[v.con]) line(l.map(i => [s.s[i * 5] / 10, s.s[i * 5 + 1] / 10, s.s[i * 5 + 2] / 10]), al * 3); flush([1, .4, .48]) } }
    // Sun and planets, far to near
    if (L < -.6) {
      const list = O.filter(o => o.kind === 'body').map(o => { const p = o.pos(v.t); return [o, p, this.cam(v, b, p)] }).filter(a => a[2][2] > 1e-4).sort((a, c) => c[2][2] - a[2][2]); useQ();
      const sat = this.need('planet/ring.png'); if (sat) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sat); gl.activeTexture(gl.TEXTURE0) }
      for (const [o, p, c] of list) {
        const B0 = BODY[o.id], rad = o.rad / v.D, px = pxOf(rad, c[2]); if (px < 1.2) { if (o.id !== 'sun') { const m = V3.len(V3.sub(p, V3.sub(v.T, V3.mul(b.F, v.D)))) / AU, vis = o.id === 'moon' ? L < -6.4 ? .8 : 0 : 1 - ss(-2.2, -1.6, L); if (vis <= 0) continue; gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(q.u('kind'), 1); f(q, 'tint', ...rgb(o.col)); f(q, 'amp', 1.2 * vis * (L < -7 ? .7 : 1)); quad(c, 5.2 * unit * c[2] / (foc * mn)) } else if (L < -.6) { gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(q.u('kind'), 1); f(q, 'tint', 1, .82, .58); f(q, 'amp', 2.4 * (1 - ss(-1.6, -.6, L))); quad(c, 34 * unit * c[2] / (foc * mn)) } continue }
        const tx = this.need(`planet/${o.id}.jpg`); if (!tx) continue; const P = dirOf(...B0.pole), N = [-sind(B0.pole[0]), cosd(B0.pole[0]), 0], M = V3.cross(P, N), W = B0.spin[0] + B0.spin[1] * (jd(v.t) - 2451545), X = V3.add(V3.mul(N, cosd(W)), V3.mul(M, sind(W))), Y = V3.cross(P, X), cs = a => [V3.dot(b.R, a), V3.dot(b.U, a), V3.dot(b.F, a)], S = cs(V3.nrm(V3.mul(p, -1)));
        const kd = o.id === 'sun' ? 3 : o.id === 'saturn' ? 5 : o.id === 'earth' ? 4 : 2, ext = kd === 3 ? 4 : kd === 5 ? 2.35 : 1.3; gl.uniform1i(q.u('kind'), kd); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniformMatrix3fv(q.u('B'), false, [...cs(X), ...cs(Y), ...cs(P)]); f(q, 'L', ...S); f(q, 'tint', ...(o.id === 'moon' || o.id === 'mercury' ? [2.1, 2, 1.9] : o.id === 'neptune' || o.id === 'uranus' ? [1.25, 1.25, 1.25] : [1.15, 1.12, 1.08])); f(q, 'amp', 1); f(q, 'ext', ext); f(q, 'time', v.t.getTime() / 864e5 % 1000); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); quad(c, rad * ext); f(q, 'ext', 1);
      }
    }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.pt.id); gl.bindVertexArray(this.quad.v); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.uniform1i(this.pt.u('tex'), 0); f(this.pt, 'res', w, h); f(this.pt, 'ex', v.bright || 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return b;
  }
  // names on a 2D canvas; returns the clickable spots
  labels(c, w, h, v, O, o = {}) {
    const mn = Math.min(w, h), b = this.view(v), px = o.px || mn / 900, fs = 13.5 * px, boxes = [], hits = [], L = O.map(x => ({ x, c: this.cam(v, b, x.pos(v.t)) })).filter(a => a.c[2] > .01 && (v.D >= a.x.lab[0] && v.D <= a.x.lab[1] || a.x.id === o.sel)).map(a => ({ ...a, X: w / 2 + a.c[0] / a.c[2] * mn, Y: h / 2 - a.c[1] / a.c[2] * mn })).filter(a => a.X > -20 && a.X < w + 20 && a.Y > -20 && a.Y < h + 20).sort((a, d) => (d.x.id === o.sel) - (a.x.id === o.sel) || d.x.pri - a.x.pri);
    if (o.top) boxes.push([0, 0, w, o.top]); c.textBaseline = 'middle'; c.lineJoin = 'round'; let n = 0;
    for (const a of L) { const sel = a.x.id === o.sel, R = Math.max((a.x.rad || 0) / v.D / a.c[2] * mn, (a.x.gal || a.x.id === 'mw' ? .30 : 0) * (a.x.size || 9e4) / v.D / a.c[2] * mn); if (n > 26 && !sel) break; c.font = `${sel ? 600 : 500} ${sel ? fs * 1.12 : fs}px Anuphan, "Noto Sans Thai", sans-serif`; const nm = a.x.id === 'sun' && v.D > 3e3 ? 'เราอยู่ตรงนี้' : a.x.name, tw = c.measureText(nm).width; if (a.x.top && o.noTop) continue; if (R > mn * .32) { hits.push({ id: a.x.id, X: a.X, Y: a.Y, R }); if (!sel || o.quiet) continue } const g = Math.min(R * (a.x.id === 'saturn' ? 1.75 : 1), mn * .36), P = a.x.top ? [[w / 2 - tw / 2, h * .1]] : [[a.X + g * .78 + 9 * px, a.Y - g * .62], [a.X - g * .78 - 9 * px - tw, a.Y - g * .62], [a.X - tw / 2, a.Y + g + fs * 1.35], [a.X - tw / 2, a.Y - g - fs * 1.35]]; let x, y, bx; for (const [u, z] of P) { const t = [u - 3 * px, z - fs * .8, u + tw + 3 * px, z + fs * .8]; if (u < 4 || t[2] > w || t[1] < 0 || t[3] > h || boxes.some(q => t[0] < q[2] && t[2] > q[0] && t[1] < q[3] && t[3] > q[1])) continue; x = u; y = z; bx = t; break } if (!bx) { hits.push({ id: a.x.id, X: a.X, Y: a.Y, R: Math.max(R, 12 * px) }); continue } boxes.push(bx); n++; hits.push({ id: a.x.id, X: a.X, Y: a.Y, R: Math.max(R, 14 * px), bx }); if (!a.x.top && R < 34 * px) { c.strokeStyle = sel ? '#ff7a8a' : 'rgba(246,238,228,.5)'; c.lineWidth = (sel ? 1.8 : 1) * px; c.beginPath(); c.arc(a.X, a.Y, Math.max(R + 3 * px, (sel ? 8 : 4.5) * px), 0, 7); c.stroke() } c.textAlign = 'left'; c.lineWidth = 3.4 * px; c.strokeStyle = 'rgba(5,5,9,.8)'; c.strokeText(nm, x, y); c.fillStyle = sel ? '#ffb1ba' : a.x.kind === 'craft' ? '#ff9aa6' : '#e9e6ea'; c.fillText(nm, x, y) }
    return hits;
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}
const TOUR = [
  ['earth', 2.9e-9, null, .25, 'เริ่มจากบ้านของเรา โลกกว้าง 12,742 กิโลเมตร'],
  ['moon', 8e-10, null, .1, 'ดวงจันทร์ ที่ไกลที่สุดที่มนุษย์เคยไปยืน'],
  ['saturn', 4.6e-8, null, .3, 'ดาวเสาร์กับวงแหวนน้ำแข็ง แสงจากดวงอาทิตย์มาถึงที่นี่ใช้เวลาราว 80 นาที'],
  ['sun', 1.35e-3, .9, .62, 'ทั้งระบบสุริยะ เส้นสีฟ้าคือวงโคจรของดาวเคราะห์แต่ละดวง'],
  ['v1', 7e-3, 2.4, .35, 'วอยเอเจอร์ 1 เดินทางมาตั้งแต่ปี 2520 เพิ่งไปได้ไกลหนึ่งวันแสง'],
  ['sun', 22, 3.4, .3, 'ดาวเพื่อนบ้าน สีบอกอุณหภูมิ ฟ้าคือร้อน ส้มแดงคือเย็น'],
  ['pleiades', 160, 4.2, .2, 'กระจุกดาวลูกไก่ แสงที่เห็นออกเดินทางตั้งแต่สมัยอยุธยา'],
  ['mw', 1.25e5, 5.2, .72, 'ทางช้างเผือกทั้งแห่ง ดวงอาทิตย์เป็นแค่จุดเดียวในแสนล้านจุด'],
  ['m31', 1.25e5, 3.1, .35, 'แอนดรอมิดา เพื่อนบ้านใหญ่ที่ห่างออกไป 2.5 ล้านปีแสง'],
  ['mw', 6e6, 1.9, .35, 'กลุ่มท้องถิ่น บ้านของกาแล็กซีราวร้อยแห่ง'],
  ['web', 3.3e9, 5, .75, 'กาแล็กซีเรียงตัวเป็นเส้นใย มีช่องว่างมหึมาอยู่ระหว่างกลาง'],
  ['edge', 1.12e11, 6, .35, 'ขอบจักรวาลที่มองเห็นได้ ไกลกว่านี้แสงยังมาไม่ถึงเรา']
];
