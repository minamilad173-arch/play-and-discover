// =========================================================
// INTERACTIVE LABS ENGINE (ALL 28 ORIGINAL LABS PRESERVED!)
// Fixed: lewis, brown, wegener now route to their real labs.
// Added: generic_observation & none (never defaults to Celsius).
// =========================================================
(function () {
  let labAnimId = null;

  function stopLabAnim() {
    if (labAnimId) {
      cancelAnimationFrame(labAnimId);
      labAnimId = null;
    }
  }

  function mountInteractiveLab(root, sci, expCfg, callbacks) {
    stopLabAnim();
    if (!root || !sci) return;

    const markDone = () => {
      if (callbacks && typeof callbacks.onComplete === 'function') callbacks.onComplete(sci.id);
    };
    const showToast = (m) => {
      if (callbacks && typeof callbacks.showToast === 'function') callbacks.showToast(m);
    };
    const av = window.PDAudioVideo;

    const cfg = expCfg || { engine: 'none', mode: 'none' };

    if (cfg.engine === 'none' || cfg.mode === 'none') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center space-y-3">
          <div class="text-4xl">🔬</div>
          <h4 class="text-base font-black text-navy-800">التجربة التفاعلية غير متاحة مؤقتاً لهذا العالم</h4>
          <p class="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            يمكن للمعلم ربط قالب معمل مناسب أو اختيار «معمل الملاحظة العام» أو إضافة فيديو تجربة حقيقي من لوحة تحكم المعلم.
          </p>
        </div>`;
      return;
    }

    if (cfg.engine === 'generic') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div class="bg-emeraldbrand-50 border border-emerald-200 rounded-xl p-3 text-xs font-bold text-emerald-900">
            🧪 معمل الملاحظة العلمية العام — طبّق خطوات المنهج العلمي: (فرضية ← ملاحظة ← استنتاج)
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">1. توقّعك (الفرضية):</label>
              <textarea id="genHyp" rows="3" placeholder="ماذا تتوقع أن يحدث في التجربة؟" class="w-full rounded-xl border border-slate-300 p-2.5 text-xs"></textarea>
            </div>
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">2. مشاهدتك (الملاحظة):</label>
              <textarea id="genObs" rows="3" placeholder="ما التغيرات التي لاحظتها؟" class="w-full rounded-xl border border-slate-300 p-2.5 text-xs"></textarea>
            </div>
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">3. خلاصتك (الاستنتاج):</label>
              <textarea id="genCon" rows="3" placeholder="ما القاعدة العلمية التي توصلت إليها؟" class="w-full rounded-xl border border-slate-300 p-2.5 text-xs"></textarea>
            </div>
          </div>
          <div class="flex justify-end">
            <button id="genSubmitBtn" type="button" class="px-5 py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white text-xs sm:text-sm font-black">✅ حفظ الملاحظات وإتمام التجربة</button>
          </div>
        </div>`;
      document.getElementById('genSubmitBtn').addEventListener('click', () => {
        const h = document.getElementById('genHyp').value.trim();
        const o = document.getElementById('genObs').value.trim();
        const c = document.getElementById('genCon').value.trim();
        if (!h || !o || !c) {
          av.sfxWrong();
          showToast('أكمل الفرضية والملاحظة والاستنتاج أولاً لإتمام التجربة!');
          return;
        }
        markDone();
      });
      return;
    }

    if (cfg.engine === 'optics') mountOpticsLab(root, sci, cfg.mode, markDone, av);
    else if (cfg.engine === 'zewail') mountZewailLab(root, sci, markDone, av);
    else if (cfg.engine === 'atom') mountAtomLab(root, sci, cfg.mode, markDone, av);
    else if (cfg.engine === 'elec') mountElecLab(root, sci, cfg.mode, markDone, av);
    else if (cfg.engine === 'table') mountTableLab(root, sci, cfg.mode, markDone, showToast, av);
    else if (cfg.engine === 'waves') mountWavesLab(root, sci, cfg.mode, markDone, av);
    else if (cfg.engine === 'space') mountSpaceLab(root, sci, cfg.mode, markDone);
    else if (cfg.engine === 'bio') mountBioLab(root, sci, cfg.mode, markDone, av);
    else mountChemLab(root, sci, cfg.mode, markDone, av);
  }

  // --- 1. OPTICS LAB (Haytham, Newton, Planck, Einstein) ---
  function mountOpticsLab(root, sci, mode, markDone, av) {
    const labelMap = {
      reflection: { lbl: 'زاوية المرآة', min: 15, max: 75, val: 25, unit: '°' },
      prism:      { lbl: 'زاوية سقوط الضوء على المنشور', min: 10, max: 70, val: 15, unit: '°' },
      photon:     { lbl: 'تردد الضوء (من الأحمر إلى البنفسجي)', min: 400, max: 750, val: 430, unit: ' THz' },
      photoelec:  { lbl: 'تردد الضوء الساقط (تردد العتبة = 550)', min: 400, max: 750, val: 440, unit: ' THz' }
    }[mode];

    root.innerHTML = `
      <div class="space-y-4">
        <canvas id="labCanvas" width="640" height="240" class="w-full h-52 sm:h-60 rounded-2xl bg-navy-900 border border-slate-700"></canvas>
        <div class="bg-white rounded-2xl p-4 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
          <div class="flex-1 w-full">
            <div class="flex justify-between text-xs font-extrabold text-navy-800 mb-1">
              <span>${labelMap.lbl}</span>
              <span id="optValText" class="text-emeraldbrand-600 font-latin">${labelMap.val}${labelMap.unit}</span>
            </div>
            <input id="optSlider" type="range" min="${labelMap.min}" max="${labelMap.max}" value="${labelMap.val}" class="w-full accent-emerald-600" />
          </div>
          <div id="optFeedback" class="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-2 rounded-xl sm:w-64 text-center">حرّك الشريط لتجربة الظاهرة</div>
        </div>
      </div>`;
    const canvas = document.getElementById('labCanvas');
    const ctx = canvas.getContext('2d');
    const slider = document.getElementById('optSlider');
    const valText = document.getElementById('optValText');
    const fb = document.getElementById('optFeedback');
    let electrons = [];

    function freqToColor(f) {
      const t = (f - 400) / 350;
      return `hsl(${Math.round(t * 270)}, 95%, 58%)`;
    }

    function draw() {
      const v = parseFloat(slider.value);
      valText.textContent = `${v}${labelMap.unit}`;
      ctx.clearRect(0, 0, 640, 240);

      if (mode === 'reflection') {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(80, 70, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14px Cairo'; ctx.fillText('مصدر ضوء', 48, 112);
        ctx.save(); ctx.translate(320, 190); ctx.rotate((v - 45) * Math.PI / 180);
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(-55, -5, 110, 10); ctx.restore();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(550, 70, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0F2942'; ctx.beginPath(); ctx.arc(544, 70, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#E2E8F0'; ctx.fillText('العين', 534, 108);
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(100, 78); ctx.lineTo(320, 185); ctx.stroke();
        const diff = (v - 45) * 2;
        const endY = 78 + diff * 4.5;
        ctx.strokeStyle = Math.abs(v - 45) <= 3 ? '#10B981' : '#FDE047';
        ctx.beginPath(); ctx.moveTo(320, 185); ctx.lineTo(540, endY); ctx.stroke();
        if (Math.abs(v - 45) <= 3) {
          fb.textContent = '✅ ممتاز! انعكس الضوء مباشرة للعين وحدثت الرؤية!';
          fb.className = 'text-xs font-extrabold text-emerald-800 bg-emerald-100 px-3 py-2 rounded-xl sm:w-64 text-center';
          markDone();
        } else {
          fb.textContent = 'عدّل زاوية المرآة حتى يصل الشعاع للعين (حوالي 45°)';
        }
      } else if (mode === 'prism') {
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(310, 45); ctx.lineTo(230, 195); ctx.lineTo(390, 195); ctx.closePath(); ctx.fill(); ctx.stroke();
        const inY = 120 + (v - 42) * 1.5;
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(40, inY); ctx.lineTo(270, 125); ctx.stroke();
        const spread = Math.max(0, 1 - Math.abs(v - 42) / 28);
        const rainbow = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#6366F1', '#A855F7'];
        rainbow.forEach((col, i) => {
          ctx.strokeStyle = col; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(350, 125);
          ctx.lineTo(610, 125 + (i - 3) * (6 + spread * 14));
          ctx.stroke();
        });
        if (Math.abs(v - 42) <= 5) {
          fb.textContent = '🌈 رائع! تحلّل الضوء الأبيض لألوان الطيف السبعة!';
          fb.className = 'text-xs font-extrabold text-emerald-800 bg-emerald-100 px-3 py-2 rounded-xl sm:w-64 text-center';
          markDone();
        } else {
          fb.textContent = 'قرّب الزاوية من 42° لتفريق ألوان الطيف السبعة بوضوح!';
        }
      } else if (mode === 'photon') {
        const col = freqToColor(v);
        const energy = (v * 0.006626).toFixed(2);
        ctx.strokeStyle = col; ctx.lineWidth = 4;
        ctx.beginPath();
        const cycles = 4 + (v - 400) / 35;
        for (let x = 30; x <= 610; x += 4) {
          const y = 115 + Math.sin((x / 580) * Math.PI * 2 * cycles) * 45;
          if (x === 30) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 16px Inter';
        ctx.fillText(`E = h × f  ≈  ${energy} × 10⁻¹⁹ J`, 210, 210);
        if (v >= 700) {
          fb.textContent = '✨ ممتاز! أعلى تردد (البنفسجي) = أكبر طاقة فوتون!';
          fb.className = 'text-xs font-extrabold text-emerald-800 bg-emerald-100 px-3 py-2 rounded-xl sm:w-64 text-center';
          markDone();
        } else {
          fb.textContent = 'ارفع التردد للبنفسجي (700+ THz) لترى زيادة طاقة الفوتون!';
        }
      } else {
        const col = freqToColor(v);
        ctx.fillStyle = '#64748B'; ctx.fillRect(60, 185, 520, 28);
        ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 13px Cairo'; ctx.fillText('سطح المعدن', 285, 204);
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = col; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(110 + i * 110, 25); ctx.lineTo(170 + i * 110, 185); ctx.stroke();
        }
        if (v >= 550) {
          if (electrons.length < 10) electrons.push({ x: 150 + Math.random() * 340, y: 180, vy: 2 + (v - 540) / 60 });
          fb.textContent = '⚡ نجحت! تجاوزت تردد العتبة فتحررت الإلكترونات!';
          fb.className = 'text-xs font-extrabold text-emerald-800 bg-emerald-100 px-3 py-2 rounded-xl sm:w-64 text-center';
          markDone();
        } else {
          fb.textContent = 'التردد أقل من تردد العتبة (550) — لا تتحرر إلكترونات بعد!';
        }
        electrons.forEach(e => {
          e.y -= e.vy;
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(e.x, e.y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0F2942'; ctx.font = 'bold 11px Inter'; ctx.fillText('-', e.x - 3, e.y + 4);
        });
        electrons = electrons.filter(e => e.y > 10);
        labAnimId = requestAnimationFrame(draw);
      }
    }
    slider.addEventListener('input', () => { if (mode !== 'photoelec') draw(); });
    draw();
  }

  // --- 2. ZEWAIL FEMTOSECOND LASER ---
  function mountZewailLab(root, sci, markDone, av) {
    root.innerHTML = `
      <div class="space-y-4">
        <canvas id="labCanvas" width="640" height="230" class="w-full h-52 rounded-2xl bg-navy-900 border border-slate-700"></canvas>
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <p id="zewailMsg" class="text-xs sm:text-sm font-bold text-navy-800">انتظر حتى تدخل الذرتان منطقة التصادم الذهبية ثم أطلق ومضة الفيمتو ليزر!</p>
          <button id="fireFemtoBtn" type="button" class="px-5 py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white text-sm font-black shadow-md shrink-0">⚡ التقط بالليزر الآن!</button>
        </div>
      </div>`;
    const ctx = document.getElementById('labCanvas').getContext('2d');
    const msg = document.getElementById('zewailMsg');
    let t = 0, flash = 0, frozen = false;
    function loop() {
      if (!frozen) t += 0.045;
      const dist = 30 + Math.abs(Math.sin(t)) * 165;
      ctx.clearRect(0, 0, 640, 230);
      ctx.fillStyle = 'rgba(245,158,11,0.16)'; ctx.fillRect(250, 35, 140, 160);
      ctx.strokeStyle = '#F59E0B'; ctx.setLineDash([6, 4]); ctx.strokeRect(250, 35, 140, 160); ctx.setLineDash([]);
      ctx.fillStyle = '#FCD34D'; ctx.font = 'bold 12px Cairo'; ctx.fillText('منطقة الحالة الانتقالية', 268, 28);
      const x1 = 320 - dist, x2 = 320 + dist;
      if (dist < 65) {
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x1, 115); ctx.lineTo(x2, 115); ctx.stroke();
      }
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(x1, 115, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.arc(x2, 115, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 15px Inter'; ctx.fillText('A', x1 - 5, 120); ctx.fillText('B', x2 - 5, 120);
      if (flash > 0) {
        ctx.fillStyle = `rgba(16,185,129,${flash})`; ctx.fillRect(0, 0, 640, 230);
        flash = Math.max(0, flash - 0.05);
      }
      labAnimId = requestAnimationFrame(loop);
    }
    document.getElementById('fireFemtoBtn').addEventListener('click', () => {
      if (frozen) { frozen = false; msg.textContent = 'حاول التقاط لحظة التصادم مرة أخرى!'; return; }
      const dist = 30 + Math.abs(Math.sin(t)) * 165;
      flash = 0.7;
      if (dist < 72) {
        frozen = true;
        msg.textContent = '📸 لقطة عبقرية في 50 فيمتو ثانية! تم رصد لحظة تكون الرابطة الكيميائية!';
        markDone();
      } else {
        av.sfxWrong();
        msg.textContent = 'الذرتان بعيدتان عن بعضهما! انتظر اقترابهما في المربع الذهبي وجرّب تاني!';
      }
    });
    loop();
  }

  // --- 3. ATOMIC LAB (Rutherford, Bohr, Chadwick, Schrodinger, Becquerel, Mosharafa) ---
  function mountAtomLab(root, sci, mode, markDone, av) {
    if (mode === 'goldfoil') {
      root.innerHTML = `
        <div class="space-y-4">
          <canvas id="labCanvas" width="640" height="230" class="w-full h-52 rounded-2xl bg-navy-900 border border-slate-700"></canvas>
          <div class="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div class="text-xs font-bold text-navy-800">نفذت: <span id="gfPass" class="text-emeraldbrand-600 font-latin">0</span> • ارتدّت من النواة: <span id="gfBounce" class="text-rose-600 font-latin">0</span></div>
            <button id="shootAlphaBtn" type="button" class="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 text-xs sm:text-sm font-black shadow-sm">☢️ أطلق دفعة جسيمات ألفا</button>
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      let particles = [], passed = 0, bounced = 0;
      function loop() {
        ctx.clearRect(0, 0, 640, 230);
        ctx.fillStyle = '#FACC15'; ctx.fillRect(340, 20, 8, 190);
        ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(344, 115, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px Cairo'; ctx.fillText('رقيقة الذهب + النواة', 295, 16);
        particles.forEach(p => {
          p.x += p.vx; p.y += p.vy;
          if (!p.hit && p.x >= 336 && p.x <= 350) {
            p.hit = true;
            if (Math.abs(p.y - 115) < 16) {
              p.vx = -p.vx * 0.9; p.vy = (p.y < 115 ? -2.5 : 2.5); p.col = '#F43F5E'; bounced++;
            } else passed++;
            const gp = document.getElementById('gfPass'), gb = document.getElementById('gfBounce');
            if (gp) gp.textContent = passed;
            if (gb) gb.textContent = bounced;
            if (passed >= 6 && bounced >= 1) markDone();
          }
          ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
        });
        particles = particles.filter(p => p.x > 0 && p.x < 640 && p.y > 0 && p.y < 230);
        labAnimId = requestAnimationFrame(loop);
      }
      document.getElementById('shootAlphaBtn').addEventListener('click', () => {
        av.sfxClick();
        for (let i = 0; i < 7; i++) {
          const y = i === 3 ? 115 : (35 + Math.random() * 160);
          particles.push({ x: 20 - i * 18, y, vx: 5.5, vy: 0, hit: false, col: '#34D399' });
        }
      });
      loop();
    } else if (mode === 'bohr') {
      root.innerHTML = `
        <div class="space-y-4">
          <canvas id="labCanvas" width="640" height="240" class="w-full h-56 rounded-2xl bg-navy-900 border border-slate-700"></canvas>
          <div class="flex flex-wrap items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200">
            <div class="flex gap-2">
              <button id="exciteBtn" type="button" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 text-xs font-black">⚡ امتصاص كم طاقة</button>
              <button id="relaxBtn" type="button" class="px-4 py-2 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white text-xs font-black">✨ عودة الإلكترون (إطلاق طيف)</button>
            </div>
            <span id="bohrStatus" class="text-xs font-extrabold text-navy-800">المستوى الحالي: K (المستقر)</span>
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      const names = ['K', 'L', 'M', 'N'];
      let level = 0, angle = 0, photonR = 0;
      function loop() {
        angle += 0.05;
        ctx.clearRect(0, 0, 640, 240);
        const cx = 320, cy = 120;
        [38, 62, 86, 108].forEach((r, idx) => {
          ctx.strokeStyle = idx === level ? '#34D399' : 'rgba(255,255,255,0.22)';
          ctx.lineWidth = idx === level ? 2.5 : 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#94A3B8'; ctx.font = 'bold 11px Inter'; ctx.fillText(names[idx], cx + r + 4, cy);
        });
        ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
        const er = [38, 62, 86, 108][level];
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(cx + Math.cos(angle) * er, cy + Math.sin(angle) * er, 7, 0, Math.PI * 2); ctx.fill();
        if (photonR > 0) {
          ctx.strokeStyle = `rgba(250,204,21,${Math.max(0, 1 - photonR / 140)})`;
          ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, photonR, 0, Math.PI * 2); ctx.stroke();
          photonR += 4; if (photonR > 140) photonR = 0;
        }
        labAnimId = requestAnimationFrame(loop);
      }
      document.getElementById('exciteBtn').addEventListener('click', () => {
        av.sfxClue(); level = Math.min(3, level + 1);
        document.getElementById('bohrStatus').textContent = `المستوى الحالي: ${names[level]} (ذرة مثارة)`;
      });
      document.getElementById('relaxBtn').addEventListener('click', () => {
        if (level > 0) {
          level = 0; photonR = 25;
          document.getElementById('bohrStatus').textContent = '✨ انطلق فوتون طيف خطي وعاد الإلكترون للمستوى K!';
          markDone();
        }
      });
      loop();
    } else if (mode === 'nucleus') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="flex items-center justify-center gap-6">
            <div class="bg-rose-50 border border-rose-200 rounded-2xl p-3 w-36">
              <div class="text-xs font-bold text-rose-700">البروتونات (+)</div>
              <div id="pCount" class="text-2xl font-black text-rose-600 font-latin my-1">0</div>
              <button id="addP" type="button" class="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">+ بروتون</button>
            </div>
            <div class="bg-slate-100 border border-slate-300 rounded-2xl p-3 w-36">
              <div class="text-xs font-bold text-slate-700">النيوترونات (±)</div>
              <div id="nCount" class="text-2xl font-black text-navy-800 font-latin my-1">0</div>
              <button id="addN" type="button" class="px-3 py-1 rounded-lg bg-navy-800 text-white text-xs font-bold">+ نيوترون</button>
            </div>
          </div>
          <div id="nucSummary" class="text-sm font-extrabold text-navy-800 bg-emeraldbrand-50 p-3 rounded-xl">العدد الذري = 0 | العدد الكتلي = 0 (الهدف: كربون 6 بروتونات + 6 نيوترونات)</div>
        </div>`;
      let p = 0, n = 0;
      const upd = () => {
        document.getElementById('pCount').textContent = p;
        document.getElementById('nCount').textContent = n;
        document.getElementById('nucSummary').textContent = `العدد الذري = ${p} | العدد الكتلي = ${p + n}`;
        if (p === 6 && n === 6) {
          document.getElementById('nucSummary').textContent = '✅ ممتاز! كوّنتَ نواة الكربون-12 (6 بروتونات + 6 نيوترونات متعادلة)!';
          markDone();
        }
      };
      document.getElementById('addP').addEventListener('click', () => { av.sfxClick(); p = p >= 8 ? 0 : p + 1; upd(); });
      document.getElementById('addN').addEventListener('click', () => { av.sfxClick(); n = n >= 8 ? 0 : n + 1; upd(); });
    } else if (mode === 'cloud') {
      root.innerHTML = `
        <div class="space-y-3">
          <canvas id="labCanvas" width="640" height="220" class="w-full h-52 rounded-2xl bg-navy-900"></canvas>
          <div class="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200">
            <span id="cloudTxt" class="text-xs font-bold text-navy-800">اضغط لرصد مواضع الإلكترون وتكوين الأوربيتال</span>
            <button id="cloudBtn" type="button" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black">☁️ رصد 80 موضعاً جديداً</button>
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      let pts = 0;
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(320, 110, 8, 0, Math.PI * 2); ctx.fill();
      document.getElementById('cloudBtn').addEventListener('click', () => {
        av.sfxClue();
        for (let i = 0; i < 80; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.abs((Math.random() + Math.random() + Math.random() - 1.5)) * 75;
          ctx.fillStyle = 'rgba(167,139,250,0.75)';
          ctx.fillRect(320 + Math.cos(ang) * r, 110 + Math.sin(ang) * r, 3, 3);
        }
        pts += 80;
        document.getElementById('cloudTxt').textContent = `تم رصد ${pts} موضعاً — لاحظ كثافة السحابة الإلكترونية!`;
        if (pts >= 160) markDone();
      });
    } else if (mode === 'radio') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div class="flex items-center justify-between text-xs font-bold text-navy-800">
            <span>المسافة بين عينة اليورانيوم واللوح الفوتوغرافي</span>
            <span id="radPct" class="text-emeraldbrand-600 font-latin">10%</span>
          </div>
          <input id="radSlider" type="range" min="0" max="100" value="10" class="w-full accent-emerald-600" />
          <div class="h-32 rounded-2xl bg-navy-900 flex items-center justify-around px-6 relative overflow-hidden">
            <div class="text-center"><div class="text-3xl">🪨</div><span class="text-[11px] text-emerald-300 font-bold">أملاح اليورانيوم</span></div>
            <div id="radGlow" class="w-24 h-24 rounded-full bg-emerald-400/10 border-2 border-emerald-400/40 flex items-center justify-center text-white text-xs font-bold transition-all">لوح التصوير</div>
          </div>
        </div>`;
      const sl = document.getElementById('radSlider');
      sl.addEventListener('input', () => {
        const v = parseInt(sl.value, 10);
        document.getElementById('radPct').textContent = v + '%';
        const g = document.getElementById('radGlow');
        g.style.boxShadow = `0 0 ${v * 0.45}px rgba(52,211,153,${v / 100})`;
        g.style.background = `rgba(52,211,153,${v / 140})`;
        if (v >= 85) { g.textContent = '☢️ ظهر أثر الإشعاع!'; markDone(); }
      });
    } else {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <p class="text-xs sm:text-sm font-bold text-navy-800">اختر المجالات السلمية لتسخير الطاقة الذرية لخير البشرية:</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button type="button" data-peace="elec" class="peace-btn p-4 rounded-2xl bg-slate-50 hover:bg-emeraldbrand-50 border-2 border-slate-200 font-extrabold text-sm">⚡ توليد الكهرباء</button>
            <button type="button" data-peace="med" class="peace-btn p-4 rounded-2xl bg-slate-50 hover:bg-emeraldbrand-50 border-2 border-slate-200 font-extrabold text-sm">🏥 تشخيص وعلاج الأورام</button>
            <button type="button" data-peace="agri" class="peace-btn p-4 rounded-2xl bg-slate-50 hover:bg-emeraldbrand-50 border-2 border-slate-200 font-extrabold text-sm">🌾 تحسين السلالات الزراعية</button>
          </div>
          <div id="peaceProg" class="text-xs font-extrabold text-emeraldbrand-600">تم تفعيل 0 / 3 مجالات سلمية</div>
        </div>`;
      const done = new Set();
      root.querySelectorAll('.peace-btn').forEach(b => {
        b.addEventListener('click', () => {
          av.sfxClue();
          done.add(b.dataset.peace);
          b.className = 'peace-btn p-4 rounded-2xl bg-emerald-100 border-2 border-emerald-500 text-emerald-900 font-black text-sm';
          document.getElementById('peaceProg').textContent = `تم تفعيل ${done.size} / 3 مجالات سلمية`;
          if (done.size === 3) markDone();
        });
      });
    }
  }

  // --- 4. ELECTRICITY & MAGNETISM LAB ---
  function mountElecLab(root, sci, mode, markDone, av) {
    if (mode === 'induction') {
      root.innerHTML = `
        <div class="space-y-4">
          <canvas id="labCanvas" width="640" height="210" class="w-full h-48 rounded-2xl bg-navy-900"></canvas>
          <div class="bg-white p-4 rounded-2xl border border-slate-200">
            <div class="flex justify-between text-xs font-bold mb-1"><span>حرّك المغناطيس بسرعة داخل الملف النحاسي</span><span id="indV" class="text-amber-600 font-latin">0 V</span></div>
            <input id="magSlider" type="range" min="10" max="90" value="20" class="w-full accent-amber-500" />
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      const sl = document.getElementById('magSlider');
      let lastX = 20, glow = 0, moves = 0;
      function draw() {
        ctx.clearRect(0, 0, 640, 210);
        ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(380 + i * 22, 115, 10, 42, 0, 0, Math.PI * 2); ctx.stroke(); }
        const mx = 60 + parseFloat(sl.value) * 3.8;
        ctx.fillStyle = '#EF4444'; ctx.fillRect(mx, 95, 45, 38);
        ctx.fillStyle = '#3B82F6'; ctx.fillRect(mx + 45, 95, 45, 38);
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 14px Inter'; ctx.fillText('N', mx + 16, 119); ctx.fillText('S', mx + 62, 119);
        ctx.fillStyle = `rgba(250,204,21,${0.18 + glow * 0.82})`;
        ctx.beginPath(); ctx.arc(570, 80, 26, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 2; ctx.stroke();
        glow = Math.max(0, glow - 0.03);
        labAnimId = requestAnimationFrame(draw);
      }
      sl.addEventListener('input', () => {
        const cur = parseFloat(sl.value);
        const spd = Math.abs(cur - lastX);
        lastX = cur;
        if (spd > 1) {
          glow = Math.min(1, glow + spd * 0.08);
          moves++;
          document.getElementById('indV').textContent = (glow * 6).toFixed(1) + ' V';
          if (moves >= 12) markDone();
        }
      });
      draw();
    } else if (mode === 'ohm') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div class="flex justify-between text-xs font-bold mb-1"><span>فرق الجهد (V)</span><span id="ohmV" class="font-latin text-navy-800">6 V</span></div>
              <input id="slV" type="range" min="2" max="12" step="2" value="6" class="w-full accent-emerald-600" />
            </div>
            <div>
              <div class="flex justify-between text-xs font-bold mb-1"><span>المقاومة (R)</span><span id="ohmR" class="font-latin text-navy-800">6 Ω</span></div>
              <input id="slR" type="range" min="1" max="6" step="1" value="6" class="w-full accent-amber-500" />
            </div>
          </div>
          <div class="bg-navy-900 text-white rounded-2xl p-4 flex items-center justify-between">
            <div class="text-sm font-extrabold">شدة التيار <span class="font-latin">I = V ÷ R</span></div>
            <div id="ohmI" class="text-2xl font-black text-emerald-400 font-latin">1.00 A</div>
          </div>
        </div>`;
      const upd = () => {
        const v = parseFloat(document.getElementById('slV').value);
        const r = parseFloat(document.getElementById('slR').value);
        const i = v / r;
        document.getElementById('ohmV').textContent = `${v} V`;
        document.getElementById('ohmR').textContent = `${r} Ω`;
        document.getElementById('ohmI').textContent = `${i.toFixed(2)} A`;
        if (Math.abs(i - 2) < 0.01) markDone();
      };
      document.getElementById('slV').addEventListener('input', upd);
      document.getElementById('slR').addEventListener('input', upd);
    } else if (mode === 'volta') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="flex flex-wrap items-center justify-center gap-3">
            <button id="vSeries" type="button" class="px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-extrabold">توصيل على التوالي</button>
            <button id="vParallel" type="button" class="px-4 py-2 rounded-xl bg-slate-100 text-navy-800 text-xs font-extrabold">توصيل على التوازي</button>
            <button id="vAddCell" type="button" class="px-4 py-2 rounded-xl bg-emeraldbrand-500 text-white text-xs font-extrabold">+ إضافة عمود (1.5V)</button>
          </div>
          <div id="voltaReadout" class="bg-navy-900 text-amber-300 rounded-2xl p-4 text-lg font-black font-latin">1 عمود (توالي) = 1.5 V</div>
        </div>`;
      let cells = 1, series = true;
      const upd = () => {
        const total = series ? (cells * 1.5) : 1.5;
        document.getElementById('voltaReadout').textContent = `${cells} أعمدة (${series ? 'توالي' : 'توازي'}) ← القوة الدافعة = ${total.toFixed(1)} V`;
        if (series && cells === 3) markDone();
      };
      document.getElementById('vSeries').addEventListener('click', () => { av.sfxClick(); series = true; upd(); });
      document.getElementById('vParallel').addEventListener('click', () => { av.sfxClick(); series = false; upd(); });
      document.getElementById('vAddCell').addEventListener('click', () => { av.sfxClick(); cells = cells >= 4 ? 1 : cells + 1; upd(); });
    } else if (mode === 'ampere') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div class="flex justify-between text-xs font-bold"><span>شدة التيار الكهربائي (الأمبير)</span><span id="ampTxt" class="text-emeraldbrand-600 font-latin">1 A</span></div>
          <input id="ampSl" type="range" min="0" max="10" value="1" class="w-full accent-emerald-600" />
          <div class="bg-navy-900 rounded-2xl p-4 text-center text-white">
            <div class="text-xs text-slate-300">قراءة الأميتر وقوة المجال المغناطيسي حول السلك</div>
            <div id="ampBar" class="mt-2 h-4 rounded-full bg-emerald-400 transition-all" style="width:10%"></div>
          </div>
        </div>`;
      document.getElementById('ampSl').addEventListener('input', e => {
        const v = parseInt(e.target.value, 10);
        document.getElementById('ampTxt').textContent = `${v} A`;
        document.getElementById('ampBar').style.width = (v * 10) + '%';
        if (v >= 8) markDone();
      });
    } else {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="flex items-center justify-center gap-4">
            <button id="cToggle" type="button" class="px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-extrabold">تبديل نوع الشحنة (+ / -)</button>
            <span id="cState" class="text-sm font-black text-rose-600">(+) و (+) ← تنافر!</span>
          </div>
          <input id="cDist" type="range" min="1" max="5" value="3" class="w-full accent-indigo-600" />
          <div id="cForce" class="text-xs font-bold text-slate-600">كلما قلّت المسافة زادت القوة الكهربية بشكل كبير!</div>
        </div>`;
      let same = true;
      const upd = () => {
        const d = parseInt(document.getElementById('cDist').value, 10);
        const f = (100 / (d * d)).toFixed(1);
        document.getElementById('cState').textContent = same ? '(+) و (+) ← قوة تنافر' : '(+) و (-) ← قوة تجاذب!';
        document.getElementById('cForce').textContent = `المسافة = ${d} ← شدة القوة النسبية = ${f}`;
        if (!same && d === 1) markDone();
      };
      document.getElementById('cToggle').addEventListener('click', () => { av.sfxClick(); same = !same; upd(); });
      document.getElementById('cDist').addEventListener('input', upd);
    }
  }

  // --- 5. PERIODIC TABLE & LEWIS LAB (Mendeleev, Moseley, Lewis) ---
  function mountTableLab(root, sci, mode, markDone, showToast, av) {
    if (mode === 'lewis') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <p class="text-xs font-bold text-navy-800">ذرة الكربون (C) في مستوى طاقتها الأخير 4 إلكترونات تكافؤ — اضغط على الجوانب الأربعة لتوزيعها فرادى حسب تركيب لويس:</p>
          <div class="relative w-44 h-44 mx-auto flex items-center justify-center">
            <div class="w-20 h-20 rounded-2xl bg-navy-800 text-white font-latin font-black text-3xl flex items-center justify-center shadow-lg">C</div>
            <button type="button" data-side="top" class="lw-btn absolute top-1 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-2 border-dashed border-sky-400 bg-sky-50 text-sky-600 font-black">+</button>
            <button type="button" data-side="bottom" class="lw-btn absolute bottom-1 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-2 border-dashed border-sky-400 bg-sky-50 text-sky-600 font-black">+</button>
            <button type="button" data-side="right" class="lw-btn absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 border-dashed border-sky-400 bg-sky-50 text-sky-600 font-black">+</button>
            <button type="button" data-side="left" class="lw-btn absolute left-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 border-dashed border-sky-400 bg-sky-50 text-sky-600 font-black">+</button>
          </div>
          <div id="lewisStat" class="text-xs font-extrabold text-emeraldbrand-600">إلكترونات التكافؤ الموزعة: 0 / 4</div>
        </div>`;
      const placed = new Set();
      root.querySelectorAll('.lw-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick();
        placed.add(b.dataset.side);
        b.className = 'lw-btn absolute ' + (b.dataset.side === 'top' ? 'top-1 left-1/2 -translate-x-1/2' : b.dataset.side === 'bottom' ? 'bottom-1 left-1/2 -translate-x-1/2' : b.dataset.side === 'right' ? 'right-1 top-1/2 -translate-y-1/2' : 'left-1 top-1/2 -translate-y-1/2') + ' w-9 h-9 rounded-full bg-emeraldbrand-500 text-white font-black shadow-md';
        b.textContent = '•';
        document.getElementById('lewisStat').textContent = placed.size === 4
          ? '✅ رائع! تركيب لويس للكربون مكتمل (4 إلكترونات مفردة = تكافؤ رباعي)!'
          : `إلكترونات التكافؤ الموزعة: ${placed.size} / 4`;
        if (placed.size === 4) markDone();
      }));
    } else if (mode === 'mendeleev') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="grid grid-cols-3 gap-2 max-w-md mx-auto">
            <div class="p-3 rounded-xl bg-slate-100 font-bold text-xs">السيليكون (Si)<br/><span class="font-latin text-slate-500">28</span></div>
            <div id="mendSlot" class="p-3 rounded-xl bg-amber-100 border-2 border-dashed border-amber-400 font-black text-xs text-amber-900">خانة فارغة ❓<br/>(وزن ≈ 72)</div>
            <div class="p-3 rounded-xl bg-slate-100 font-bold text-xs">القصدير (Sn)<br/><span class="font-latin text-slate-500">118</span></div>
          </div>
          <p class="text-xs font-bold text-slate-600">اختر العنصر الذي تنبأ به مندليف ليملأ هذه الخانة (إيكا-سيليكون):</p>
          <div class="flex flex-wrap justify-center gap-2">
            <button type="button" data-el="wrong" class="m-pick px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold">الهيليوم (4)</button>
            <button type="button" data-el="ok" class="m-pick px-4 py-2 rounded-xl bg-slate-100 hover:bg-emeraldbrand-50 text-xs font-extrabold">الجيرمانيوم (72.6)</button>
            <button type="button" data-el="wrong" class="m-pick px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold">الذهب (197)</button>
          </div>
        </div>`;
      root.querySelectorAll('.m-pick').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.el === 'ok') {
          const sl = document.getElementById('mendSlot');
          sl.className = 'p-3 rounded-xl bg-emerald-100 border-2 border-emerald-500 font-black text-xs text-emerald-900';
          sl.innerHTML = 'الجيرمانيوم (Ge)<br/>✅ 72.6';
          markDone();
        } else { av.sfxWrong(); showToast('راجع الوزن الذري المطلوب (حوالي 72) وجرّب تاني!'); }
      }));
    } else {
      const elems = [
        { sym: 'Li', z: 3, name: 'ليثيوم' },
        { sym: 'H',  z: 1, name: 'هيدروجين' },
        { sym: 'B',  z: 5, name: 'بورون' },
        { sym: 'He', z: 2, name: 'هيليوم' },
        { sym: 'Be', z: 4, name: 'بريليوم' }
      ];
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <p class="text-xs font-bold text-navy-800">اضغط على العناصر تصاعدياً حسب العدد الذري (1 ← 5) كما فعل موزلي:</p>
          <div class="flex flex-wrap justify-center gap-2.5">
            ${elems.map(e => `<button type="button" data-z="${e.z}" class="z-btn w-20 p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white font-bold text-xs"><div class="text-lg font-latin font-black">${e.sym}</div><div>${e.name} (${e.z})</div></button>`).join('')}
          </div>
          <div id="mosOrder" class="text-xs font-extrabold text-emeraldbrand-600">الترتيب المختار: —</div>
        </div>`;
      let nextZ = 1, picked = [];
      root.querySelectorAll('.z-btn').forEach(b => b.addEventListener('click', () => {
        const z = parseInt(b.dataset.z, 10);
        if (z === nextZ) {
          av.sfxClick(); b.disabled = true; b.className = 'z-btn w-20 p-2.5 rounded-xl bg-emerald-500 text-white font-bold text-xs opacity-75';
          picked.push(z); nextZ++;
          document.getElementById('mosOrder').textContent = 'الترتيب الصحيح: ' + picked.join(' ← ');
          if (nextZ === 6) markDone();
        } else { av.sfxWrong(); showToast(`ابدأ بالعدد الذري ${nextZ} أولاً!`); }
      }));
    }
  }

  // --- 6. WAVES LAB ---
  function mountWavesLab(root, sci, mode, markDone, av) {
    if (mode === 'savart') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div class="flex justify-between text-xs font-bold mb-1"><span>عدد أسنان الترس (ن)</span><span id="savN" class="font-latin">30</span></div>
              <input id="slN" type="range" min="15" max="60" step="5" value="30" class="w-full accent-emerald-600" />
            </div>
            <div>
              <div class="flex justify-between text-xs font-bold mb-1"><span>سرعة الدوران (دورة / ثانية)</span><span id="savD" class="font-latin">10</span></div>
              <input id="slD" type="range" min="5" max="20" step="1" value="10" class="w-full accent-amber-500" />
            </div>
          </div>
          <div class="bg-navy-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-xs text-slate-300">التردد = (عدد الدورات × عدد الأسنان) ÷ الزمن</div>
              <div id="savF" class="text-2xl font-black text-emerald-400 font-latin">300 Hz</div>
            </div>
            <button id="spinSavartBtn" type="button" class="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 text-xs sm:text-sm font-black">🔊 دوّر العجلة واسمع النغمة!</button>
          </div>
        </div>`;
      const calc = () => {
        const n = parseInt(document.getElementById('slN').value, 10);
        const d = parseInt(document.getElementById('slD').value, 10);
        document.getElementById('savN').textContent = n;
        document.getElementById('savD').textContent = d;
        document.getElementById('savF').textContent = `${n * d} Hz`;
        return n * d;
      };
      document.getElementById('slN').addEventListener('input', calc);
      document.getElementById('slD').addEventListener('input', calc);
      document.getElementById('spinSavartBtn').addEventListener('click', () => {
        const freq = calc();
        av.playTone(Math.min(1200, Math.max(180, freq)), 0.6, 'sawtooth', 0.12);
        markDone();
      });
    } else {
      root.innerHTML = `
        <div class="space-y-3">
          <canvas id="labCanvas" width="640" height="190" class="w-full h-44 rounded-2xl bg-navy-900"></canvas>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-4">
            <span class="text-xs font-bold shrink-0">التردد (Hz):</span>
            <input id="hzSl" type="range" min="1" max="12" value="3" class="flex-1 accent-sky-600" />
            <span id="hzVal" class="font-latin font-black text-sky-700 text-sm">3 Hz</span>
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      const sl = document.getElementById('hzSl');
      let ph = 0;
      function loop() {
        const f = parseInt(sl.value, 10);
        document.getElementById('hzVal').textContent = `${f} Hz`;
        ph += 0.08;
        ctx.clearRect(0, 0, 640, 190);
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3.5; ctx.beginPath();
        for (let x = 0; x <= 640; x += 4) {
          const y = 95 + Math.sin((x / 640) * Math.PI * 2 * f - ph) * 55;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        labAnimId = requestAnimationFrame(loop);
      }
      sl.addEventListener('input', () => { if (parseInt(sl.value, 10) >= 8) markDone(); });
      loop();
    }
  }

  // --- 7. SPACE & GEOLOGY LAB (Galileo, Laplace, Hoyle, Hubble, Wegener) ---
  function mountSpaceLab(root, sci, mode, markDone) {
    const cfg = {
      telescope: { lbl: 'بؤرة عدسة التلسكوب (اضبطها عند 70%)', target: 70 },
      nebula:    { lbl: 'الزمن (من السديم الدوار إلى تكوّن الكواكب)', target: 90 },
      supernova: { lbl: 'مراحل انفجار النجم وتكوّن الكواكب', target: 90 },
      expand:    { lbl: 'تمدد الكون عبر مليارات السنين', target: 85 },
      pangaea:   { lbl: 'الزمن الجيولوجي: من قارة بانجيا (200 مليون سنة) حتى اليوم', target: 90 }
    }[mode];
    root.innerHTML = `
      <div class="space-y-3">
        <canvas id="labCanvas" width="640" height="220" class="w-full h-52 rounded-2xl bg-[#050B14]"></canvas>
        <div class="bg-white p-4 rounded-2xl border border-slate-200">
          <div class="flex justify-between text-xs font-bold mb-1"><span>${cfg.lbl}</span><span id="spVal" class="font-latin text-emeraldbrand-600">15%</span></div>
          <input id="spSl" type="range" min="0" max="100" value="15" class="w-full accent-indigo-600" />
        </div>
      </div>`;
    const ctx = document.getElementById('labCanvas').getContext('2d');
    const sl = document.getElementById('spSl');
    function draw() {
      const v = parseInt(sl.value, 10);
      document.getElementById('spVal').textContent = v + '%';
      ctx.clearRect(0, 0, 640, 220);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect((i * 97) % 630, (i * 53) % 210, 2, 2);
      }
      if (mode === 'telescope') {
        const blur = Math.abs(v - 70) / 5;
        ctx.save(); ctx.filter = `blur(${blur}px)`;
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(320, 110, 56, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(300, 95, 12, 0, Math.PI * 2); ctx.arc(340, 125, 16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (Math.abs(v - 70) <= 5) markDone();
      } else if (mode === 'pangaea') {
        ctx.fillStyle = '#0C4A6E'; ctx.fillRect(0, 0, 640, 220);
        const sep = (v / 100) * 115;
        ctx.fillStyle = '#10B981';
        ctx.beginPath(); ctx.ellipse(275 - sep, 85, 42, 32, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(290 - sep * 0.9, 145, 28, 38, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath(); ctx.ellipse(355 + sep * 0.65, 130, 38, 42, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(395 + sep * 0.75, 72, 62, 28, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 13px Cairo';
        ctx.fillText(v < 25 ? 'قارة بانجيا العملاقة (كتلة واحدة)' : 'تباعد القارات عبر ملايين السنين (الانجراف القاري)', 185, 204);
        if (v >= 85) markDone();
      } else if (mode === 'expand') {
        const spread = 0.25 + (v / 100) * 1.45;
        const gals = [[-120, -45], [130, -35], [-100, 55], [115, 50], [0, -65], [0, 60]];
        gals.forEach(([gx, gy]) => {
          ctx.fillStyle = v > 60 ? '#F43F5E' : '#38BDF8';
          ctx.beginPath(); ctx.ellipse(320 + gx * spread, 110 + gy * spread, 14, 7, 0.4, 0, Math.PI * 2); ctx.fill();
        });
        if (v >= 85) markDone();
      } else {
        const sunR = 20 + (100 - v) * 0.25;
        ctx.fillStyle = mode === 'supernova' && v < 40 ? '#38BDF8' : '#FACC15';
        ctx.beginPath(); ctx.arc(320, 110, sunR, 0, Math.PI * 2); ctx.fill();
        if (v > 35) {
          [65, 105, 150].forEach((r, idx) => {
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(320, 110, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
            const ang = v * 0.08 + idx * 2;
            ctx.fillStyle = ['#38BDF8', '#10B981', '#F97316'][idx];
            ctx.beginPath(); ctx.arc(320 + Math.cos(ang) * r, 110 + Math.sin(ang) * r * 0.45, 7 + idx, 0, Math.PI * 2); ctx.fill();
          });
        }
        if (v >= 88) markDone();
      }
    }
    sl.addEventListener('input', draw);
    draw();
  }

  // --- 8. BIOLOGY & GENETICS LAB ---
  function mountBioLab(root, sci, mode, markDone, av) {
    if (mode === 'mendel') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="text-sm font-extrabold text-navy-800">تلقيح نباتي بازلاء طويل الساق هجين: <span class="font-latin text-emeraldbrand-600">Tt × Tt</span></div>
          <button id="mendelCrossBtn" type="button" class="px-5 py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white text-sm font-black shadow-sm">🌱 إجراء التلقيح وإظهار الجيل الناتج</button>
          <div id="mendelGrid" class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2"></div>
        </div>`;
      document.getElementById('mendelCrossBtn').addEventListener('click', () => {
        const kids = [
          { g: 'TT', lbl: 'طويل نقي (سائد)', tall: true },
          { g: 'Tt', lbl: 'طويل هجين (سائد)', tall: true },
          { g: 'Tt', lbl: 'طويل هجين (سائد)', tall: true },
          { g: 'tt', lbl: 'قصير الساق (متنحي)', tall: false }
        ];
        document.getElementById('mendelGrid').innerHTML = kids.map(k => `
          <div class="p-3 rounded-2xl border-2 ${k.tall ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'}">
            <div class="${k.tall ? 'text-3xl' : 'text-xl mt-2'}">🌿</div>
            <div class="font-latin font-black text-navy-800 mt-1">${k.g}</div>
            <div class="text-[11px] font-bold text-slate-600">${k.lbl}</div>
          </div>`).join('');
        markDone();
      });
    } else if (mode === 'gene') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button type="button" data-step="1" class="bt-step px-4 py-2.5 rounded-xl bg-navy-800 text-white text-xs font-extrabold">1. تنشيط الجين 🧬</button>
            <span class="text-slate-400">←</span>
            <button type="button" data-step="2" class="bt-step px-4 py-2.5 rounded-xl bg-slate-200 text-slate-500 text-xs font-extrabold">2. إنتاج الإنزيم ⚗️</button>
            <span class="text-slate-400">←</span>
            <button type="button" data-step="3" class="bt-step px-4 py-2.5 rounded-xl bg-slate-200 text-slate-500 text-xs font-extrabold">3. بروتين وظهور الصفة 👁️</button>
          </div>
          <div id="btMsg" class="text-xs font-bold text-emeraldbrand-600">اضغط الخطوة 1 لتبدأ آلية عمل الجين</div>
        </div>`;
      let stp = 1;
      root.querySelectorAll('.bt-step').forEach(b => b.addEventListener('click', () => {
        const n = parseInt(b.dataset.step, 10);
        if (n === stp) {
          av.sfxClue();
          b.className = 'bt-step px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-black';
          stp++;
          if (stp === 2) document.getElementById('btMsg').textContent = 'أحسنت! الجين أعطى أمراً — اضغط الخطوة 2 لإنتاج الإنزيم';
          else if (stp === 3) document.getElementById('btMsg').textContent = 'ممتاز! الإنزيم أتم التفاعل — اضغط الخطوة 3 لتظهر الصفة الوراثية';
          else { document.getElementById('btMsg').textContent = '✅ اكتملت آلية عمل الجين: جين ← إنزيم ← تفاعل ← بروتين ← صفة وراثية!'; markDone(); }
        }
      }));
    } else if (mode === 'penicillin') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div id="petri" class="w-40 h-40 rounded-full bg-amber-50 border-4 border-slate-300 flex items-center justify-center relative overflow-hidden">
            <span id="petriTxt" class="text-xs font-bold text-rose-700 text-center px-2">🦠 بكتيريا ضارة منتشرة</span>
          </div>
          <div class="flex-1 space-y-2 text-center sm:text-right">
            <p class="text-xs font-bold text-slate-600">أضف مستخلص فطر البنيسيليوم إلى طبق البكتيريا لمشاهدة تأثير المضاد الحيوي:</p>
            <button id="dropPenBtn" type="button" class="px-5 py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white text-xs font-black">💧 إضافة البنسلين</button>
          </div>
        </div>`;
      document.getElementById('dropPenBtn').addEventListener('click', () => {
        const p = document.getElementById('petri');
        p.className = 'w-40 h-40 rounded-full bg-emerald-100 border-4 border-emerald-500 flex items-center justify-center transition-all';
        document.getElementById('petriTxt').textContent = '✨ هالة حماية صافية! تم القضاء على البكتيريا';
        document.getElementById('petriTxt').className = 'text-xs font-black text-emerald-800 text-center px-2';
        markDone();
      });
    } else if (mode === 'dna') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
          <canvas id="labCanvas" width="220" height="180" class="w-52 h-44 rounded-2xl bg-black"></canvas>
          <div class="flex-1 space-y-3 text-center sm:text-right">
            <p id="dnaTxt" class="text-xs font-bold text-navy-800">أطلق حزمة الأشعة السينية على جزيء DNA لتلتقط «الصورة 51»!</p>
            <button id="xrayBtn" type="button" class="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black">☢️ التقاط الصورة 51 بالأشعة السينية</button>
          </div>
        </div>`;
      document.getElementById('xrayBtn').addEventListener('click', () => {
        const ctx = document.getElementById('labCanvas').getContext('2d');
        ctx.clearRect(0, 0, 220, 180);
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 4;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath(); ctx.moveTo(110 + i * 16 - 10, 90 + i * 14); ctx.lineTo(110 + i * 16 + 10, 90 + i * 14); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(110 - i * 16 - 10, 90 + i * 14); ctx.lineTo(110 - i * 16 + 10, 90 + i * 14); ctx.stroke();
        }
        document.getElementById('dnaTxt').textContent = '🧬 رائع! ظهر نمط حرف X الشهير الذي أثبت أن DNA لولب مزدوج!';
        markDone();
      });
    } else if (mode === 'pasteur') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
          <div class="flex justify-between text-xs font-bold"><span>درجة حرارة تسخين الحليب (البسترة عند 72°C)</span><span id="pasT" class="font-latin text-amber-600">20°C</span></div>
          <input id="pasSl" type="range" min="20" max="85" value="20" class="w-full accent-amber-500" />
          <div id="pasStatus" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold text-center">🦠 الميكروبات نشطة في الحليب — ارفع الحرارة إلى 72°C</div>
        </div>`;
      document.getElementById('pasSl').addEventListener('input', e => {
        const t = parseInt(e.target.value, 10);
        document.getElementById('pasT').textContent = t + '°C';
        const st = document.getElementById('pasStatus');
        if (t >= 72) {
          st.className = 'p-3 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black text-center';
          st.textContent = '🥛 ممتاز! تمت البسترة بنجاح وقُضي على الميكروبات الضارة!';
          markDone();
        } else {
          st.className = 'p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold text-center';
          st.textContent = '🦠 ارفع الحرارة إلى 72°C لإتمام البسترة';
        }
      });
    } else {
      root.innerHTML = `
        <div class="space-y-3">
          <canvas id="labCanvas" width="640" height="200" class="w-full h-48 rounded-2xl bg-emerald-950 border-4 border-slate-700"></canvas>
          <div class="bg-white p-4 rounded-2xl border border-slate-200">
            <div class="flex justify-between text-xs font-bold mb-1"><span>عجلة التركيز بالمجهر (اضبطها عند 75%)</span><span id="micV" class="font-latin">15%</span></div>
            <input id="micSl" type="range" min="0" max="100" value="15" class="w-full accent-emerald-600" />
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      const sl = document.getElementById('micSl');
      function draw() {
        const v = parseInt(sl.value, 10);
        document.getElementById('micV').textContent = v + '%';
        ctx.clearRect(0, 0, 640, 200);
        ctx.save(); ctx.filter = `blur(${Math.abs(v - 75) / 5}px)`;
        if (mode === 'cork') {
          ctx.strokeStyle = '#6EE7B7'; ctx.lineWidth = 3;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
            ctx.strokeRect(50 + c * 78 + (r % 2) * 35, 25 + r * 52, 68, 44);
          }
        } else {
          ctx.fillStyle = '#34D399';
          [[140,80],[260,120],[380,70],[490,130],[310,150]].forEach(([x,y]) => {
            ctx.beginPath(); ctx.ellipse(x, y, 22, 9, 0.3, 0, Math.PI * 2); ctx.fill();
          });
        }
        ctx.restore();
        if (Math.abs(v - 75) <= 5) markDone();
      }
      sl.addEventListener('input', draw);
      draw();
    }
  }

  // --- 9. CHEM / HEAT / FLUIDS LAB (Brown, Priestley, Lavoisier, Celsius, Joule, Archimedes, Torricelli) ---
  function mountChemLab(root, sci, mode, markDone, av) {
    if (mode === 'brownian') {
      root.innerHTML = `
        <div class="space-y-3">
          <canvas id="labCanvas" width="640" height="210" class="w-full h-48 rounded-2xl bg-navy-900 border border-slate-700"></canvas>
          <div class="bg-white p-4 rounded-2xl border border-slate-200">
            <div class="flex justify-between text-xs font-bold mb-1"><span>درجة حرارة السائل (تزيد سرعة التصادمات)</span><span id="brTemp" class="font-latin text-emeraldbrand-600">25°C</span></div>
            <input id="brSl" type="range" min="10" max="90" value="25" class="w-full accent-emerald-600" />
          </div>
        </div>`;
      const ctx = document.getElementById('labCanvas').getContext('2d');
      const sl = document.getElementById('brSl');
      let px = 320, py = 105, trail = [];
      const mols = Array.from({ length: 28 }, () => ({ x: Math.random() * 620, y: Math.random() * 200, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 }));
      function loop() {
        const t = parseInt(sl.value, 10);
        document.getElementById('brTemp').textContent = t + '°C';
        const spd = t / 25;
        ctx.clearRect(0, 0, 640, 210);
        mols.forEach(m => {
          m.x += m.vx * spd; m.y += m.vy * spd;
          if (m.x < 5 || m.x > 635) m.vx *= -1;
          if (m.y < 5 || m.y > 205) m.vy *= -1;
          ctx.fillStyle = 'rgba(56,189,248,0.55)'; ctx.beginPath(); ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2); ctx.fill();
          if (Math.hypot(m.x - px, m.y - py) < 22) { px += m.vx * spd * 1.4; py += m.vy * spd * 1.4; }
        });
        px = Math.max(25, Math.min(615, px + (Math.random() - 0.5) * spd * 3));
        py = Math.max(25, Math.min(185, py + (Math.random() - 0.5) * spd * 3));
        trail.push([px, py]); if (trail.length > 55) trail.shift();
        ctx.strokeStyle = 'rgba(250,204,21,0.55)'; ctx.lineWidth = 2; ctx.beginPath();
        trail.forEach(([tx, ty], i) => { if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty); }); ctx.stroke();
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0F2942'; ctx.font = 'bold 10px Cairo'; ctx.fillText('لقاح', px - 10, py + 4);
        labAnimId = requestAnimationFrame(loop);
      }
      sl.addEventListener('input', () => { if (parseInt(sl.value, 10) >= 70) markDone(); });
      loop();
    } else if (mode === 'oxygen') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div id="jarBox" class="p-5 rounded-2xl bg-navy-900 text-white text-2xl space-x-2">🕯️ (شمعة داخل ناقوس مغلق)</div>
          <div class="flex flex-wrap justify-center gap-3">
            <button id="addPlantBtn" type="button" class="px-4 py-2 rounded-xl bg-emeraldbrand-500 text-white text-xs font-extrabold">🌿 إضافة نبات أخضر</button>
            <button id="addSunBtn" type="button" class="px-4 py-2 rounded-xl bg-amber-400 text-navy-900 text-xs font-extrabold">☀️ إضاءة الشمس</button>
          </div>
        </div>`;
      let plant = false, sun = false;
      const upd = () => {
        document.getElementById('jarBox').textContent = (plant && sun)
          ? '🕯️🔥 + 🌿 + ☀️ = غاز الأكسجين (O₂) يُبقي الشمعة مشتعلة!'
          : `${plant ? '🌿 ' : ''}${sun ? '☀️ ' : ''}🕯️ أضف النبات وضوء الشمس لإنتاج الأكسجين!`;
        if (plant && sun) markDone();
      };
      document.getElementById('addPlantBtn').addEventListener('click', () => { av.sfxClick(); plant = true; upd(); });
      document.getElementById('addSunBtn').addEventListener('click', () => { av.sfxClick(); sun = true; upd(); });
    } else if (mode === 'mass') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="bg-navy-900 text-emerald-300 rounded-2xl p-4 font-latin text-2xl font-black" id="scaleVal">250.0 g (قبل التفاعل)</div>
          <button id="reactBtn" type="button" class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black">⚗️ ابدأ التفاعل داخل الدورق المغلق</button>
        </div>`;
      document.getElementById('reactBtn').addEventListener('click', () => {
        document.getElementById('scaleVal').textContent = '250.0 g ✅ (بعد التفاعل — الكتلة محفوظة تماماً!)';
        markDone();
      });
    } else if (mode === 'buoyancy') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div class="flex flex-wrap justify-center gap-2">
            <button type="button" data-d="0.6" data-n="خشب" class="arc-btn px-4 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold">🪵 خشب (0.6)</button>
            <button type="button" data-d="0.9" data-n="ثلج" class="arc-btn px-4 py-2 rounded-xl bg-sky-100 text-sky-900 text-xs font-extrabold">🧊 ثلج (0.9)</button>
            <button type="button" data-d="7.8" data-n="حديد" class="arc-btn px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-extrabold">⚓ حديد (7.8)</button>
          </div>
          <div id="arcTank" class="h-28 rounded-2xl bg-sky-500/20 border-2 border-sky-400 flex items-center justify-center text-sm font-black text-navy-800">اختر جسماً لوضعه في الماء (كثافة الماء = 1.0)</div>
        </div>`;
      let tries = 0;
      root.querySelectorAll('.arc-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick(); tries++;
        const d = parseFloat(b.dataset.d);
        document.getElementById('arcTank').textContent = d < 1
          ? `⬆️ يطفو الـ${b.dataset.n} فوق سطح الماء لأن كثافته (${d}) أقل من كثافة الماء (1.0)!`
          : `⬇️ يغوص الـ${b.dataset.n} في القاع لأن كثافته (${d}) أكبر من كثافة الماء (1.0)!`;
        if (tries >= 2) markDone();
      }));
    } else if (mode === 'barometer') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
          <div class="flex justify-between text-xs font-bold"><span>الارتفاع عن سطح البحر</span><span id="torAlt" class="font-latin">0 m</span></div>
          <input id="torSl" type="range" min="0" max="5000" step="500" value="0" class="w-full accent-indigo-600" />
          <div id="torVal" class="bg-navy-900 text-sky-300 rounded-xl p-3 text-center font-black font-latin">عمود الزئبق = 76.0 cmHg (الضغط الجوي المعتاد)</div>
        </div>`;
      document.getElementById('torSl').addEventListener('input', e => {
        const alt = parseInt(e.target.value, 10);
        const hg = Math.max(40, (76 - alt * 0.0068)).toFixed(1);
        document.getElementById('torAlt').textContent = alt + ' m';
        document.getElementById('torVal').textContent = `عمود الزئبق = ${hg} cmHg (كلما ارتفعنا قل الضغط الجوي)`;
        if (alt >= 3000) markDone();
      });
    } else if (mode === 'joule') {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-center">
          <div id="jouleRead" class="bg-navy-900 text-amber-300 rounded-2xl p-4 text-lg font-black">الشغل المبذول: 0 J | حرارة الماء: 20°C</div>
          <button id="jouleSpin" type="button" class="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 text-sm font-black">🔄 دوّر بدّال جول (+100 J)</button>
        </div>`;
      let j = 0;
      document.getElementById('jouleSpin').addEventListener('click', () => {
        av.sfxClick(); j += 100;
        const temp = (20 + j / 50).toFixed(1);
        document.getElementById('jouleRead').textContent = `الشغل المبذول: ${j} J ← تحوّل إلى حرارة: ${temp}°C 🔥`;
        if (j >= 400) markDone();
      });
    } else {
      root.innerHTML = `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
          <div class="flex justify-between text-xs font-bold"><span>درجة حرارة الماء بمقياس سيلسيوس</span><span id="celT" class="font-latin text-amber-600">25°C</span></div>
          <input id="celSl" type="range" min="0" max="100" value="25" class="w-full accent-orange-500" />
          <div id="celState" class="p-3 rounded-xl bg-sky-50 text-sky-900 text-xs font-black text-center">💧 ماء سائل (25°C) — حرّك لـ 0°C للتجمد أو 100°C للغليان</div>
        </div>`;
      let sawIce = false, sawBoil = false;
      document.getElementById('celSl').addEventListener('input', e => {
        const t = parseInt(e.target.value, 10);
        document.getElementById('celT').textContent = t + '°C';
        const st = document.getElementById('celState');
        if (t === 0) { sawIce = true; st.textContent = '🧊 درجة تجمد الماء (0°C — حالة صلبة)!'; }
        else if (t === 100) { sawBoil = true; st.textContent = '💨 درجة غليان الماء (100°C — بخار غازي)!'; }
        else st.textContent = `💧 ماء سائل (${t}°C)`;
        if (sawIce || sawBoil) markDone();
      });
    }
  }

  window.PDLabs = {
    mountInteractiveLab,
    stopLabAnim
  };
})();

