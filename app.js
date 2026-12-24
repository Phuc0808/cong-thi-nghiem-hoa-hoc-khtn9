(() => {
  'use strict';

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = typeof r === 'number' ? [r, r, r, r] : (Array.isArray(r) ? r : [0, 0, 0, 0]);
      const [tl, tr, br, bl] = [rad[0] || 0, rad[1] ?? rad[0] ?? 0, rad[2] ?? rad[0] ?? 0, rad[3] ?? rad[1] ?? rad[0] ?? 0];
      this.moveTo(x + tl, y);
      this.lineTo(x + w - tr, y);
      this.quadraticCurveTo(x + w, y, x + w, y + tr);
      this.lineTo(x + w, y + h - br);
      this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
      this.lineTo(x + bl, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - bl);
      this.lineTo(x, y + tl);
      this.quadraticCurveTo(x, y, x + tl, y);
      this.closePath();
      return this;
    };
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function fireConfetti() {
    try { if (typeof confetti === 'function') confetti({ particleCount: 70, spread: 68, origin: { y: 0.65 } }); } catch (e) {}
  }

  /* ======================== STORAGE & STATE ======================== */
  const KEY = 'khtn9_metal_portal_v2';
  const defaultState = {
    student: { name: '', cls: '', avatar: '🧪', loggedIn: false },
    darkMode: false,
    soundOn: true,
    view: 'home',
    doneExps: {
      a1_tn1: false, a1_tn2: false, a1_tn3: false, a1_tn4: false,
      a2_tn1: false, a2_tn2: false, a2_tn3: false, a2_tn4: false,
      a3_tn1: false, a3_tn2: false, a3_tn3: false,
    },
    expSteps: {},
    quizAnswers: {},
    roomLinks: {
      home: [{ id: 'sample1', title: 'Sổ tay Bảng tuần hoàn (Mẫu)', url: 'https://ptable.com/?lang=vi', tag: '📄 Tài liệu' }],
      app1: [], app2: [], app3: [],
    },
  };

  function loadState() {
    try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  const loaded = loadState() || {};
  let state = Object.assign({}, defaultState, loaded);
  state.student = Object.assign({}, defaultState.student, state.student);
  state.doneExps = Object.assign({}, defaultState.doneExps, state.doneExps);
  if (!state.expSteps || typeof state.expSteps !== 'object') state.expSteps = {};
  if (!state.quizAnswers) state.quizAnswers = {};
  if (!loaded.roomLinks || typeof loaded.roomLinks !== 'object') {
    state.roomLinks = {
      home: Array.isArray(loaded.customLinks) ? loaded.customLinks : [...defaultState.roomLinks.home],
      app1: [], app2: [], app3: [], app4: [],
    };
  } else {
    ['home', 'app1', 'app2', 'app3', 'app4'].forEach((k) => { if (!Array.isArray(state.roomLinks[k])) state.roomLinks[k] = []; });
  }

  /* ======================== WEB AUDIO API ======================== */
  let audioCtx = null;
  function playSound(kind) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audioCtx = new Ctx(); }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      if (kind === 'chime') {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(f, now + i * 0.065);
          g.gain.setValueAtTime(0.001, now + i * 0.065);
          g.gain.exponentialRampToValueAtTime(0.09, now + i * 0.065 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
          o.connect(g).connect(audioCtx.destination);
          o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.3);
        });
      } else if (kind === 'fizz') {
        const len = Math.floor(audioCtx.sampleRate * 0.45);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * 0.3;
        const s = audioCtx.createBufferSource(); s.buffer = buf;
        const flt = audioCtx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 3000;
        const g = audioCtx.createGain(); g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        s.connect(flt).connect(g).connect(audioCtx.destination); s.start(now);
      } else if (kind === 'hammer') {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(110, now + 0.14);
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g).connect(audioCtx.destination); o.start(now); o.stop(now + 0.18);
      } else if (kind === 'pop') {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(170, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.connect(g).connect(audioCtx.destination); o.start(now); o.stop(now + 0.25);
      }
    } catch (e) {}
  }

  function showToast(msg, type = 'info') {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const map = { info: 'bg-indigo-600 text-white border-indigo-400', success: 'bg-emerald-600 text-white border-emerald-400', warn: 'bg-amber-500 text-slate-950 border-amber-300', danger: 'bg-rose-600 text-white border-rose-400' };
    const el = document.createElement('div');
    el.className = `toast-enter pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold ${map[type] || map.info}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.22s ease'; setTimeout(() => el.remove(), 220); }, 2800);
  }

  /* ======================== DATA ======================== */
  const METAL_PHYS = {
    K:  { name: 'Potassium (Kali)', color: '#c4b5fd', sheen: '#f5f3ff', isMetal: true, condElec: 22, mall: 60, melt: 63,   density: 0.86, note: 'Kim loại kiềm rất mềm, nhẹ hơn nước, phản ứng mãnh liệt với H₂O và O₂.' },
    Na: { name: 'Sodium (Natri)',   color: '#e2e8f0', sheen: '#ffffff', isMetal: true, condElec: 33, mall: 65, melt: 98,   density: 0.97, note: 'Kim loại kiềm mềm, cắt được bằng dao, bảo quản ngâm trong dầu hỏa.' },
    Ca: { name: 'Calcium (Canxi)',  color: '#cbd5e1', sheen: '#f8fafc', isMetal: true, condElec: 45, mall: 50, melt: 842,  density: 1.55, note: 'Kim loại màu trắng bạc, tương đối nhẹ, phản ứng với nước ở nhiệt độ thường.' },
    Mg: { name: 'Magnesium (Magiê)',color: '#e5e7eb', sheen: '#ffffff', isMetal: true, condElec: 36, mall: 55, melt: 650,  density: 1.74, note: 'Nhẹ, bền, cháy sáng chói trắng trong không khí.' },
    Al: { name: 'Aluminium (Nhôm)', color: '#cbd5e1', sheen: '#f8fafc', isMetal: true, condElec: 61, mall: 82, melt: 660,  density: 2.70, note: 'Nhẹ, dẻo, dẫn điện và dẫn nhiệt tốt; dùng làm dây cáp điện, nồi chảo, khung máy bay.' },
    Zn: { name: 'Zinc (Kẽm)',       color: '#94a3b8', sheen: '#e2e8f0', isMetal: true, condElec: 27, mall: 48, melt: 420,  density: 7.14, note: 'Màu trắng xanh, thường dùng mạ tôn chống gỉ và chế tạo pin.' },
    Fe: { name: 'Iron (Sắt)',       color: '#64748b', sheen: '#cbd5e1', isMetal: true, condElec: 17, mall: 58, melt: 1538, density: 7.87, note: 'Cứng, dẻo vừa phải, dẫn điện kém hơn Cu và Al; là vật liệu chính luyện gang thép.' },
    Pb: { name: 'Lead (Chì)',       color: '#475569', sheen: '#94a3b8', isMetal: true, condElec: 8,  mall: 65, melt: 327,  density: 11.34, note: 'Mềm, nặng, nhiệt độ nóng chảy thấp (327 °C), dùng làm tấm chắn tia X và ắc quy.' },
    Cu: { name: 'Copper (Đồng)',    color: '#d97742', sheen: '#fed7aa', isMetal: true, condElec: 94, mall: 88, melt: 1085, density: 8.96, note: 'Màu đỏ gạch, rất dẻo, dẫn điện thứ 2 sau Ag và dẫn nhiệt rất tốt; làm lõi dây điện.' },
    Ag: { name: 'Silver (Bạc)',     color: '#f1f5f9', sheen: '#ffffff', isMetal: true, condElec: 100, mall: 92, melt: 962,  density: 10.49, note: 'Dẫn điện và dẫn nhiệt tốt nhất trong các kim loại (100%), ánh kim sáng rực.' },
    Au: { name: 'Gold (Vàng)',      color: '#facc15', sheen: '#fef9c3', isMetal: true, condElec: 70, mall: 100, melt: 1064, density: 19.30, note: 'Dẻo nhất (dát mỏng dưới 0,0001 mm), không bị gỉ, ánh kim đẹp.' },
    W:  { name: 'Wolfram (Vonfram)',color: '#71717a', sheen: '#d4d4d8', isMetal: true, condElec: 30, mall: 28, melt: 3422, density: 19.25, note: 'Nhiệt độ nóng chảy cao nhất (3422 °C); dùng làm dây tóc bóng đèn sợi đốt.' },
    S:  { name: 'Sulfur (Lưu huỳnh)', color: '#eab308', sheen: '#eab308', isMetal: false, condElec: 0, mall: 0, melt: 115, density: 2.07, note: 'Đối chứng (phi kim): giòn nên vỡ vụn khi đập búa, mờ xỉn không ánh kim, cách điện.' },
  };

  const SERIES = [
    { sym: 'K',  vi: 'Potassium (Kali)',   rank: 1,  color: '#7c3aed', isDivider: false, o2: 'Cháy mãnh liệt tạo K₂O', h2o: 'PƯ mãnh liệt, lửa tím', hcl: 'PƯ nổ rất mạnh',     method: 'Điện phân nóng chảy' },
    { sym: 'Na', vi: 'Sodium (Natri)',     rank: 2,  color: '#9333ea', isDivider: false, o2: 'Cháy vàng rực tạo Na₂O', h2o: 'PƯ mạnh, chạy trên mặt nước', hcl: 'PƯ rất mạnh', method: 'Điện phân nóng chảy' },
    { sym: 'Ca', vi: 'Calcium (Canxi)',    rank: 3,  color: '#2563eb', isDivider: false, o2: 'Cháy đỏ cam tạo CaO', h2o: 'PƯ đều, dd hơi đục',    hcl: 'PƯ mạnh',             method: 'Điện phân nóng chảy' },
    { sym: 'Mg', vi: 'Magnesium (Magiê)',  rank: 4,  color: '#0284c7', isDivider: false, o2: 'Cháy sáng trắng chói (MgO)', h2o: 'PƯ rất chậm khi đun nóng', hcl: 'Sủi bọt H₂ rất mạnh', method: 'Điện phân nóng chảy' },
    { sym: 'Al', vi: 'Aluminium (Nhôm)',   rank: 5,  color: '#0d9488', isDivider: false, o2: 'Tạo màng oxide Al₂O₃', h2o: 'Không PƯ (màng Al₂O₃)', hcl: 'Sủi bọt H₂ mạnh',     method: 'Điện phân nóng chảy (+ Cryolite)' },
    { sym: 'Zn', vi: 'Zinc (Kẽm)',         rank: 6,  color: '#059669', isDivider: false, o2: 'Cháy sáng tạo ZnO', h2o: 'Không PƯ ở t° thường',  hcl: 'Sủi bọt H₂ khá nhanh', method: 'Nhiệt luyện' },
    { sym: 'Fe', vi: 'Iron (Sắt)',         rank: 7,  color: '#16a34a', isDivider: false, o2: 'Bắn tia lửa tạo Fe₃O₄', h2o: 'Không PƯ ở t° thường',  hcl: 'Sủi bọt H₂ đều',      method: 'Nhiệt luyện (lò cao)' },
    { sym: 'Pb', vi: 'Lead (Chì)',         rank: 8,  color: '#65a30d', isDivider: false, o2: 'Tạo lớp oxide PbO khi nung', h2o: 'Không PƯ',              hcl: 'PƯ chậm',             method: 'Nhiệt luyện' },
    { sym: 'H',  vi: 'Hydrogen (Mốc H)',   rank: 9,  color: '#64748b', isDivider: true,  o2: 'Cháy tạo hơi nước H₂O', h2o: '— (phi kim làm mốc)',   hcl: 'Mốc đẩy khí H₂',      method: '—' },
    { sym: 'Cu', vi: 'Copper (Đồng)',      rank: 10, color: '#d97706', isDivider: false, o2: 'Tạo lớp CuO màu đen', h2o: 'Không PƯ',              hcl: 'Không PƯ',            method: 'Thủy luyện / Nhiệt luyện' },
    { sym: 'Ag', vi: 'Silver (Bạc)',       rank: 11, color: '#ea580c', isDivider: false, o2: 'Không phản ứng', h2o: 'Không PƯ',              hcl: 'Không PƯ',            method: 'Thủy luyện' },
    { sym: 'Au', vi: 'Gold (Vàng)',        rank: 12, color: '#dc2626', isDivider: false, o2: 'Không phản ứng', h2o: 'Không PƯ',              hcl: 'Không PƯ',            method: 'Đãi / Tách cơ học' },
  ];
  const RANK_MAP = SERIES.reduce((acc, item) => { acc[item.sym] = item.rank; return acc; }, {});

  const QUIZZES = {
    app1: [
      { id: 'a1q1', q: 'Kim loại nào có tính dẻo cao nhất (dát được thành lá mỏng nhất)?', opts: ['Sắt (Fe)', 'Vàng (Au)', 'Chì (Pb)', 'Nhôm (Al)'], ans: 1, exp: 'Vàng (Au) có tính dẻo cao nhất trong tất cả các kim loại.' },
      { id: 'a1q2', q: 'Thứ tự độ dẫn điện giảm dần đúng của các kim loại là:', opts: ['Ag > Cu > Au > Al > Fe', 'Fe > Al > Cu > Ag > Au', 'Cu > Ag > Al > Fe > Au', 'Al > Fe > Cu > Ag > Au'], ans: 0, exp: 'Bạc (Ag) dẫn điện tốt nhất (100%), tiếp theo là Cu (94%), Au, Al, Fe.' },
      { id: 'a1q3', q: 'Đun đồng thời 4 thanh Cu, Al, Fe và Thủy tinh, ghim sáp ở thanh nào rơi xuống sớm nhất?', opts: ['Thanh Đồng (Cu)', 'Thanh Nhôm (Al)', 'Thanh Sắt (Fe)', 'Thanh Thủy tinh'], ans: 0, exp: 'Độ dẫn nhiệt theo thứ tự Cu > Al > Fe >> Thủy tinh nên ghim ở thanh Cu rơi trước.' },
      { id: 'a1q4', q: 'Kim loại nào có nhiệt độ nóng chảy cao nhất (3422 °C), thường dùng làm dây tóc bóng đèn sợi đốt?', opts: ['Chì (Pb)', 'Nhôm (Al)', 'Wolfram (W)', 'Bạc (Ag)'], ans: 2, exp: 'Wolfram (W) chịu nhiệt rất tốt với nhiệt độ nóng chảy lên đến 3422 °C.' },
      { id: 'a1q5', q: 'Đặc điểm nào sau đây thuộc về phi kim lưu huỳnh (S) khi đem so sánh với kim loại?', opts: ['Dẻo, dễ kéo sợi', 'Dẫn điện rất tốt', 'Có ánh kim lấp lánh', 'Giòn, vỡ vụn khi đập búa và không dẫn điện'], ans: 3, exp: 'Lưu huỳnh là phi kim nên giòn, không ánh kim và cách điện.' },
    ],
    app2: [
      { id: 'a2q1', q: 'Đốt cháy dây Mg trong khí O₂ thu được chất rắn màu trắng có công thức là:', opts: ['MgO', 'Mg(OH)₂', 'MgCl₂', 'MgSO₄'], ans: 0, exp: '2Mg + O₂ →(t°) 2MgO (bột trắng).' },
      { id: 'a2q2', q: 'Kim loại nào hóa hợp với bột lưu huỳnh (S) ngay ở nhiệt độ thường?', opts: ['Fe', 'Zn', 'Hg', 'Cu'], ans: 2, exp: 'Hg + S → HgS xảy ra ngay ở t° thường.' },
      { id: 'a2q3', q: 'Thả kim loại nào vào nước ở nhiệt độ thường làm dung dịch phenolphthalein hóa hồng?', opts: ['Fe', 'Na', 'Cu', 'Ag'], ans: 1, exp: '2Na + 2H₂O → 2NaOH + H₂↑; NaOH làm phenolphthalein hóa hồng.' },
      { id: 'a2q4', q: 'Kim loại nào sau đây KHÔNG tác dụng với dung dịch HCl loãng?', opts: ['Mg', 'Al', 'Fe', 'Cu'], ans: 3, exp: 'Cu đứng sau H nên không đẩy được khí H₂.' },
      { id: 'a2q5', q: 'Ngâm đinh sắt (Fe) vào dung dịch CuSO₄ màu xanh lam, hiện tượng quan sát được là:', opts: ['Lớp đồng đỏ bám ngoài đinh sắt, dd nhạt màu xanh', 'Sủi bọt khí mạnh', 'Xuất hiện kết tủa trắng', 'Không có hiện tượng'], ans: 0, exp: 'Fe + CuSO₄ → FeSO₄ + Cu↓.' },
    ],
    app3: [
      { id: 'a3q1', q: 'Thứ tự mức độ hoạt động hóa học giảm dần đúng là:', opts: ['Ag > Cu > Fe > Mg > K', 'K > Mg > Fe > Cu > Ag', 'Fe > Mg > K > Ag > Cu', 'Cu > Ag > Fe > K > Mg'], ans: 1, exp: 'Theo dãy hoạt động hóa học: K > Mg > Fe > Cu > Ag.' },
      { id: 'a3q2', q: 'Nguyên tố nào làm mốc phân biệt kim loại phản ứng được với dung dịch acid loãng tạo H₂?', opts: ['Oxygen (O)', 'Carbon (C)', 'Hydrogen (H)', 'Nitrogen (N)'], ans: 2, exp: 'Chỉ kim loại đứng trước H mới đẩy được khí H₂ ra khỏi acid loãng.' },
      { id: 'a3q3', q: 'Thả đồng thời Mg, Zn, Fe, Cu vào 4 ống nghiệm đựng HCl loãng, bóng bay ống nào phồng nhanh nhất?', opts: ['Ống chứa Mg', 'Ống chứa Zn', 'Ống chứa Fe', 'Ống chứa Cu'], ans: 0, exp: 'Mg hoạt động mạnh nhất nên sinh khí H₂ nhanh nhất.' },
      { id: 'a3q4', q: 'Cặp chất nào sau đây XẢY RA phản ứng đẩy kim loại khỏi dung dịch muối?', opts: ['Cu + FeSO₄', 'Ag + CuSO₄', 'Fe + MgSO₄', 'Cu + AgNO₃'], ans: 3, exp: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag↓.' },
      { id: 'a3q5', q: 'Trong ma trận 4 kim loại Mg, Fe, Cu, Ag, kim loại nào đẩy được 0 lần?', opts: ['Mg', 'Ag', 'Fe', 'Cu'], ans: 1, exp: 'Ag yếu nhất nên không đẩy được kim loại nào khác.' },
    ],
    app4: [
      { id: 'a4q1', q: 'Phương pháp tách các kim loại mạnh (K, Na, Ca, Mg, Al) là:', opts: ['Điện phân nóng chảy', 'Nhiệt luyện bằng CO', 'Thủy luyện bằng Fe', 'Đãi cơ học'], ans: 0, exp: 'Hợp chất kim loại mạnh rất bền nên phải điện phân nóng chảy.' },
      { id: 'a4q2', q: 'Khi điện phân Al₂O₃, thêm Cryolite (Na₃AlF₆) nhằm mục đích:', opts: ['Giảm lượng nhôm', 'Hạ Tnc từ 2050 °C xuống ~950 °C, tiết kiệm điện', 'Tạo khí chlorine', 'Hòa tan sắt'], ans: 1, exp: 'Cryolite hạ nhiệt độ nóng chảy và tăng độ dẫn điện.' },
      { id: 'a4q3', q: 'Trong lò cao luyện gang, khí khử chủ yếu biến đổi Fe₂O₃ thành sắt là:', opts: ['Khí O₂', 'Khí N₂', 'Khí CO', 'Khí Cl₂'], ans: 2, exp: 'Fe₂O₃ + 3CO →(t°) 2Fe + 3CO₂↑.' },
      { id: 'a4q4', q: 'Phương pháp thủy luyện thích hợp để tách nhóm kim loại nào?', opts: ['K, Na', 'Al', 'Fe, Zn', 'Cu, Ag'], ans: 3, exp: 'Dùng kim loại mạnh đẩy kim loại yếu (Cu, Ag) khỏi dd muối.' },
      { id: 'a4q5', q: 'Lợi ích quan trọng nhất của việc tái chế kim loại phế liệu là:', opts: ['Tiết kiệm quặng, năng lượng và bảo vệ môi trường', 'Tăng rác thải', 'Tăng điện tiêu thụ', 'Làm cạn kiệt tài nguyên'], ans: 0, exp: 'Tái chế nhôm tiết kiệm ~95% năng lượng.' },
    ],
  };

  function renderQuizBlock(appKey, containerId) {
    const wrap = document.getElementById(containerId);
    const list = QUIZZES[appKey];
    if (!wrap || !list) return;
    wrap.innerHTML = '';

    let answeredCount = 0, correctCount = 0;
    list.forEach((q) => { if (state.quizAnswers[q.id] !== undefined) { answeredCount++; if (state.quizAnswers[q.id] === q.ans) correctCount++; } });

    const summary = document.createElement('div');
    summary.className = 'bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-wrap items-center justify-between gap-2';
    summary.innerHTML = `
      <div class="text-xs sm:text-sm font-extrabold">
        📝 Kết quả trắc nghiệm: <span class="text-emerald-600 dark:text-emerald-400">${correctCount} / ${list.length} câu đúng</span>
        <span class="text-slate-500 font-semibold ml-1">(Đã trả lời ${answeredCount}/${list.length})</span>
      </div>
      <button type="button" data-qreset class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800 transition"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M20 20v-5h-5M5.6 15A8 8 0 0 0 18.4 18M18.4 9A8 8 0 0 0 5.6 6"/></svg> Làm lại Quiz</button>
    `;
    summary.querySelector('[data-qreset]').addEventListener('click', () => {
      list.forEach((q) => delete state.quizAnswers[q.id]);
      saveState(); renderQuizBlock(appKey, containerId); updateDashboardStats();
      showToast('Đã đặt lại câu hỏi trắc nghiệm phòng này!', 'info');
    });
    wrap.appendChild(summary);

    list.forEach((q, idx) => {
      const chosen = state.quizAnswers[q.id];
      const card = document.createElement('div');
      card.className = 'bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-soft space-y-2.5';
      const title = document.createElement('div');
      title.className = 'text-sm font-bold';
      title.textContent = `Câu ${idx + 1}: ${q.q}`;
      card.appendChild(title);

      const grid = document.createElement('div');
      grid.className = 'grid sm:grid-cols-2 gap-2';
      q.opts.forEach((opt, oi) => {
        const isChosen = chosen === oi, isCorrect = oi === q.ans;
        let cls = 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-indigo-400';
        if (chosen !== undefined) {
          if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-bold';
          else if (isChosen) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200';
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `text-left p-2.5 rounded-xl border text-xs sm:text-sm transition ${cls}`;
        btn.textContent = `${['A', 'B', 'C', 'D'][oi]}. ${opt}`;
        btn.addEventListener('click', () => {
          state.quizAnswers[q.id] = oi;
          saveState(); renderQuizBlock(appKey, containerId); updateDashboardStats();
          if (oi === q.ans) {
            playSound('chime');
            if (list.every((item) => state.quizAnswers[item.id] === item.ans)) { fireConfetti(); showToast('Xuất sắc! Bạn đã trả lời đúng 5/5 câu!', 'success'); }
          } else { playSound('pop'); }
        });
        grid.appendChild(btn);
      });
      card.appendChild(grid);
      if (chosen !== undefined) {
        const fb = document.createElement('div');
        fb.className = `text-xs p-2.5 rounded-xl ${chosen === q.ans ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'}`;
        fb.textContent = `${chosen === q.ans ? '✓ Chính xác! ' : '✗ Chưa đúng. '}${q.exp}`;
        card.appendChild(fb);
      }
      wrap.appendChild(card);
    });
  }

  /* ======================== POE 3 BƯỚC (COLLAPSED BY DEFAULT) ======================== */
  const POE_DATA = {
    a1_tn1: { predQ: 'Khi đập búa mạnh vào kim loại (Au, Cu, Al, Fe) và phi kim lưu huỳnh (S), điều gì xảy ra?', predOpts: ['Cả hai đều dẻo', 'Kim loại dát mỏng/kéo sợi, S vỡ vụn', 'Kim loại vỡ vụn, S dẻo'], predAns: 1, conclQ: 'Vì sao kim loại có tính dẻo?', conclOpts: ['Các cation trượt nhưng electron tự do giữ liên kết', 'Không có liên kết giữa nguyên tử', 'Luôn nhẹ hơn nước'], conclAns: 0, summary: 'Kim loại dẻo (nhất là Au); phi kim S giòn nên vỡ vụn.' },
    a1_tn2: { predQ: 'Mẫu nào làm bóng đèn sáng mạnh nhất khi đóng công tắc K?', predOpts: ['Sắt (Fe)', 'Bạc (Ag)', 'Lưu huỳnh (S)'], predAns: 1, conclQ: 'Thứ tự độ dẫn điện giảm dần đúng:', conclOpts: ['Ag > Cu > Au > Al > Fe', 'Fe > Al > Cu > Ag', 'Cu > S > Fe > Ag'], conclAns: 0, summary: 'Ag dẫn điện tốt nhất (100%), Cu (94%). S không dẫn điện.' },
    a1_tn3: { predQ: 'Ghim sáp ở thanh nào rơi xuống đầu tiên?', predOpts: ['Đồng (Cu)', 'Sắt (Fe)', 'Thủy tinh'], predAns: 0, conclQ: 'Thứ tự dẫn nhiệt từ tốt nhất đến kém nhất:', conclOpts: ['Thủy tinh > Fe > Al > Cu', 'Cu > Al > Fe >> Thủy tinh', 'Bằng nhau'], conclAns: 1, summary: 'Kim loại dẫn nhiệt rất tốt (Cu > Al > Fe).' },
    a1_tn4: { predQ: 'Khi lò nung 1200 °C, cặp kim loại nào vẫn ở thể rắn?', predOpts: ['Pb và Al', 'Fe và W', 'Ag và Au'], predAns: 1, conclQ: 'Kim loại nào làm dây tóc bóng đèn (Tnc = 3422 °C)?', conclOpts: ['Chì (Pb)', 'Nhôm (Al)', 'Wolfram (W)'], conclAns: 2, summary: 'W có nhiệt độ nóng chảy cao nhất (3422 °C).' },
    a2_tn1: { predQ: 'Đốt Fe trong O₂ không có lớp nước đáy bình dễ xảy ra điều gì?', predOpts: ['Không cháy', 'Nứt vỡ đáy bình thủy tinh', 'Hóa xanh lam'], predAns: 1, conclQ: 'Nhận xét nào đúng về phản ứng kim loại + phi kim?', conclOpts: ['Mg cháy tạo MgO trắng; Hg + S ở t° thường', 'Au cháy dữ dội', 'Fe + Cl₂ chỉ tạo FeCl₂'], conclAns: 0, summary: 'Đa số KL phản ứng O₂ tạo oxide; Hg + S xảy ra ngay ở t° thường.' },
    a2_tn2: { predQ: 'Nhóm kim loại nào làm nước + phenolphthalein hóa hồng?', predOpts: ['Al và Fe', 'K, Na, Ca', 'Cả 5 kim loại'], predAns: 1, conclQ: 'Dung dịch hóa hồng chứng tỏ tạo ra:', conclOpts: ['Base (kiềm) tan và khí H₂', 'Oxide acid', 'Chỉ có khí O₂'], conclAns: 0, summary: 'Chỉ kim loại kiềm/kiềm thổ mạnh phản ứng H₂O ở t° thường.' },
    a2_tn3: { predQ: 'Kim loại nào KHÔNG sủi bọt khí trong HCl loãng?', predOpts: ['Mg', 'Fe', 'Cu'], predAns: 2, conclQ: 'Tiếng nổ "BỐP" nhỏ với que diêm chứng tỏ có khí:', conclOpts: ['CO₂', 'Hydrogen (H₂)', 'O₂'], conclAns: 1, summary: 'Kim loại đứng trước H đẩy được H₂ khỏi acid loãng.' },
    a2_tn4: { predQ: 'Cặp nào KHÔNG xảy ra phản ứng đẩy muối?', predOpts: ['Fe + CuSO₄', 'Cu + AgNO₃', 'Cu + FeSO₄'], predAns: 2, conclQ: 'Điều kiện phản ứng đẩy muối:', conclOpts: ['Kim loại mạnh đứng trước đẩy kim loại yếu', 'Kim loại yếu đẩy mạnh', 'Phải cùng màu'], conclAns: 0, summary: 'Kim loại mạnh hơn đẩy kim loại yếu hơn khỏi dd muối.' },
    a3_tn1: { predQ: 'Thả Mg, Zn, Fe, Cu vào HCl, bóng bay ống nào phồng nhanh nhất?', predOpts: ['Mg', 'Zn', 'Cu'], predAns: 0, conclQ: 'Tốc độ thoát H₂ phản ánh:', conclOpts: ['Màu sắc', 'Mức độ hoạt động (Mg > Zn > Fe > Cu)', 'Khối lượng riêng'], conclAns: 1, summary: 'Đứng càng bên trái phản ứng càng nhanh.' },
    a3_tn2: { predQ: 'Trong ma trận Mg, Fe, Cu, Ag, kim loại nào đẩy nhiều muối nhất?', predOpts: ['Ag', 'Fe', 'Mg (3 lần)'], predAns: 2, conclQ: 'Số lần đẩy giảm dần:', conclOpts: ['Mg (3) > Fe (2) > Cu (1) > Ag (0)', 'Ag > Cu > Fe > Mg', 'Bằng nhau'], conclAns: 0, summary: 'Xác nhận dãy Mg > Fe > Cu > Ag.' },
    a3_tn3: { predQ: 'Thứ tự hoạt động giảm dần đúng của Zn, Na, Fe, Cu:', predOpts: ['Na > Zn > Fe > Cu', 'Zn > Na > Cu > Fe', 'Cu > Fe > Zn > Na'], predAns: 0, conclQ: 'Dãy hoạt động giúp dự đoán:', conclOpts: ['Chỉ độ cứng', 'PƯ với nước, acid (mốc H) và muối', 'Chỉ nhiệt độ sôi'], conclAns: 1, summary: 'Khi Nào Cần May Áo Záp Sắt Phải Hỏi Cửa Hàng Á Phi Âu.' },
    a4_tn1: { predQ: 'Vì sao điện phân Al₂O₃ cần thêm Cryolite?', predOpts: ['Nhuộm màu', 'Hạ Tnc từ 2050 °C xuống ~950 °C', 'Tạo Cl₂'], predAns: 1, conclQ: 'Điện phân nóng chảy tách nhóm:', conclOpts: ['KL mạnh (K, Na, Ca, Mg, Al)', 'KL trung bình', 'KL yếu'], conclAns: 0, summary: 'Cryolite giúp tiết kiệm điện năng.' },
    a4_tn2: { predQ: 'Nung CuO đen trong khí H₂/CO dư chuyển sang màu:', predOpts: ['Trắng bạc', 'Đỏ gạch (Cu)', 'Xanh lam'], predAns: 1, conclQ: 'Khí khử chính trong lò cao luyện gang:', conclOpts: ['Khí CO', 'Khí O₂', 'Hơi nước'], conclAns: 0, summary: 'Nhiệt luyện dùng C, CO, H₂ khử oxide kim loại trung bình.' },
    a4_tn3: { predQ: 'Ngâm Fe vào CuSO₄ thu được kim loại nào?', predOpts: ['Fe', 'Cu', 'Al'], predAns: 1, conclQ: 'Lợi ích lớn nhất của tái chế kim loại:', conclOpts: ['Tiết kiệm quặng, năng lượng & bảo vệ môi trường', 'Tăng khí thải', 'Tăng giá bán'], conclAns: 0, summary: 'Thủy luyện dùng KL mạnh đẩy KL yếu.' },
  };
  const POE_CONTAINERS = {
    a1_tn1: 'a1-poe-box', a1_tn2: 'a1-poe-box', a1_tn3: 'a1-poe-box', a1_tn4: 'a1-poe-box',
    a2_tn1: 'a2-poe-box', a2_tn2: 'a2-poe-box', a2_tn3: 'a2-poe-box', a2_tn4: 'a2-poe-box',
    a3_tn1: 'a3-tn1-poe-box', a3_tn2: 'a3-tn2-poe-box', a3_tn3: 'a3-tn3-poe-box',
    a4_tn1: 'a4-poe-box', a4_tn2: 'a4-poe-box', a4_tn3: 'a4-poe-box',
  };

  function isTeacherMode() {
    return !!state.teacherMode;
  }

  function getExpStep(expKey) {
    if (!state.expSteps[expKey]) state.expSteps[expKey] = { step: 1, predIdx: null, predNote: '', doneRun: false, conclIdx: null, doneConcl: false };
    return state.expSteps[expKey];
  }
  function updateStageLock(containerId, locked) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const labArea = box.closest('[id$="-lab-area"]') || box.parentElement;
    if (!labArea) return;
    const stage = labArea.querySelector('.lab-stage');
    if (!stage) return;
    let overlay = stage.querySelector('.poe-lock-overlay');
    if (locked && !isTeacherMode()) {
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'poe-lock-overlay absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 text-center cursor-not-allowed';
        overlay.innerHTML = '<div class="px-4 py-3 rounded-2xl bg-slate-900/90 border border-indigo-400/50 text-white text-xs sm:text-sm font-bold shadow-xl">🔒 Chọn dự đoán ở Bước 1 để mở khóa thí nghiệm</div>';
        stage.appendChild(overlay);
      }
      overlay.classList.remove('hidden');
    } else if (overlay) {
      overlay.classList.add('hidden');
    }
  }
  function markExpRun(expKey) {
    const st = getExpStep(expKey), alreadyRun = st.doneRun;
    st.doneRun = true; saveState();
    if (!alreadyRun) {
      const cid = POE_CONTAINERS[expKey];
      if (cid) renderStepBox(expKey, cid);
    }
  }
  function renderStepBox(expKey, containerId) {
    const box = document.getElementById(containerId), data = POE_DATA[expKey];
    if (!box || !data) return;
    const st = getExpStep(expKey);
    const donePred = st.predIdx !== null || (st.predNote && st.predNote.trim().length > 0);
    const doneRun = !!st.doneRun, doneConcl = !!st.doneConcl;
    const doneCount = (donePred ? 1 : 0) + (doneRun ? 1 : 0) + (doneConcl ? 1 : 0);
    const free = isTeacherMode();
    if (!free && !donePred && st.step !== 1) st.step = 1;
    if (!free && donePred && !doneRun && st.step === 3) st.step = 2;

    updateStageLock(containerId, !donePred);

    const isStepUnlocked = (num) => free || num === 1 || (num === 2 && donePred) || (num === 3 && donePred && doneRun);
    const stepBtnCls = (num, done) => {
      if (!isStepUnlocked(num)) return 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed';
      if (st.step === num) return num === 1 ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : num === 2 ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-emerald-600 text-white border-emerald-600 shadow-sm';
      if (done) return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      return 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400';
    };

    let bodyHtml = '';
    if (st.step === 1) {
      bodyHtml = `<div class="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/70 space-y-2">
        <div class="text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-200">🤔 Bước 1 (Dự đoán): ${escapeHtml(data.predQ)}</div>
        <div class="grid sm:grid-cols-3 gap-2">${data.predOpts.map((opt, idx) => `<button data-poe-pred="${idx}" type="button" class="min-h-[44px] text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${st.predIdx === idx ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-indigo-400'}">${['A', 'B', 'C'][idx]}. ${escapeHtml(opt)}</button>`).join('')}</div></div>`;
    } else if (st.step === 2) {
      const predSummary = donePred && st.predIdx !== null ? `<div class="text-[11px] text-slate-600 dark:text-slate-300">Dự đoán của em: <strong>${escapeHtml(data.predOpts[st.predIdx])}</strong></div>` : '';
      const nextBtn = doneRun ? `<button data-poe-goto3 type="button" class="btn-primary-cta px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition shrink-0">Sang Bước 3: Trả lời câu hỏi →</button>` : '';
      bodyHtml = `<div class="p-3 rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex flex-wrap items-center justify-between gap-2">
        <div class="space-y-0.5"><div class="text-xs font-bold text-amber-800 dark:text-amber-300">${doneRun ? '✓ Đã thực hành xong! Bấm sang Bước 3 để trả lời câu hỏi.' : '⚗️ Bước 2: Hãy thực hiện thí nghiệm ở khung bên dưới!'}</div>${predSummary}</div>
        ${nextBtn}</div>`;
    } else if (st.step === 3) {
      const predRecall = donePred && st.predIdx !== null ? `<div class="text-[11px] text-slate-600 dark:text-slate-300">Dự đoán ban đầu của em: <strong>${escapeHtml(data.predOpts[st.predIdx])}</strong></div>` : '';
      bodyHtml = `<div class="p-3 rounded-xl bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-2">
        ${predRecall}
        <div class="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200">📝 Bước 3 (Trả lời): ${escapeHtml(data.conclQ)}</div>
        <div class="grid sm:grid-cols-3 gap-2">${data.conclOpts.map((opt, idx) => { let cls = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-400'; if (st.conclIdx !== null) { if (idx === data.conclAns && st.doneConcl) cls = 'bg-emerald-600 text-white border-emerald-600 font-bold'; else if (idx === st.conclIdx && idx !== data.conclAns) cls = 'bg-rose-100 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-200'; } return `<button data-poe-concl="${idx}" type="button" class="min-h-[44px] text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${cls}">${['A', 'B', 'C'][idx]}. ${escapeHtml(opt)}</button>`; }).join('')}</div>
        ${st.doneConcl ? `<div class="text-xs text-emerald-700 dark:text-emerald-300 font-bold">✓ Kết luận: ${escapeHtml(data.summary)}</div>` : ''}</div>`;
    }
    box.innerHTML = `<div class="space-y-2"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap items-center gap-1.5">
      <button data-poe-step="1" type="button" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${stepBtnCls(1, donePred)}">${donePred ? '✓ ' : ''}1. Dự đoán</button>
      <button data-poe-step="2" type="button" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${stepBtnCls(2, doneRun)}">${!isStepUnlocked(2) ? '🔒 ' : doneRun ? '✓ ' : ''}2. Tiến hành</button>
      <button data-poe-step="3" type="button" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${stepBtnCls(3, doneConcl)}">${!isStepUnlocked(3) ? '🔒 ' : doneConcl ? '✓ ' : ''}3. Kết luận</button>
    </div><span class="tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${doneCount}/3 bước</span></div>${bodyHtml}</div>`;
    box.querySelectorAll('[data-poe-step]').forEach((btn) => btn.addEventListener('click', () => {
      const n = Number(btn.dataset.poeStep);
      if (!isStepUnlocked(n)) { showToast('🔒 Hãy hoàn thành bước trước để mở khóa!', 'warn'); return; }
      st.step = n; saveState(); renderStepBox(expKey, containerId);
    }));
    const goto3 = box.querySelector('[data-poe-goto3]');
    if (goto3) goto3.addEventListener('click', () => { st.step = 3; saveState(); renderStepBox(expKey, containerId); });
    box.querySelectorAll('[data-poe-pred]').forEach((btn) => btn.addEventListener('click', () => {
      st.predIdx = Number(btn.dataset.poePred); st.step = 2; saveState(); playSound('chime');
      showToast('Đã lưu dự đoán! Hãy tiến hành thí nghiệm ở dưới.', 'info');
      renderStepBox(expKey, containerId);
    }));
    box.querySelectorAll('[data-poe-concl]').forEach((btn) => btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.poeConcl); st.conclIdx = idx;
      if (idx === data.conclAns) {
        st.doneConcl = true; state.doneExps[expKey] = true;
        playSound('chime'); fireConfetti();
        showToast('🎉 Hoàn thành xuất sắc 3/3 bước! +1 thí nghiệm.', 'success');
        updateDashboardStats();
      } else {
        st.doneConcl = false; playSound('pop');
        showToast('Chưa đúng — hãy quan sát lại thí nghiệm ở trên rồi chọn lại nhé!', 'warn');
      }
      saveState(); renderStepBox(expKey, containerId);
    }));
  }

  /* ======================== NAVIGATION & PROGRESS RINGS ======================== */
  const VIEW_META = {
    home: { kicker: 'CỔNG PHÒNG THÍ NGHIỆM ẢO • KHTN 9 • TẠO BỞI CÔ THANH HƯƠNG', title: 'CHỦ ĐỀ KIM LOẠI' },
    app1: { kicker: 'PHÒNG 1 / 3 • TÍNH CHẤT VẬT LÍ', title: 'TÍNH CHẤT VẬT LÍ CỦA KIM LOẠI' },
    app2: { kicker: 'PHÒNG 2 / 3 • TÍNH CHẤT HÓA HỌC', title: 'TÍNH CHẤT HÓA HỌC CỦA KIM LOẠI' },
    app3: { kicker: 'PHÒNG 3 / 3 • DÃY HOẠT ĐỘNG', title: 'MỨC ĐỘ HOẠT ĐỘNG HÓA HỌC' },
  };

  function openView(viewId) {
    if (!VIEW_META[viewId]) viewId = 'home';
    state.view = viewId;
    document.querySelectorAll('.app-view').forEach((v) => v.classList.toggle('hidden', v.id !== `view-${viewId}`));
    const backBtn = document.getElementById('btn-back-home');
    if (viewId === 'home') { backBtn.classList.add('hidden'); backBtn.classList.remove('inline-flex'); }
    else { backBtn.classList.remove('hidden'); backBtn.classList.add('inline-flex'); }
    document.getElementById('header-kicker').textContent = VIEW_META[viewId].kicker;
    document.getElementById('header-title').textContent = VIEW_META[viewId].title;
    document.querySelectorAll('.bnav-btn').forEach((b) => {
      const active = b.dataset.navBottom === viewId;
      b.className = `bnav-btn flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`;
    });
    saveState(); requestAnimationFrame(resizeCanvases); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const mobileMenuBtn = document.getElementById('btn-mobile-menu');
  const headerActions = document.getElementById('header-actions');
  if (mobileMenuBtn && headerActions) {
    mobileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = headerActions.classList.toggle('mobile-open');
      if (isOpen) {
        headerActions.classList.remove('hidden');
      } else {
        headerActions.classList.add('hidden');
      }
    });
    headerActions.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        if (headerActions.classList.contains('mobile-open')) {
          headerActions.classList.remove('mobile-open');
          headerActions.classList.add('hidden');
        }
      });
    });
    document.addEventListener('click', (e) => {
      if (headerActions.classList.contains('mobile-open') && !headerActions.contains(e.target) && e.target !== mobileMenuBtn) {
        headerActions.classList.remove('mobile-open');
        headerActions.classList.add('hidden');
      }
    });
  }

  // Classroom Projector Mode Toggle
  function updateProjectorBtns() {
    const active = document.body.classList.contains('projector-mode');
    document.querySelectorAll('[data-projector-toggle]').forEach((btn) => {
      btn.textContent = active ? '✕ Thoát trình chiếu' : '🖥️ Trình chiếu';
    });
  }
  document.querySelectorAll('[data-projector-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const active = document.body.classList.toggle('projector-mode');
      updateProjectorBtns();
      showToast(active ? 'Đã bật chế độ trình chiếu lớp học' : 'Đã thoát chế độ trình chiếu', 'info');
      setTimeout(() => requestAnimationFrame(resizeCanvases), 60);
    });
  });

  document.getElementById('btn-back-home').addEventListener('click', () => openView('home'));
  document.querySelectorAll('[data-open-app]').forEach((btn) => btn.addEventListener('click', () => openView(btn.dataset.openApp)));
  document.querySelectorAll('[data-nav-bottom]').forEach((btn) => btn.addEventListener('click', () => openView(btn.dataset.navBottom)));

  function setRing(id, done, total) {
    const el = document.getElementById(id);
    if (!el) return;
    const c = 113.1;
    el.style.strokeDashoffset = c - (c * Math.min(1, done / total));
  }

  function setMiniProgress(appKey, expDone, expTotal, quizDone, quizTotal) {
    const txt = document.getElementById(`mini-text-${appKey}`);
    const pct = document.getElementById(`mini-pct-${appKey}`);
    const bar = document.getElementById(`mini-bar-${appKey}`);
    const totalDone = expDone + quizDone;
    const totalAll = expTotal + quizTotal;
    const p = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;
    if (txt) txt.textContent = `${expDone}/${expTotal} TN • ${quizDone}/${quizTotal} Quiz`;
    if (pct) pct.textContent = `${p}%`;
    if (bar) bar.style.width = `${p}%`;
  }

  function updateDashboardStats() {
    const d = state.doneExps;
    const a1Done = ['a1_tn1', 'a1_tn2', 'a1_tn3', 'a1_tn4'].filter((k) => d[k]).length;
    const a2Done = ['a2_tn1', 'a2_tn2', 'a2_tn3', 'a2_tn4'].filter((k) => d[k]).length;
    const a3Done = ['a3_tn1', 'a3_tn2', 'a3_tn3'].filter((k) => d[k]).length;
    const totalExp = a1Done + a2Done + a3Done;
    const a1Quiz = QUIZZES.app1.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const a2Quiz = QUIZZES.app2.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const a3Quiz = QUIZZES.app3.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const totalCorrect = a1Quiz + a2Quiz + a3Quiz;
    const badges = (a1Done >= 2 ? 1 : 0) + (a2Done >= 2 ? 1 : 0) + (a3Done >= 2 ? 1 : 0);

    document.getElementById('stat-total-exp').textContent = `${totalExp} / 11`;
    document.getElementById('stat-total-exp-pct').textContent = `${Math.round((totalExp / 11) * 100)}%`;
    document.getElementById('bar-total-exp').style.width = `${(totalExp / 11) * 100}%`;
    document.getElementById('stat-total-quiz').textContent = `${totalCorrect} / 15 câu`;
    document.getElementById('bar-total-quiz').style.width = `${(totalCorrect / 15) * 100}%`;
    document.getElementById('stat-total-badges').textContent = `${badges} / 3`;

    document.getElementById('badge-app1-status').textContent = `${a1Done}/4`;
    document.getElementById('badge-app2-status').textContent = `${a2Done}/4`;
    document.getElementById('badge-app3-status').textContent = `${a3Done}/3`;
    setRing('ring-app1', a1Done, 4);
    setRing('ring-app2', a2Done, 4);
    setRing('ring-app3', a3Done, 3);
    setMiniProgress('app1', a1Done, 4, a1Quiz, QUIZZES.app1.length);
    setMiniProgress('app2', a2Done, 4, a2Quiz, QUIZZES.app2.length);
    setMiniProgress('app3', a3Done, 3, a3Quiz, QUIZZES.app3.length);
  }

  /* ======================== CERTIFICATE PNG GENERATOR ======================== */
  function downloadCertificatePng() {
    const d = state.doneExps;
    const totalExp = ['a1_tn1', 'a1_tn2', 'a1_tn3', 'a1_tn4', 'a2_tn1', 'a2_tn2', 'a2_tn3', 'a2_tn4', 'a3_tn1', 'a3_tn2', 'a3_tn3'].filter((k) => d[k]).length;
    if (!state.student.loggedIn || !state.student.name || !state.student.cls) {
      showToast('Hãy nhập Họ tên và Lớp trước khi tải giấy chứng nhận nhé!', 'warn');
      return;
    }
    if (totalExp === 0) {
      showToast('Hãy hoàn thành ít nhất 1 thí nghiệm trước khi tải giấy chứng nhận!', 'warn');
      return;
    }
    const totalCorrect = [...QUIZZES.app1, ...QUIZZES.app2, ...QUIZZES.app3].filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const stuName = state.student.name;
    const stuCls = state.student.cls;
    const dateStr = new Date().toLocaleDateString('vi-VN');

    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 800;
    const ctx = canvas.getContext('2d');

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 1200, 800);
    bg.addColorStop(0, '#eef2ff'); bg.addColorStop(1, '#f0f9ff');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1200, 800);

    // Ornate double border
    ctx.strokeStyle = '#3730a3'; ctx.lineWidth = 14; ctx.strokeRect(28, 28, 1144, 744);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; ctx.strokeRect(48, 48, 1104, 704);

    // Header text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4338ca'; ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.fillText('CỔNG PHÒNG THÍ NGHIỆM ẢO • KHTN 9 • TẠO BỞI CÔ THANH HƯƠNG', 600, 128);
    ctx.fillStyle = '#0f172a'; ctx.font = '900 54px Inter, Arial, sans-serif';
    ctx.fillText('GIẤY CHỨNG NHẬN HOÀN THÀNH', 600, 210);
    ctx.fillStyle = '#64748b'; ctx.font = '600 24px Inter, Arial, sans-serif';
    ctx.fillText('Trân trọng chứng nhận học sinh:', 600, 280);

    // Student Name
    ctx.fillStyle = '#1d4ed8'; ctx.font = '900 62px Inter, Arial, sans-serif';
    ctx.fillText(stuName.toUpperCase(), 600, 365);
    ctx.fillStyle = '#334155'; ctx.font = '700 28px Inter, Arial, sans-serif';
    ctx.fillText(`Lớp: ${stuCls}`, 600, 420);

    // Stats Box
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c7d2fe'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(180, 468, 840, 130, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.font = '800 32px Inter, Arial, sans-serif';
    ctx.fillText(`🧪 ${totalExp} / 11 Thí nghiệm`, 410, 542);
    ctx.fillStyle = '#059669';
    ctx.fillText(`🏆 ${totalCorrect} / 15 Câu trắc nghiệm`, 790, 542);

    // Footer
    ctx.fillStyle = '#475569'; ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.fillText(`Chủ đề: Kim Loại — Ngày cấp: ${dateStr}`, 600, 668);
    ctx.fillStyle = '#4338ca'; ctx.font = '700 24px Inter, Arial, sans-serif';
    ctx.fillText('Giáo viên phụ trách: Cô Thanh Hương', 600, 712);

    const a = document.createElement('a');
    a.download = `chung-nhan-khtn9-${stuName.replace(/\s+/g, '-')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    playSound('chime');
    showToast('Đã tải Giấy chứng nhận (PNG) về máy!', 'success');
  }
  document.getElementById('btn-download-cert').addEventListener('click', downloadCertificatePng);

  /* ======================== MODALS: SERIES, HANDBOOK, REPORT, QR SHARE ======================== */
  function openSeriesModal() {
    const strip = document.getElementById('modal-series-strip');
    const detail = document.getElementById('modal-series-detail');
    const render = (sym) => {
      const cur = SERIES.find((e) => e.sym === sym) || SERIES[3];
      strip.innerHTML = '';
      SERIES.forEach((el) => {
        const b = document.createElement('button');
        b.type = 'button'; b.style.backgroundColor = el.color; b.textContent = el.isDivider ? '(H)' : el.sym;
        b.className = `px-3 py-1.5 rounded-xl text-white font-extrabold text-xs transition ${el.sym === cur.sym ? 'scale-110 ring-2 ring-slate-900 dark:ring-white' : 'opacity-90'}`;
        b.addEventListener('click', () => { playSound('chime'); render(el.sym); });
        strip.appendChild(b);
      });
      detail.innerHTML = `
        <div class="text-base font-extrabold text-indigo-600 dark:text-indigo-400">${cur.sym} — ${cur.vi} <span class="text-xs font-bold text-slate-500">(#${cur.rank}/12)</span></div>
        <div>• <strong>Với khí O₂:</strong> ${cur.o2}</div>
        <div>• <strong>Với nước (H₂O):</strong> ${cur.h2o}</div>
        <div>• <strong>Với acid HCl:</strong> ${cur.hcl}</div>
        <div>• <strong>Phương pháp tách KL:</strong> ${cur.method}</div>
      `;
    };
    render('Mg');
    document.getElementById('modal-series').classList.remove('hidden');
  }

  function openReportModal() {
    const d = state.doneExps;
    const a1Done = ['a1_tn1', 'a1_tn2', 'a1_tn3', 'a1_tn4'].filter((k) => d[k]).length;
    const a2Done = ['a2_tn1', 'a2_tn2', 'a2_tn3', 'a2_tn4'].filter((k) => d[k]).length;
    const a3Done = ['a3_tn1', 'a3_tn2', 'a3_tn3'].filter((k) => d[k]).length;
    const q1 = QUIZZES.app1.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const q2 = QUIZZES.app2.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const q3 = QUIZZES.app3.filter((q) => state.quizAnswers[q.id] === q.ans).length;
    const badges = (a1Done >= 2 ? 1 : 0) + (a2Done >= 2 ? 1 : 0) + (a3Done >= 2 ? 1 : 0);

    document.getElementById('report-student-title').textContent = state.student.name ? `${state.student.avatar} ${state.student.name} — Lớp ${state.student.cls}` : 'Học sinh: Chưa đăng nhập';
    document.getElementById('report-date').textContent = `Ngày xuất phiếu: ${new Date().toLocaleString('vi-VN')}`;
    document.getElementById('report-exp').textContent = `${a1Done + a2Done + a3Done}/11`;
    document.getElementById('report-quiz').textContent = `${q1 + q2 + q3}/15`;
    document.getElementById('report-badges').textContent = `${badges}/3`;
    document.getElementById('report-breakdown').innerHTML = `
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex justify-between"><span><strong>Phòng 1:</strong> Tính chất vật lí KL</span><span>${a1Done}/4 TN • Quiz ${q1}/5</span></div>
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex justify-between"><span><strong>Phòng 2:</strong> Tính chất hóa học KL</span><span>${a2Done}/4 TN • Quiz ${q2}/5</span></div>
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex justify-between"><span><strong>Phòng 3:</strong> Mức độ hoạt động HH</span><span>${a3Done}/3 TN • Quiz ${q3}/5</span></div>
    `;
    document.getElementById('modal-report').classList.remove('hidden');
  }

  function preloadQrCode() {
    const url = window.location.href;
    const img = document.getElementById('qr-share-img');
    const loading = document.getElementById('qr-loading');
    const text = document.getElementById('share-url-text');
    if (text) text.textContent = url;
    if (!img) return;
    const src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;
    if (img.src !== src) {
      img.onload = () => {
        img.classList.remove('opacity-0');
        if (loading) loading.classList.add('hidden');
      };
      img.onerror = () => {
        if (loading) loading.textContent = 'Không tải được QR';
      };
      img.src = src;
    }
  }

  function openShareModal() {
    preloadQrCode();
    document.getElementById('modal-deploy').classList.remove('hidden');
  }

  document.getElementById('btn-copy-link').addEventListener('click', () => {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast('Đã sao chép đường link!', 'success')).catch(() => showToast('Không thể sao chép tự động, hãy copy thủ công.', 'warn'));
    } else {
      showToast('Hãy sao chép đường link phía trên!', 'info');
    }
  });

  function isAntiCheatActive() {
    return (state.view === 'app1' && a1.tab === 'quiz') || (state.view === 'app2' && a2.tab === 'quiz') || (state.view === 'app3' && (a3.tab === 'tn3' || a3.tab === 'quiz'));
  }
  function syncHeaderLocks() {
    const locked = isAntiCheatActive();
    ['btn-series-modal', 'btn-handbook'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.disabled = locked;
      btn.classList.toggle('opacity-40', locked);
      btn.classList.toggle('cursor-not-allowed', locked);
      btn.title = locked ? 'Đã khóa khi làm bài' : (id === 'btn-series-modal' ? 'Dãy hoạt động hóa học tương tác' : 'Sổ tay tra cứu nhanh KHTN 9');
    });
  }
  document.getElementById('btn-series-modal').addEventListener('click', () => {
    if (isAntiCheatActive()) { showToast('🔒 Đã khóa tra cứu Dãy HĐHH khi đang làm bài!', 'warn'); return; }
    openSeriesModal();
  });
  document.getElementById('btn-handbook').addEventListener('click', () => {
    if (isAntiCheatActive()) { showToast('🔒 Đã khóa Sổ tay khi đang làm bài!', 'warn'); return; }
    document.getElementById('modal-handbook').classList.remove('hidden');
  });
  document.getElementById('btn-report').addEventListener('click', openReportModal);
  document.getElementById('btn-print-report').addEventListener('click', () => window.print());
  document.getElementById('btn-deploy-help').addEventListener('click', openShareModal);
  document.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', () => document.getElementById(btn.dataset.closeModal).classList.add('hidden')));

  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'Escape') {
      let closed = false;
      ['modal-series', 'modal-handbook', 'modal-report', 'modal-deploy'].forEach((id) => { const m = document.getElementById(id); if (!m.classList.contains('hidden')) { m.classList.add('hidden'); closed = true; } });
      if (!closed && state.view !== 'home') openView('home');
    } else if (e.key.toLowerCase() === 'r') {
      if (state.view === 'app1' && a1.tab !== 'quiz') setApp1Tab(a1.tab);
      if (state.view === 'app2' && a2.tab !== 'quiz') setApp2Tab(a2.tab);
    }
  });

  /* ======================== PROFILE & ROOM LINKS ======================== */
  const AVATARS = ['🧪', '👩‍🔬', '👨‍🔬', '🔬', '⚗️', '🔥'];
  function renderProfile() {
    const avWrap = document.getElementById('avatar-picker'); avWrap.innerHTML = '';
    AVATARS.forEach((av) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = av;
      b.className = `w-8 h-8 rounded-lg flex items-center justify-center transition ${state.student.avatar === av ? 'bg-white dark:bg-slate-700 ring-2 ring-indigo-500 shadow-sm' : 'hover:bg-white/60'}`;
      b.addEventListener('click', () => { state.student.avatar = av; saveState(); renderProfile(); });
      avWrap.appendChild(b);
    });
    document.getElementById('input-name').value = state.student.name || '';
    document.getElementById('input-class').value = state.student.cls || '';
    const pill = document.getElementById('header-student-pill');
    const loginCard = document.getElementById('student-login-card');
    if (state.student.loggedIn && state.student.name) {
      pill.classList.remove('hidden'); pill.classList.add('inline-flex');
      document.getElementById('header-student-avatar').textContent = state.student.avatar;
      document.getElementById('header-student-name').textContent = `${state.student.name} (${state.student.cls})`;
      if (loginCard) loginCard.classList.add('hidden');
    } else {
      pill.classList.add('hidden'); pill.classList.remove('inline-flex');
      if (loginCard) loginCard.classList.remove('hidden');
    }
  }
  document.getElementById('header-student-pill').addEventListener('click', () => {
    const loginCard = document.getElementById('student-login-card');
    if (loginCard && state.view === 'home') loginCard.classList.toggle('hidden');
  });
  document.getElementById('student-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('input-name').value.trim(), cls = document.getElementById('input-class').value.trim();
    if (!name || !cls) { showToast('Nhập đầy đủ Họ tên và Lớp nhé!', 'warn'); return; }
    state.student = { ...state.student, name, cls, loggedIn: true };
    saveState(); renderProfile(); playSound('chime'); showToast(`Đã lưu hồ sơ ${name} (${cls})!`, 'success');
  });
  document.getElementById('btn-quick-guest').addEventListener('click', () => {
    state.student = { ...state.student, name: state.student.name || 'Học sinh 9A', cls: state.student.cls || '9A1', loggedIn: true };
    saveState(); renderProfile(); playSound('chime'); showToast('Đã vào nhanh! Chọn phòng để thực hành.', 'success');
  });

  const ROOM_LINK_LABELS = { home: 'Cổng Phòng Thí Nghiệm', app1: 'Phòng 1', app2: 'Phòng 2', app3: 'Phòng 3' };
  function renderRoomLinks(roomKey) {
    const container = document.getElementById(`room-links-${roomKey}`); if (!container) return;
    const list = state.roomLinks[roomKey] || [], label = ROOM_LINK_LABELS[roomKey] || roomKey;
    container.className = 'bg-white dark:bg-slate-900 rounded-2xl shadow-soft border border-slate-200/80 dark:border-slate-800 overflow-hidden';
    container.innerHTML = `<div class="px-4 py-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none hover:bg-slate-50 dark:hover:bg-slate-800/40 transition" data-rl-header>
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-sm">🔗</span>
          <span class="text-xs sm:text-sm font-bold truncate">Link app / bài tập riêng — ${escapeHtml(label)}</span>
          <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 shrink-0">${list.length} link</span>
        </div>
        <button data-rl-toggle type="button" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shrink-0">+ Gắn link</button>
      </div>
      <div data-rl-body class="${list.length ? '' : 'hidden'} px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
      <form data-rl-form class="hidden grid sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
        <input data-rl-title type="text" placeholder="Tên app / bài tập" class="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-xs sm:text-sm" />
        <input data-rl-url type="url" placeholder="Dán đường link https://..." class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-xs sm:text-sm" />
        <select data-rl-tag class="sm:col-span-2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-xs font-semibold"><option value="🎮 Trò chơi">🎮 Trò chơi</option><option value="📝 Kiểm tra">📝 Kiểm tra</option><option value="🧪 Thí nghiệm">🧪 Thí nghiệm</option><option value="📄 Tài liệu">📄 Tài liệu</option></select>
        <button type="submit" class="sm:col-span-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Lưu</button>
      </form><div data-rl-grid class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5"></div></div>`;
    const form = container.querySelector('[data-rl-form]'), grid = container.querySelector('[data-rl-grid]'), body = container.querySelector('[data-rl-body]');
    container.querySelector('[data-rl-toggle]').addEventListener('click', (ev) => { ev.stopPropagation(); body.classList.remove('hidden'); form.classList.toggle('hidden'); });
    container.querySelector('[data-rl-header]').addEventListener('click', () => body.classList.toggle('hidden'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('[data-rl-title]').value.trim(), url = container.querySelector('[data-rl-url]').value.trim(), tag = container.querySelector('[data-rl-tag]').value;
      if (!title || !/^https?:\/\//i.test(url)) { showToast('Vui lòng nhập tên và đường link hợp lệ bắt đầu bằng https://', 'warn'); return; }
      if (!Array.isArray(state.roomLinks[roomKey])) state.roomLinks[roomKey] = [];
      state.roomLinks[roomKey].push({ id: 'lk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), title, url, tag });
      saveState(); renderRoomLinks(roomKey); updateDashboardStats(); playSound('chime'); showToast(`Đã gắn link app "${title}"!`, 'success');
    });
    if (!list.length) { grid.innerHTML = '<div class="text-xs text-slate-400 col-span-full">Chưa có link app riêng nào.</div>'; return; }
    list.forEach((item) => {
      const safeUrl = /^https?:\/\//i.test(item.url) ? item.url : '#';
      const card = document.createElement('div');
      card.className = 'p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2';
      card.innerHTML = `<div class="min-w-0"><div class="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">${escapeHtml(item.tag)}</div><a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-bold hover:underline block truncate">${escapeHtml(item.title)} ↗</a></div><button type="button" class="text-xs px-2 py-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-500 font-bold" title="Xóa">✕</button>`;
      card.querySelector('button').addEventListener('click', () => { state.roomLinks[roomKey] = state.roomLinks[roomKey].filter((x) => x.id !== item.id); saveState(); renderRoomLinks(roomKey); updateDashboardStats(); });
      grid.appendChild(card);
    });
  }
  function renderAllRoomLinks() { ['home', 'app1', 'app2', 'app3'].forEach(renderRoomLinks); }

  /* ======================== PHÒNG 1 LOGIC ======================== */
  const a1 = { tab: 'tn1', metal: 'Au', hits: 0, hammerAnim: 0, wire: false, micro: false, circuitClosed: false, eOffset: 0, heatOn: false, heatT: 0, lightAngle: 35, furnaceT: 25 };
  function makeMetalBtns(keys, cur, activeClass = 'bg-sky-600 text-white border-sky-600') {
    return `<div class="flex flex-wrap gap-1.5">${keys.map((k) => { const m = METAL_PHYS[k]; return `<button data-mpick="${k}" type="button" class="px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${cur === k ? activeClass : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-sky-400'}"><span class="w-2.5 h-2.5 rounded-full border border-black/20" style="background:${m.color}"></span>${k}</button>`; }).join('')}</div>`;
  }
  function setApp1Tab(tab) {
    a1.tab = tab; if (typeof syncHeaderLocks === 'function') syncHeaderLocks(); a1.hits = 0; a1.wire = false; a1.heatOn = false; a1.heatT = 0; a1.circuitClosed = false;
    document.querySelectorAll('.a1-tab').forEach((b) => { const act = b.dataset.a1 === tab; b.className = `a1-tab shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition ${act ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`; });
    document.getElementById('app1-lab-area').classList.toggle('hidden', tab === 'quiz');
    document.getElementById('app1-quiz-area').classList.toggle('hidden', tab !== 'quiz');
    if (tab === 'quiz') { renderQuizBlock('app1', 'app1-quiz-area'); return; }
    renderStepBox(`a1_${tab}`, 'a1-poe-box');
    const ctrl = document.getElementById('a1-controls'), title = document.getElementById('a1-exp-title'), obs = document.getElementById('a1-obs'), eq = document.getElementById('a1-eq'), badge = document.getElementById('a1-stage-badge');
    badge.textContent = 'SẴN SÀNG';
    const updatePhysInfo = () => { const m = METAL_PHYS[a1.metal]; obs.textContent = m.note; eq.textContent = `${m.name} (${a1.metal}) | Dẫn điện: ${m.condElec}% | Dẻo: ${m.mall}% | Tnc: ${m.melt} °C | D: ${m.density} g/cm³`; };
    if (tab === 'tn1') {
      if (!['Au', 'Cu', 'Al', 'Fe', 'Pb', 'S'].includes(a1.metal)) a1.metal = 'Au';
      title.textContent = 'TN1: Tính dẻo — Đập búa & Kéo sợi';
      ctrl.innerHTML = '';
      updatePhysInfo();
    } else if (tab === 'tn2') {
      if (!['Ag', 'Cu', 'Au', 'Al', 'Fe', 'Pb', 'S'].includes(a1.metal)) a1.metal = 'Cu';
      title.textContent = 'TN2: Mạch điện kiểm tra độ dẫn điện';
      ctrl.innerHTML = '';
      updatePhysInfo();
    } else if (tab === 'tn3') {
      title.textContent = 'TN3: Đun đồng thời 4 thanh dẫn nhiệt';
      ctrl.innerHTML = '';
      obs.textContent = 'Châm đèn cồn trong khung mô phỏng để đun nóng cùng lúc 4 thanh Cu, Al, Fe và Thủy tinh, quan sát thứ tự ghim sáp rơi.';
      eq.textContent = 'Hãy châm đèn cồn để quan sát và rút ra thứ tự dẫn nhiệt.';
    } else if (tab === 'tn4') {
      a1.metal = 'Pb';
      title.textContent = 'TN4: Ánh kim & Lò nung nóng chảy';
      ctrl.innerHTML = `<div class="flex items-center gap-2 text-xs font-bold"><span>Ánh sáng:</span><input id="a1-ang-slider" type="range" min="10" max="90" value="${a1.lightAngle}" class="w-24 sm:w-32 accent-amber-500" /><span id="a1-ang-lbl">${a1.lightAngle}%</span></div><div class="flex items-center gap-2 text-xs font-bold"><span>Lò nung:</span><input id="a1-tmp-slider" type="range" min="25" max="3600" step="25" value="${a1.furnaceT}" class="w-28 sm:w-40 accent-rose-500" /><span id="a1-tmp-lbl">${a1.furnaceT} °C</span></div>`;
      document.getElementById('a1-ang-slider').addEventListener('input', (e) => { a1.lightAngle = Number(e.target.value); document.getElementById('a1-ang-lbl').textContent = `${a1.lightAngle}%`; markExpRun('a1_tn4'); });
      document.getElementById('a1-tmp-slider').addEventListener('input', (e) => { a1.furnaceT = Number(e.target.value); document.getElementById('a1-tmp-lbl').textContent = `${a1.furnaceT} °C`; badge.textContent = a1.furnaceT >= METAL_PHYS[a1.metal].melt ? '🔥 ĐÃ NÓNG CHẢY!' : 'THỂ RẮN'; markExpRun('a1_tn4'); });
      updatePhysInfo();
    }
    requestAnimationFrame(resizeCanvases);
  }
  document.querySelectorAll('.a1-tab').forEach((b) => b.addEventListener('click', () => setApp1Tab(b.dataset.a1)));
  document.getElementById('a1-reset').addEventListener('click', () => setApp1Tab(a1.tab));

  /* ======================== PHÒNG 2 LOGIC (WITH LAMP & MICRO VIEW) ======================== */
  const a2 = { tab: 'tn1', reagent: 'O2', sample: null, ignited: false, t: 0, waterLayer: true, cracked: false, dangerNa: false, pink: 0, hclDropped: false, hclT: 0, matchTested: false, saltPair: 'FeCu', saltP: 0, saltActive: false, micro: false, particles: [] };
  function setApp2Tab(tab) {
    a2.tab = tab; a2.sample = null; a2.ignited = false; a2.t = 0; a2.cracked = false; a2.pink = 0; a2.hclDropped = false; a2.hclT = 0; a2.matchTested = false; a2.saltActive = false; a2.saltP = 0; a2.particles = [];
    document.querySelectorAll('.a2-tab').forEach((b) => { const act = b.dataset.a2 === tab; b.className = `a2-tab shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition ${act ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`; });
    document.getElementById('app2-lab-area').classList.toggle('hidden', tab === 'quiz');
    document.getElementById('app2-quiz-area').classList.toggle('hidden', tab !== 'quiz');
    if (tab === 'quiz') { renderQuizBlock('app2', 'app2-quiz-area'); return; }
    renderStepBox(`a2_${tab}`, 'a2-poe-box');
    const ctrl = document.getElementById('a2-controls'), title = document.getElementById('a2-exp-title'), obs = document.getElementById('a2-obs'), eq = document.getElementById('a2-eq'), badge = document.getElementById('a2-stage-badge');
    eq.textContent = 'Chưa có phản ứng xảy ra.'; badge.textContent = 'SẴN SÀNG';
    if (tab === 'tn1') {
      title.textContent = 'TN1: Kim loại tác dụng với Phi kim (O₂, Cl₂, S)';
      obs.textContent = 'Chọn bình khí ở góc trên phải, kéo thỏi kim loại ở góc trái thả vào bình, rồi kéo Đèn cồn lại gần để mồi lửa!';
      ctrl.innerHTML = '';
    } else if (tab === 'tn2') {
      title.textContent = 'TN2: Kim loại tác dụng với Nước (+ Phenolphthalein)';
      obs.textContent = 'Kéo thỏi K, Na, Ca, Al hoặc Fe ở khay góc trên trái thả vào chậu nước có sẵn phenolphthalein.';
      ctrl.innerHTML = '';
    } else if (tab === 'tn3') {
      title.textContent = 'TN3: So sánh Mg, Al, Fe, Cu trong dung dịch HCl';
      obs.textContent = 'Bấm nút trong khung mô phỏng để thả đồng loạt 4 ống, thử khí H₂ hoặc bật vi mô ion.';
      ctrl.innerHTML = '';
    } else if (tab === 'tn4') {
      title.textContent = 'TN4: Phản ứng đẩy kim loại khỏi dung dịch Muối';
      obs.textContent = 'Chọn cặp muối và bấm Nhúng thanh KL ngay trong khung mô phỏng để quan sát.';
      ctrl.innerHTML = '';
    }
    requestAnimationFrame(resizeCanvases);
  }
  document.querySelectorAll('.a2-tab').forEach((b) => b.addEventListener('click', () => setApp2Tab(b.dataset.a2)));
  document.getElementById('a2-reset').addEventListener('click', () => setApp2Tab(a2.tab));

  /* ======================== PHÒNG 3 LOGIC ======================== */
  const a3 = { tab: 'tn1', selectedEl: 'Mg', reagent: 'HCl', metals: ['Mg', 'Zn', 'Fe', 'Cu'], running: false, raceT: 0, particles: [], matrix: {}, sortLvl: 0, sortPool: [], sortSlots: [], sortMsg: null };
  function renderApp3Strip() {
    const strip = document.getElementById('a3-series-strip'); strip.innerHTML = '';
    SERIES.forEach((el) => {
      const btn = document.createElement('button'); btn.type = 'button'; btn.style.backgroundColor = el.color;
      btn.textContent = el.isDivider ? '(H)' : el.sym;
      btn.className = `px-2.5 py-1.5 rounded-xl text-white font-extrabold text-xs shadow transition ${a3.selectedEl === el.sym ? 'scale-110 ring-2 ring-slate-900 dark:ring-white' : 'opacity-90 hover:opacity-100'}`;
      btn.addEventListener('click', () => { a3.selectedEl = el.sym; renderApp3Strip(); playSound('chime'); });
      strip.appendChild(btn);
    });
    const cur = SERIES.find((e) => e.sym === a3.selectedEl) || SERIES[3];
    document.getElementById('a3-el-info').innerHTML = `<strong>${cur.sym} — ${cur.vi}</strong> (#${cur.rank}/12) &nbsp;|&nbsp; H₂O: <strong>${cur.h2o}</strong> &nbsp;|&nbsp; HCl: <strong>${cur.hcl}</strong> &nbsp;|&nbsp; Tách KL: <strong>${cur.method}</strong>`;
  }
  document.getElementById('a3-mnemonic-btn').addEventListener('click', () => document.getElementById('a3-mnemonic-box').classList.toggle('hidden'));
  function renderRaceSelects() {
    const choices = ['K', 'Na', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag'], wrap = document.getElementById('a3-race-selects');
    wrap.innerHTML = a3.metals.map((m, idx) => `<div class="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"><div class="text-[10px] font-bold text-slate-500">Ống ${idx + 1}</div><select data-ridx="${idx}" class="w-full text-xs font-extrabold bg-transparent focus:outline-none mt-0.5 cursor-pointer">${choices.map((c) => `<option value="${c}" ${c === m ? 'selected' : ''} class="text-slate-900">${c}</option>`).join('')}</select></div>`).join('');
    wrap.querySelectorAll('select').forEach((sel) => sel.addEventListener('change', (e) => { a3.metals[Number(sel.dataset.ridx)] = e.target.value; a3.running = false; a3.raceT = 0; a3.particles = []; }));
  }
  function getRaceRate(m) {
    if (a3.reagent === 'HCl') return { K: 22, Na: 20, Ca: 17, Mg: 14, Al: 10.5, Zn: 7.5, Fe: 3.8, Cu: 0, Ag: 0 }[m] || 0;
    return { K: 18, Na: 14, Ca: 7, Mg: 1.5, Al: 0, Zn: 0, Fe: 0, Cu: 0, Ag: 0 }[m] || 0;
  }
  function renderMatrix() {
    const metals = ['Mg', 'Fe', 'Cu', 'Ag'], salts = [{ k: 'Mg', l: 'dd MgSO₄' }, { k: 'Fe', l: 'dd FeSO₄' }, { k: 'Cu', l: 'dd CuSO₄' }, { k: 'Ag', l: 'dd AgNO₃' }];
    let html = `<table class="w-full min-w-[460px] text-center border-collapse"><thead><tr><th class="p-2 text-xs font-bold text-slate-500">KL \\ Muối</th>${salts.map((s) => `<th class="p-2 text-xs font-bold bg-slate-100 dark:bg-slate-800">${s.l}</th>`).join('')}<th class="p-2 text-xs font-bold text-amber-600">Số lần đẩy</th></tr></thead><tbody>`;
    metals.forEach((m) => {
      let cnt = 0; html += `<tr class="border-t border-slate-200 dark:border-slate-800"><td class="p-2 font-extrabold text-sm">${m}</td>`;
      salts.forEach((s) => { const key = `${m}_${s.k}`, done = a3.matrix[key], push = RANK_MAP[m] < RANK_MAP[s.k]; if (done && push) cnt++; html += `<td class="p-1.5"><button data-mx="${m}_${s.k}" type="button" class="w-full py-2 px-2 rounded-xl text-xs font-bold border transition inline-flex items-center justify-center gap-1 ${!done ? 'bg-slate-50 dark:bg-slate-800 border-dashed border-slate-300 dark:border-slate-600 text-slate-400' : push ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300'}">${!done ? 'Thử' : push ? '✓ Đẩy KL' : '<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg><span>Không PƯ</span>'}</button></td>`; });
      html += `<td class="p-2 font-extrabold text-amber-600">${cnt}</td></tr>`;
    });
    const doneCnt = Object.keys(a3.matrix).length;
    html += doneCnt >= 8
      ? '</tbody></table><p class="text-xs text-slate-500 mt-3">Kết luận: Số lần đẩy muối giảm dần <strong>Mg (3) &gt; Fe (2) &gt; Cu (1) &gt; Ag (0)</strong>.</p>'
      : '</tbody></table><p class="text-xs text-slate-500 mt-3">💡 Hãy thử các ô trong bảng (hoặc bấm "Chạy toàn bộ") để rút ra thứ tự giảm dần số lần đẩy muối.</p>';
    const c = document.getElementById('a3-matrix-container'); c.innerHTML = html;
    c.querySelectorAll('[data-mx]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.mx; a3.matrix[k] = true; const [m, s] = k.split('_'); markExpRun('a3_tn2'); playSound(RANK_MAP[m] < RANK_MAP[s] ? 'chime' : 'pop'); renderMatrix(); }));
  }
  const SORT_LVLS = [{ name: 'Vòng 1 (4 KL)', items: ['Fe', 'Cu', 'Mg', 'Ag'] }, { name: 'Vòng 2 (6 KL)', items: ['Zn', 'Na', 'Au', 'Fe', 'Cu', 'Al'] }, { name: 'Vòng 3 (8 KL)', items: ['Pb', 'K', 'Ag', 'Mg', 'Fe', 'Ca', 'Cu', 'Zn'] }];
  function initSort(lvl) { a3.sortLvl = lvl; const arr = [...SORT_LVLS[lvl].items]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } a3.sortPool = arr; a3.sortSlots = Array(arr.length).fill(null); a3.sortMsg = null; }
  function renderSortGame() {
    const wrap = document.getElementById('app3-tn3-area');
    wrap.innerHTML = `<div id="a3-tn3-poe-box" class="pb-3 border-b border-slate-200 dark:border-slate-800"></div>
      <div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="text-sm sm:text-base font-extrabold">TN3: Game sắp xếp dãy hoạt động (Mạnh → Yếu)</h3><p class="text-xs text-slate-500">Chạm thẻ bên trên để xếp vào ô; chạm vào ô đã xếp để trả lại. <em>(Thanh tra cứu đã được ẩn khi làm bài)</em></p></div><div class="flex gap-1.5">${SORT_LVLS.map((l, i) => `<button data-slvl="${i}" type="button" class="px-2.5 py-1.5 rounded-xl text-xs font-bold border ${a3.sortLvl === i ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">${l.name}</button>`).join('')}</div></div>
      <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 min-h-[64px] flex flex-wrap gap-2">${a3.sortPool.length ? a3.sortPool.map((s, i) => `<button data-spick="${i}" type="button" class="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-amber-400 font-extrabold text-sm shadow-sm hover:-translate-y-0.5 transition">${s}</button>`).join('') : '<span class="text-xs font-semibold text-emerald-600">Đã xếp đủ thẻ! Hãy bấm Kiểm tra.</span>'}</div>
      <div class="flex justify-between text-[11px] font-extrabold text-slate-500"><span>← MẠNH NHẤT</span><span>YẾU NHẤT →</span></div>
      <div class="flex flex-wrap gap-2">${a3.sortSlots.map((s, idx) => `<button data-slot="${idx}" type="button" class="min-w-[62px] h-14 px-3 rounded-xl border-2 flex flex-col items-center justify-center transition ${s ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white border-amber-600' : 'bg-slate-100 dark:bg-slate-800 border-dashed border-slate-300 dark:border-slate-600 text-slate-400'}"><span class="text-[10px] opacity-80">#${idx + 1}</span><span class="font-extrabold text-sm">${s || '?'}</span></button>`).join('')}</div>
      ${a3.sortMsg ? `<div class="p-3 rounded-xl text-xs sm:text-sm font-bold ${a3.sortMsg.ok ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'}">${a3.sortMsg.txt}</div>` : ''}
      <div class="flex gap-2"><button id="a3-sort-check" type="button" class="btn-primary-cta flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold">✓ Kiểm tra đáp án</button><button id="a3-sort-reset" type="button" class="btn-secondary-ghost inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M20 20v-5h-5M5.6 15A8 8 0 0 0 18.4 18M18.4 9A8 8 0 0 0 5.6 6"/></svg> Trộn lại</button></div>`;
    wrap.querySelectorAll('[data-slvl]').forEach((b) => b.addEventListener('click', () => { initSort(Number(b.dataset.slvl)); renderSortGame(); }));
    wrap.querySelectorAll('[data-spick]').forEach((b) => b.addEventListener('click', () => { const empty = a3.sortSlots.findIndex((x) => !x); if (empty === -1) return; const [sym] = a3.sortPool.splice(Number(b.dataset.spick), 1); a3.sortSlots[empty] = sym; a3.sortMsg = null; playSound('chime'); renderSortGame(); }));
    wrap.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.slot); if (!a3.sortSlots[i]) return; a3.sortPool.push(a3.sortSlots[i]); a3.sortSlots[i] = null; a3.sortMsg = null; renderSortGame(); }));
    document.getElementById('a3-sort-reset').addEventListener('click', () => { initSort(a3.sortLvl); renderSortGame(); });
    document.getElementById('a3-sort-check').addEventListener('click', () => {
      if (a3.sortSlots.some((x) => !x)) { showToast('Hãy xếp hết thẻ vào ô trước khi kiểm tra!', 'warn'); return; }
      const ans = [...a3.sortSlots].sort((x, y) => RANK_MAP[x] - RANK_MAP[y]);
      if (a3.sortSlots.every((v, i) => v === ans[i])) { a3.sortMsg = { ok: true, txt: `🎉 Chính xác tuyệt đối! Thứ tự đúng: ${ans.join(' > ')}` }; markExpRun('a3_tn3'); playSound('chime'); fireConfetti(); }
      else { a3.sortMsg = { ok: false, txt: `Chưa đúng! Gợi ý bắt đầu bằng "${ans[0]} > ${ans[1]} ..."` }; playSound('pop'); }
      renderSortGame();
    });
    renderStepBox('a3_tn3', 'a3-tn3-poe-box');
  }
  function setApp3Tab(tab) {
    a3.tab = tab; if (typeof syncHeaderLocks === 'function') syncHeaderLocks();
    const stripCard = document.getElementById('a3-series-strip')?.parentElement;
    if (stripCard) stripCard.classList.toggle('hidden', tab === 'tn3' || tab === 'quiz');
    document.querySelectorAll('.a3-tab').forEach((b) => { const act = b.dataset.a3 === tab; b.className = `a3-tab shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition ${act ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`; });
    document.getElementById('app3-tn1-area').classList.toggle('hidden', tab !== 'tn1');
    document.getElementById('app3-tn2-area').classList.toggle('hidden', tab !== 'tn2');
    document.getElementById('app3-tn3-area').classList.toggle('hidden', tab !== 'tn3');
    document.getElementById('app3-quiz-area').classList.toggle('hidden', tab !== 'quiz');
    if (tab === 'tn1') { renderRaceSelects(); renderStepBox('a3_tn1', 'a3-tn1-poe-box'); requestAnimationFrame(resizeCanvases); }
    if (tab === 'tn2') { renderMatrix(); renderStepBox('a3_tn2', 'a3-tn2-poe-box'); }
    if (tab === 'tn3') { if (!a3.sortPool.length && a3.sortSlots.every((x) => !x)) initSort(0); renderSortGame(); }
    if (tab === 'quiz') renderQuizBlock('app3', 'app3-quiz-area');
  }
  document.querySelectorAll('.a3-tab').forEach((b) => b.addEventListener('click', () => setApp3Tab(b.dataset.a3)));
  document.getElementById('a3-preset-hcl').addEventListener('click', () => { a3.reagent = 'HCl'; a3.metals = ['Mg', 'Zn', 'Fe', 'Cu']; a3.running = false; a3.raceT = 0; a3.particles = []; document.getElementById('a3-preset-hcl').className = 'px-3.5 py-2 rounded-xl text-xs font-bold border bg-amber-500 text-white border-amber-500'; document.getElementById('a3-preset-h2o').className = 'px-3.5 py-2 rounded-xl text-xs font-bold border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'; renderRaceSelects(); });
  document.getElementById('a3-preset-h2o').addEventListener('click', () => { a3.reagent = 'H2O'; a3.metals = ['K', 'Na', 'Ca', 'Fe']; a3.running = false; a3.raceT = 0; a3.particles = []; document.getElementById('a3-preset-h2o').className = 'px-3.5 py-2 rounded-xl text-xs font-bold border bg-sky-500 text-white border-sky-500'; document.getElementById('a3-preset-hcl').className = 'px-3.5 py-2 rounded-xl text-xs font-bold border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'; renderRaceSelects(); });
  document.getElementById('a3-race-start').addEventListener('click', () => { a3.running = true; a3.raceT = 0; a3.particles = []; markExpRun('a3_tn1'); playSound('fizz'); document.getElementById('a3-stage-badge').textContent = `ĐANG ĐUA TRONG ${a3.reagent}`; const order = [...a3.metals].sort((x, y) => RANK_MAP[x] - RANK_MAP[y]); document.getElementById('a3-race-obs').textContent = `Thứ tự tốc độ thoát khí H₂ dự kiến: ${order.join(' > ')}.`; });
  document.getElementById('a3-race-reset').addEventListener('click', () => { a3.running = false; a3.raceT = 0; a3.particles = []; document.getElementById('a3-stage-badge').textContent = 'SẴN SÀNG'; });
  document.getElementById('a3-matrix-all').addEventListener('click', () => { ['Mg', 'Fe', 'Cu', 'Ag'].forEach((m) => ['Mg', 'Fe', 'Cu', 'Ag'].forEach((s) => { a3.matrix[`${m}_${s}`] = true; })); markExpRun('a3_tn2'); playSound('chime'); renderMatrix(); });
  document.getElementById('a3-matrix-clear').addEventListener('click', () => { a3.matrix = {}; renderMatrix(); });

  /* ======================== PHÒNG 4 LOGIC ======================== */
  const a4 = { tab: 'tn1', compound: 'Al2O3', cryolite: true, elecOn: false, elecLevel: 0, thermMode: 'blast', blastOn: false, blastTemp: 25, blastIron: 0, tubeGas: 'H2', tubeP: 0, hydroP: 0, hydroOn: false, particles: [], gameIdx: 0, gameScore: 0, gameAns: null };
  const EXTRACT_GAME = [
    { ore: 'Quặng Bauxite (Al₂O₃)', ans: 'dpnc', exp: 'Nhôm (Al) là kim loại mạnh → Điện phân nóng chảy có Cryolite!' },
    { ore: 'Quặng Hematite (Fe₂O₃)', ans: 'nhiet', exp: 'Sắt (Fe) trung bình → Nhiệt luyện khử bằng CO trong lò cao.' },
    { ore: 'Muối ăn (NaCl)', ans: 'dpnc', exp: 'Natri (Na) rất mạnh → Điện phân nóng chảy NaCl.' },
    { ore: 'Dung dịch CuSO₄ từ quặng đồng nghèo', ans: 'thuy', exp: 'Đồng (Cu) yếu → Thủy luyện (dùng Fe đẩy Cu).' },
    { ore: 'Oxide kẽm (ZnO)', ans: 'nhiet', exp: 'Kẽm (Zn) trung bình → Khử ZnO bằng C/CO ở t° cao.' },
    { ore: 'Cát vàng tự nhiên chứa hạt Au', ans: 'cohoc', exp: 'Vàng (Au) tồn tại dạng đơn chất → Đãi / Tách cơ học!' },
  ];
  function renderApp4Game() {
    const box = document.getElementById('app4-game-area');
    if (a4.gameIdx >= EXTRACT_GAME.length) {
      box.innerHTML = `<div class="text-center py-4 space-y-3"><div class="text-4xl">🏆</div><div class="font-extrabold text-lg">Hoàn thành! Điểm của bạn: ${a4.gameScore}/${EXTRACT_GAME.length}</div><button id="a4-game-retry" type="button" class="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold">↺ Chơi lại</button></div>`;
      document.getElementById('a4-game-retry').addEventListener('click', () => { a4.gameIdx = 0; a4.gameScore = 0; a4.gameAns = null; renderApp4Game(); }); return;
    }
    const q = EXTRACT_GAME[a4.gameIdx], opts = [['dpnc', '⚡ Điện phân nóng chảy'], ['nhiet', '🔥 Nhiệt luyện (C, CO, H₂)'], ['thuy', '💧 Thủy luyện'], ['cohoc', '🪙 Đãi / Cơ học']];
    box.innerHTML = `<div class="flex items-center justify-between text-xs font-bold"><span class="text-rose-600">🎯 Thử thách chọn phương pháp tách — Câu ${a4.gameIdx + 1}/${EXTRACT_GAME.length}</span><span class="text-emerald-600">Điểm: ${a4.gameScore}</span></div>
      <div class="font-extrabold text-base">Tách kim loại từ: <span class="text-indigo-600 dark:text-indigo-400">${q.ore}</span></div>
      <div class="grid sm:grid-cols-4 gap-2">${opts.map(([k, lbl]) => { let cls = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-rose-400'; if (a4.gameAns) { if (k === q.ans) cls = 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-500 text-emerald-800 dark:text-emerald-200'; else if (k === a4.gameAns) cls = 'bg-rose-100 dark:bg-rose-950/70 border-rose-500 text-rose-700 dark:text-rose-200'; } return `<button data-eg="${k}" ${a4.gameAns ? 'disabled' : ''} type="button" class="p-2.5 rounded-xl border text-xs font-bold transition ${cls}">${lbl}</button>`; }).join('')}</div>
      ${a4.gameAns ? `<div class="text-xs p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 flex flex-wrap items-center justify-between gap-2"><span>${q.exp}</span><button id="a4-game-next" type="button" class="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold">Tiếp →</button></div>` : ''}`;
    box.querySelectorAll('[data-eg]').forEach((b) => b.addEventListener('click', () => { a4.gameAns = b.dataset.eg; if (a4.gameAns === q.ans) { a4.gameScore++; playSound('chime'); if (a4.gameScore === EXTRACT_GAME.length) fireConfetti(); } else playSound('pop'); renderApp4Game(); }));
    const nxt = document.getElementById('a4-game-next'); if (nxt) nxt.addEventListener('click', () => { a4.gameIdx++; a4.gameAns = null; renderApp4Game(); });
  }
  function setApp4Tab(tab) {
    a4.tab = tab; a4.elecOn = false; a4.elecLevel = 0; a4.blastOn = false; a4.blastTemp = 25; a4.blastIron = 0; a4.hydroOn = false; a4.hydroP = 0; a4.particles = [];
    document.querySelectorAll('.a4-tab').forEach((b) => { const act = b.dataset.a4 === tab; b.className = `a4-tab shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition ${act ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`; });
    document.getElementById('app4-lab-area').classList.toggle('hidden', tab === 'quiz');
    document.getElementById('app4-game-area').classList.toggle('hidden', tab !== 'tn3');
    document.getElementById('app4-quiz-area').classList.toggle('hidden', tab !== 'quiz');
    if (tab === 'quiz') { renderQuizBlock('app4', 'app4-quiz-area'); return; }
    renderStepBox(`a4_${tab}`, 'a4-poe-box');
    const ctrl = document.getElementById('a4-controls'), title = document.getElementById('a4-exp-title'), obs = document.getElementById('a4-obs'), eq = document.getElementById('a4-eq'), badge = document.getElementById('a4-stage-badge');
    badge.textContent = 'SẴN SÀNG';
    if (tab === 'tn1') {
      title.textContent = 'TN1: Bể điện phân nóng chảy (Al₂O₃ / NaCl)';
      ctrl.innerHTML = `<div class="grid grid-cols-2 gap-1.5"><button data-cp="Al2O3" type="button" class="py-2 rounded-xl text-xs font-bold border ${a4.compound === 'Al2O3' ? 'bg-violet-600 text-white border-violet-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">Bauxite (Al₂O₃)</button><button data-cp="NaCl" type="button" class="py-2 rounded-xl text-xs font-bold border ${a4.compound === 'NaCl' ? 'bg-violet-600 text-white border-violet-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">Muối ăn (NaCl)</button></div>
        ${a4.compound === 'Al2O3' ? `<label class="flex items-center gap-2 text-xs font-semibold bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 p-2 rounded-xl border border-violet-200 dark:border-violet-800 cursor-pointer"><input id="a4-cryo-chk" type="checkbox" ${a4.cryolite ? 'checked' : ''} /> Thêm Cryolite (hạ Tnc: 2050 °C → ~950 °C)</label>` : ''}
        <button id="a4-elec-btn" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-bold">⚡ Bật nguồn điện một chiều (DC)</button>`;
      obs.textContent = a4.compound === 'Al2O3' ? 'Al³⁺ di chuyển về cực âm (cathode) thu Al lỏng lắng đáy bể.' : 'Na⁺ nhận electron ở cực âm thu Na lỏng. Cực dương thoát khí Cl₂.';
      eq.textContent = a4.compound === 'Al2O3' ? '2Al₂O₃ →(đpnc, criolit) 4Al + 3O₂↑' : '2NaCl →(đpnc) 2Na + Cl₂↑';
      ctrl.querySelectorAll('[data-cp]').forEach((b) => b.addEventListener('click', () => { a4.compound = b.dataset.cp; setApp4Tab('tn1'); }));
      const cc = document.getElementById('a4-cryo-chk'); if (cc) cc.addEventListener('change', (e) => { a4.cryolite = e.target.checked; });
      document.getElementById('a4-elec-btn').addEventListener('click', () => { a4.elecOn = !a4.elecOn; if (a4.elecOn) { markExpRun('a4_tn1'); playSound('fizz'); if (a4.compound === 'Al2O3' && !a4.cryolite) showToast('Nhớ thêm Cryolite để tiết kiệm năng lượng!', 'warn'); } document.getElementById('a4-elec-btn').textContent = a4.elecOn ? '⏻ Tắt nguồn điện' : '⚡ Bật nguồn điện một chiều (DC)'; badge.textContent = a4.elecOn ? `ĐANG ĐIỆN PHÂN ${a4.compound}` : 'ĐÃ TẮT NGUỒN'; });
    } else if (tab === 'tn2') {
      title.textContent = 'TN2: Nhiệt luyện (Lò cao & Ống khử CuO)';
      ctrl.innerHTML = `<div class="grid grid-cols-2 gap-1.5"><button data-tm="blast" type="button" class="py-2 rounded-xl text-xs font-bold border ${a4.thermMode === 'blast' ? 'bg-orange-600 text-white border-orange-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">🏭 Lò cao (Fe₂O₃)</button><button data-tm="tube" type="button" class="py-2 rounded-xl text-xs font-bold border ${a4.thermMode === 'tube' ? 'bg-orange-600 text-white border-orange-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">🧪 Khử CuO (H₂/CO)</button></div>
        ${a4.thermMode === 'blast' ? `<button id="a4-blast-btn" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 text-white text-xs font-bold">🔥 Thổi gió nóng vận hành lò cao</button>` : `<div class="grid grid-cols-2 gap-1.5"><button data-gas="H2" type="button" class="py-1.5 rounded-xl text-xs font-bold border ${a4.tubeGas === 'H2' ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">Khí H₂</button><button data-gas="CO" type="button" class="py-1.5 rounded-xl text-xs font-bold border ${a4.tubeGas === 'CO' ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">Khí CO</button></div><label class="block text-xs font-bold">Tiến trình nung khử CuO: <span id="a4-tubep-lbl">${a4.tubeP}%</span></label><input id="a4-tubep-sl" type="range" min="0" max="100" value="${a4.tubeP}" class="w-full accent-orange-500" />`}`;
      ctrl.querySelectorAll('[data-tm]').forEach((b) => b.addEventListener('click', () => { a4.thermMode = b.dataset.tm; setApp4Tab('tn2'); }));
      if (a4.thermMode === 'blast') {
        obs.textContent = 'Than cốc cháy tạo khí CO khử Fe₂O₃ thành sắt.'; eq.textContent = 'Fe₂O₃ + 3CO →(t°) 2Fe + 3CO₂↑';
        document.getElementById('a4-blast-btn').addEventListener('click', () => { a4.blastOn = !a4.blastOn; if (a4.blastOn) { markExpRun('a4_tn2'); playSound('fizz'); } document.getElementById('a4-blast-btn').textContent = a4.blastOn ? '⏸ Tạm dừng thổi gió' : '🔥 Tiếp tục thổi gió nóng'; });
      } else {
        obs.textContent = a4.tubeGas === 'H2' ? 'Bột CuO đen chuyển sang đỏ gạch (Cu), xuất hiện giọt H₂O.' : 'Bột CuO đen chuyển sang đỏ gạch (Cu), khí CO₂ làm đục nước vôi trong!';
        eq.textContent = a4.tubeGas === 'H2' ? 'CuO + H₂ →(t°) Cu + H₂O' : 'CuO + CO →(t°) Cu + CO₂↑';
        ctrl.querySelectorAll('[data-gas]').forEach((b) => b.addEventListener('click', () => { a4.tubeGas = b.dataset.gas; a4.tubeP = 0; setApp4Tab('tn2'); }));
        document.getElementById('a4-tubep-sl').addEventListener('input', (e) => { a4.tubeP = Number(e.target.value); document.getElementById('a4-tubep-lbl').textContent = `${a4.tubeP}%`; if (a4.tubeP > 30) markExpRun('a4_tn2'); badge.textContent = a4.tubeP > 50 ? 'ĐÃ TẠO Cu ĐỎ GẠCH' : 'ĐANG KHỬ CuO ĐEN'; });
      }
    } else if (tab === 'tn3') {
      title.textContent = 'TN3: Thủy luyện tách Đồng & Tái chế kim loại';
      obs.textContent = 'Ngâm phoi sắt (Fe) vào bể chứa dung dịch CuSO₄.'; eq.textContent = 'Fe + CuSO₄ → FeSO₄ + Cu↓';
      ctrl.innerHTML = `<button id="a4-hydro-btn" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-bold">💧 Thả phoi sắt (Fe) vào bể CuSO₄</button>`;
      document.getElementById('a4-hydro-btn').addEventListener('click', () => { a4.hydroOn = true; a4.hydroP = 0; markExpRun('a4_tn3'); playSound('chime'); badge.textContent = 'ĐANG TÁCH ĐỒNG (Cu↓)'; });
      renderApp4Game();
    }
    requestAnimationFrame(resizeCanvases);
  }
  document.querySelectorAll('.a4-tab').forEach((b) => b.addEventListener('click', () => setApp4Tab(b.dataset.a4)));
  const a4ResetEl = document.getElementById('a4-reset');
  if (a4ResetEl) a4ResetEl.addEventListener('click', () => setApp4Tab(a4.tab));

  /* ======================== HANDS-ON DRAGGABLE SPIRIT LAMP & METAL CHUNKS ======================== */
  const lamp = {
    x: 68, y: 245, on: true, dragging: false, offX: 0, offY: 0, heat: 0,
    didMove: false, downX: 0, downY: 0,
  };
  let dragMetal = null; // { sym, x, y, offX, offY }
  let metalTrayItems = []; // [{ sym, x, y, homeX, homeY }]

  function getTrayMetalsForA2() {
    if (a2.tab === 'tn2') return ['K', 'Na', 'Ca', 'Al', 'Fe'];
    if (a2.reagent === 'O2') return ['Mg', 'Fe', 'Cu', 'Au'];
    if (a2.reagent === 'Cl2') return ['Na', 'Fe', 'Cu'];
    return ['Fe', 'Zn', 'Hg'];
  }

  function layoutMetalTray(w, h) {
    const syms = getTrayMetalsForA2();
    const isMob = w < 520;
    const step = isMob ? Math.min(60, (w - 28) / Math.max(1, syms.length)) : 60;
    const startX = isMob ? (w - (syms.length - 1) * step) / 2 : 42;
    metalTrayItems = syms.map((sym, i) => ({ sym, homeX: startX + i * step, homeY: isMob ? 30 : 36 }));
  }

  function placeA2MetalSample(m) {
    a2.sample = m; a2.t = 0; a2.particles = []; a2.cracked = false;
    const obs = document.getElementById('a2-obs');
    const eq = document.getElementById('a2-eq');
    const badge = document.getElementById('a2-stage-badge');
    if (a2.tab === 'tn2') {
      a2.pink = ['K', 'Na', 'Ca'].includes(m) ? 0.35 : 0;
      markExpRun('a2_tn2');
      if (m === 'K') { if (obs) obs.textContent = 'K chạy mãnh liệt, lửa tím hồng, dd hóa hồng đậm!'; if (eq) eq.textContent = '2K + 2H₂O → 2KOH + H₂↑'; if (badge) badge.textContent = 'LỬA TÍM + HÓA HỒNG'; playSound('fizz'); }
      else if (m === 'Na') { if (obs) obs.textContent = 'Na nóng chảy vo tròn chạy nhanh, bốc cháy lửa vàng cam, dd hóa hồng đậm!'; if (eq) eq.textContent = '2Na + 2H₂O → 2NaOH + H₂↑'; if (badge) badge.textContent = 'CHÁY + HÓA HỒNG (NaOH)'; playSound('fizz'); }
      else if (m === 'Ca') { if (obs) obs.textContent = 'Ca sủi bọt đều, dd vẩn đục nhẹ Ca(OH)₂ và hóa hồng.'; if (eq) eq.textContent = 'Ca + 2H₂O → Ca(OH)₂ + H₂↑'; if (badge) badge.textContent = 'VẨN ĐỤC + HỒNG'; playSound('fizz'); }
      else { if (obs) obs.textContent = `${m} không phản ứng với nước ở nhiệt độ thường.`; if (eq) eq.textContent = `${m} + H₂O → Không phản ứng`; if (badge) badge.textContent = `KHÔNG PƯ (${m})`; playSound('pop'); }
      return;
    }
    const isRoomTemp = (a2.reagent === 'S' && m === 'Hg') || (a2.reagent === 'O2' && m === 'Au');
    a2.ignited = isRoomTemp;
    markExpRun('a2_tn1');
    if (!isRoomTemp) {
      if (obs) obs.textContent = `Đã đưa mẫu ${m} vào ${a2.reagent === 'O2' ? 'bình khí O₂' : a2.reagent === 'Cl2' ? 'bình khí Cl₂' : 'ống bột S'}. Hãy kéo Đèn cồn đang cháy lại gần để mồi lửa!`;
      if (eq) eq.textContent = 'Đang chờ mồi lửa...';
      if (badge) badge.textContent = 'CHỜ MỒI LỬA 🔥';
      playSound('chime');
      return;
    }
    if (m === 'Au') { if (obs) obs.textContent = 'Vàng (Au) không phản ứng với oxygen ở cả nhiệt độ cao, vẫn treo sáng trong bình.'; if (eq) eq.textContent = 'Au + O₂ → Không phản ứng'; if (badge) badge.textContent = 'KHÔNG PHẢN ỨNG'; playSound('pop'); }
    if (m === 'Hg') { if (obs) obs.textContent = 'Thủy ngân (Hg) hóa hợp với bột S ngay ở nhiệt độ thường!'; if (eq) eq.textContent = 'Hg + S → HgS'; if (badge) badge.textContent = 'PƯ NGAY Ở t° THƯỜNG'; playSound('chime'); }
  }

  let pullWireBtnA1 = null;
  let a1SwitchBtn = null;
  let a1HeatBtn = null;
  let a2HclBtns = [];
  let a2SaltBtns = [];
  let reagentBtnsA2 = [];
  function drawA2ReagentTabs(ctx, w) {
    const items = [
      { k: 'O2', l: '💨 O₂' },
      { k: 'Cl2', l: '🧪 Cl₂' },
      { k: 'S', l: '🟡 Bột S' },
    ];
    const isMob = w < 520;
    const bw = isMob ? 64 : 66, bh = 28, gap = 6;
    const totalW = items.length * bw + (items.length - 1) * gap;
    const startX = isMob ? (w - totalW) / 2 : w - totalW - 14;
    const y = isMob ? 58 : 44;
    reagentBtnsA2 = items.map((it, i) => ({ k: it.k, l: it.l, x: startX + i * (bw + gap), y, w: bw, h: bh }));
    reagentBtnsA2.forEach((b) => {
      const active = a2.reagent === b.k;
      ctx.fillStyle = active ? '#059669' : 'rgba(15,23,42,0.82)';
      ctx.strokeStyle = active ? '#34d399' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      ctx.font = '700 11px Inter'; ctx.textAlign = 'center';
      ctx.fillText(b.l, b.x + b.w / 2, b.y + 19);
    });
  }

  function bindSpiritLamp(canvasId) {
    const el = document.getElementById(canvasId);
    if (!el || el.dataset.lampBound) return;
    el.dataset.lampBound = '1';

    const getPos = (e) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    };

    el.addEventListener('pointerdown', (e) => {
      const p = getPos(e);
      if (a2.tab === 'tn1') {
        for (const rb of reagentBtnsA2) {
          if (p.x >= rb.x && p.x <= rb.x + rb.w && p.y >= rb.y && p.y <= rb.y + rb.h) {
            if (a2.reagent !== rb.k) {
              a2.reagent = rb.k;
              setApp2Tab('tn1');
              playSound('chime');
            }
            return;
          }
        }
      }
      if (Math.hypot(p.x - lamp.x, p.y - lamp.y) <= 44) {
        lamp.dragging = true;
        lamp.didMove = false;
        lamp.downX = p.x; lamp.downY = p.y;
        lamp.offX = lamp.x - p.x; lamp.offY = lamp.y - p.y;
        if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
        return;
      }
      if (a2.tab === 'tn3' && a2HclBtns.length) {
        for (const b of a2HclBtns) {
          if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
            if (b.k === 'DROP') {
              a2.hclDropped = true; a2.hclT = 0; a2.particles = []; markExpRun('a2_tn3'); playSound('fizz');
              const obs = document.getElementById('a2-obs'), eq = document.getElementById('a2-eq'), badge = document.getElementById('a2-stage-badge');
              if (badge) badge.textContent = 'Mg > Al > Fe > Cu (0)';
              if (obs) obs.textContent = 'Mg sủi dữ dội > Al mạnh > Fe đều (dd xanh lục nhạt FeCl₂) > Cu không PƯ.';
              if (eq) eq.textContent = 'Mg + 2HCl → MgCl₂ + H₂↑ | 2Al + 6HCl → 2AlCl₃ + 3H₂↑ | Fe + 2HCl → FeCl₂ + H₂↑ | Cu + HCl → Không PƯ';
            } else if (b.k === 'MATCH') {
              if (!a2.hclDropped) { showToast('Hãy thả kim loại vào HCl trước nhé!', 'warn'); return; }
              a2.matchTested = true; a2.t = 0; playSound('pop');
              showToast('BỐP! Tiếng nổ nhỏ chứng tỏ khí thoát ra là H₂!', 'success');
            } else if (b.k === 'MICRO') {
              a2.micro = !a2.micro; playSound('chime');
            }
            return;
          }
        }
      }
      if (a2.tab === 'tn4' && a2SaltBtns.length) {
        for (const b of a2SaltBtns) {
          if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
            if (b.k === 'RUN') {
              a2.saltActive = true; a2.saltP = 0; markExpRun('a2_tn4');
              const map = { FeCu: ['Lớp đồng đỏ bám ngoài đinh sắt, dd xanh lam nhạt dần.', 'Fe + CuSO₄ → FeSO₄ + Cu↓', 'ĐỒNG ĐỎ BÁM ĐINH SẮT'], CuAg: ['Tinh thể bạc trắng bám lên thanh đồng, dd hóa xanh lam!', 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag↓', 'BẠC TRẮNG BÁM ĐỒNG'], ZnCu: ['Lớp đồng đỏ nâu bám lên thanh kẽm, dd nhạt màu.', 'Zn + CuSO₄ → ZnSO₄ + Cu↓', 'ĐỒNG BÁM THANH KẼM'], CuFe: ['Cu đứng sau Fe nên không phản ứng!', 'Cu + FeSO₄ → Không phản ứng', 'KHÔNG PHẢN ỨNG'] };
              const [o, eqTxt, bd] = map[a2.saltPair];
              const obs = document.getElementById('a2-obs'), eq = document.getElementById('a2-eq'), badge = document.getElementById('a2-stage-badge');
              if (obs) obs.textContent = o; if (eq) eq.textContent = eqTxt; if (badge) badge.textContent = bd;
              playSound(a2.saltPair === 'CuFe' ? 'pop' : 'chime');
            } else if (b.k === 'MICRO') {
              a2.micro = !a2.micro; playSound('chime');
            } else {
              a2.saltPair = b.k; setApp2Tab('tn4'); playSound('chime');
            }
            return;
          }
        }
      }
      if (a2.tab === 'tn1' || a2.tab === 'tn2') {
        for (const item of metalTrayItems) {
          if (Math.hypot(p.x - item.homeX, p.y - item.homeY) <= 28) {
            dragMetal = { sym: item.sym, x: p.x, y: p.y, offX: 0, offY: 0 };
            if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
            return;
          }
        }
      }
    });

    el.addEventListener('pointermove', (e) => {
      const p = getPos(e);
      if (lamp.dragging) {
        if (Math.hypot(p.x - lamp.downX, p.y - lamp.downY) > 6) lamp.didMove = true;
        lamp.x = Math.max(28, Math.min(p.w - 28, p.x + lamp.offX));
        lamp.y = Math.max(40, Math.min(p.h - 24, p.y + lamp.offY));
      } else if (dragMetal) {
        dragMetal.x = Math.max(24, Math.min(p.w - 24, p.x));
        dragMetal.y = Math.max(24, Math.min(p.h - 24, p.y));
      }
    });

    const endDrag = (e) => {
      if (lamp.dragging) {
        lamp.dragging = false;
        if (!lamp.didMove) {
          lamp.on = !lamp.on;
          playSound(lamp.on ? 'fizz' : 'pop');
          showToast(lamp.on ? '🔥 Đã bật đèn cồn! Kéo lại gần mẫu để đốt.' : 'Đã tắt đèn cồn.', 'info');
        }
      }
      if (dragMetal) {
        const p = getPos(e);
        const cx = p.w * 0.5, cy = p.h * 0.49;
        if (Math.hypot(p.x - cx, p.y - cy) < 115) {
          placeA2MetalSample(dragMetal.sym);
          showToast(`Đã thả ${dragMetal.sym} vào bình!`, 'success');
        }
        dragMetal = null;
      }
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  function drawDraggableLamp(ctx, dt, targetX, targetY, needsHeat, onIgnite) {
    // Base & wick
    ctx.save();
    ctx.fillStyle = lamp.dragging ? '#94a3b8' : '#64748b';
    ctx.strokeStyle = lamp.on ? '#fbbf24' : 'rgba(226,232,240,0.45)';
    ctx.lineWidth = lamp.dragging ? 2.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(lamp.x - 22, lamp.y - 10, 44, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(lamp.x - 5, lamp.y - 20, 10, 10);

    if (lamp.on) {
      const fl = 1 + Math.sin(performance.now() * 0.022) * 0.15;
      ctx.fillStyle = 'rgba(249,115,22,0.88)';
      ctx.beginPath(); ctx.ellipse(lamp.x, lamp.y - 34, 9, 17 * fl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.ellipse(lamp.x, lamp.y - 30, 4.5, 9 * fl, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 10px Inter'; ctx.textAlign = 'center';
    ctx.fillText(lamp.on ? 'Kéo Đèn cồn' : 'Bấm để bật', lamp.x, lamp.y + 38);

    // Heating progress bar when near target
    const dist = Math.hypot(lamp.x - targetX, (lamp.y - 34) - targetY);
    if (needsHeat && lamp.on && dist < 85) {
      lamp.heat = Math.min(1, lamp.heat + dt * 1.1);
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.beginPath(); ctx.roundRect(targetX - 42, targetY - 56, 84, 12, 6); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.roundRect(targetX - 40, targetY - 54, 80 * lamp.heat, 8, 4); ctx.fill();
      if (lamp.heat >= 1) {
        lamp.heat = 0;
        lamp.returning = true;
        if (typeof onIgnite === 'function') onIgnite();
      }
    } else if (needsHeat) {
      lamp.heat = Math.max(0, lamp.heat - dt * 0.8);
      ctx.fillStyle = 'rgba(254,240,138,0.95)'; ctx.font = '700 11px Inter';
      ctx.fillText('🔥 Kéo đèn cồn lại gần để đun!', targetX, targetY > 140 ? targetY - 68 : 26);
    }
    if (lamp.returning && !lamp.dragging) {
      lamp.x += (68 - lamp.x) * Math.min(1, dt * 6);
      lamp.y += (245 - lamp.y) * Math.min(1, dt * 6);
      if (Math.hypot(lamp.x - 68, lamp.y - 245) < 2) { lamp.x = 68; lamp.y = 245; lamp.returning = false; }
    }
    ctx.restore();
  }

  /* ======================== CANVAS RENDERERS ======================== */
  let c1 = null, c2 = null, c3 = null;
  function setupCanvas(id) {
    const el = document.getElementById(id); if (!el) return null;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr);
    const ctx = el.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }
  function resizeCanvases() { c1 = setupCanvas('canvas-app1'); c2 = setupCanvas('canvas-app2'); c3 = setupCanvas('canvas-app3'); }
  window.addEventListener('resize', resizeCanvases);
  window.addEventListener('orientationchange', () => setTimeout(resizeCanvases, 180));

  /* ======================== HANDS-ON DRAG TRAYS FOR ROOM 1 & ROOM 3 ======================== */
  let dragA1 = null; // { sym, x, y }
  let a1Tray = [];
  function getA1TraySyms() {
    if (a1.tab === 'tn1') return ['Au', 'Cu', 'Al', 'Fe', 'Pb', 'S'];
    if (a1.tab === 'tn2') return ['Ag', 'Cu', 'Au', 'Al', 'Fe', 'S'];
    if (a1.tab === 'tn4') return ['Pb', 'Al', 'Ag', 'Cu', 'Fe', 'Au', 'W'];
    return [];
  }
  function bindA1CanvasDrag() {
    const el = document.getElementById('canvas-app1');
    if (!el || el.dataset.dragBound) return;
    el.dataset.dragBound = '1';
    const pos = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
    el.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      for (const it of a1Tray) {
        if (Math.hypot(p.x - it.x, p.y - it.y) <= 28) {
          dragA1 = { sym: it.sym, x: p.x, y: p.y };
          if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
          return;
        }
      }
      // Toggle collapsed microscopic crystal pill in TN1 (below tray)
      if (a1.tab === 'tn1' && p.x >= 14 && p.x <= 172 && p.y >= 64 && p.y <= 96) {
        a1.micro = !a1.micro;
        playSound('chime');
        return;
      }
      // In-canvas switch button in P1-TN2
      if (a1.tab === 'tn2' && a1SwitchBtn && p.x >= a1SwitchBtn.x && p.x <= a1SwitchBtn.x + a1SwitchBtn.w && p.y >= a1SwitchBtn.y && p.y <= a1SwitchBtn.y + a1SwitchBtn.h) {
        a1.circuitClosed = !a1.circuitClosed;
        markExpRun('a1_tn2');
        playSound('chime');
        const m = METAL_PHYS[a1.metal];
        const badge = document.getElementById('a1-stage-badge');
        if (badge) badge.textContent = a1.circuitClosed ? (m.condElec > 0 ? `DẪN ĐIỆN ${m.condElec}% (Ag = 100%)` : 'KHÔNG DẪN ĐIỆN') : 'CÔNG TẮC MỞ';
        return;
      }
      // In-canvas heat button in P1-TN3
      if (a1.tab === 'tn3' && a1HeatBtn && p.x >= a1HeatBtn.x && p.x <= a1HeatBtn.x + a1HeatBtn.w && p.y >= a1HeatBtn.y && p.y <= a1HeatBtn.y + a1HeatBtn.h) {
        a1.heatOn = !a1.heatOn;
        if (a1.heatOn) {
          markExpRun('a1_tn3'); playSound('fizz');
          const eq = document.getElementById('a1-eq');
          if (eq) eq.textContent = 'Thứ tự dẫn nhiệt: Đồng (Cu) > Nhôm (Al) > Sắt (Fe) >> Thủy tinh';
        }
        const badge = document.getElementById('a1-stage-badge');
        if (badge) badge.textContent = a1.heatOn ? 'ĐANG ĐUN NÓNG...' : 'TẠM DỪNG';
        return;
      }
      // In-canvas pull-wire button in TN1
      if (a1.tab === 'tn1' && pullWireBtnA1 && p.x >= pullWireBtnA1.x && p.x <= pullWireBtnA1.x + pullWireBtnA1.w && p.y >= pullWireBtnA1.y && p.y <= pullWireBtnA1.y + pullWireBtnA1.h) {
        const m = METAL_PHYS[a1.metal];
        if (!m.isMetal) { playSound('pop'); showToast('Không thể kéo sợi phi kim giòn!', 'danger'); return; }
        a1.wire = !a1.wire;
        markExpRun('a1_tn1');
        playSound('chime');
        const badge = document.getElementById('a1-stage-badge');
        if (badge) badge.textContent = a1.wire ? 'ĐÃ KÉO THÀNH SỢI MẢNH' : 'THỎI KIM LOẠI';
        return;
      }
      // Direct click/tap on the hammer or anvil in TN1 to strike the metal!
      if (a1.tab === 'tn1' && Math.hypot(p.x - p.w * 0.5, p.y - p.h * 0.58) < 115) {
        a1.wire = false;
        a1.hits = Math.min(5, a1.hits + 1);
        a1.hammerAnim = 1;
        const m = METAL_PHYS[a1.metal];
        markExpRun('a1_tn1');
        playSound(m.isMetal ? 'hammer' : 'pop');
        const hitBtn = document.getElementById('a1-hit-btn');
        if (hitBtn) hitBtn.textContent = `🔨 Đập búa (${a1.hits}/5)`;
        const badge = document.getElementById('a1-stage-badge');
        if (badge) badge.textContent = m.isMetal ? `ĐÃ DÁT MỎNG ${Math.round((a1.hits / 5) * m.mall)}%` : '⚠️ VỠ VỤN (GIÒN)!';
        if (!m.isMetal) showToast('Lưu huỳnh (phi kim) rất giòn!', 'warn');
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragA1) return;
      const p = pos(e);
      dragA1.x = Math.max(20, Math.min(p.w - 20, p.x));
      dragA1.y = Math.max(20, Math.min(p.h - 20, p.y));
    });
    const end = (e) => {
      if (!dragA1) return;
      const p = pos(e);
      if (Math.hypot(p.x - p.w * 0.5, p.y - p.h * 0.55) < 135) {
        a1.metal = dragA1.sym;
        a1.hits = 0; a1.wire = false;
        setApp1Tab(a1.tab);
        showToast(`Đã đưa mẫu ${dragA1.sym} vào bàn thí nghiệm!`, 'success');
      }
      dragA1 = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function drawA1Tray(ctx, w, h) {
    const syms = getA1TraySyms();
    if (!syms.length) { a1Tray = []; return; }
    const isMob = w < 520;
    const cardW = isMob ? Math.floor((w - 24 - (syms.length - 1) * 4) / syms.length) : 48;
    const gap = isMob ? 4 : 6;
    const startX = isMob ? 12 + cardW / 2 : 40;
    const step = cardW + gap;
    const ty = isMob ? 28 : 32;
    a1Tray = syms.map((sym, i) => ({ sym, x: startX + i * step, y: ty }));
    a1Tray.forEach((it) => {
      const m = METAL_PHYS[it.sym] || { color: '#cbd5e1', sheen: '#fff' };
      const g = ctx.createLinearGradient(it.x - 16, it.y - 12, it.x + 16, it.y + 12);
      g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
      ctx.fillStyle = a1.metal === it.sym ? 'rgba(56,189,248,0.28)' : 'rgba(15,23,42,0.82)';
      ctx.strokeStyle = a1.metal === it.sym ? '#38bdf8' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(it.x - cardW / 2, it.y - 16, cardW, 32, 8); ctx.fill(); ctx.stroke();
      const iw = Math.min(30, cardW - 10);
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(it.x - iw / 2, it.y - 9, iw, 18, 5); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 9px Inter'; ctx.textAlign = 'center'; ctx.fillText(it.sym, it.x, it.y + 3);
    });
    if (dragA1) {
      const m = METAL_PHYS[dragA1.sym] || { color: '#cbd5e1', sheen: '#fff' };
      const g = ctx.createLinearGradient(dragA1.x - 18, dragA1.y - 10, dragA1.x + 18, dragA1.y + 10);
      g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
      ctx.fillStyle = g; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(dragA1.x - 18, dragA1.y - 11, 36, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 10px Inter'; ctx.textAlign = 'center'; ctx.fillText(dragA1.sym, dragA1.x, dragA1.y + 4);
    }
  }

  let dragA3 = null;
  let a3Tray = [];
  let a3CtrlBtns = [];
  function bindA3CanvasDrag() {
    const el = document.getElementById('canvas-app3');
    if (!el || el.dataset.dragBound) return;
    el.dataset.dragBound = '1';
    const pos = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
    el.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      for (const b of a3CtrlBtns) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          if (b.k === 'HCl') {
            a3.reagent = 'HCl'; a3.metals = ['Mg', 'Zn', 'Fe', 'Cu']; a3.running = false; a3.raceT = 0; a3.particles = [];
            playSound('chime');
          } else if (b.k === 'H2O') {
            a3.reagent = 'H2O'; a3.metals = ['K', 'Na', 'Ca', 'Fe']; a3.running = false; a3.raceT = 0; a3.particles = [];
            playSound('chime');
          } else if (b.k === 'START') {
            a3.running = true; a3.raceT = 0; a3.particles = [];
            markExpRun('a3_tn1'); playSound('fizz');
            document.getElementById('a3-stage-badge').textContent = `ĐANG ĐUA TRONG ${a3.reagent}`;
            const order = [...a3.metals].sort((x, y) => RANK_MAP[x] - RANK_MAP[y]);
            document.getElementById('a3-race-obs').textContent = `Thứ tự tốc độ thoát khí H₂ dự kiến: ${order.join(' > ')}.`;
          }
          return;
        }
      }
      for (const it of a3Tray) {
        if (Math.hypot(p.x - it.x, p.y - it.y) <= 24) {
          dragA3 = { sym: it.sym, x: p.x, y: p.y };
          if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
          return;
        }
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragA3) return;
      const p = pos(e);
      dragA3.x = Math.max(20, Math.min(p.w - 20, p.x));
      dragA3.y = Math.max(20, Math.min(p.h - 20, p.y));
    });
    const end = (e) => {
      if (!dragA3) return;
      const p = pos(e);
      for (let idx = 0; idx < 4; idx++) {
        const tx = p.w * (0.2 + idx * 0.2);
        if (Math.abs(p.x - tx) < 42 && p.y > p.h * 0.25 && p.y < p.h * 0.9) {
          a3.metals[idx] = dragA3.sym;
          a3.running = false; a3.raceT = 0; a3.particles = [];
          renderRaceSelects();
          showToast(`Đã thả ${dragA3.sym} vào ống ${idx + 1}!`, 'success');
          break;
        }
      }
      dragA3 = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function drawA3Tray(ctx, w, h) {
    const syms = ['K', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag'];
    const isMob = w < 520;
    const cardW = isMob ? Math.floor((w - 20 - (syms.length - 1) * 3) / syms.length) : 40;
    const gap = isMob ? 3 : 6;
    const startX = isMob ? 10 + cardW / 2 : 36;
    const ty = 26;
    a3Tray = syms.map((sym, i) => ({ sym, x: startX + i * (cardW + gap), y: ty }));
    a3Tray.forEach((it) => {
      const m = METAL_PHYS[it.sym] || { color: '#cbd5e1', sheen: '#fff' };
      const g = ctx.createLinearGradient(it.x - 14, it.y - 9, it.x + 14, it.y + 9);
      g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
      ctx.fillStyle = 'rgba(15,23,42,0.82)'; ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(it.x - cardW / 2, it.y - 15, cardW, 30, 7); ctx.fill(); ctx.stroke();
      const iw = Math.min(28, cardW - 6);
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(it.x - iw / 2, it.y - 8, iw, 16, 4); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 8.5px Inter'; ctx.textAlign = 'center'; ctx.fillText(it.sym, it.x, it.y + 3);
    });
    if (dragA3) {
      const m = METAL_PHYS[dragA3.sym] || { color: '#cbd5e1', sheen: '#fff' };
      const g = ctx.createLinearGradient(dragA3.x - 16, dragA3.y - 10, dragA3.x + 16, dragA3.y + 10);
      g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
      ctx.fillStyle = g; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(dragA3.x - 16, dragA3.y - 10, 32, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 9.5px Inter'; ctx.textAlign = 'center'; ctx.fillText(dragA3.sym, dragA3.x, dragA3.y + 3);
    }
    // In-canvas HCl / H2O tabs (top-right) and Start button (bottom-right)
    const bx1 = w - 148, bx2 = w - 78, by = 44;
    a3CtrlBtns = [
      { k: 'HCl', l: 'HCl', x: bx1, y: by, w: 64, h: 28 },
      { k: 'H2O', l: 'H₂O', x: bx2, y: by, w: 64, h: 28 },
      { k: 'START', l: '🏁 Thả 4 KL', x: w - 122, y: h - 36, w: 108, h: 28 },
    ];
    a3CtrlBtns.forEach((b) => {
      const isStart = b.k === 'START';
      const active = !isStart && a3.reagent === b.k;
      ctx.fillStyle = isStart ? '#ea580c' : active ? '#f59e0b' : 'rgba(15,23,42,0.84)';
      ctx.strokeStyle = isStart ? '#fdba74' : active ? '#fde68a' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isStart || active ? '#ffffff' : '#cbd5e1';
      ctx.font = '700 11px Inter'; ctx.textAlign = 'center';
      ctx.fillText(b.l, b.x + b.w / 2, b.y + (isStart ? 19 : 18));
    });
  }

  function drawApp1(ctx, w, h, dt) {
    ctx.clearRect(0, 0, w, h); const cx = w * 0.5;
    bindA1CanvasDrag();
    if (a1.tab === 'tn1') {
      const m = METAL_PHYS[a1.metal];
      ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(cx - 105, h * 0.72, 210, 18, 6); ctx.fill();
      ctx.fillRect(cx - 60, h * 0.72 + 18, 120, 22); ctx.fillStyle = '#475569'; ctx.fillRect(cx - 95, h * 0.72 + 38, 190, 10);
      const ratio = a1.hits / 5;
      if (!m.isMetal && a1.hits > 0) {
        ctx.fillStyle = m.color;
        [[cx - 42, -6, 12], [cx - 12, -16, 15], [cx + 22, -10, 11], [cx + 46, -5, 8], [cx, -24, 6]].forEach(([x, y, s]) => { ctx.beginPath(); ctx.arc(x, h * 0.72 + y, s * 0.65, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = '#fb7185'; ctx.font = '800 13px Inter'; ctx.textAlign = 'center'; ctx.fillText('VỠ VỤN! (Phi kim có tính giòn)', cx, h * 0.56);
      } else {
        const iw = a1.wire ? Math.min(300, w * 0.72) : 90 + ratio * m.mall * 1.1, ih = a1.wire ? 9 : 46 - ratio * 28;
        const grd = ctx.createLinearGradient(0, h * 0.72 - ih, 0, h * 0.72);
        grd.addColorStop(0, m.sheen); grd.addColorStop(0.5, m.color); grd.addColorStop(1, '#1e293b');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.roundRect(cx - iw / 2, h * 0.72 - ih, iw, ih, a1.wire ? 4 : 7); ctx.fill();
      }
      if (a1.hammerAnim > 0) a1.hammerAnim = Math.max(0, a1.hammerAnim - dt * 3.4);
      const swing = a1.hammerAnim > 0 ? Math.sin(a1.hammerAnim * Math.PI) * 0.78 : 0;
      ctx.save(); ctx.translate(cx + 95, h * 0.44); ctx.rotate(-0.62 + swing);
      ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.roundRect(-95, -5, 105, 10, 4); ctx.fill();
      ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(-115, -24, 34, 48, 5); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(254,240,138,0.88)'; ctx.font = '700 11px Inter'; ctx.textAlign = w < 520 ? 'left' : 'center';
      ctx.fillText(`Chạm búa/đe (${a1.hits}/5)`, w < 520 ? 14 : cx, h - 22);
      // In-canvas Pull Wire button at bottom-right
      const pwx = w - 108, pwy = h - 46, pww = 94, pwh = 32;
      pullWireBtnA1 = { x: pwx, y: pwy, w: pww, h: pwh };
      ctx.fillStyle = a1.wire ? '#4f46e5' : 'rgba(15,23,42,0.85)';
      ctx.strokeStyle = a1.wire ? '#818cf8' : 'rgba(148,163,184,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(pwx, pwy, pww, pwh, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0e7ff'; ctx.font = '700 11px Inter'; ctx.textAlign = 'center';
      ctx.fillText(a1.wire ? '🧵 Thu về' : '🧵 Kéo sợi', pwx + pww / 2, pwy + 20);
      if (a1.micro) {
        ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(14, 64, 158, 84, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.font = '700 10px Inter'; ctx.textAlign = 'center'; ctx.fillText(m.isMetal ? 'Cation trượt — e⁻ giữ  ✕' : 'Liên kết giòn  ✕', 93, 80);
        for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const shift = r === 0 && m.isMetal ? ratio * 16 : 0, gap = r === 0 && !m.isMetal && a1.hits > 0 && c > 2 ? 12 : 0; ctx.fillStyle = m.color; ctx.beginPath(); ctx.arc(36 + c * 26 + shift + gap, 100 + r * 26, 7, 0, Math.PI * 2); ctx.fill(); }
        if (m.isMetal) { ctx.fillStyle = '#fef08a'; [[50, 112], [88, 108], [122, 115], [68, 134], [140, 94]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }); }
      } else {
        ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.strokeStyle = 'rgba(56,189,248,0.6)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(14, 64, 96, 28, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#bae6fd'; ctx.font = '700 11px Inter'; ctx.textAlign = 'center';
        ctx.fillText('🔬 Vi mô', 62, 82);
      }
    } else if (a1.tab === 'tn2') {
      const m = METAL_PHYS[a1.metal], power = a1.circuitClosed ? m.condElec : 0;
      if (power > 0) a1.eOffset = (a1.eOffset + dt * (25 + power * 1.4)) % 24;
      const xL = w * 0.16, xR = w * 0.84, yT = h * 0.24, yB = h * 0.78;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(xL, yT, xR - xL, yB - yT, 14); ctx.stroke();
      if (power > 0) { ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 18]); ctx.lineDashOffset = -a1.eOffset; ctx.beginPath(); ctx.roundRect(xL, yT, xR - xL, yB - yT, 14); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(xL - 20, h * 0.43, 40, 56, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(xL - 18, h * 0.43 + 2, 36, 14); ctx.fillStyle = '#fef08a'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.fillText('6V', xL, h * 0.43 + 39);
      if (power > 0) { const g = ctx.createRadialGradient(cx, yT, 4, cx, yT, 35 + power * 0.55); g.addColorStop(0, `rgba(254,240,138,${0.35 + power * 0.006})`); g.addColorStop(1, 'rgba(254,240,138,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, yT, 35 + power * 0.55, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = power > 0 ? `rgba(254,240,138,${0.35 + power * 0.006})` : '#334155'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, yT, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11px Inter'; ctx.fillText(power > 70 ? 'Đèn rất sáng' : power > 25 ? 'Đèn sáng vừa' : power > 0 ? 'Đèn mờ' : 'Đèn tắt', cx, yT + 40);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(xR, h * 0.51, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const ang = -Math.PI * 0.8 + (power / 100) * Math.PI * 0.6; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xR, h * 0.51 + 6); ctx.lineTo(xR + Math.cos(ang) * 20, h * 0.51 + Math.sin(ang) * 20); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 11px Inter'; ctx.fillText('A', xR, h * 0.51 + 21);
      ctx.fillStyle = m.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(cx - 52, yB - 13, 104, 26, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 12px Inter'; ctx.fillText(`${a1.metal} (${m.condElec}%)`, cx, yB + 4);
      // In-canvas switch button
      const swW = Math.min(180, w * 0.48), swH = 30, swX = cx - swW / 2, swY = h - 42;
      a1SwitchBtn = { x: swX, y: swY, w: swW, h: swH };
      ctx.fillStyle = a1.circuitClosed ? '#e11d48' : '#059669';
      ctx.strokeStyle = a1.circuitClosed ? '#fda4af' : '#6ee7b7'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(swX, swY, swW, swH, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a1.circuitClosed ? 'Ngắt công tắc K' : '⚡ Đóng công tắc K', cx, swY + swH / 2);
    } else if (a1.tab === 'tn3') {
      if (a1.heatOn) a1.heatT = Math.min(10, a1.heatT + dt);
      const isMob = w < 520;
      const rods = [{ l: isMob ? 'Cu' : 'Cu (Đồng)', c: '#d97742', sp: 1.0, drop: 2.6 }, { l: isMob ? 'Al' : 'Al (Nhôm)', c: '#cbd5e1', sp: 0.65, drop: 4.3 }, { l: isMob ? 'Fe' : 'Fe (Sắt)', c: '#64748b', sp: 0.34, drop: 7.4 }, { l: isMob ? 'T.tinh' : 'Thủy tinh', c: '#93c5fd', sp: 0.06, drop: 99 }];
      const sx = isMob ? 36 : w * 0.17, rw = isMob ? Math.max(120, w - 142) : Math.min(310, w * 0.58);
      // Shared vertical heat-conducting stand bar connecting all 4 rods to the spirit lamp
      const barTop = h * 0.18 - 4;
      const barH = (h * 0.72) - barTop;
      ctx.fillStyle = a1.heatOn ? '#9a3412' : '#475569';
      ctx.beginPath(); ctx.roundRect(sx - 6, barTop, 12, barH, 4); ctx.fill();
      // Spirit lamp body + wick + flame
      ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(sx - 28, h * 0.78, 56, 28, 6); ctx.fill();
      ctx.fillStyle = '#334155'; ctx.fillRect(sx - 6, h * 0.75, 12, 6);
      if (a1.heatOn) { const fl = 1 + Math.sin(performance.now() * 0.02) * 0.14; ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(sx, h * 0.72, 12, 22 * fl, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(sx, h * 0.74, 6, 12 * fl, 0, 0, Math.PI * 2); ctx.fill(); }
      rods.forEach((r, i) => {
        const y = h * 0.18 + i * (h * 0.155), prog = Math.min(1, (a1.heatT / 7.8) * r.sp * 1.45);
        ctx.fillStyle = r.c; ctx.beginPath(); ctx.roundRect(sx, y, rw, 13, 4); ctx.fill();
        if (prog > 0) { const g = ctx.createLinearGradient(sx, 0, sx + rw * prog, 0); g.addColorStop(0, 'rgba(239,68,68,0.88)'); g.addColorStop(1, 'rgba(249,115,22,0.1)'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(sx, y, rw * prog, 13, 4); ctx.fill(); }
        const dropped = a1.heatT >= r.drop, py = dropped ? Math.min(h * 0.9, y + 18 + (a1.heatT - r.drop) * 140) : y + 13;
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(sx + rw - 16, y + 14, dropped ? 2 : 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e11d48'; ctx.fillRect(sx + rw - 17.5, py, 3, 14);
        ctx.fillStyle = '#f8fafc'; ctx.font = '700 11px Inter'; ctx.textAlign = 'left'; ctx.fillText(dropped ? `${r.l} ✓ (${r.drop}s)` : r.l, sx + rw + 10, y + 10);
      });
      // In-canvas heat button
      const hbW = 148, hbH = 30, hbX = cx - hbW / 2, hbY = h - 40;
      a1HeatBtn = { x: hbX, y: hbY, w: hbW, h: hbH };
      ctx.fillStyle = a1.heatOn ? '#475569' : '#ea580c';
      ctx.strokeStyle = a1.heatOn ? '#cbd5e1' : '#fdba74'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(hbX, hbY, hbW, hbH, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a1.heatOn ? '⏸ Tạm dừng đun' : '🔥 Châm đèn cồn', hbX + hbW / 2, hbY + hbH / 2);
      ctx.fillStyle = '#fdba74'; ctx.font = '700 12px Inter'; ctx.textAlign = 'right'; ctx.fillText(`t = ${a1.heatT.toFixed(1)} s`, w - 18, h - 14);
    } else if (a1.tab === 'tn4') {
      const m = METAL_PHYS[a1.metal], melted = a1.furnaceT >= m.melt, lx = w * 0.2 + (a1.lightAngle / 100) * (w * 0.6);
      ctx.fillStyle = 'rgba(254,240,138,0.12)'; ctx.beginPath(); ctx.moveTo(lx, 20); ctx.lineTo(cx - 105, h * 0.38); ctx.lineTo(cx + 105, h * 0.38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(lx, 24, 9, 0, Math.PI * 2); ctx.fill();
      const barG = ctx.createLinearGradient(cx - 100, 0, cx + 100, 0), pos = Math.min(0.95, Math.max(0.05, a1.lightAngle / 100));
      barG.addColorStop(0, m.color); barG.addColorStop(pos, m.isMetal ? '#ffffff' : m.color); barG.addColorStop(1, m.color);
      ctx.fillStyle = barG; ctx.beginPath(); ctx.roundRect(cx - 100, h * 0.32, 200, 32, 8); ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px Inter'; ctx.textAlign = 'center'; ctx.fillText(m.isMetal ? 'Ánh kim lấp lánh!' : 'Mờ xỉn — Không ánh kim', cx, h * 0.32 + 48);
      const glow = Math.min(0.55, a1.furnaceT / 3800);
      ctx.fillStyle = `rgba(220,38,38,${0.12 + glow})`; ctx.strokeStyle = a1.furnaceT > 900 ? '#f97316' : '#475569'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(cx - 120, h * 0.54, 240, h * 0.36, 14); ctx.fill(); ctx.stroke();
      if (melted) { ctx.fillStyle = a1.furnaceT > 1200 ? '#fb923c' : m.color; ctx.beginPath(); ctx.roundRect(cx - 88, h * 0.78, 176, 22, 10); ctx.fill(); ctx.fillStyle = '#fef08a'; ctx.font = '800 12px Inter'; ctx.fillText(`ĐÃ NÓNG CHẢY! (${a1.furnaceT} °C)`, cx, h * 0.68); }
      else { ctx.fillStyle = m.color; ctx.beginPath(); ctx.roundRect(cx - 42, h * 0.68, 84, 42, 6); ctx.fill(); ctx.fillStyle = '#0f172a'; ctx.font = '800 12px Inter'; ctx.fillText(`${a1.metal} (RẮN)`, cx, h * 0.77); }
      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 11px Inter'; ctx.fillText(`Ngưỡng nóng chảy: ${m.melt} °C`, cx, h * 0.84 + 12);
    }
    drawA1Tray(ctx, w, h);
  }

  function drawApp2(ctx, w, h, dt) {
    ctx.clearRect(0, 0, w, h); const cx = w * 0.5;
    if (a2.tab === 'tn1') {
      const jw = Math.min(175, w * 0.44), jh = w < 520 ? h * 0.48 : h * 0.64, jx = cx - jw / 2, jy = w < 520 ? h * 0.34 : h * 0.17;
      bindSpiritLamp('canvas-app2');
      layoutMetalTray(w, h);
      drawA2ReagentTabs(ctx, w);
      if (dragMetal && Math.hypot(dragMetal.x - cx, dragMetal.y - (jy + jh * 0.5)) < 115) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.roundRect(jx - 6, jy - 6, jw + 12, jh + 12, [14, 14, 24, 24]); ctx.stroke();
        ctx.restore();
      }
      if (a2.reagent === 'Cl2') { ctx.fillStyle = 'rgba(190,242,100,0.18)'; ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, [10, 10, 20, 20]); ctx.fill(); }
      if (a2.reagent === 'O2' && a2.waterLayer) { ctx.fillStyle = 'rgba(56,189,248,0.32)'; ctx.fillRect(jx + 4, jy + jh - 24, jw - 8, 20); }
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, jy - 8); ctx.lineTo(cx, jy + jh * 0.5); ctx.stroke();
      if (a2.sample && a2.ignited && !(a2.reagent === 'O2' && a2.sample === 'Au')) {
        a2.t += dt; const by = jy + jh * 0.5;
        const col = a2.sample === 'Mg' ? '#ffffff' : a2.sample === 'Na' ? '#facc15' : a2.reagent === 'Cl2' && a2.sample === 'Fe' ? '#c2410c' : a2.sample === 'Cu' ? '#22c55e' : '#fb923c';
        const rad = a2.sample === 'Mg' ? 68 : a2.sample === 'Hg' ? 14 : 46;
        const grd = ctx.createRadialGradient(cx, by, 3, cx, by, rad); grd.addColorStop(0, col); grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(cx, by, rad, 0, Math.PI * 2); ctx.fill();
        if (Math.random() < (a2.sample === 'Hg' ? 0 : 0.75)) { const ang = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 85; a2.particles.push({ x: cx, y: by, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, c: col, smoke: a2.reagent === 'Cl2' }); }
      } else if (a2.sample && (!a2.ignited || (a2.reagent === 'O2' && a2.sample === 'Au'))) {
        // Draw unignited or non-reacting (Au) metal piece hanging on combustion spoon
        ctx.fillStyle = METAL_PHYS[a2.sample]?.color || '#cbd5e1';
        ctx.beginPath(); ctx.arc(cx, jy + jh * 0.5, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.font = '800 9px Inter'; ctx.textAlign = 'center';
        ctx.fillText(a2.sample, cx, jy + jh * 0.5 + 3);
      }
      a2.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.smoke) p.vy += 120 * dt; else p.vy -= 50 * dt; ctx.fillStyle = p.c; ctx.globalAlpha = p.smoke ? 0.35 : 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.smoke ? 9 : 2.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; });
      a2.particles = a2.particles.filter((p) => p.y < jy + jh - 6 && p.y > jy && p.x > jx && p.x < jx + jw);
      if (a2.cracked) { ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx, jy + jh - 2); ctx.lineTo(cx - 28, jy + jh - 32); ctx.moveTo(cx, jy + jh - 2); ctx.lineTo(cx + 30, jy + jh - 26); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(203,213,225,0.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, [10, 10, 20, 20]); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '800 13px Inter'; ctx.textAlign = 'center'; ctx.fillText(a2.reagent === 'O2' ? 'Bình khí O₂' : a2.reagent === 'Cl2' ? 'Bình khí Cl₂' : 'Bột Lưu huỳnh (S)', cx, jy + jh + 24);
      // Draw horizontal metallic tray at top-left
      metalTrayItems.forEach((item) => {
        const m = METAL_PHYS[item.sym] || { color: '#cbd5e1', sheen: '#fff' };
        const g = ctx.createLinearGradient(item.homeX - 18, item.homeY - 10, item.homeX + 18, item.homeY + 10);
        g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
        ctx.fillStyle = 'rgba(15,23,42,0.82)'; ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(item.homeX - 26, item.homeY - 18, 52, 36, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(item.homeX - 16, item.homeY - 9, 32, 18, 5); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = '800 9px Inter'; ctx.textAlign = 'center'; ctx.fillText(item.sym, item.homeX, item.homeY + 3);
      });
      if (dragMetal) {
        const m = METAL_PHYS[dragMetal.sym] || { color: '#cbd5e1', sheen: '#fff' };
        const g = ctx.createLinearGradient(dragMetal.x - 18, dragMetal.y - 10, dragMetal.x + 18, dragMetal.y + 10);
        g.addColorStop(0, m.sheen); g.addColorStop(0.5, m.color); g.addColorStop(1, '#334155');
        ctx.fillStyle = g; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(dragMetal.x - 18, dragMetal.y - 11, 36, 22, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.font = '800 10px Inter'; ctx.textAlign = 'center'; ctx.fillText(dragMetal.sym, dragMetal.x, dragMetal.y + 4);
      }
      const needsHeat = a2.sample && !a2.ignited && !(a2.reagent === 'O2' && a2.sample === 'Au');
      drawDraggableLamp(ctx, dt, cx, jy + jh * 0.5, needsHeat, () => {
        a2.ignited = true; a2.t = 0; a2.particles = [];
        const m = a2.sample;
        const obs = document.getElementById('a2-obs');
        const eq = document.getElementById('a2-eq');
        const badge = document.getElementById('a2-stage-badge');
        if (a2.reagent === 'O2') {
          if (m === 'Mg') { obs.textContent = 'Mg cháy sáng chói trắng, tỏa nhiều nhiệt, tạo bột trắng MgO.'; eq.textContent = '2Mg + O₂ →(t°) 2MgO'; badge.textContent = 'CHÁY SÁNG TRẮNG MgO'; playSound('fizz'); }
          if (m === 'Fe') { a2.cracked = !a2.waterLayer; obs.textContent = a2.cracked ? '⚠️ Thiếu lớp nước đáy bình! Hạt Fe₃O₄ nóng chảy làm nứt đáy bình.' : 'Dây Fe cháy sáng, bắn tia lửa vàng cam, hạt nâu đen Fe₃O₄ rơi an toàn xuống lớp nước.'; eq.textContent = '3Fe + 2O₂ →(t°) Fe₃O₄'; badge.textContent = a2.cracked ? '⚠️ VỠ ĐÁY BÌNH!' : 'ĐỐT Fe TRONG O₂'; playSound(a2.cracked ? 'pop' : 'fizz'); }
          if (m === 'Cu') { obs.textContent = 'Bề mặt thanh đồng đỏ gạch chuyển dần sang màu đen (CuO).'; eq.textContent = '2Cu + O₂ →(t°) 2CuO'; badge.textContent = 'TẠO LỚP CuO ĐEN'; playSound('chime'); }
        } else if (a2.reagent === 'Cl2') {
          playSound('fizz');
          if (m === 'Na') { obs.textContent = 'Na cháy sáng vàng rực, khói trắng NaCl.'; eq.textContent = '2Na + Cl₂ →(t°) 2NaCl'; badge.textContent = 'KHÓI TRẮNG NaCl'; }
          if (m === 'Fe') { obs.textContent = 'Sắt cháy bùng tạo khói nâu đỏ FeCl₃.'; eq.textContent = '2Fe + 3Cl₂ →(t°) 2FeCl₃'; badge.textContent = 'KHÓI NÂU ĐỎ FeCl₃'; }
          if (m === 'Cu') { obs.textContent = 'Đồng cháy tạo khói nâu vàng CuCl₂.'; eq.textContent = 'Cu + Cl₂ →(t°) CuCl₂'; badge.textContent = 'KHÓI NÂU VÀNG CuCl₂'; }
        } else {
          playSound('fizz');
          if (m === 'Fe') { obs.textContent = 'Hỗn hợp bừng sáng tạo chất rắn xám đen FeS.'; eq.textContent = 'Fe + S →(t°) FeS'; badge.textContent = 'TẠO FeS XÁM ĐEN'; }
          if (m === 'Zn') { obs.textContent = 'Bừng sáng mạnh tạo ZnS.'; eq.textContent = 'Zn + S →(t°) ZnS'; badge.textContent = 'TẠO ZnS'; }
        }
        showToast(`🔥 Đã mồi lửa phản ứng ${m} + ${a2.reagent}!`, 'success');
      });
    } else if (a2.tab === 'tn2') {
      layoutMetalTray(w, h);
      metalTrayItems.forEach((it) => {
        const isDragging = dragMetal && dragMetal.sym === it.sym;
        const ix = isDragging ? dragMetal.x : it.homeX;
        const iy = isDragging ? dragMetal.y : it.homeY;
        const isSel = a2.sample === it.sym;
        ctx.fillStyle = isSel ? 'rgba(16,185,129,0.28)' : 'rgba(15,23,42,0.86)';
        ctx.strokeStyle = isSel ? '#34d399' : '#64748b';
        ctx.lineWidth = isSel ? 2.2 : 1.5;
        ctx.beginPath(); ctx.roundRect(ix - 24, iy - 16, 48, 32, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = '800 12px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.sym, ix, iy);
      });
      const bw = Math.min(315, w * 0.78), bh = h * 0.44, bx = cx - bw / 2, by = h * 0.35;
      const beadR = Math.max(5, bh * 0.048);
      const glowR = beadR * 2.2;
      const waterY = by + Math.max(bh * 0.28, glowR * 1.35);
      if (['K', 'Na', 'Ca'].includes(a2.sample)) { a2.t += dt; a2.pink = Math.min(1, a2.pink + dt * 0.38); }
      const r = Math.round(56 + (236 - 56) * a2.pink), g = Math.round(189 + (72 - 189) * a2.pink), b = Math.round(248 + (153 - 248) * a2.pink);
      ctx.fillStyle = `rgba(${r},${g},${b},${0.28 + a2.pink * 0.42})`; ctx.beginPath(); ctx.roundRect(bx + 4, waterY, bw - 8, by + bh - waterY - 4, [4, 4, 16, 16]); ctx.fill();
      if (a2.sample === 'K' || a2.sample === 'Na') {
        const sx = cx + Math.sin(a2.t * 3.4) * (bw * 0.34);
        const flicker = Math.sin(a2.t * 28) * beadR * 0.25;
        // Soft ambient glow inside the beaker
        ctx.fillStyle = a2.sample === 'K' ? 'rgba(192,132,252,0.45)' : 'rgba(251,146,60,0.48)';
        ctx.beginPath(); ctx.arc(sx, waterY - beadR * 0.7, glowR, 0, Math.PI * 2); ctx.fill();
        // Flickering flame tongue
        const fH = Math.min(waterY - by - beadR * 0.4, beadR * 2.9 + flicker);
        ctx.fillStyle = a2.sample === 'K' ? '#d8b4fe' : '#f97316';
        ctx.beginPath();
        ctx.moveTo(sx - beadR * 0.85, waterY);
        ctx.quadraticCurveTo(sx - beadR * 0.35, waterY - fH * 0.9, sx, waterY - fH);
        ctx.quadraticCurveTo(sx + beadR * 0.35, waterY - fH * 0.9, sx + beadR * 0.85, waterY);
        ctx.closePath(); ctx.fill();
        // Inner bright flame core
        ctx.fillStyle = a2.sample === 'K' ? '#faf5ff' : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(sx - beadR * 0.42, waterY);
        ctx.quadraticCurveTo(sx, waterY - fH * 0.65, sx + beadR * 0.42, waterY);
        ctx.closePath(); ctx.fill();
        // Molten metal bead
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, waterY, beadR, 0, Math.PI * 2); ctx.fill();
        // Sparks
        if (Math.random() < 0.55) {
          a2.particles.push({ x: sx + (Math.random() - 0.5) * beadR, y: waterY - beadR * 0.5, vx: (Math.random() - 0.5) * bw * 0.28, vy: -bh * (0.35 + Math.random() * 0.3), life: 0.45 + Math.random() * 0.3, c: a2.sample === 'K' ? '#e879f9' : (Math.random() < 0.5 ? '#fde047' : '#fb923c') });
        }
      } else if (a2.sample) {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(cx - bw * 0.06, by + bh - bh * 0.09, bw * 0.12, Math.max(6, bh * 0.05));
        if (a2.sample === 'Ca' && Math.random() < 0.45) a2.particles.push({ x: cx + (Math.random() - 0.5) * bw * 0.09, y: by + bh - bh * 0.09, vx: 0, vy: -bh * 0.32, life: 1.5, c: '#ffffff' });
      }
      a2.particles.forEach((p) => {
        p.x += (p.vx || 0) * dt; p.y += p.vy * dt; if (p.life !== undefined) p.life -= dt;
        ctx.fillStyle = p.c || '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2); ctx.fill();
      });
      a2.particles = a2.particles.filter((p) => (p.life === undefined || p.life > 0) && p.y > by + 4);
      ctx.strokeStyle = 'rgba(203,213,225,0.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, [8, 8, 18, 18]); ctx.stroke();
    } else if (a2.tab === 'tn3') {
      // In-canvas controls bar for TN3
      const hItems = [
        { k: 'DROP', l: '⚡ Thả 4 ống', w: 108, bg: '#059669', bd: '#6ee7b7' },
        { k: 'MATCH', l: '🔥 Thử H₂', w: 92, bg: '#d97706', bd: '#fcd34d' },
        { k: 'MICRO', l: a2.micro ? '🔬 Vi mô: BẬT' : '🔬 Vi mô', w: 100, bg: a2.micro ? '#4f46e5' : 'rgba(15,23,42,0.85)', bd: a2.micro ? '#a5b4fc' : '#64748b' },
      ];
      const hGap = 8, hTotal = hItems.reduce((s, it) => s + it.w, 0) + (hItems.length - 1) * hGap;
      let hx = (w - hTotal) / 2, hy = 12;
      a2HclBtns = hItems.map((it) => { const r = { ...it, x: hx, y: hy, h: 28 }; hx += it.w + hGap; return r; });
      a2HclBtns.forEach((b) => {
        ctx.fillStyle = b.bg; ctx.strokeStyle = b.bd; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.l, b.x + b.w / 2, b.y + b.h / 2);
      });
      if (a2.hclDropped) a2.hclT = Math.min(10, a2.hclT + dt);
      const fallDur = 0.7;
      const fallP = a2.hclDropped ? Math.min(1, a2.hclT / fallDur) : 0;
      const landed = fallP >= 1;
      const eased = fallP * fallP;
      const list = [{ k: 'Mg', x: w * 0.2, rate: 0.92, c: '#f1f5f9', liq: 'rgba(186,230,253,0.28)' }, { k: 'Al', x: w * 0.4, rate: 0.65, c: '#cbd5e1', liq: 'rgba(186,230,253,0.28)' }, { k: 'Fe', x: w * 0.6, rate: 0.30, c: '#94a3b8', liq: landed ? 'rgba(134,239,172,0.34)' : 'rgba(186,230,253,0.28)' }, { k: 'Cu', x: w * 0.8, rate: 0, c: '#ea580c', liq: 'rgba(186,230,253,0.28)' }];
      const tw = Math.min(54, w * 0.14), th = h * 0.58, ty = h * 0.24;
      list.forEach((tb) => {
        ctx.fillStyle = tb.liq; ctx.beginPath(); ctx.roundRect(tb.x - tw / 2 + 3, ty + th * 0.3, tw - 6, th * 0.7 - 3, [2, 2, 22, 22]); ctx.fill();
        const my = a2.hclDropped ? (ty - 24) + (ty + th - 20 - (ty - 24)) * eased : ty - 24;
        ctx.fillStyle = tb.c; ctx.beginPath(); ctx.roundRect(tb.x - 10, my, 20, 9, 3); ctx.fill();
        if (landed && tb.rate > 0 && Math.random() < tb.rate) a2.particles.push({ x: tb.x + (Math.random() - 0.5) * 24, y: ty + th - 20, vy: -45 - tb.rate * 50, minY: ty + th * 0.32 });
        ctx.strokeStyle = 'rgba(203,213,225,0.75)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(tb.x - tw / 2, ty, tw, th, [4, 4, 24, 24]); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = '700 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(tb.k, tb.x, ty + th + 22);
      });
      a2.particles.forEach((p) => { p.y += p.vy * dt; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill(); });
      a2.particles = a2.particles.filter((p) => p.y > p.minY);
      if (a2.micro) {
        ctx.fillStyle = 'rgba(15,23,42,0.9)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(12, 12, 175, 58, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.font = '700 10px Inter'; ctx.textAlign = 'left'; ctx.fillText('GÓC NHÌN VI MÔ:', 22, 29);
        ctx.fillStyle = '#e2e8f0'; ctx.font = '600 10px Inter'; ctx.fillText('M + 2H⁺ → M²⁺ + H₂↑ (nhường e⁻)', 22, 48);
      }
      if (a2.matchTested) {
        a2.t += dt;
        if (a2.t < 1.9) {
          list.forEach((tb) => {
            if (tb.rate <= 0) return;
            const r = 14 + tb.rate * 6 + Math.sin(a2.t * 14) * 4;
            ctx.fillStyle = 'rgba(56,189,248,0.65)'; ctx.beginPath(); ctx.arc(tb.x, ty - 10, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.fillText('BỐP! H₂', tb.x, ty - 30);
          });
        }
      }
    } else if (a2.tab === 'tn4') {
      // In-canvas controls bar for TN4
      const sPairs = [
        { k: 'FeCu', l: 'Fe+CuSO₄', w: 78 },
        { k: 'CuAg', l: 'Cu+AgNO₃', w: 78 },
        { k: 'ZnCu', l: 'Zn+CuSO₄', w: 78 },
        { k: 'CuFe', l: 'Cu+FeSO₄', w: 78 },
      ];
      const sGap = 6, spTot = sPairs.reduce((s, it) => s + it.w, 0) + (sPairs.length - 1) * sGap;
      let sx = (w - spTot) / 2, sy = 10;
      const runBtn = { k: 'RUN', l: '⚗️ Nhúng KL', w: 102, x: cx - 98, y: h - 38, h: 28, bg: '#0284c7', bd: '#7dd3fc' };
      const micBtn = { k: 'MICRO', l: a2.micro ? '🔬 Vi mô: BẬT' : '🔬 Vi mô', w: 94, x: cx + 12, y: h - 38, h: 28, bg: a2.micro ? '#4f46e5' : 'rgba(15,23,42,0.85)', bd: a2.micro ? '#a5b4fc' : '#64748b' };
      a2SaltBtns = [
        ...sPairs.map((it) => { const act = a2.saltPair === it.k; const r = { ...it, x: sx, y: sy, h: 26, bg: act ? '#4f46e5' : 'rgba(15,23,42,0.85)', bd: act ? '#a5b4fc' : '#64748b' }; sx += it.w + sGap; return r; }),
        runBtn, micBtn,
      ];
      a2SaltBtns.forEach((b) => {
        ctx.fillStyle = b.bg; ctx.strokeStyle = b.bd; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '800 10.5px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.l, b.x + b.w / 2, b.y + b.h / 2);
      });
      if (a2.saltActive) a2.saltP = Math.min(1, a2.saltP + dt * 0.35);
      const tw = Math.min(92, w * 0.25), th = h * 0.6, ty = h * 0.2;
      const colors = { FeCu: [[14, 165, 233], [134, 239, 172], '#94a3b8', '#c2410c'], CuAg: [[226, 232, 240], [56, 189, 248], '#d97742', '#f8fafc'], ZnCu: [[14, 165, 233], [226, 232, 240], '#cbd5e1', '#b45309'], CuFe: [[134, 239, 172], [134, 239, 172], '#d97742', null] };
      const [c0, c1, stripC, coatC] = colors[a2.saltPair], p = a2.saltActive ? a2.saltP : 0;
      ctx.fillStyle = `rgba(${Math.round(c0[0] + (c1[0] - c0[0]) * p)},${Math.round(c0[1] + (c1[1] - c0[1]) * p)},${Math.round(c0[2] + (c1[2] - c0[2]) * p)},0.55)`;
      ctx.beginPath(); ctx.roundRect(cx - tw / 2 + 3, ty + th * 0.32, tw - 6, th * 0.68 - 3, [2, 2, 36, 36]); ctx.fill();
      ctx.fillStyle = stripC; ctx.fillRect(cx - 6, ty + 24, 12, th * 0.72);
      if (coatC && p > 0.05) { ctx.fillStyle = coatC; ctx.globalAlpha = p; ctx.fillRect(cx - 9, ty + th * 0.42, 18, th * 0.45); ctx.globalAlpha = 1; }
      ctx.strokeStyle = 'rgba(203,213,225,0.78)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(cx - tw / 2, ty, tw, th, [4, 4, 38, 38]); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(`Tiến trình phản ứng: ${Math.round(p * 100)}%`, cx, ty + th + 24);
      if (a2.micro) {
        ctx.fillStyle = 'rgba(15,23,42,0.9)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(12, 12, 195, 58, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.font = '700 10px Inter'; ctx.textAlign = 'left'; ctx.fillText('GÓC NHÌN VI MÔ (ION):', 22, 29);
        ctx.fillStyle = '#e2e8f0'; ctx.font = '600 10px Inter'; ctx.fillText(a2.saltPair === 'CuFe' ? 'Không trao đổi electron' : 'KL mạnh nhường e⁻ cho ion KL yếu', 22, 48);
      }
    }
  }

  function drawApp3(ctx, w, h, dt) {
    ctx.clearRect(0, 0, w, h);
    bindA3CanvasDrag();
    if (a3.running) { a3.raceT = Math.min(9, a3.raceT + dt); if (a3.raceT >= 9) a3.running = false; }
    const ty = h * 0.42, th = h * 0.42, tw = Math.min(50, w * 0.13);
    ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.roundRect(w * 0.08, ty + th + 2, w * 0.84, 10, 4); ctx.fill();
    a3.metals.forEach((m, idx) => {
      const x = w * (0.2 + idx * 0.2), rate = getRaceRate(m);
      const fallDur = 0.75;
      const fallP = a3.raceT > 0 ? Math.min(1, a3.raceT / fallDur) : 0;
      const landed = fallP >= 1;
      const reactT = Math.max(0, a3.raceT - fallDur);
      const balR = landed && reactT > 0 ? Math.min(34, 6 + Math.sqrt(rate * reactT) * 2.8) : 0;
      // Chỉ hiện bóng bay khí H₂ SAU KHI kim loại rơi xuống đáy và bắt đầu phản ứng
      if (balR > 0 && rate > 0) {
        ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.ellipse(x, ty - balR - 4, balR * 0.85, balR, 0, 0, Math.PI * 2); ctx.fill();
        if (balR > 12) { ctx.fillStyle = '#fff'; ctx.font = '800 10px Inter'; ctx.textAlign = 'center'; ctx.fillText('H₂', x, ty - balR); }
      }
      ctx.fillStyle = a3.reagent === 'HCl' ? (m === 'Fe' && reactT > 1.5 ? 'rgba(134,239,172,0.34)' : 'rgba(186,230,253,0.3)') : 'rgba(56,189,248,0.32)';
      ctx.beginPath(); ctx.roundRect(x - tw / 2 + 2, ty + th * 0.34, tw - 4, th * 0.66 - 2, [2, 2, 20, 20]); ctx.fill();
      // Rơi mượt theo trọng lực (eased fall) thay vì tele xuống đáy
      const eased = fallP * fallP;
      const startY = ty - 28, endY = ty + th - 14;
      const my = a3.raceT > 0 ? startY + (endY - startY) * eased : startY;
      ctx.fillStyle = METAL_PHYS[m]?.color || '#94a3b8';
      ctx.beginPath(); ctx.roundRect(x - 10, my, 20, 9, 3); ctx.fill();
      if (a3.running && landed && rate > 0 && Math.random() < Math.min(0.95, rate * 0.055)) a3.particles.push({ x: x + (Math.random() - 0.5) * 24, y: ty + th - 14, vy: -40 - rate * 3.5, minY: ty + th * 0.34 });
      ctx.strokeStyle = 'rgba(203,213,225,0.78)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(x - tw / 2, ty, tw, th, [4, 4, 22, 22]); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(`${m} (${landed && rate > 0 ? Math.round(balR * 2) : 0}mL)`, x, ty + th + 28);
    });
    a3.particles.forEach((p) => { p.y += p.vy * dt; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); });
    a3.particles = a3.particles.filter((p) => p.y > p.minY);
    drawA3Tray(ctx, w, h);
  }

  function drawApp4(ctx, w, h, dt) {
    ctx.clearRect(0, 0, w, h); const cx = w * 0.5;
    if (a4.tab === 'tn1') {
      if (a4.elecOn) a4.elecLevel = Math.min(100, a4.elecLevel + dt * 10);
      const bx = cx - 145, bw = 290, by = h * 0.32, bh = h * 0.55;
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - 55, 16, 110, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e9d5ff'; ctx.font = '800 11px Inter'; ctx.textAlign = 'center'; ctx.fillText(a4.elecOn ? 'DC: ĐANG BẬT' : 'DC: TẮT', cx, 36);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 25, 48); ctx.lineTo(cx - 75, by - 14); ctx.moveTo(cx + 25, 48); ctx.lineTo(cx + 75, by - 14); ctx.stroke();
      ctx.fillStyle = a4.compound === 'Al2O3' ? 'rgba(234,88,12,0.55)' : 'rgba(217,119,6,0.5)'; ctx.fillRect(bx + 6, by + 22, bw - 12, bh - 28);
      const lvH = (a4.elecLevel / 100) * 38; ctx.fillStyle = a4.compound === 'Al2O3' ? '#cbd5e1' : '#f1f5f9'; ctx.fillRect(bx + 6, by + bh - 6 - lvH, bw - 12, lvH);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#64748b';
      [cx - 75, cx + 75].forEach((ax) => { ctx.beginPath(); ctx.roundRect(ax - 16, by - 16, 32, 92, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f87171'; ctx.font = '800 14px Inter'; ctx.fillText('+', ax, by + 24); ctx.fillStyle = '#0f172a'; if (a4.elecOn && Math.random() < 0.45) a4.particles.push({ x: ax + (Math.random() - 0.5) * 28, y: by + 72, vy: -55, c: a4.compound === 'Al2O3' ? '#f8fafc' : '#bef264' }); });
      a4.particles.forEach((p) => { p.y += p.vy * dt; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); });
      a4.particles = a4.particles.filter((p) => p.y > by + 16);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, [4, 4, 14, 14]); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.font = '700 11px Inter';
      ctx.fillText(`T = ${a4.compound === 'Al2O3' ? (a4.cryolite ? '~950 °C (Cryolite)' : '2050 °C (Rất cao!)') : '~801 °C'} | Thu ${a4.compound === 'Al2O3' ? 'Al lỏng' : 'Na lỏng'}: ${Math.round(a4.elecLevel)}%`, cx, by + bh + 22);
    } else if (a4.tab === 'tn2') {
      if (a4.thermMode === 'blast') {
        if (a4.blastOn) { a4.blastTemp = Math.min(1600, a4.blastTemp + dt * 280); if (a4.blastTemp > 850) a4.blastIron = Math.min(100, a4.blastIron + dt * 15); }
        const glow = Math.min(1, a4.blastTemp / 1500), g = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.85);
        g.addColorStop(0, '#334155'); g.addColorStop(0.55, `rgba(217,119,6,${0.25 + glow * 0.65})`); g.addColorStop(1, `rgba(220,38,38,${0.35 + glow * 0.65})`);
        ctx.fillStyle = g; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - 52, h * 0.14); ctx.lineTo(cx + 52, h * 0.14); ctx.lineTo(cx + 76, h * 0.62); ctx.lineTo(cx + 60, h * 0.85); ctx.lineTo(cx - 60, h * 0.85); ctx.lineTo(cx - 76, h * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (a4.blastIron > 0) { const ih = (a4.blastIron / 100) * 52; ctx.fillStyle = '#f97316'; ctx.fillRect(cx - 56, h * 0.84 - ih, 112, ih); if (a4.blastIron > 20) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(cx - 59, h * 0.84 - ih - 10, 118, 10); } }
        ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11px Inter'; ctx.textAlign = 'center'; ctx.fillText('Nạp: Fe₂O₃ + Than cốc (C) + Đá vôi', cx, h * 0.1);
        ctx.fillStyle = '#fdba74'; ctx.fillText(`Đáy lò: ${Math.round(a4.blastTemp)} °C | Gang lỏng: ${Math.round(a4.blastIron)}%`, cx, h * 0.94);
      } else {
        const p = a4.tubeP / 100; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.18, h * 0.36, w * 0.48, 36);
        ctx.fillStyle = `rgb(${Math.round(15 + (194 - 15) * p)},${Math.round(23 + (65 - 23) * p)},${Math.round(42 + (12 - 42) * p)})`;
        ctx.beginPath(); ctx.roundRect(w * 0.33, h * 0.41, w * 0.18, 16, 6); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.font = '700 11px Inter'; ctx.textAlign = 'center'; ctx.fillText(p > 0.5 ? 'Cu (đỏ gạch)' : 'CuO (màu đen)', w * 0.42, h * 0.31); ctx.fillText(`${a4.tubeGas} →`, w * 0.11, h * 0.42);
        if (p > 0.05) { ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.ellipse(w * 0.42, h * 0.57, 10, 18, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = a4.tubeGas === 'CO' && p > 0.45 ? 'rgba(241,245,249,0.75)' : 'rgba(186,230,253,0.35)';
        ctx.fillRect(w * 0.72, h * 0.52, 62, 54); ctx.strokeRect(w * 0.72, h * 0.52, 62, 54);
        ctx.beginPath(); ctx.moveTo(w * 0.66, h * 0.42); ctx.lineTo(w * 0.78, h * 0.42); ctx.lineTo(w * 0.78, h * 0.66); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillText(a4.tubeGas === 'CO' ? (p > 0.45 ? 'Vôi trong đục!' : 'dd Ca(OH)₂') : (p > 0.45 ? 'Giọt H₂O' : 'Hứng H₂O'), w * 0.72 + 31, h * 0.74);
      }
    } else {
      if (a4.hydroOn) a4.hydroP = Math.min(1, a4.hydroP + dt * 0.35);
      const p = a4.hydroP, bw = 240, bh = 160, bx = cx - bw / 2, by = h * 0.28;
      ctx.fillStyle = `rgba(${14 + 120 * p},${165 + 70 * p},${233 - 60 * p},0.55)`; ctx.beginPath(); ctx.roundRect(bx + 4, by + 26, bw - 8, bh - 30, [4, 4, 16, 16]); ctx.fill();
      if (a4.hydroOn) { ctx.fillStyle = '#64748b'; ctx.fillRect(cx - 56, by + bh - 26, 112, 16); ctx.fillStyle = `rgba(194,65,12,${p})`; ctx.fillRect(cx - 58, by + bh - 30, 116, 20); }
      ctx.strokeStyle = 'rgba(203,213,225,0.78)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, [6, 6, 18, 18]); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(a4.hydroOn ? `Đồng đỏ bám: ${Math.round(p * 100)}% (Fe + CuSO₄ → FeSO₄ + Cu↓)` : 'Bể chứa dung dịch CuSO₄ (xanh lam)', cx, by + bh + 28);
    }
  }

  let lastT = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, (ts - lastT) / 1000); lastT = ts;
    if (state.view === 'app1' && c1) drawApp1(c1.ctx, c1.w, c1.h, dt);
    if (state.view === 'app2' && c2) drawApp2(c2.ctx, c2.w, c2.h, dt);
    if (state.view === 'app3' && c3 && a3.tab === 'tn1') drawApp3(c3.ctx, c3.w, c3.h, dt);
    requestAnimationFrame(tick);
  }

  function applyTheme() {
    document.documentElement.classList.toggle('dark', !!state.darkMode);
    document.getElementById('dark-icon').textContent = state.darkMode ? '☀️' : '🌙';
    document.getElementById('sound-icon').textContent = state.soundOn ? '🔊' : '🔇';
  }
  document.getElementById('btn-dark').addEventListener('click', () => { state.darkMode = !state.darkMode; saveState(); applyTheme(); });
  document.getElementById('btn-sound').addEventListener('click', () => { state.soundOn = !state.soundOn; saveState(); applyTheme(); });
  document.getElementById('btn-reset-portal').addEventListener('click', () => {
    state.doneExps = Object.assign({}, defaultState.doneExps); state.expSteps = {}; state.quizAnswers = {};
    saveState(); updateDashboardStats();
    renderStepBox(`a1_${a1.tab === 'quiz' ? 'tn1' : a1.tab}`, 'a1-poe-box');
    renderStepBox(`a2_${a2.tab === 'quiz' ? 'tn1' : a2.tab}`, 'a2-poe-box');
    renderStepBox('a3_tn1', 'a3-tn1-poe-box'); renderStepBox('a3_tn2', 'a3-tn2-poe-box');
    if (document.getElementById('a3-tn3-poe-box')) renderStepBox('a3_tn3', 'a3-tn3-poe-box');
    showToast('Đã đặt lại tiến độ thực hành của cả 3 Phòng!', 'info');
  });

  /* ======================== MINI-GAME: NHẬN BIẾT 4 LỌ KIM LOẠI MẤT NHÃN ======================== */
  const MYSTERY_POOL = ['Na', 'Mg', 'Al', 'Fe', 'Cu', 'Ag'];
  const MYSTERY_REAGENTS = [
    { k: 'H2O', label: 'H₂O + Phenolphthalein' },
    { k: 'HCl', label: 'dd HCl loãng' },
    { k: 'CuSO4', label: 'dd CuSO₄ (xanh lam)' },
    { k: 'AgNO3', label: 'dd AgNO₃' },
  ];
  const MYSTERY_OBS = {
    Na:    { H2O: '💖 Tan, sủi bọt mạnh, hóa hồng', HCl: '🔥 Phản ứng mãnh liệt, sủi bọt', CuSO4: 'Kết tủa xanh lơ Cu(OH)₂ + sủi bọt', AgNO3: 'Phản ứng mãnh liệt + kết tủa' },
    Mg:    { H2O: 'Không PƯ (t° thường)', HCl: '💨 Sủi bọt H₂ rất mạnh', CuSO4: 'Bám đồng đỏ, nhạt màu xanh', AgNO3: 'Bám bạc trắng sáng' },
    Al:    { H2O: 'Không PƯ (màng oxide)', HCl: '💨 Sủi bọt H₂ mạnh', CuSO4: 'Bám đồng đỏ, nhạt màu xanh', AgNO3: 'Bám bạc trắng sáng' },
    Fe:    { H2O: 'Không PƯ', HCl: '💨 Sủi bọt đều, dd xanh lục nhạt', CuSO4: 'Bám đồng đỏ, dd chuyển lục nhạt', AgNO3: 'Bám bạc trắng, dd lục nhạt' },
    Cu:    { H2O: 'Không PƯ', HCl: 'Không PƯ', CuSO4: 'Không PƯ', AgNO3: '✨ Bám bạc trắng, dd hóa xanh lam' },
    Ag:    { H2O: 'Không PƯ', HCl: 'Không PƯ', CuSO4: 'Không PƯ', AgNO3: 'Không PƯ' },
  };
  let mysteryState = { secret: [], reagent: 'H2O', tested: {}, guesses: ['', '', '', ''], msg: null };

  function initMystery() {
    const arr = [...MYSTERY_POOL];
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    mysteryState = { secret: arr.slice(0, 4), reagent: 'H2O', tested: {}, guesses: ['', '', '', ''], msg: null };
  }

  function renderMystery() {
    const body = document.getElementById('mystery-body');
    if (!body) return;
    const labels = ['A', 'B', 'C', 'D'];
    body.innerHTML = `
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-xs font-bold text-slate-500 mr-1">Chọn thuốc thử:</span>
        ${MYSTERY_REAGENTS.map((r) => `<button data-mreag="${r.k}" type="button" class="px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${mysteryState.reagent === r.k ? 'bg-purple-600 text-white border-purple-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}">${r.label}</button>`).join('')}
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        ${labels.map((lbl, idx) => {
          const sym = mysteryState.secret[idx];
          const res = mysteryState.tested[`${idx}_${mysteryState.reagent}`];
          return `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-center">
              <div class="font-extrabold text-sm text-purple-700 dark:text-purple-300">Lọ ${lbl}</div>
              <button data-mtest="${idx}" type="button" class="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition">Nhỏ thuốc thử</button>
              <div class="text-[11px] min-h-[38px] flex items-center justify-center leading-snug ${res ? 'text-slate-800 dark:text-slate-100 font-semibold' : 'text-slate-400'}">${res ? MYSTERY_OBS[sym][mysteryState.reagent] : 'Chưa thử'}</div>
              <select data-mguess="${idx}" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold">
                <option value="">-- Đoán lọ ${lbl} --</option>
                ${MYSTERY_POOL.map((m) => `<option value="${m}" ${mysteryState.guesses[idx] === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
          `;
        }).join('')}
      </div>
      ${mysteryState.msg ? `<div class="p-3 rounded-xl text-xs sm:text-sm font-bold ${mysteryState.msg.ok ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'}">${mysteryState.msg.txt}</div>` : ''}
      <div class="flex flex-wrap gap-2">
        <button id="btn-mystery-check" type="button" class="btn-primary-cta flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition">✓ Kiểm tra đáp án</button>
        <button id="btn-mystery-new" type="button" class="btn-secondary-ghost px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition">Đổi đề mới</button>
      </div>
    `;
    body.querySelectorAll('[data-mreag]').forEach((b) => b.addEventListener('click', () => { mysteryState.reagent = b.dataset.mreag; renderMystery(); }));
    body.querySelectorAll('[data-mtest]').forEach((b) => b.addEventListener('click', () => {
      const idx = b.dataset.mtest;
      mysteryState.tested[`${idx}_${mysteryState.reagent}`] = true;
      playSound('fizz');
      renderMystery();
    }));
    body.querySelectorAll('[data-mguess]').forEach((s) => s.addEventListener('change', (e) => { mysteryState.guesses[Number(s.dataset.mguess)] = e.target.value; }));
    document.getElementById('btn-mystery-new').addEventListener('click', () => { initMystery(); renderMystery(); });
    document.getElementById('btn-mystery-check').addEventListener('click', () => {
      if (mysteryState.guesses.some((g) => !g)) { showToast('Hãy chọn dự đoán cho cả 4 lọ A, B, C, D!', 'warn'); return; }
      const correct = mysteryState.guesses.filter((g, i) => g === mysteryState.secret[i]).length;
      if (correct === 4) {
        mysteryState.msg = { ok: true, txt: `🎉 Tuyệt vời! Bạn đã nhận biết đúng cả 4 lọ: A=${mysteryState.secret[0]}, B=${mysteryState.secret[1]}, C=${mysteryState.secret[2]}, D=${mysteryState.secret[3]}.` };
        playSound('chime'); fireConfetti(); showToast('🏅 Hoàn thành thử thách Nhận biết 4 kim loại!', 'success');
      } else {
        mysteryState.msg = { ok: false, txt: `Đúng ${correct}/4 lọ. Hãy thử thêm thuốc thử khác để phân biệt nhé!` };
        playSound('pop');
      }
      renderMystery();
    });
  }

  const btnOpenMystery = document.getElementById('btn-open-mystery');
  if (btnOpenMystery) {
    btnOpenMystery.addEventListener('click', () => {
      if (!mysteryState.secret.length) initMystery();
      renderMystery();
      document.getElementById('modal-mystery').classList.remove('hidden');
    });
  }

  window.addEventListener('load', () => {
    applyTheme(); renderProfile(); renderAllRoomLinks(); updateDashboardStats(); renderApp3Strip();
    preloadQrCode();
    setApp1Tab('tn1'); setApp2Tab('tn1'); setApp3Tab('tn1');
    openView('home'); requestAnimationFrame(tick);
  });
})();
