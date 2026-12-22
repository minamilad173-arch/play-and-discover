// =========================================================
// EDUCATIONAL GAMES HUB (v4.0 — 5 Distinct Game Mechanics)
//   1) المحقق العلمي (Science Detective — progressive evidence deduction)
//   2) عجلة التحديات (Scientific Challenge Wheel — animated canvas wheel)
//   3) الذاكرة العلمية (Memory Match — 3D card flip + scientific insights)
//   4) التحدي السريع (60s Lightning Arcade — speed + combo + explanations)
//   5) المُرتّب والمُصحّح العلمي (Timeline Ordering + Scientific Error Fixing)
// =========================================================
(function () {
  let lightningTimerId = null;
  let wheelAnimId = null;

  function stopGamesTimers() {
    if (lightningTimerId) { clearInterval(lightningTimerId); lightningTimerId = null; }
    if (wheelAnimId) { cancelAnimationFrame(wheelAnimId); wheelAnimId = null; }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderGamesHubShell(activeTab) {
    const tabs = [
      { id: 'detective', icon: '🕵️', label: 'المحقق العلمي', sub: 'أدلة واستنتاج', activeCls: 'btn-3d btn-3d-emerald' },
      { id: 'wheel',     icon: '🎡', label: 'عجلة التحديات', sub: 'دوّر واربح تحديًا', activeCls: 'btn-3d btn-3d-gold' },
      { id: 'memory',    icon: '🃏', label: 'الذاكرة العلمية', sub: 'تطابق 3D وتفسير', activeCls: 'btn-3d btn-3d-sky' },
      { id: 'lightning', icon: '⚡', label: 'التحدي السريع', sub: 'سباق 60 ثانية', activeCls: 'btn-3d btn-3d-navy' },
      { id: 'sorter',    icon: '🧩', label: 'الترتيب والتصحيح', sub: 'خط زمني وتصحيح', activeCls: 'btn-3d btn-3d-emerald' }
    ];
    return `
      <section class="fade-in space-y-5">
        <div class="hero-arena rounded-3xl p-5 sm:p-7 text-white shadow-xl border-2 border-[#10B981]/35 space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-200 hover:text-white mb-1.5">→ العودة للرئيسية</button>
              <h2 class="text-2xl sm:text-3xl font-black flex items-center gap-2"><span class="float-slow inline-block">🎮</span> ساحة الألعاب التعليمية</h2>
              <p class="text-xs sm:text-sm text-emerald-100/90 font-semibold mt-1">5 ألعاب علمية بآليات لعب مختلفة تمامًا — اكسب نقاط XP وتعلّم التفسير العلمي فورًا!</p>
            </div>
            <span class="px-3.5 py-1.5 rounded-full bg-[#F59E0B] text-navy-900 text-xs font-black shadow-sm">🏆 5 ألعاب تفاعلية</span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            ${tabs.map((t, idx) => {
              const isAct = activeTab === t.id;
              const mobileSpan = idx === 4 ? 'col-span-2 sm:col-span-1' : '';
              return `
                <button type="button" data-gtab="${t.id}" class="gtab-btn ${mobileSpan} rounded-2xl p-2.5 sm:p-3 text-right transition flex items-center gap-2 ${isAct ? t.activeCls + ' ring-2 ring-white/70' : 'bg-white/10 hover:bg-white/20 border border-white/15 text-white'}">
                  <span class="text-xl sm:text-2xl shrink-0">${t.icon}</span>
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-black leading-snug">${t.label}</div>
                    <div class="text-[10px] font-bold opacity-85 leading-tight">${t.sub}</div>
                  </div>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div id="gamesHubBody" class="bg-white rounded-3xl border-2 border-slate-200 shadow-lg p-5 sm:p-7"></div>
      </section>`;
  }

  function mountGamesHubBody(tab, db, progress, ctxApi) {
    stopGamesTimers();
    const body = document.getElementById('gamesHubBody');
    if (!body) return;
    if (tab === 'detective') mountScienceDetectiveGame(body, db, progress, ctxApi);
    else if (tab === 'wheel') mountWheelGame(body, db, progress, ctxApi);
    else if (tab === 'memory') mountMemoryGame(body, db, progress, ctxApi);
    else if (tab === 'sorter') mountSorterFixerGame(body, db, progress, ctxApi);
    else mountLightningGame(body, db, progress, ctxApi);
  }

  // =========================================================
  // GAME 1: المحقق العلمي (SCIENCE DETECTIVE)
  // =========================================================
  function mountScienceDetectiveGame(body, db, progress, ctxApi) {
    const av = window.PDAudioVideo;
    let difficulty = 'medium';
    let caseObj = null;

    function buildCase() {
      const sci = db.scientists[Math.floor(Math.random() * db.scientists.length)];
      const others = shuffle(db.scientists.filter((s) => s.id !== sci.id)).slice(0, difficulty === 'hard' ? 4 : 3);
      const askDiscovery = Math.random() > 0.45;
      const evidence = [
        { icon: '🔬', title: 'الدليل 1 — التجربة أو المنهجية', text: sci.famousExperiment || (sci.clues && sci.clues[0]) || sci.title },
        { icon: '🌍', title: 'الدليل 2 — الأثر في حياتنا اليوم', text: sci.realLife },
        { icon: '📚', title: 'الدليل 3 — الارتباط بالمنهج', text: sci.curriculum },
        { icon: '🧭', title: 'الدليل 4 — التخصص والموطن والحقبة', text: `مجال: ${sci.field} • الموطن: ${sci.origin} • الحقبة: ${sci.years}` }
      ];
      const options = shuffle([sci, ...others]).map((s) => ({
        id: s.id,
        label: askDiscovery ? s.title : s.nameAr,
        sub: askDiscovery ? `(${s.field})` : `(${s.years})`
      }));

      caseObj = {
        sci,
        askDiscovery,
        evidence,
        revealedCount: difficulty === 'easy' ? 2 : 1,
        options,
        wrongIds: [],
        solved: false,
        earned: 0
      };
      renderCase();
    }

    function renderCase() {
      const c = caseObj;
      const maxPts = difficulty === 'hard' ? 40 : (difficulty === 'medium' ? 30 : 20);
      const currentPts = Math.max(10, maxPts - (c.revealedCount - 1) * 6 - c.wrongIds.length * 4);

      body.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 class="text-xl font-black text-navy-800 flex items-center gap-2">🕵️ لعبة المحقق العلمي</h3>
              <p class="text-xs sm:text-sm text-slate-600">حلّل الأدلة العلمية المتدرجة واربطها بـ <strong>${c.askDiscovery ? 'الاكتشاف العلمي الصحيح' : 'العالم الصحيح'}</strong> — كلما استنتجت بأدلة أقل كسبت نقاطًا أعلى.</p>
            </div>
            <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-extrabold">
              ${[['easy','سهل'],['medium','متوسط'],['hard','متقدم']].map(([k, lbl]) => `
                <button type="button" data-ddiff="${k}" class="ddiff-btn px-2.5 py-1 rounded-lg ${difficulty === k ? 'bg-navy-800 text-white' : 'text-slate-600'}">${lbl}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div class="lg:col-span-7 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black text-navy-800">🗂️ ملف الأدلة العلمية (${c.revealedCount} / ${c.evidence.length})</span>
                <span class="text-xs font-black text-amber-600">⭐ جائزة التحليل: +${currentPts} نقطة</span>
              </div>
              <div class="space-y-2.5">
                ${c.evidence.slice(0, c.revealedCount).map((ev) => `
                  <div class="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 fade-in">
                    <div class="text-xs font-black text-amber-900 mb-1">${ev.icon} ${ev.title}</div>
                    <p class="text-xs sm:text-sm text-navy-800 font-semibold leading-relaxed">${esc(ev.text)}</p>
                  </div>
                `).join('')}
              </div>
              ${!c.solved && c.revealedCount < c.evidence.length ? `
                <button id="detRevealBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs font-black">
                  🔍 فحص دليل إضافي (${c.revealedCount}/${c.evidence.length})
                </button>` : ''}
            </div>

            <div class="lg:col-span-5 bg-[#F6FAFD] rounded-2xl border-2 border-slate-200 p-4 space-y-3 flex flex-col justify-between">
              ${c.solved ? `
                <div class="text-center space-y-3 py-2 pop-in">
                  <div class="inline-block px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">🎉 استنتاج علمي صحيح! +${c.earned} نقطة</div>
                  <h4 class="text-xl font-black text-navy-800">${esc(c.sci.nameAr)}</h4>
                  <p class="text-xs font-bold text-[#0D9488]">${esc(c.sci.title)}</p>
                  <p class="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed text-right">
                    <strong>التفسير العلمي:</strong> ${esc(c.sci.famousExperiment || c.sci.whoAmI)}
                  </p>
                  <div class="flex flex-col gap-2">
                    <button id="detOpenSciBtn" type="button" class="btn-3d btn-3d-navy w-full py-2.5 rounded-2xl text-xs font-black">📖 افتح رحلة ${esc(c.sci.nameAr)}</button>
                    <button id="detNextCaseBtn" type="button" class="btn-3d btn-3d-emerald w-full py-2.5 rounded-2xl text-xs font-black">🕵️ قضية علمية جديدة</button>
                  </div>
                </div>
              ` : `
                <div class="space-y-3">
                  <div class="text-xs font-black text-navy-800">🎯 استنتاجك: اختر ${c.askDiscovery ? 'الاكتشاف المطابق للأدلة' : 'العالم المطابق للأدلة'}:</div>
                  <div class="space-y-2">
                    ${c.options.map((opt) => {
                      const isW = c.wrongIds.includes(opt.id);
                      return `
                        <button type="button" data-dopt="${opt.id}" ${isW ? 'disabled' : ''}
                          class="dopt-btn game-card w-full text-right p-3.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition ${
                            isW ? 'bg-rose-50 border-rose-200 text-rose-400 line-through' : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-[#0D9488] text-navy-800'
                          }">
                          <div>${esc(opt.label)}</div>
                          <div class="text-[11px] font-semibold opacity-70">${esc(opt.sub)}</div>
                        </button>`;
                    }).join('')}
                  </div>
                </div>
              `}
            </div>
          </div>
        </div>`;

      body.querySelectorAll('.ddiff-btn').forEach((b) => b.addEventListener('click', () => {
        av.sfxClick(); difficulty = b.dataset.ddiff; buildCase();
      }));
      const rev = document.getElementById('detRevealBtn');
      if (rev) rev.addEventListener('click', () => { av.sfxClue(); c.revealedCount++; renderCase(); });
      body.querySelectorAll('.dopt-btn').forEach((b) => b.addEventListener('click', () => {
        const oid = b.dataset.dopt;
        if (oid === c.sci.id) {
          c.solved = true;
          c.earned = currentPts;
          progress.points += currentPts;
          progress.detectiveWon = (progress.detectiveWon || 0) + 1;
          ctxApi.onProgressUpdate();
          av.sfxFanfare();
          ctxApi.launchConfetti();
          renderCase();
        } else {
          av.sfxWrong();
          c.wrongIds.push(oid);
          ctxApi.showToast('تحليل غير مطابق للأدلة! افحص دليلًا إضافيًا وحاول ثانية.');
          renderCase();
        }
      }));
      const openB = document.getElementById('detOpenSciBtn');
      if (openB) openB.addEventListener('click', () => ctxApi.openScientist(c.sci.id));
      const nxtB = document.getElementById('detNextCaseBtn');
      if (nxtB) nxtB.addEventListener('click', () => { av.sfxClick(); buildCase(); });
    }

    buildCase();
  }

  // =========================================================
  // GAME 2: عجلة التحديات (SCIENTIFIC CHALLENGE WHEEL)
  // =========================================================
  function mountWheelGame(body, db, progress, ctxApi) {
    const av = window.PDAudioVideo;
    const slices = [
      { label: '🕵️ المحقق العلمي', color: '#0D9488', action: 'detective_game', desc: 'قضية استنتاجية جديدة بأدلة متدرجة' },
      { label: '🧩 ترتيب وتصحيح', color: '#4F46E5', action: 'sorter', desc: 'رتّب الأحداث الزمنية أو صحّح الخطأ العلمي' },
      { label: '🎁 مكافأة +25 نقطة', color: '#10B981', action: 'bonus', desc: 'نقاط تشجيعية تضاف فورًا لرصيدك العلمي' },
      { label: '🔐 لغز الخزنة', color: '#F59E0B', action: 'vault', desc: 'فك شفرة معلومة علمية لاكتشاف عالم' },
      { label: '🧪 تجربة مختبر', color: '#0284C7', action: 'lab', desc: 'انتقال مباشر لمختبر محاكاة علمية آمنة' },
      { label: '⚡ التحدي السريع', color: '#0F294A', action: 'lightning', desc: 'سباق 60 ثانية للمعلومات العلمية' }
    ];
    body.innerHTML = `
      <div class="flex flex-col md:flex-row items-center justify-center gap-8 py-2">
        <div class="relative flex flex-col items-center">
          <div class="px-3 py-0.5 rounded-full bg-rose-600 text-white text-sm font-black shadow-md mb-1.5">▼ المؤشّر</div>
          <div class="p-2.5 rounded-full bg-gradient-to-br from-[#F59E0B] via-[#10B981] to-[#0F294A] shadow-2xl">
            <canvas id="wheelCanvas" width="320" height="320" class="w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-white border-4 border-white"></canvas>
          </div>
        </div>
        <div class="max-w-sm text-center md:text-right space-y-4">
          <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">🎡 حظّك العلمي اليوم</span>
          <h3 class="text-2xl font-black text-navy-800">عجلة التحديات العلمية</h3>
          <p class="text-sm text-slate-600 font-semibold leading-relaxed">أدِر العجلة لتختار لك تحديًا علميًا عشوائيًا: لغز خزنة، مختبر ذكي، قضية محقق، ترتيب وتصحيح، أو مكافأة +25 نقطة فورية!</p>
          <button id="spinWheelBtn" type="button" class="btn-3d btn-3d-gold glow-pulse w-full py-3.5 px-6 rounded-2xl text-base font-black">🎯 دوّر العجلة الآن!</button>
          <div id="wheelResultBox" class="hidden p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-2.5 pop-in shadow-sm">
            <div id="wheelResTitle" class="text-base font-black text-navy-800"></div>
            <p id="wheelResDesc" class="text-xs text-slate-700 font-bold"></p>
            <button id="wheelGoBtn" type="button" class="btn-3d btn-3d-navy w-full py-2.5 rounded-2xl text-xs sm:text-sm font-black">انطلق للتحدّي ←</button>
          </div>
        </div>
      </div>`;
    const ctx = document.getElementById('wheelCanvas').getContext('2d');
    let angle = 0, spinning = false, chosenAction = null;

    function drawWheel(rot) {
      ctx.clearRect(0, 0, 320, 320);
      const arc = (Math.PI * 2) / slices.length;
      slices.forEach((s, i) => {
        const a0 = rot + i * arc;
        ctx.beginPath(); ctx.moveTo(160, 160);
        ctx.arc(160, 160, 154, a0, a0 + arc); ctx.closePath();
        ctx.fillStyle = s.color; ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.save(); ctx.translate(160, 160); ctx.rotate(a0 + arc / 2);
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 13px Cairo, sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(s.label, 140, 5); ctx.restore();
      });
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(160, 160, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F294A'; ctx.font = 'bold 13px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('العب', 160, 165);
    }
    drawWheel(angle);

    document.getElementById('spinWheelBtn').addEventListener('click', () => {
      if (spinning) return;
      spinning = true;
      document.getElementById('wheelResultBox').classList.add('hidden');
      let vel = 0.34 + Math.random() * 0.16;
      let lastSlice = -1;
      function step() {
        angle += vel; vel *= 0.985; drawWheel(angle);
        const norm = ((Math.PI * 1.5 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const idx = Math.floor(norm / ((Math.PI * 2) / slices.length)) % slices.length;
        if (idx !== lastSlice) { lastSlice = idx; av.playTone(600 + idx * 45, 0.04, 'triangle', 0.06); }
        if (vel > 0.004) {
          wheelAnimId = requestAnimationFrame(step);
        } else {
          spinning = false;
          const win = slices[idx];
          chosenAction = win.action;
          const box = document.getElementById('wheelResultBox');
          const ttl = document.getElementById('wheelResTitle');
          const desc = document.getElementById('wheelResDesc');
          const goB = document.getElementById('wheelGoBtn');
          box.classList.remove('hidden');
          desc.textContent = win.desc;
          if (chosenAction === 'bonus') {
            progress.points += 25; ctxApi.onProgressUpdate(); av.sfxFanfare(); ctxApi.launchConfetti();
            ttl.textContent = '🎉 مبروك! كسبت +25 نقطة مكافأة علمية!';
            goB.textContent = 'دوّر العجلة مرة أخرى';
          } else {
            av.sfxClue();
            ttl.textContent = `تحدّيك المختار: ${win.label}`;
            goB.textContent = 'ابدأ التحدّي الآن ←';
          }
        }
      }
      step();
    });

    document.getElementById('wheelGoBtn').addEventListener('click', () => {
      if (chosenAction === 'bonus') { document.getElementById('spinWheelBtn').click(); return; }
      if (chosenAction === 'detective_game') { ctxApi.switchTab('detective'); return; }
      if (chosenAction === 'lightning') { ctxApi.switchTab('lightning'); return; }
      if (chosenAction === 'sorter') { ctxApi.switchTab('sorter'); return; }
      const pick = db.scientists[Math.floor(Math.random() * db.scientists.length)];
      if (!pick) return;
      if (chosenAction === 'lab') ctxApi.openScientist(pick.id, 'lab');
      else ctxApi.startChallenge(pick.id, chosenAction === 'vault' ? 'vault' : 'detective');
    });
  }

  // =========================================================
  // GAME 3: الذاكرة العلمية (MEMORY MATCH + INSIGHTS)
  // =========================================================
  function mountMemoryGame(body, db, progress, ctxApi, pairCount = 6) {
    const av = window.PDAudioVideo;
    const picked = shuffle(db.scientists).slice(0, pairCount);
    const byId = Object.fromEntries(picked.map(s => [s.id, s]));
    const deck = shuffle([
      ...picked.map(s => ({ key: s.id, type: 'sci', text: s.nameAr, sub: '👨‍🔬 العالم' })),
      ...picked.map(s => ({ key: s.id, type: 'disc', text: s.title, sub: '💡 الاكتشاف' }))
    ]);
    let flipped = [], matched = 0, moves = 0, locked = false;
    const rewardPts = pairCount === 8 ? 55 : (pairCount === 6 ? 40 : 25);

    body.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-lg font-black text-navy-800">🃏 لعبة الذاكرة العلمية — اربط كل عالم باكتشافه!</h3>
            <p class="text-xs text-slate-500">اقلب بطاقتين متطابقتين (العالم + لقبه/اكتشافه) لتربح +${rewardPts} نقطة وتقرأ تفسيرًا علميًا لكل تطابق.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <div class="flex bg-slate-100 p-1 rounded-xl gap-1">
              ${[[4,'سهل (4)'],[6,'متوسط (6)'],[8,'صعب (8)']].map(([n, l]) => `
                <button type="button" data-mpairs="${n}" class="mpair-btn px-2.5 py-1 rounded-lg ${pairCount === n ? 'bg-navy-800 text-white' : 'text-slate-600'}">${l}</button>
              `).join('')}
            </div>
            <span class="bg-slate-100 px-3 py-1.5 rounded-xl">المحاولات: <span id="memMoves" class="font-latin text-navy-800">0</span></span>
            <span class="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl">المتطابق: <span id="memMatched" class="font-latin">0</span>/${pairCount}</span>
            <button id="memRestartBtn" type="button" class="px-3 py-1.5 rounded-xl bg-navy-800 text-white">🔄 إعادة</button>
          </div>
        </div>
        <div id="memInsightBox" class="hidden rounded-2xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-950 fade-in"></div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${deck.map((card, i) => `
            <button type="button" data-idx="${i}" class="mem-card h-28 sm:h-32 focus:outline-none">
              <div class="mem-inner">
                <div class="mem-front bg-gradient-to-br from-navy-800 to-navy-700 text-amber-300 border-2 border-navy-600 shadow-md">
                  <span class="text-2xl font-black">؟</span>
                  <span class="text-[10px] text-slate-300 mt-1">العب واكتشف</span>
                </div>
                <div class="mem-back ${card.type === 'sci' ? 'bg-emerald-50 border-2 border-emerald-400 text-navy-900' : 'bg-amber-50 border-2 border-amber-400 text-navy-900'} shadow-md">
                  <span class="text-[10px] font-bold opacity-75 mb-1">${card.sub}</span>
                  <span class="text-xs sm:text-sm font-black leading-snug">${esc(card.text)}</span>
                </div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>`;

    body.querySelectorAll('.mpair-btn').forEach(b => b.addEventListener('click', () => {
      av.sfxClick(); mountMemoryGame(body, db, progress, ctxApi, parseInt(b.dataset.mpairs, 10));
    }));
    document.getElementById('memRestartBtn').addEventListener('click', () => mountMemoryGame(body, db, progress, ctxApi, pairCount));
    body.querySelectorAll('.mem-card').forEach(el => {
      el.addEventListener('click', () => {
        if (locked || el.classList.contains('flipped') || el.classList.contains('matched')) return;
        av.sfxClick(); el.classList.add('flipped');
        const idx = parseInt(el.dataset.idx, 10);
        flipped.push({ el, card: deck[idx] });
        if (flipped.length === 2) {
          moves++; document.getElementById('memMoves').textContent = moves;
          const [a, b] = flipped;
          if (a.card.key === b.card.key && a.card.type !== b.card.type) {
            av.sfxClue(); a.el.classList.add('matched'); b.el.classList.add('matched');
            matched++; document.getElementById('memMatched').textContent = matched;
            const sObj = byId[a.card.key];
            const ins = document.getElementById('memInsightBox');
            if (ins && sObj) {
              ins.classList.remove('hidden');
              ins.innerHTML = `✅ <strong>تطابق علمي:</strong> ${esc(sObj.nameAr)} (${esc(sObj.title)}) — ${esc(sObj.famousExperiment || sObj.realLife || '')}`;
            }
            flipped = [];
            if (matched === pairCount) {
              progress.points += rewardPts; ctxApi.onProgressUpdate(); av.sfxFanfare(); ctxApi.launchConfetti();
              ctxApi.showToast(`🎉 بطل الذاكرة العلمية! طابقت كل العلماء وربحت +${rewardPts} نقطة!`);
            }
          } else {
            locked = true;
            setTimeout(() => {
              a.el.classList.remove('flipped'); b.el.classList.remove('flipped');
              flipped = []; locked = false;
            }, 850);
          }
        }
      });
    });
  }

  // =========================================================
  // GAME 4: التحدي السريع 60 ثانية (LIGHTNING ARCADE)
  // =========================================================
  function mountLightningGame(body, db, progress, ctxApi) {
    const av = window.PDAudioVideo;
    let timeLeft = 60, score = 0, streak = 0, hearts = 3, currentQ = null, active = false;
    const log = [];

    function nextQuestion() {
      const sci = db.scientists[Math.floor(Math.random() * db.scientists.length)];
      const others = shuffle(db.scientists.filter(s => s.id !== sci.id)).slice(0, 3);
      const opts = shuffle([sci, ...others]);
      const prompts = [
        ...(sci.clues || []),
        `تطبيق اكتشافه في حياتنا: ${sci.realLife}`,
        `لقبه العلمي: ${sci.title}`
      ].filter(Boolean);
      const clue = prompts[Math.floor(Math.random() * prompts.length)];
      currentQ = { sci, opts, clue };
      const pEl = document.getElementById('lqPrompt');
      const oEl = document.getElementById('lqOpts');
      if (!pEl || !oEl) return;
      pEl.textContent = `من هو العالم؟ «${clue}»`;
      oEl.innerHTML = opts.map(o => `
        <button type="button" data-oid="${o.id}" class="lq-opt py-3 px-4 rounded-2xl bg-[#F6FAFD] hover:bg-emerald-50 border-2 border-slate-200 hover:border-[#0D9488] text-navy-800 font-extrabold text-sm transition">${esc(o.nameAr)}</button>
      `).join('');
      body.querySelectorAll('.lq-opt').forEach(b => b.addEventListener('click', () => {
        if (!active) return;
        const fb = document.getElementById('lqFeedback');
        if (b.dataset.oid === currentQ.sci.id) {
          streak++;
          const mult = streak >= 5 ? 3 : (streak >= 3 ? 2 : 1);
          const pts = 10 * mult;
          score += pts;
          log.push({ ok: true, sci: currentQ.sci.nameAr, exp: currentQ.sci.title });
          av.sfxClue();
          document.getElementById('lqScore').textContent = score;
          document.getElementById('lqStreak').textContent = `🔥 ×${mult}`;
          if (fb) {
            fb.className = 'rounded-xl px-4 py-2 text-xs font-bold bg-emerald-50 border border-emerald-300 text-emerald-900';
            fb.textContent = `✅ أحسنت (+${pts}): ${currentQ.sci.nameAr} — ${currentQ.sci.title}`;
          }
          nextQuestion();
        } else {
          streak = 0; hearts--;
          log.push({ ok: false, sci: currentQ.sci.nameAr, exp: currentQ.sci.title });
          av.sfxWrong();
          document.getElementById('lqHearts').textContent = '❤️'.repeat(Math.max(0, hearts)) || '💔';
          document.getElementById('lqStreak').textContent = '🔥 ×1';
          if (fb) {
            fb.className = 'rounded-xl px-4 py-2 text-xs font-bold bg-rose-50 border border-rose-300 text-rose-900';
            fb.textContent = `💡 الإجابة كانت: ${currentQ.sci.nameAr} (${currentQ.sci.title})`;
          }
          if (hearts <= 0) finishLightning();
          else nextQuestion();
        }
      }));
    }

    function finishLightning() {
      active = false; stopGamesTimers();
      progress.points += score; ctxApi.onProgressUpdate();
      if (score >= 30) { av.sfxFanfare(); ctxApi.launchConfetti(); }
      body.innerHTML = `
        <div class="text-center py-6 space-y-4 max-w-2xl mx-auto fade-in">
          <div class="text-4xl">⚡🏆</div>
          <h3 class="text-2xl font-black text-navy-800">انتهى التحدي السريع!</h3>
          <p class="text-base font-extrabold text-[#0D9488]">جمعتَ +${score} نقطة أُضيفت فورًا إلى رصيدك!</p>
          ${log.length ? `
            <div class="text-right bg-[#F6FAFD] border border-slate-200 rounded-2xl p-4 space-y-1.5 max-h-56 overflow-y-auto">
              <div class="text-xs font-black text-navy-800 mb-1">📋 ملخص التفسير العلمي لجولتك (${log.length} أسئلة):</div>
              ${log.map(item => `
                <div class="text-xs font-semibold p-2 rounded-xl bg-white border ${item.ok ? 'border-emerald-200 text-emerald-900' : 'border-rose-200 text-rose-900'}">
                  ${item.ok ? '✅' : '💡'} <strong>${esc(item.sci)}</strong> — ${esc(item.exp)}
                </div>`).join('')}
            </div>` : ''}
          <button id="restartLqBtn" type="button" class="btn-3d btn-3d-gold px-6 py-3 rounded-2xl text-sm font-black">🔄 العب جولة جديدة</button>
        </div>`;
      document.getElementById('restartLqBtn').addEventListener('click', () => mountLightningGame(body, db, progress, ctxApi));
    }

    body.innerHTML = `
      <div class="max-w-2xl mx-auto space-y-4">
        <div class="text-center sm:text-right">
          <h3 class="text-lg sm:text-xl font-black text-navy-800">⚡ التحدي السريع (60 ثانية)</h3>
          <p class="text-xs sm:text-sm text-slate-600 font-semibold">أجب بأكبر سرعة ودقة لمضاعفة النقاط (×2 ثم ×3) مع 3 محاولات، واحصل على تفسير علمي بعد كل إجابة!</p>
        </div>
        <div class="hero-arena text-white p-4 rounded-2xl space-y-2.5 shadow-md">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-3 text-sm font-black">
              <span class="px-3 py-1 rounded-xl bg-white/10">⏱️ <span id="lqTime" class="font-latin text-amber-300">60</span>ث</span>
              <span id="lqHearts" class="text-base">❤️❤️❤️</span>
            </div>
            <div class="flex items-center gap-3 text-sm font-black">
              <span id="lqStreak" class="px-2.5 py-1 rounded-xl bg-amber-400/20 text-amber-300">🔥 ×1</span>
              <span class="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300">⭐ <span id="lqScore" class="font-latin">0</span></span>
            </div>
          </div>
          <div class="w-full h-2.5 rounded-full bg-navy-900/75 overflow-hidden">
            <div id="lqTimeBar" class="h-full bg-gradient-to-l from-[#10B981] to-[#F59E0B] rounded-full transition-all duration-1000" style="width:100%"></div>
          </div>
        </div>
        <div id="lqFeedback" class="hidden"></div>
        <div id="lqPrompt" class="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 text-center text-base sm:text-lg font-black text-navy-800 shadow-sm"></div>
        <div id="lqOpts" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
      </div>`;
    active = true;
    nextQuestion();
    lightningTimerId = setInterval(() => {
      timeLeft--;
      const tEl = document.getElementById('lqTime');
      const barEl = document.getElementById('lqTimeBar');
      if (tEl) tEl.textContent = timeLeft;
      if (barEl) {
        const pct = Math.max(0, Math.round((timeLeft / 60) * 100));
        barEl.style.width = pct + '%';
        if (timeLeft <= 15) barEl.className = 'h-full bg-rose-500 rounded-full transition-all duration-1000';
      }
      if (timeLeft <= 0) finishLightning();
    }, 1000);
  }

  // =========================================================
  // GAME 5 (NEW): المُرتّب والمُصحّح العلمي
  // Mode A: ترتيب الأحداث الزمنية (Timeline Ordering)
  // Mode B: تصحيح الخطأ العلمي (Spot & Fix Scientific Error)
  // =========================================================
  function mountSorterFixerGame(body, db, progress, ctxApi) {
    const av = window.PDAudioVideo;
    let mode = 'order'; // 'order' | 'fix'
    let round = null;

    function buildOrderRound() {
      const eligible = db.scientists.filter(s => Array.isArray(s.timeline) && s.timeline.length >= 3);
      const sci = eligible[Math.floor(Math.random() * eligible.length)] || db.scientists[0];
      const correct = (sci.timeline || []).slice(0, 4).map((t, i) => ({ idx: i, year: t.year, event: t.event }));
      let shuffled = shuffle(correct);
      if (shuffled.every((x, i) => x.idx === i) && shuffled.length > 1) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      round = {
        mode: 'order',
        sci,
        correct,
        items: shuffled,
        checked: false,
        won: false
      };
      renderRound();
    }

    function buildFixRound() {
      const sci = db.scientists[Math.floor(Math.random() * db.scientists.length)];
      const others = shuffle(db.scientists.filter(s => s.id !== sci.id && s.title !== sci.title));
      const distractor = others[0];
      const wrongClaim = distractor.title;
      const fixOptions = shuffle([
        sci.title,
        distractor.title,
        others[1] ? others[1].title : 'مخترع البوصلة البحرية',
        others[2] ? others[2].title : 'مكتشف قارة أستراليا'
      ]);
      round = {
        mode: 'fix',
        sci,
        statementWrong: `يُعرف العالم «${sci.nameAr}» (${sci.field}) بكونه «${wrongClaim}».`,
        wrongPart: wrongClaim,
        correctPart: sci.title,
        options: fixOptions,
        checked: false,
        won: false,
        chosen: null
      };
      renderRound();
    }

    function startMode(m) {
      mode = m;
      if (m === 'order') buildOrderRound();
      else buildFixRound();
    }

    function renderRound() {
      const r = round;
      const headerHtml = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 class="text-xl font-black text-navy-800 flex items-center gap-2">🧩 لعبة الترتيب والتصحيح العلمي</h3>
            <p class="text-xs sm:text-sm text-slate-600">درّب تفكيرك العلمي بآليتين مختلفتين: <strong>رتّب الخط الزمني للاكتشاف</strong> أو <strong>اكتشف الخطأ العلمي وصحّحه</strong>!</p>
          </div>
          <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-extrabold">
            <button type="button" data-smode="order" class="smode-btn px-3 py-1.5 rounded-lg ${mode === 'order' ? 'bg-indigo-600 text-white' : 'text-slate-600'}">⏳ ترتيب الأحداث</button>
            <button type="button" data-smode="fix" class="smode-btn px-3 py-1.5 rounded-lg ${mode === 'fix' ? 'bg-indigo-600 text-white' : 'text-slate-600'}">✏️ تصحيح خطأ علمي</button>
          </div>
        </div>`;

      if (r.mode === 'order') {
        body.innerHTML = `
          <div class="space-y-5 max-w-3xl mx-auto">
            ${headerHtml}
            <div class="bg-[#F6FAFD] border border-indigo-200 rounded-2xl p-4 space-y-1">
              <div class="text-xs font-black text-indigo-700">⏳ مهمّة الترتيب الزمني (+30 نقطة)</div>
              <p class="text-sm font-black text-navy-800">رتّب محطات حياة واكتشاف العالم «${esc(r.sci.nameAr)}» من الأقدم (1) إلى الأحدث (${r.items.length}) باستخدام أزرار التحريك ↑ ↓:</p>
            </div>
            <div class="space-y-2.5">
              ${r.items.map((it, pos) => {
                const isRightPos = r.checked && it.idx === pos;
                return `
                  <div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 transition ${
                    r.checked ? (isRightPos ? 'bg-emerald-50 border-emerald-400' : 'bg-rose-50 border-rose-300') : 'bg-white border-slate-200'
                  }">
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                      <span class="w-8 h-8 rounded-xl bg-navy-800 text-white font-latin font-black text-sm flex items-center justify-center shrink-0">${pos + 1}</span>
                      <div class="min-w-0">
                        <p class="text-xs sm:text-sm font-bold text-navy-800 leading-relaxed">${esc(it.event)}</p>
                        ${r.checked ? `<span class="text-[11px] font-black font-latin text-[#0D9488]">التاريخ الصحيح: ${esc(it.year)}</span>` : ''}
                      </div>
                    </div>
                    ${!r.checked ? `
                      <div class="flex items-center gap-1 shrink-0">
                        <button type="button" data-move-up="${pos}" ${pos === 0 ? 'disabled' : ''} class="ord-up-btn w-8 h-8 rounded-lg bg-slate-100 hover:bg-indigo-100 disabled:opacity-35 font-black text-navy-800" aria-label="تحريك للأعلى">↑</button>
                        <button type="button" data-move-down="${pos}" ${pos === r.items.length - 1 ? 'disabled' : ''} class="ord-down-btn w-8 h-8 rounded-lg bg-slate-100 hover:bg-indigo-100 disabled:opacity-35 font-black text-navy-800" aria-label="تحريك للأسفل">↓</button>
                      </div>` : ''}
                  </div>`;
              }).join('')}
            </div>
            ${!r.checked ? `
              <div class="flex justify-center">
                <button id="checkOrderBtn" type="button" class="btn-3d btn-3d-emerald px-7 py-3 rounded-2xl text-sm font-black">✓ تحقّق من الترتيب الزمني</button>
              </div>
            ` : `
              <div class="p-5 rounded-2xl border-2 ${r.won ? 'bg-emerald-50 border-emerald-400' : 'bg-amber-50 border-amber-300'} space-y-3 text-center pop-in">
                <div class="text-base font-black text-navy-800">${r.won ? '🎉 ترتيب زمني عبقري! ربحت +30 نقطة' : '💡 تعرّف على التسلسل الزمني الصحيح:'}</div>
                <div class="text-right bg-white rounded-xl p-3 border border-slate-200 space-y-1 text-xs font-semibold text-navy-800">
                  ${r.correct.map((c, i) => `<div><strong>${i + 1}) ${esc(c.year)}:</strong> ${esc(c.event)}</div>`).join('')}
                </div>
                <div class="flex flex-wrap justify-center gap-2.5">
                  <button id="sorterOpenSciBtn" type="button" class="btn-3d btn-3d-navy px-4 py-2 rounded-2xl text-xs font-black">📖 افتح رحلة ${esc(r.sci.nameAr)}</button>
                  <button id="sorterNextBtn" type="button" class="btn-3d btn-3d-gold px-5 py-2 rounded-2xl text-xs font-black">🧩 جولة جديدة</button>
                </div>
              </div>
            `}
          </div>`;

        body.querySelectorAll('.ord-up-btn').forEach(b => b.addEventListener('click', () => {
          const i = parseInt(b.dataset.moveUp, 10);
          if (i > 0) { av.sfxClick(); [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]]; renderRound(); }
        }));
        body.querySelectorAll('.ord-down-btn').forEach(b => b.addEventListener('click', () => {
          const i = parseInt(b.dataset.moveDown, 10);
          if (i < r.items.length - 1) { av.sfxClick(); [r.items[i + 1], r.items[i]] = [r.items[i], r.items[i + 1]]; renderRound(); }
        }));
        const chk = document.getElementById('checkOrderBtn');
        if (chk) chk.addEventListener('click', () => {
          r.checked = true;
          r.won = r.items.every((it, idx) => it.idx === idx);
          if (r.won) {
            progress.points += 30;
            ctxApi.onProgressUpdate();
            av.sfxFanfare();
            ctxApi.launchConfetti();
          } else {
            av.sfxWrong();
          }
          renderRound();
        });
      } else {
        body.innerHTML = `
          <div class="space-y-5 max-w-3xl mx-auto">
            ${headerHtml}
            <div class="bg-rose-50/80 border-2 border-rose-200 rounded-2xl p-5 space-y-2">
              <span class="inline-block px-3 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-black">✏️ جملة تحتوي على خطأ علمي (+25 نقطة)</span>
              <p class="text-base sm:text-lg font-black text-navy-800 leading-relaxed">«${esc(r.statementWrong)}»</p>
              <p class="text-xs font-bold text-slate-600">الخطأ في العبارة المظلّلة «${esc(r.wrongPart)}» — اختر التصحيح العلمي الدقيق لـ <strong>${esc(r.sci.nameAr)}</strong>:</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${r.options.map(opt => {
                const isRight = opt === r.correctPart;
                const isPicked = opt === r.chosen;
                let cls = 'bg-white hover:bg-indigo-50 border-slate-200 hover:border-indigo-400 text-navy-800';
                if (r.checked) {
                  if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                  else if (isPicked) cls = 'bg-rose-50 border-rose-400 text-rose-700 line-through';
                  else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
                return `<button type="button" data-fix-opt="${esc(opt)}" ${r.checked ? 'disabled' : ''} class="fix-opt-btn game-card text-right p-4 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition ${cls}">${esc(opt)}</button>`;
              }).join('')}
            </div>
            ${r.checked ? `
              <div class="p-5 rounded-2xl border-2 ${r.won ? 'bg-emerald-50 border-emerald-400' : 'bg-amber-50 border-amber-300'} space-y-3 text-center pop-in">
                <div class="text-base font-black text-navy-800">${r.won ? '🎉 تصحيح علمي دقيق! +25 نقطة' : '💡 إليك التصحيح العلمي الموثّق:'}</div>
                <p class="text-xs sm:text-sm text-navy-800 font-semibold leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200">
                  <strong>${esc(r.sci.nameAr)}</strong> هو <strong>${esc(r.sci.title)}</strong> — ${esc(r.sci.famousExperiment || r.sci.whoAmI)}
                </p>
                <div class="flex flex-wrap justify-center gap-2.5">
                  <button id="sorterOpenSciBtn" type="button" class="btn-3d btn-3d-navy px-4 py-2 rounded-2xl text-xs font-black">📖 افتح رحلة ${esc(r.sci.nameAr)}</button>
                  <button id="sorterNextBtn" type="button" class="btn-3d btn-3d-gold px-5 py-2 rounded-2xl text-xs font-black">✏️ تحدٍ جديد</button>
                </div>
              </div>
            ` : ''}
          </div>`;

        body.querySelectorAll('.fix-opt-btn').forEach(b => b.addEventListener('click', () => {
          r.checked = true;
          r.chosen = b.dataset.fixOpt;
          r.won = r.chosen === r.correctPart;
          if (r.won) {
            progress.points += 25;
            ctxApi.onProgressUpdate();
            av.sfxFanfare();
            ctxApi.launchConfetti();
          } else {
            av.sfxWrong();
          }
          renderRound();
        }));
      }

      body.querySelectorAll('.smode-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick();
        startMode(b.dataset.smode);
      }));
      const openBtn = document.getElementById('sorterOpenSciBtn');
      if (openBtn) openBtn.addEventListener('click', () => ctxApi.openScientist(r.sci.id));
      const nxtBtn = document.getElementById('sorterNextBtn');
      if (nxtBtn) nxtBtn.addEventListener('click', () => { av.sfxClick(); startMode(mode); });
    }

    startMode('order');
  }

  window.PDGames = {
    stopGamesTimers,
    renderGamesHubShell,
    mountGamesHubBody
  };
})();
