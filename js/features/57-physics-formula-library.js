/* PHYSICS HUB 6.2.5.43 — searchable Physics formula library for the teacher editor.
 * Pure JavaScript, local catalogue, lazy KaTeX preview, and safe cursor insertion.
 * This module does not modify the exam parser, question model, grading or Supabase.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_PHYSICS_FORMULA_LIBRARY_642) return;
  window.__HV_PHYSICS_FORMULA_LIBRARY_642 = true;

  var FORMULAS = [
    { id:'kin-v', category:'Động học', title:'Vận tốc trong chuyển động thẳng đều', latex:'v=\\frac{s}{t}', variables:'v: vận tốc (m/s); s: quãng đường (m); t: thời gian (s).', condition:'Chuyển động thẳng đều; tốc độ không đổi.', aliases:'tốc độ, vận tốc trung bình' },
    { id:'kin-a', category:'Động học', title:'Gia tốc trung bình', latex:'a=\\frac{\\Delta v}{\\Delta t}=\\frac{v-v_0}{t}', variables:'a: gia tốc (m/s²); v₀, v: vận tốc đầu và cuối (m/s); t: thời gian (s).', condition:'Gia tốc không đổi khi dùng công thức v=v₀+at.', aliases:'gia tốc, biến thiên vận tốc' },
    { id:'kin-vt', category:'Động học', title:'Vận tốc tức thời – gia tốc không đổi', latex:'v=v_0+at', variables:'v₀, v: vận tốc (m/s); a: gia tốc (m/s²); t: thời gian (s).', condition:'Chuyển động thẳng biến đổi đều.', aliases:'chuyển động biến đổi đều' },
    { id:'kin-s', category:'Động học', title:'Phương trình tọa độ/quãng đường', latex:'s=v_0t+\\frac{1}{2}at^2', variables:'s: độ dời (m); v₀: vận tốc đầu (m/s); a: gia tốc (m/s²); t: thời gian (s).', condition:'Chọn chiều dương và quy ước dấu nhất quán.', aliases:'phương trình chuyển động' },
    { id:'kin-v2', category:'Động học', title:'Hệ thức độc lập thời gian', latex:'v^2-v_0^2=2as', variables:'v₀, v (m/s); a (m/s²); s (m).', condition:'Chuyển động thẳng với gia tốc không đổi.', aliases:'liên hệ vận tốc quãng đường' },
    { id:'kin-freefall', category:'Động học', title:'Rơi tự do từ trạng thái nghỉ', latex:'v=gt,\\qquad h=\\frac{1}{2}gt^2', variables:'g ≈ 9,81 m/s²; h: độ cao rơi (m); t (s).', condition:'Bỏ qua sức cản không khí, gần mặt đất.', aliases:'rơi tự do, trọng trường' },

    { id:'dyn-newton', category:'Động lực học', title:'Định luật II Newton', latex:'\\vec{F}_{\\mathrm{net}}=m\\vec{a}', variables:'F: hợp lực (N); m: khối lượng (kg); a: gia tốc (m/s²).', condition:'Trong hệ quy chiếu quán tính; tổng hợp mọi lực tác dụng.', aliases:'newton, hợp lực' },
    { id:'dyn-weight', category:'Động lực học', title:'Trọng lực gần mặt đất', latex:'P=mg', variables:'P: trọng lượng (N); m (kg); g ≈ 9,81 m/s².', condition:'Vật ở gần mặt đất, g coi như không đổi.', aliases:'trọng lượng, trọng lực' },
    { id:'dyn-friction', category:'Động lực học', title:'Lực ma sát trượt', latex:'F_{\\mathrm{mst}}=\\mu_tN', variables:'μₜ: hệ số ma sát trượt; N: áp lực pháp tuyến (N).', condition:'Mô hình ma sát trượt khô cơ bản.', aliases:'ma sát, hệ số ma sát' },
    { id:'dyn-hooke', category:'Động lực học', title:'Định luật Hooke', latex:'F_{\\mathrm{đh}}=k\\left|\\Delta l\\right|', variables:'Fđh (N); k: độ cứng lò xo (N/m); Δl: độ biến dạng (m).', condition:'Trong giới hạn đàn hồi; độ lớn lực đàn hồi.', aliases:'lò xo, lực đàn hồi' },
    { id:'dyn-centripetal', category:'Động lực học', title:'Gia tốc hướng tâm', latex:'a_{\\mathrm{ht}}=\\frac{v^2}{r}=\\omega^2r', variables:'aht (m/s²); v (m/s); r (m); ω (rad/s).', condition:'Chuyển động tròn bán kính r.', aliases:'hướng tâm, chuyển động tròn' },
    { id:'dyn-gravity', category:'Động lực học', title:'Định luật vạn vật hấp dẫn', latex:'F=G\\frac{m_1m_2}{r^2}', variables:'G ≈ 6,674×10⁻¹¹ N·m²/kg²; m₁,m₂ (kg); r (m).', condition:'Hai vật được mô hình hóa như các chất điểm/cầu đối xứng.', aliases:'hấp dẫn, lực hấp dẫn' },

    { id:'energy-work', category:'Năng lượng', title:'Công của lực không đổi', latex:'A=Fs\\cos\\alpha', variables:'A: công (J); F (N); s (m); α: góc giữa lực và độ dời.', condition:'Lực không đổi trong quá trình dịch chuyển thẳng.', aliases:'công cơ học' },
    { id:'energy-power', category:'Năng lượng', title:'Công suất cơ học', latex:'\\mathcal{P}=\\frac{A}{t}=Fv\\cos\\alpha', variables:'P: công suất (W); A (J); t (s); F (N); v (m/s).', condition:'Biểu thức Fv áp dụng cho lực và vận tốc tức thời tương ứng.', aliases:'công suất' },
    { id:'energy-kinetic', category:'Năng lượng', title:'Động năng', latex:'W_{\\mathrm{đ}}=\\frac{1}{2}mv^2', variables:'Wđ (J); m (kg); v (m/s).', condition:'Động năng trong cơ học cổ điển.', aliases:'động năng' },
    { id:'energy-potential', category:'Năng lượng', title:'Thế năng trọng trường', latex:'W_{\\mathrm{t}}=mgh', variables:'Wt (J); m (kg); g (m/s²); h (m) so với mốc chọn.', condition:'Trường hấp dẫn gần mặt đất, g không đổi.', aliases:'thế năng, cơ năng' },
    { id:'energy-mechanical', category:'Năng lượng', title:'Cơ năng trong trọng trường', latex:'W=W_{\\mathrm{đ}}+W_{\\mathrm{t}}=\\frac12mv^2+mgh', variables:'W: cơ năng (J); các đại lượng theo SI.', condition:'Cơ năng bảo toàn khi chỉ có lực thế sinh công (ví dụ bỏ qua cản).', aliases:'bảo toàn cơ năng' },
    { id:'energy-efficiency', category:'Năng lượng', title:'Hiệu suất', latex:'H=\\frac{A_{\\mathrm{ích}}}{A_{\\mathrm{toàn}}}\\times100\\%', variables:'Aích: công/năng lượng có ích; Atoàn: công/năng lượng cung cấp.', condition:'Các đại lượng năng lượng cùng đơn vị; 0 ≤ H ≤ 100%.', aliases:'hiệu suất máy' },

    { id:'momentum-p', category:'Động lượng & Va chạm', title:'Động lượng', latex:'\\vec{p}=m\\vec{v}', variables:'p: động lượng (kg·m/s); m (kg); v (m/s).', condition:'Động lượng là đại lượng vectơ.', aliases:'động lượng' },
    { id:'momentum-impulse', category:'Động lượng & Va chạm', title:'Xung lượng của lực', latex:'\\vec{F}\\,\\Delta t=\\Delta\\vec{p}', variables:'F (N); Δt (s); Δp: độ biến thiên động lượng (kg·m/s).', condition:'Lực không đổi hoặc F là lực trung bình trong khoảng thời gian xét.', aliases:'xung lượng, va chạm' },
    { id:'momentum-conservation', category:'Động lượng & Va chạm', title:'Bảo toàn động lượng', latex:'\\sum_i\\vec{p}_{i,\\,\\mathrm{trước}}=\\sum_i\\vec{p}_{i,\\,\\mathrm{sau}}', variables:'pᵢ: động lượng của vật thứ i.', condition:'Hệ cô lập hoặc tổng ngoại lực xung lượng không đáng kể.', aliases:'va chạm, hệ cô lập' },
    { id:'momentum-circular', category:'Động lượng & Va chạm', title:'Lực hướng tâm', latex:'F_{\\mathrm{ht}}=m\\frac{v^2}{r}=m\\omega^2r', variables:'Fht (N); m (kg); v (m/s); r (m); ω (rad/s).', condition:'Hợp lực theo phương bán kính hướng vào tâm.', aliases:'lực hướng tâm' },

    { id:'electric-current', category:'Điện học', title:'Cường độ dòng điện', latex:'I=\\frac{\\Delta q}{\\Delta t}', variables:'I (A); Δq: điện lượng (C); Δt (s).', condition:'Giá trị trung bình trong khoảng thời gian xét.', aliases:'dòng điện, điện lượng' },
    { id:'electric-ohm', category:'Điện học', title:'Định luật Ohm cho điện trở', latex:'U=IR', variables:'U: hiệu điện thế (V); I (A); R: điện trở (Ω).', condition:'Điện trở ohmic ở điều kiện vật lí không đổi.', aliases:'ôm, điện trở' },
    { id:'electric-resistance', category:'Điện học', title:'Điện trở dây dẫn', latex:'R=\\rho\\frac{l}{S}', variables:'ρ: điện trở suất (Ω·m); l (m); S (m²).', condition:'Dây dẫn đồng chất, tiết diện đều, nhiệt độ xác định.', aliases:'điện trở suất' },
    { id:'electric-power', category:'Điện học', title:'Công suất điện', latex:'P=UI=I^2R=\\frac{U^2}{R}', variables:'P (W); U (V); I (A); R (Ω).', condition:'Các dạng tương đương khi phần tử tuân theo U=IR.', aliases:'công suất điện' },
    { id:'electric-energy', category:'Điện học', title:'Điện năng tiêu thụ', latex:'A=UIt=Pt', variables:'A (J); U (V); I (A); t (s); P (W).', condition:'U và I không đổi; nếu biến thiên cần xét tích phân hoặc giá trị phù hợp.', aliases:'điện năng, công của dòng điện' },
    { id:'electric-joule', category:'Điện học', title:'Định luật Joule–Lenz', latex:'Q=I^2Rt', variables:'Q (J); I (A); R (Ω); t (s).', condition:'Dòng điện và điện trở không đổi trong thời gian t.', aliases:'nhiệt lượng tỏa ra' },
    { id:'electric-series', category:'Điện học', title:'Điện trở mắc nối tiếp', latex:'R_{\\mathrm{tđ}}=R_1+R_2+\\cdots+R_n', variables:'R, Rᵢ (Ω).', condition:'Các điện trở mắc nối tiếp trong mạch.', aliases:'mạch nối tiếp' },
    { id:'electric-parallel', category:'Điện học', title:'Điện trở mắc song song', latex:'\\frac{1}{R_{\\mathrm{tđ}}}=\\frac{1}{R_1}+\\frac{1}{R_2}+\\cdots+\\frac{1}{R_n}', variables:'R, Rᵢ (Ω).', condition:'Các điện trở mắc song song; mọi Rᵢ khác 0.', aliases:'mạch song song' },

    { id:'magnetic-force-wire', category:'Từ học & Cảm ứng', title:'Lực từ tác dụng lên dây dẫn', latex:'F=BIl\\sin\\alpha', variables:'B (T); I (A); l (m); α: góc giữa dây dẫn và B.', condition:'Dây thẳng dài l đặt trong từ trường đều.', aliases:'lực Ampe, từ trường' },
    { id:'magnetic-lorentz', category:'Từ học & Cảm ứng', title:'Lực Lorentz từ', latex:'F=|q|vB\\sin\\alpha', variables:'q (C); v (m/s); B (T); α: góc giữa v và B.', condition:'Độ lớn lực từ lên điện tích chuyển động.', aliases:'lorentz, hạt tích điện' },
    { id:'magnetic-flux', category:'Từ học & Cảm ứng', title:'Từ thông qua diện tích phẳng', latex:'\\Phi=BS\\cos\\alpha', variables:'Φ (Wb); B (T); S (m²); α: góc giữa B và pháp tuyến mặt.', condition:'Từ trường đều, mặt phẳng diện tích S.', aliases:'từ thông' },
    { id:'magnetic-faraday', category:'Từ học & Cảm ứng', title:'Định luật Faraday–Lenz', latex:'|\\mathcal{E}|=\\left|\\frac{\\Delta\\Phi}{\\Delta t}\\right|', variables:'ε (V); ΔΦ (Wb); Δt (s).', condition:'Suất điện động cảm ứng trung bình; chiều xác định theo định luật Lenz.', aliases:'cảm ứng điện từ, suất điện động' },

    { id:'osc-x', category:'Dao động & Sóng', title:'Li độ dao động điều hòa', latex:'x=A\\cos(\\omega t+\\varphi)', variables:'x, A (m); ω (rad/s); t (s); φ (rad).', condition:'Dao động điều hòa.', aliases:'dao động điều hòa, li độ' },
    { id:'osc-v', category:'Dao động & Sóng', title:'Vận tốc dao động điều hòa', latex:'v=-\\omega A\\sin(\\omega t+\\varphi)', variables:'v (m/s); A (m); ω (rad/s); φ (rad).', condition:'Đạo hàm li độ theo thời gian.', aliases:'vận tốc dao động' },
    { id:'osc-a', category:'Dao động & Sóng', title:'Gia tốc dao động điều hòa', latex:'a=-\\omega^2x', variables:'a (m/s²); ω (rad/s); x (m).', condition:'Gia tốc luôn hướng về vị trí cân bằng.', aliases:'gia tốc dao động' },
    { id:'osc-spring-period', category:'Dao động & Sóng', title:'Chu kì con lắc lò xo', latex:'T=2\\pi\\sqrt{\\frac{m}{k}}', variables:'T (s); m (kg); k (N/m).', condition:'Lò xo lí tưởng, dao động nhỏ, bỏ qua ma sát.', aliases:'con lắc lò xo' },
    { id:'osc-pendulum-period', category:'Dao động & Sóng', title:'Chu kì con lắc đơn', latex:'T=2\\pi\\sqrt{\\frac{l}{g}}', variables:'T (s); l (m); g (m/s²).', condition:'Góc lệch nhỏ; dây không dãn, khối lượng dây không đáng kể.', aliases:'con lắc đơn' },
    { id:'wave-speed', category:'Dao động & Sóng', title:'Tốc độ truyền sóng', latex:'v=\\lambda f=\\frac{\\lambda}{T}', variables:'v (m/s); λ: bước sóng (m); f (Hz); T (s).', condition:'Sóng tuần hoàn truyền trong môi trường xác định.', aliases:'bước sóng, tần số' },
    { id:'wave-angular', category:'Dao động & Sóng', title:'Tần số góc và chu kì', latex:'\\omega=2\\pi f=\\frac{2\\pi}{T}', variables:'ω (rad/s); f (Hz); T (s).', condition:'Dao động/sóng điều hòa.', aliases:'tần số góc' },

    { id:'optics-index', category:'Quang học', title:'Chiết suất tuyệt đối', latex:'n=\\frac{c}{v}', variables:'n: chiết suất; c ≈ 3×10⁸ m/s; v: tốc độ ánh sáng trong môi trường.', condition:'Môi trường trong suốt, xét chiết suất pha theo mô hình phổ thông.', aliases:'chiết suất' },
    { id:'optics-snell', category:'Quang học', title:'Định luật khúc xạ ánh sáng', latex:'n_1\\sin i=n_2\\sin r', variables:'n₁,n₂: chiết suất; i: góc tới; r: góc khúc xạ.', condition:'Góc đo với pháp tuyến tại mặt phân cách.', aliases:'snell, khúc xạ' },
    { id:'optics-lens', category:'Quang học', title:'Công thức thấu kính mỏng', latex:'\\frac{1}{f}=\\frac{1}{d}+\\frac{1}{d\'}', variables:'f: tiêu cự; d: khoảng cách vật; d′: khoảng cách ảnh (cùng đơn vị).', condition:'Dùng quy ước dấu nhất quán cho thấu kính mỏng.', aliases:'thấu kính, tiêu cự' },
    { id:'optics-magnification', category:'Quang học', title:'Độ phóng đại ảnh', latex:'k=\\frac{h\'}{h}=-\\frac{d\'}{d}', variables:'k: độ phóng đại; h,h′: chiều cao vật/ảnh; d,d′: khoảng cách vật/ảnh.', condition:'Theo quy ước dấu của thấu kính mỏng.', aliases:'độ phóng đại' },

    { id:'thermal-heat', category:'Nhiệt học', title:'Nhiệt lượng làm thay đổi nhiệt độ', latex:'Q=mc\\Delta T', variables:'Q (J); m (kg); c (J/(kg·K)); ΔT (K hoặc °C cho độ chênh).', condition:'Không có chuyển thể; c coi như không đổi.', aliases:'nhiệt dung riêng' },
    { id:'thermal-fusion', category:'Nhiệt học', title:'Nhiệt nóng chảy', latex:'Q=\\lambda m', variables:'Q (J); λ: nhiệt nóng chảy riêng (J/kg); m (kg).', condition:'Chất đang nóng chảy ở nhiệt độ nóng chảy.', aliases:'nóng chảy, nhiệt nóng chảy riêng' },
    { id:'thermal-vaporization', category:'Nhiệt học', title:'Nhiệt hóa hơi', latex:'Q=Lm', variables:'Q (J); L: nhiệt hóa hơi riêng (J/kg); m (kg).', condition:'Chất hóa hơi ở nhiệt độ sôi theo mô hình nhiệt hóa hơi riêng.', aliases:'hóa hơi, nhiệt hóa hơi riêng' },
    { id:'thermal-ideal-gas', category:'Nhiệt học', title:'Phương trình trạng thái khí lí tưởng', latex:'pV=nRT', variables:'p (Pa); V (m³); n (mol); R = 8,314 J/(mol·K); T (K).', condition:'Khí được mô hình hóa là khí lí tưởng.', aliases:'khí lí tưởng, phương trình trạng thái' },

    { id:'constant-g', category:'Hằng số & Đơn vị SI', title:'Gia tốc trọng trường tiêu chuẩn gần mặt đất', latex:'g\\approx9.81\\,\\mathrm{m/s^2}', variables:'g: gia tốc trọng trường (m/s²).', condition:'Giá trị gần đúng; tùy địa điểm có thể dùng 9,8 m/s².', aliases:'g, trọng trường' },
    { id:'constant-c', category:'Hằng số & Đơn vị SI', title:'Tốc độ ánh sáng trong chân không', latex:'c=2.998\\times10^8\\,\\mathrm{m/s}', variables:'c: tốc độ ánh sáng trong chân không.', condition:'Giá trị chính xác định nghĩa là 299 792 458 m/s.', aliases:'tốc độ ánh sáng' },
    { id:'constant-e', category:'Hằng số & Đơn vị SI', title:'Điện tích nguyên tố', latex:'e=1.602\\times10^{-19}\\,\\mathrm{C}', variables:'e: độ lớn điện tích electron/proton (C).', condition:'Electron mang điện tích −e; proton mang +e.', aliases:'điện tích electron' },
    { id:'constant-planck', category:'Hằng số & Đơn vị SI', title:'Hằng số Planck', latex:'h=6.626\\times10^{-34}\\,\\mathrm{J\\,s}', variables:'h: hằng số Planck (J·s).', condition:'Dùng trong lượng tử hóa năng lượng E=hf.', aliases:'planck, lượng tử' }
  ];

  var CATEGORIES = Array.from(new Set(FORMULAS.map(function (item) { return item.category; })));
  var state = { category: 'Tất cả', query: '', selected: FORMULAS[0].id, target: null, modal: null, katexPromise: null, launcherObserver: null };
  var $ = function (id) { return document.getElementById(id); };
  function cleanLatex(value) {
    var text = String(value == null ? '' : value).replace(/[\u0000-\u001F\u007F\uE000-\uF8FF\uFFFD]/g, ' ').trim();
    if (!text || text.length > 3000) return '';
    var depth = 0, escaped = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '{') depth++;
      if (ch === '}' && --depth < 0) return '';
    }
    return depth === 0 ? text : '';
  }
  function normalText(value) {
    return String(value == null ? '' : value).normalize ? String(value == null ? '' : value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase() : String(value == null ? '' : value).toLowerCase();
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]; });
  }
  function getFormula(id) { return FORMULAS.find(function (item) { return item.id === String(id); }) || null; }
  function search(query, category) {
    var q = normalText(query || ''), selectedCategory = category || 'Tất cả';
    return FORMULAS.filter(function (item) {
      if (selectedCategory !== 'Tất cả' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return normalText([item.title, item.category, item.variables, item.condition, item.aliases, item.latex].join(' ')).indexOf(q) >= 0;
    });
  }
  function formatForInsertion(latex, displayMode) {
    var safe = cleanLatex(latex);
    if (!safe) return '';
    return displayMode ? '\n$$\n' + safe + '\n$$\n' : '$' + safe + '$';
  }
  function insertAtCursor(field, latex, displayMode) {
    if (!field || typeof field.value !== 'string' || !('selectionStart' in field) || !('selectionEnd' in field)) return { ok: false, reason: 'Hãy đặt con trỏ trong một ô văn bản của Editor trước khi chèn.' };
    var snippet = formatForInsertion(latex, displayMode);
    if (!snippet) return { ok: false, reason: 'Công thức không hợp lệ hoặc rỗng.' };
    var value = field.value, start = Math.max(0, Number(field.selectionStart) || 0), end = Math.max(start, Number(field.selectionEnd) || start);
    var before = value.slice(0, start), after = value.slice(end);
    if (before && !/[\s\n]$/.test(before) && !/^\s/.test(snippet)) snippet = ' ' + snippet;
    if (after && !/^\s/.test(after) && !/[\s\n]$/.test(snippet)) snippet += ' ';
    var next = before + snippet + after, cursor = before.length + snippet.length;
    field.value = next;
    try { field.setSelectionRange(cursor, cursor); } catch (_) {}
    try {
      var EventCtor = field.ownerDocument && field.ownerDocument.defaultView && field.ownerDocument.defaultView.Event || window.Event;
      if (typeof EventCtor === 'function' && typeof field.dispatchEvent === 'function') field.dispatchEvent(new EventCtor('input', { bubbles: true }));
    } catch (_) {}
    return { ok: true, value: next, cursor: cursor, inserted: snippet };
  }
  function loadScriptOnce(url, marker) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-hv-lib="' + marker + '"]');
      if (existing) {
        if (existing.dataset.loaded === '1' || (window.katex && typeof window.katex.renderToString === 'function')) { resolve(true); return; }
        existing.addEventListener('load', function () { resolve(true); }, { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      var script = document.createElement('script'); script.src = url; script.async = true; script.dataset.hvLib = marker;
      script.onload = function () { script.dataset.loaded = '1'; resolve(true); };
      script.onerror = function () { script.remove(); reject(new Error('Không tải được KaTeX.')); };
      document.head.appendChild(script);
    });
  }
  function ensureKatex() {
    if (window.katex && typeof window.katex.renderToString === 'function') return Promise.resolve(true);
    if (!state.katexPromise) {
      state.katexPromise = (async function () {
        if (!document.querySelector('link[data-hv-katex-css]')) {
          var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'; css.dataset.hvKatexCss = '1'; document.head.appendChild(css);
        }
        await loadScriptOnce('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js', 'katex-core');
        return !!(window.katex && typeof window.katex.renderToString === 'function');
      })().catch(function () { state.katexPromise = null; return false; });
    }
    return state.katexPromise;
  }
  function selectedTarget() {
    if (state.target && document.contains(state.target)) return state.target;
    return $('assignmentDescription') || $('assignmentAnswerKey') || null;
  }
  function targetLabel() {
    var target = selectedTarget();
    if (!target) return 'Chưa có ô nhập đang mở';
    var id = target.id || '', labels = { assignmentDescription:'Nội dung / hướng dẫn đề', assignmentAnswerKey:'Đáp án / lời giải mẫu', assignmentRubricGuide:'Hướng dẫn chấm / rubric', assignmentTopic:'Chủ đề bài tập' };
    if (labels[id]) return labels[id];
    if (id.indexOf('mcq') >= 0) return 'Nội dung câu hỏi / phương án trắc nghiệm';
    if (id.indexOf('tf') >= 0) return 'Nội dung mệnh đề Đúng/Sai';
    if (id.indexOf('short') >= 0) return 'Nội dung câu trả lời ngắn';
    return 'Ô nhập văn bản đang chọn';
  }
  function renderPreview() {
    var host = $('hvPhysicsFormulaPreview'), item = getFormula(state.selected);
    if (!host || !item) return;
    var latex = cleanLatex(item.latex), html = '<div class="hv-pfl-preview-meta"><span>' + escapeHtml(item.category) + '</span><b>' + escapeHtml(item.title) + '</b></div>';
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try { html += '<div class="hv-pfl-render">' + window.katex.renderToString(latex, { displayMode: true, throwOnError: true, strict: 'ignore', trust: false }) + '</div>'; }
      catch (_) { html += '<pre class="hv-pfl-latex">' + escapeHtml(latex) + '</pre><small class="hv-pfl-note">Công thức được giữ ở dạng LaTeX để tránh hiển thị sai.</small>'; }
    } else {
      html += '<pre class="hv-pfl-latex">' + escapeHtml(latex) + '</pre><small class="hv-pfl-note">Đang dùng chế độ LaTeX dự phòng; công thức vẫn chèn được vào đề.</small>';
    }
    html += '<div class="hv-pfl-vars"><b>Ký hiệu và đơn vị</b><p>' + escapeHtml(item.variables) + '</p><b>Điều kiện áp dụng</b><p>' + escapeHtml(item.condition) + '</p></div>';
    host.innerHTML = html;
    var target = $('hvPhysicsFormulaTarget'); if (target) target.textContent = 'Vị trí chèn: ' + targetLabel();
  }
  function renderCards() {
    var host = $('hvPhysicsFormulaList'); if (!host) return;
    var rows = search(state.query, state.category);
    if (!rows.length) { host.innerHTML = '<div class="hv-pfl-empty">Không tìm thấy công thức phù hợp. Thử từ khóa khác hoặc chọn “Tất cả chủ đề”.</div>'; return; }
    host.innerHTML = rows.map(function (item) {
      var active = item.id === state.selected;
      return '<article class="hv-pfl-card ' + (active ? 'is-active' : '') + '" data-pfl-id="' + escapeHtml(item.id) + '">' +
        '<button type="button" class="hv-pfl-card-select" data-pfl-action="select" data-pfl-id="' + escapeHtml(item.id) + '"><span class="hv-pfl-category">' + escapeHtml(item.category) + '</span><b>' + escapeHtml(item.title) + '</b><code>' + escapeHtml(item.latex) + '</code><small>' + escapeHtml(item.condition) + '</small></button>' +
        '<div class="hv-pfl-card-actions"><button type="button" data-pfl-action="insert-inline" data-pfl-id="' + escapeHtml(item.id) + '">Chèn inline</button><button type="button" data-pfl-action="insert-display" data-pfl-id="' + escapeHtml(item.id) + '">Chèn dòng riêng</button></div></article>';
    }).join('');
  }
  function renderAll() { renderCards(); renderPreview(); }
  function openModal() {
    if (!state.modal) createModal();
    var active = document.activeElement;
    if (active && active !== document.body && /^(TEXTAREA|INPUT)$/.test(active.tagName || '') && active.type !== 'file') state.target = active;
    state.modal.hidden = false; state.modal.setAttribute('aria-hidden', 'false');
    var searchInput = $('hvPhysicsFormulaSearch'); if (searchInput) { searchInput.value = state.query; searchInput.focus(); }
    renderAll();
    ensureKatex().then(function () { if (!state.modal.hidden) renderPreview(); });
    document.body.classList.add('hv-pfl-open');
  }
  function closeModal() {
    if (!state.modal) return;
    state.modal.hidden = true; state.modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('hv-pfl-open');
  }
  function insertSelected(id, displayMode) {
    var item = getFormula(id); if (!item) return;
    var target = selectedTarget(), result = insertAtCursor(target, item.latex, displayMode);
    var status = $('hvPhysicsFormulaStatus');
    if (status) status.textContent = result.ok ? 'Đã chèn công thức vào ' + targetLabel() + '.' : result.reason;
    if (result.ok) {
      closeModal();
      try { target.focus(); } catch (_) {}
      if (typeof window.showToast === 'function') window.showToast('Đã chèn công thức Vật lí.', 'success');
    }
  }
  function createModal() {
    var modal = document.createElement('div'); modal.id = 'hvPhysicsFormulaModal'; modal.className = 'hv-pfl-modal'; modal.hidden = true; modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = '<div class="hv-pfl-backdrop" data-pfl-action="close"></div><section class="hv-pfl-dialog" role="dialog" aria-modal="true" aria-labelledby="hvPhysicsFormulaTitle">' +
      '<header class="hv-pfl-header"><div><span class="hv-pfl-eyebrow">PHYSICS HUB · TRA CỨU NHANH</span><h2 id="hvPhysicsFormulaTitle">Thư viện công thức Vật lí</h2><p>Tra cứu công thức, xem ký hiệu – đơn vị – điều kiện áp dụng và chèn thẳng vào đề.</p></div><button type="button" class="hv-pfl-close" data-pfl-action="close" aria-label="Đóng thư viện">×</button></header>' +
      '<div class="hv-pfl-controls"><label class="hv-pfl-search"><span>Tìm công thức</span><input id="hvPhysicsFormulaSearch" type="search" placeholder="Ví dụ: định luật Ohm, công suất, dao động…" autocomplete="off"></label><label class="hv-pfl-category-select"><span>Chủ đề Vật lí</span><select id="hvPhysicsFormulaCategory"><option>Tất cả</option>' + CATEGORIES.map(function (category) { return '<option>' + escapeHtml(category) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="hv-pfl-body"><div class="hv-pfl-results"><div class="hv-pfl-results-head"><b>Danh mục công thức</b><span id="hvPhysicsFormulaCount">' + FORMULAS.length + ' công thức</span></div><div id="hvPhysicsFormulaList" class="hv-pfl-list"></div></div><aside class="hv-pfl-inspector"><div class="hv-pfl-inspector-head"><b>Xem trước</b><span id="hvPhysicsFormulaTarget">Vị trí chèn</span></div><div id="hvPhysicsFormulaPreview" class="hv-pfl-preview"></div><div class="hv-pfl-insert-main"><button type="button" data-pfl-action="insert-selected-inline">Chèn inline</button><button type="button" data-pfl-action="insert-selected-display">Chèn dòng riêng</button></div><p id="hvPhysicsFormulaStatus" class="hv-pfl-status" aria-live="polite"></p></aside></div>' +
      '<footer class="hv-pfl-footer"><span><i class="fa-solid fa-circle-info"></i> Công thức dùng hệ SI; kiểm tra điều kiện và quy ước dấu trước khi giao bài.</span><button type="button" data-pfl-action="close">Đóng</button></footer></section>';
    document.body.appendChild(modal); state.modal = modal;
    modal.addEventListener('click', function (event) {
      var button = event.target.closest('[data-pfl-action]'); if (!button) return;
      var action = button.getAttribute('data-pfl-action'), id = button.getAttribute('data-pfl-id');
      if (action === 'close') { closeModal(); return; }
      if (action === 'select') { state.selected = id; renderAll(); return; }
      if (action === 'insert-inline') { insertSelected(id, false); return; }
      if (action === 'insert-display') { insertSelected(id, true); return; }
      if (action === 'insert-selected-inline') { insertSelected(state.selected, false); return; }
      if (action === 'insert-selected-display') { insertSelected(state.selected, true); return; }
    });
    modal.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'hvPhysicsFormulaSearch') { state.query = event.target.value; renderCards(); var count = $('hvPhysicsFormulaCount'); if (count) count.textContent = search(state.query, state.category).length + ' công thức'; }
    });
    modal.addEventListener('change', function (event) {
      if (event.target && event.target.id === 'hvPhysicsFormulaCategory') { state.category = event.target.value; renderAll(); var count = $('hvPhysicsFormulaCount'); if (count) count.textContent = search(state.query, state.category).length + ' công thức'; }
    });
  }
  function mountLauncher() {
    var intro = document.querySelector('#assignmentModal .hv-editor-stage[data-hv-editor-stage="1"] .hv-editor-stage-intro');
    if (!intro || $('hvPhysicsFormulaLaunch')) return;
    var bar = document.createElement('div'); bar.className = 'hv-pfl-launchbar';
    bar.innerHTML = '<div><b><i class="fa-solid fa-atom"></i> Công thức Vật lí</b><small>Tra cứu nhanh và chèn công thức vào vị trí con trỏ trong đề.</small></div><button type="button" id="hvPhysicsFormulaLaunch"><i class="fa-solid fa-book-open"></i> Mở thư viện công thức</button>';
    intro.appendChild(bar);
    $('hvPhysicsFormulaLaunch').addEventListener('click', openModal);
  }
  function bindGlobalEvents() {
    document.addEventListener('focusin', function (event) {
      var target = event.target;
      if (!target || !/^(TEXTAREA|INPUT)$/.test(target.tagName || '') || target.type === 'file' || target.type === 'checkbox' || target.type === 'radio') return;
      var assignmentModal = $('assignmentModal');
      if (assignmentModal && assignmentModal.contains(target)) state.target = target;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.modal && !state.modal.hidden) closeModal();
    });
    document.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('#assignmentModal')) mountLauncher();
    });
    if (typeof MutationObserver === 'function' && document.documentElement) {
      state.launcherObserver = new MutationObserver(function () { mountLauncher(); });
      state.launcherObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
    if (document.readyState !== 'loading') mountLauncher();
    else document.addEventListener('DOMContentLoaded', mountLauncher, { once: true });
  }

  window.HVPhysicsFormulaLibrary = {
    version: '6.2.5.43',
    formulas: FORMULAS.slice(),
    categories: CATEGORIES.slice(),
    search: search,
    getFormula: getFormula,
    cleanLatex: cleanLatex,
    formatForInsertion: formatForInsertion,
    insertAtCursor: insertAtCursor,
    open: openModal,
    close: closeModal
  };
  window.hvOpenPhysicsFormulaLibrary = openModal;
  bindGlobalEvents();
})(window, document);
