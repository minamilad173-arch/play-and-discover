// =========================================================
// 3-LEVEL ASSESSMENT ENGINE & RESULTS ANALYTICS
// Level 1: Scientist Quiz (4 varied types: MCQ, T/F, Fill, Application)
// Level 2: Unit Quiz (non-repeating pool from unit's scientists / extra)
// Level 3: Comprehensive Grade Review Challenge
// =========================================================
(function () {
  function normAr(str) {
    return String(str || '')
      .trim()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[ًٌٍَُِّْ]/g, '')
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getQuestionsForScientist(db, sciId) {
    const list = (db.quizzes && db.quizzes.byScientist && db.quizzes.byScientist[sciId]) || [];
    if (list.length > 0) return list;
    const sci = db.scientists.find((s) => s.id === sciId);
    if (!sci) return [];
    return [
      {
        type: 'mcq',
        q: `ما أبرز مجال علمي اشتهر به ${sci.nameAr}؟`,
        options: [sci.field, 'علم الآثار', 'اللغويات', 'الموسيقى'],
        answer: 0,
        exp: `تخصص ${sci.nameAr} في مجال ${sci.field}.`
      },
      {
        type: 'tf',
        q: `اشتهر ${sci.nameAr} بكونه ${sci.title}.`,
        answer: true,
        exp: `صحيح! ${sci.title}.`
      },
      {
        type: 'app',
        q: `كيف نستفيد من اكتشاف ${sci.nameAr} في حياتنا اليومية؟`,
        options: [sci.realLife, 'لا توجد له تطبيقات عملية', 'يُستخدم في الترفيه فقط', 'لا يرتبط بالعلوم'],
        answer: 0,
        exp: sci.realLife
      }
    ];
  }

  function getQuestionsForUnit(db, unitId) {
    const pool = [];
    const seen = new Set();
    const extra = (db.quizzes && db.quizzes.byUnitExtra && db.quizzes.byUnitExtra[unitId]) || [];
    extra.forEach((q) => {
      if (!seen.has(q.q)) { seen.add(q.q); pool.push(q); }
    });
    const unitScis = db.scientists.filter((s) => s.unitId === unitId || (s.extraUnitIds || []).includes(unitId));
    unitScis.forEach((sc) => {
      getQuestionsForScientist(db, sc.id).forEach((q) => {
        if (!seen.has(q.q)) {
          seen.add(q.q);
          pool.push(Object.assign({}, q, { sciName: sc.nameAr }));
        }
      });
    });
    return shuffle(pool).slice(0, Math.min(6, pool.length));
  }

  function getQuestionsForGrade(db, gradeId) {
    const pool = [];
    const seen = new Set();
    const gradeUnits = (db.units || []).filter((u) => u.gradeId === gradeId);
    gradeUnits.forEach((u) => {
      const uQs = getQuestionsForUnit(db, u.id);
      uQs.forEach((q) => {
        if (!seen.has(q.q)) {
          seen.add(q.q);
          pool.push(Object.assign({}, q, { unitTitle: u.title }));
        }
      });
    });
    return shuffle(pool).slice(0, Math.min(10, pool.length));
  }

  // Mount interactive quiz inside any container (Tab 4 OR standalone Unit/Grade quiz view)
  function mountQuiz(container, config, callbacks) {
    const { quizKey, title, level, domain, scientistId, questions } = config;
    const av = window.PDAudioVideo;

    if (!questions || questions.length === 0) {
      container.innerHTML = `<div class="bg-white rounded-2xl border p-6 text-center text-sm font-bold text-slate-500">لا توجد أسئلة متاحة حالياً لهذا الاختبار.</div>`;
      return;
    }

    const qState = {
      idx: 0,
      score: 0,
      answered: false,
      isCorrect: false,
      answersLog: [],
      finished: false
    };

    const typeBadges = {
      mcq: 'اختيار من متعدد',
      tf: 'صح أو خطأ',
      fill: 'أكمل الفراغ',
      app: 'تطبيق على الحياة اليومية'
    };

    function renderQuiz() {
      if (qState.finished) {
        const total = questions.length;
        const pct = Math.round((qState.score / total) * 100);
        const passed = pct >= 75;
        const earnedPts = qState.score * (level === 'grade' ? 10 : (level === 'unit' ? 8 : 5));
        if (callbacks && typeof callbacks.onFinish === 'function') {
          callbacks.onFinish({ quizKey, title, level, domain, scientistId, score: qState.score, total, pct, passed, earnedPts });
        }
        container.innerHTML = `
          <div class="bg-white rounded-3xl border-2 ${passed ? 'border-emerald-400' : 'border-amber-300'} p-6 text-center space-y-4 fade-in">
            <div class="text-5xl">${passed ? '🏆' : '📚'}</div>
            <div>
              <span class="inline-block px-3 py-1 rounded-full text-xs font-black ${passed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">
                ${passed ? 'ممتاز! حققتَ مستوى الإتقان' : 'محاولة جيدة — يمكنك المراجعة والإعادة'}
              </span>
              <h4 class="text-xl sm:text-2xl font-black text-navy-800 mt-2">نتيجتك: ${qState.score} من ${total} (${pct}%)</h4>
              ${earnedPts > 0 ? `<p class="text-sm font-extrabold text-emeraldbrand-600 mt-1">⭐ كسبتَ +${earnedPts} نقطة تعلم حقيقية!</p>` : ''}
              ${passed && level === 'scientist' ? `<p class="text-xs font-extrabold text-amber-700 mt-1">🎖️ حصلتَ على شارة إتقان لهذا العالم!</p>` : ''}
            </div>
            <div class="text-right space-y-2 max-h-60 overflow-y-auto bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              ${qState.answersLog.map((a, i) => `
                <div class="p-2.5 rounded-xl bg-white border ${a.ok ? 'border-emerald-200' : 'border-rose-200'} text-xs">
                  <div class="font-extrabold text-navy-800">${a.ok ? '✅' : '❌'} س${i + 1}: ${a.q}</div>
                  <div class="text-slate-600 mt-1">${a.exp}</div>
                </div>
              `).join('')}
            </div>
            <div class="flex flex-wrap justify-center gap-2.5 pt-2">
              <button id="retakeQuizBtn" type="button" class="px-5 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs sm:text-sm font-black">🔄 إعادة الاختبار</button>
              ${callbacks && callbacks.onBack ? `<button id="quizBackAfterBtn" type="button" class="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-800 text-xs sm:text-sm font-bold">العودة</button>` : ''}
            </div>
          </div>`;
        document.getElementById('retakeQuizBtn').addEventListener('click', () => {
          av.sfxClick();
          qState.idx = 0; qState.score = 0; qState.answered = false; qState.answersLog = []; qState.finished = false;
          renderQuiz();
        });
        const bk = document.getElementById('quizBackAfterBtn');
        if (bk && callbacks.onBack) bk.addEventListener('click', callbacks.onBack);
        return;
      }

      const item = questions[qState.idx];
      const pctBar = Math.round((qState.idx / questions.length) * 100);

      let inputHtml = '';
      if (item.type === 'mcq' || item.type === 'app') {
        inputHtml = `
          <div class="grid grid-cols-1 gap-2.5">
            ${item.options.map((opt, oi) => `
              <button type="button" data-qopt="${oi}" ${qState.answered ? 'disabled' : ''}
                class="q-opt-btn text-right py-3 px-4 rounded-xl border-2 text-sm font-bold transition ${
                  qState.answered
                    ? (oi === item.answer ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400')
                    : 'bg-slate-50 hover:bg-emeraldbrand-50 border-slate-200 hover:border-emeraldbrand-500 text-navy-800'
                }">
                <span class="inline-block w-6 h-6 rounded-lg bg-white border border-slate-200 text-center text-xs font-black ml-2">${oi + 1}</span>
                ${opt}
              </button>
            `).join('')}
          </div>`;
      } else if (item.type === 'tf') {
        inputHtml = `
          <div class="grid grid-cols-2 gap-3">
            <button type="button" data-qtf="true" ${qState.answered ? 'disabled' : ''}
              class="q-tf-btn py-3.5 px-4 rounded-xl border-2 text-sm font-black transition ${
                qState.answered
                  ? (item.answer === true ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400')
                  : 'bg-slate-50 hover:bg-emeraldbrand-50 border-slate-200 hover:border-emeraldbrand-500 text-navy-800'
              }">✅ صح</button>
            <button type="button" data-qtf="false" ${qState.answered ? 'disabled' : ''}
              class="q-tf-btn py-3.5 px-4 rounded-xl border-2 text-sm font-black transition ${
                qState.answered
                  ? (item.answer === false ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400')
                  : 'bg-slate-50 hover:bg-rose-50 border-slate-200 hover:border-rose-400 text-navy-800'
              }">❌ خطأ</button>
          </div>`;
      } else if (item.type === 'fill') {
        const chips = item.choices ? shuffle(item.choices) : [];
        inputHtml = `
          <div class="space-y-3">
            ${chips.length ? `
              <div class="flex flex-wrap gap-2">
                <span class="text-xs font-bold text-slate-500 self-center">بنك الكلمات المساعدة:</span>
                ${chips.map(c => `<button type="button" data-fill-chip="${c}" ${qState.answered ? 'disabled' : ''} class="q-fill-chip px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold">${c}</button>`).join('')}
              </div>` : ''}
            <div class="flex gap-2">
              <input id="qFillInput" type="text" ${qState.answered ? 'disabled' : ''} placeholder="اكتب الإجابة أو اختر من الكلمات المساعدة..."
                class="flex-1 rounded-xl border-2 border-slate-300 px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-emeraldbrand-500" />
              <button id="qFillSubmit" type="button" ${qState.answered ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs sm:text-sm font-black">تحقق</button>
            </div>
          </div>`;
      }

      container.innerHTML = `
        <div class="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 fade-in">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-navy-800 text-white text-xs font-extrabold">سؤال ${qState.idx + 1} / ${questions.length}</span>
              <span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold">${typeBadges[item.type] || 'سؤال'}</span>
            </div>
            <span class="text-xs font-extrabold text-emeraldbrand-600">النقاط الحالية: ${qState.score}/${questions.length}</span>
          </div>
          <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full bg-emeraldbrand-500 transition-all" style="width:${pctBar}%"></div>
          </div>
          <h4 class="text-base sm:text-lg font-black text-navy-800 leading-relaxed">${item.q}</h4>
          ${inputHtml}
          ${qState.answered ? `
            <div class="p-4 rounded-2xl border-2 ${qState.isCorrect ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'} space-y-2 fade-in">
              <div class="font-black text-sm">${qState.isCorrect ? '🎉 إجابة صحيحة!' : '💡 إجابة غير دقيقة — تعلّم السبب:'}</div>
              <p class="text-xs sm:text-sm font-semibold leading-relaxed">${item.exp}</p>
              <div class="pt-1 flex justify-end">
                <button id="qNextBtn" type="button" class="px-5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-black">
                  ${qState.idx + 1 < questions.length ? 'السؤال التالي ←' : 'عرض النتيجة النهائية 🏆'}
                </button>
              </div>
            </div>
          ` : ''}
        </div>`;

      const submitAnswer = (ok) => {
        if (qState.answered) return;
        qState.answered = true;
        qState.isCorrect = ok;
        if (ok) { qState.score++; av.sfxClue(); }
        else av.sfxWrong();
        qState.answersLog.push({ q: item.q, ok, exp: item.exp });
        renderQuiz();
      };

      container.querySelectorAll('.q-opt-btn').forEach((b) => {
        b.addEventListener('click', () => submitAnswer(parseInt(b.dataset.qopt, 10) === item.answer));
      });
      container.querySelectorAll('.q-tf-btn').forEach((b) => {
        b.addEventListener('click', () => submitAnswer((b.dataset.qtf === 'true') === item.answer));
      });
      container.querySelectorAll('.q-fill-chip').forEach((b) => {
        b.addEventListener('click', () => {
          const inp = document.getElementById('qFillInput');
          if (inp) inp.value = b.dataset.fillChip;
        });
      });
      const fSub = document.getElementById('qFillSubmit');
      if (fSub) {
        fSub.addEventListener('click', () => {
          const val = document.getElementById('qFillInput').value;
          if (!val.trim()) return;
          submitAnswer(normAr(val) === normAr(item.answer));
        });
      }
      const nextBtn = document.getElementById('qNextBtn');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          av.sfxClick();
          if (qState.idx + 1 < questions.length) {
            qState.idx++;
            qState.answered = false;
          } else {
            qState.finished = true;
          }
          renderQuiz();
        });
      }
    }

    renderQuiz();
  }

  // Render Assessments & Strengths/Weaknesses Dashboard
  function renderAssessmentsDashboard(db, progress) {
    const results = Object.entries(progress.quizResults || {}).map(([key, val]) => Object.assign({ key }, val));
    const completedCount = results.length;
    const passedCount = results.filter((r) => r.passed).length;
    const avgPct = completedCount > 0 ? Math.round(results.reduce((a, r) => a + Math.round((r.bestScore / Math.max(1, r.total)) * 100), 0) / completedCount) : 0;

    // Domain strengths vs review areas
    const domainNames = { physics: 'الفيزياء ⚡', chemistry: 'الكيمياء ⚗️', biology: 'الأحياء والوراثة 🧬', space: 'الفلك والكون 🔭', geology: 'الجيولوجيا 🌍' };
    const domainStats = {};
    results.forEach((r) => {
      const d = r.domain || 'physics';
      if (!domainStats[d]) domainStats[d] = { sumPct: 0, count: 0 };
      domainStats[d].sumPct += Math.round((r.bestScore / Math.max(1, r.total)) * 100);
      domainStats[d].count++;
    });

    const strengths = [];
    const needsReview = [];
    Object.entries(domainStats).forEach(([d, st]) => {
      const avg = Math.round(st.sumPct / st.count);
      if (avg >= 75) strengths.push({ name: domainNames[d] || d, avg });
      else needsReview.push({ name: domainNames[d] || d, avg });
    });

    const lowQuizzes = results.filter((r) => !r.passed);

    return `
      <section class="fade-in space-y-5">
        <div class="hero-arena text-white rounded-3xl p-6 sm:p-7 shadow-xl border-2 border-[#10B981]/35 space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-200 hover:text-white mb-1.5">→ العودة للرئيسية</button>
              <h2 class="text-2xl sm:text-3xl font-black flex items-center gap-2"><span>📊</span> سجل الاختبارات والشارات العشر</h2>
              <p class="text-xs sm:text-sm text-emerald-100/90 font-semibold mt-1">تابع نقاط قوتك العلمية، اختباراتك المكتملة، وتقدّمك الحقيقي نحو كل شارة إنجاز!</p>
            </div>
            <span class="px-4 py-2 rounded-2xl bg-[#F59E0B] text-navy-900 text-xs sm:text-sm font-black shadow-md">🎖️ شارات الإتقان: ${(progress.masteryBadges || []).length} / ${db.scientists.length}</span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
              <div class="text-2xl font-black text-white font-latin">${completedCount}</div>
              <div class="text-[11px] font-bold text-slate-200 mt-0.5">اختبارات مكتملة</div>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
              <div class="text-2xl font-black text-emerald-300 font-latin">${passedCount}</div>
              <div class="text-[11px] font-bold text-slate-200 mt-0.5">اختبارات ناجحة (75%+)</div>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
              <div class="text-2xl font-black text-[#FBBF24] font-latin">${avgPct}%</div>
              <div class="text-[11px] font-bold text-slate-200 mt-0.5">متوسط أعلى الدرجات</div>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
              <div class="text-2xl font-black text-sky-300 font-latin">${(progress.completedLabs || []).length}</div>
              <div class="text-[11px] font-bold text-slate-200 mt-0.5">تجارب معملية مكتملة</div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-emerald-50/85 rounded-3xl border-2 border-emerald-200 p-5 space-y-2.5 shadow-sm">
            <h3 class="text-base font-black text-emerald-900">💪 نقاط القوة لديك</h3>
            ${strengths.length
              ? `<div class="flex flex-wrap gap-2">${strengths.map(s => `<span class="px-3 py-1.5 rounded-xl bg-white border-2 border-emerald-300 text-xs font-extrabold text-emerald-800">${s.name} (${s.avg}%)</span>`).join('')}</div>`
              : `<p class="text-xs text-emerald-800 font-semibold leading-relaxed">أكمل اختبارين على الأقل بدرجة 75% أو أكثر لتظهر نقاط قوتك العلمية هنا.</p>`}
          </div>
          <div class="bg-amber-50/85 rounded-3xl border-2 border-amber-200 p-5 space-y-2.5 shadow-sm">
            <h3 class="text-base font-black text-amber-900">🎯 موضوعات تحتاج إلى مراجعة</h3>
            ${(needsReview.length || lowQuizzes.length)
              ? `<div class="space-y-1.5">${needsReview.map(s => `<div class="text-xs font-bold text-amber-900">• مجال ${s.name} — المتوسط ${s.avg}%</div>`).join('')}${lowQuizzes.map(q => `<div class="text-xs font-bold text-rose-700">• ${q.title} (${q.bestScore}/${q.total})</div>`).join('')}</div>`
              : `<p class="text-xs text-amber-900 font-semibold leading-relaxed">رائع! لا توجد موضوعات متعثرة مسجّلة حتى الآن. واصل حل اختبارات العلماء والوحدات.</p>`}
          </div>
        </div>

        <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-3 shadow-sm">
          <h3 class="text-base font-black text-navy-800">📝 سجل الاختبارات المكتملة وأعلى الدرجات</h3>
          ${results.length === 0
            ? `<div class="p-6 text-center text-xs sm:text-sm font-bold text-slate-500 bg-[#F6FAFD] border-2 border-dashed border-slate-200 rounded-2xl">لم تُكمل أي اختبار بعد. ادخل إلى أي عالم واختر «📝 اختبر فهمك» أو ابدأ اختبار وحدة!</div>`
            : `<div class="overflow-x-auto">
                <table class="w-full text-right text-xs">
                  <thead>
                    <tr class="border-b-2 border-slate-200 text-slate-500">
                      <th class="py-2.5 px-2">الاختبار</th>
                      <th class="py-2.5 px-2">المستوى</th>
                      <th class="py-2.5 px-2">أعلى درجة</th>
                      <th class="py-2.5 px-2">المحاولات</th>
                      <th class="py-2.5 px-2">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${results.map(r => {
                      const p = Math.round((r.bestScore / Math.max(1, r.total)) * 100);
                      const lvl = r.level === 'grade' ? 'مراجعة صف' : (r.level === 'unit' ? 'اختبار وحدة' : 'اختبار عالم');
                      return `
                        <tr class="border-b border-slate-100">
                          <td class="py-2.5 px-2 font-extrabold text-navy-800">${r.title}</td>
                          <td class="py-2.5 px-2">${lvl}</td>
                          <td class="py-2.5 px-2 font-latin font-black text-[#0D9488]">${r.bestScore}/${r.total} (${p}%)</td>
                          <td class="py-2.5 px-2 font-latin">${r.attempts}</td>
                          <td class="py-2.5 px-2">${r.passed ? '<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">متقن ✅</span>' : '<span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">يحتاج مراجعة</span>'}</td>
                        </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>`}
        </div>

        ${window.PDLabs && typeof window.PDLabs.computeLabBadges === 'function' ? (() => {
          const labBadges = window.PDLabs.computeLabBadges(db, progress);
          const earnedLabBadges = labBadges.filter(b => b.unlocked).length;
          const skill = window.PDLabs.getLabSkillInfo(progress);
          const labRecords = progress.labRecords || {};
          const doneIds = Array.from(new Set([...(progress.completedLabs || []), ...Object.keys(labRecords)]));
          const doneItems = doneIds.map(id => {
            const sc = (db.scientists || []).find(s => s.id === id);
            const rec = labRecords[id] || null;
            const exp = sc ? ((db.experiments || {})[sc.labId || sc.id] || {}) : {};
            return sc ? { sc, rec, exp } : null;
          }).filter(Boolean);

          return `
            <div class="bg-white rounded-3xl border-2 border-emerald-200 p-5 sm:p-6 space-y-5 shadow-sm">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 class="text-lg font-black text-navy-800 flex items-center gap-2"><span>🧪</span> مهارات وشارات المعامل الافتراضية (${earnedLabBadges}/${labBadges.length})</h3>
                  <p class="text-xs font-bold text-slate-500 mt-0.5">${skill.next}</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-3.5 py-1.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-xs font-black text-emerald-900">
                    مستوى المهارة المعملية (${skill.level}/5): ${skill.title}
                  </span>
                  ${skill.avgAcc > 0 ? `<span class="px-3 py-1.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-black text-amber-900 font-latin">متوسط الدقة: ${skill.avgAcc}%</span>` : ''}
                </div>
              </div>

              <!-- 7 Virtual Lab Badges -->
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                ${labBadges.map(b => `
                  <div class="game-card rounded-2xl border-2 p-3.5 text-center space-y-1.5 ${b.unlocked ? 'bg-emerald-50/80 border-[#10B981] shadow-sm pop-in' : 'bg-[#F6FAFD] border-slate-200 opacity-85'}">
                    <div class="text-3xl ${b.unlocked ? '' : 'grayscale opacity-55'}">${b.icon}</div>
                    <div class="text-xs font-black text-navy-800">${b.title}</div>
                    <div class="text-[10px] text-slate-600 font-semibold leading-snug">${b.desc}</div>
                    <div class="h-2 rounded-full bg-slate-200 overflow-hidden mt-1">
                      <div class="h-full ${b.unlocked ? 'xp-bar-fill' : 'bg-[#0D9488]'}" style="width:${b.pct}%"></div>
                    </div>
                    <div class="text-[10px] font-black font-latin ${b.unlocked ? 'text-emerald-700' : 'text-slate-500'}">${Math.min(b.current, b.target)}/${b.target} ${b.unlocked ? '✓ مُحققة' : ''}</div>
                  </div>`).join('')}
              </div>

              <!-- Completed Virtual Labs Log -->
              <div class="space-y-2.5 pt-2">
                <h4 class="text-sm sm:text-base font-black text-navy-800">🔬 سجل التجارب المعملية المكتملة (${doneItems.length} / ${db.scientists.length})</h4>
                ${doneItems.length === 0
                  ? `<div class="p-5 text-center text-xs sm:text-sm font-bold text-slate-500 bg-[#F6FAFD] border-2 border-dashed border-slate-200 rounded-2xl">لم تنفّذ أي معمل افتراضي بعد — افتح أي عالم واضغط «🧪 ادخل المعمل الافتراضي» لتجري التجربة بنفسك!</div>`
                  : `<div class="overflow-x-auto">
                      <table class="w-full text-right text-xs">
                        <thead>
                          <tr class="border-b-2 border-slate-200 text-slate-500">
                            <th class="py-2 px-2">العالم والتجربة</th>
                            <th class="py-2 px-2">دقة التنفيذ والفهم</th>
                            <th class="py-2 px-2">المحاولات والأخطاء</th>
                            <th class="py-2 px-2">التقييم العلمي</th>
                            <th class="py-2 px-2">إعادة الدخول</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${doneItems.map(({ sc, rec, exp }) => `
                            <tr class="border-b border-slate-100">
                              <td class="py-2.5 px-2">
                                <div class="font-black text-navy-800">${sc.nameAr}</div>
                                <div class="text-[11px] text-slate-500 font-semibold">${exp.title || sc.famousExperiment || ''}</div>
                              </td>
                              <td class="py-2.5 px-2 font-latin font-black text-[#0D9488]">${rec ? `${rec.accuracyPct || 85}% (خطوات ${rec.stepsAccuracy || 90}%)` : 'مكتمل ✓'}</td>
                              <td class="py-2.5 px-2 font-latin font-bold text-slate-700">${rec ? `${rec.attempts || 1} محاولة • ${rec.mistakes || 0} خطأ` : '1 محاولة'}</td>
                              <td class="py-2.5 px-2">
                                <span class="px-2.5 py-0.5 rounded-full ${rec && rec.flawless ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-sky-900'} font-black">
                                  ${rec ? (rec.flawless ? '🎯 بدون أخطاء • ' + (rec.masteryLevel || '') : (rec.masteryLevel || 'متقن')) : 'مكتمل ✅'}
                                </span>
                              </td>
                              <td class="py-2.5 px-2">
                                <button type="button" data-open-vlab="${sc.id}" class="open-vlab-btn px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px]">🧪 ادخل المعمل</button>
                              </td>
                            </tr>`).join('')}
                        </tbody>
                      </table>
                    </div>`}
              </div>
            </div>`;
        })() : ''}

        ${window.PDJourney ? (() => {
          const badges = window.PDJourney.computeBadges(db, progress);
          const earnedCount = badges.filter(b => b.unlocked).length;
          return `
            <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <h3 class="text-lg font-black text-navy-800">🏅 شارات الإنجاز القابلة للتحقق (${earnedCount}/${badges.length})</h3>
                <span class="text-xs font-bold text-[#0D9488] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">محسوبة تلقائيًا من إحصائيات تقدمك الفعلية</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                ${badges.map(b => `
                  <div class="game-card rounded-2xl border-2 p-3.5 text-center space-y-1.5 ${b.unlocked ? 'bg-amber-50/90 border-[#F59E0B] shadow-sm pop-in' : 'bg-[#F6FAFD] border-slate-200 opacity-85'}">
                    <div class="text-3xl ${b.unlocked ? '' : 'grayscale opacity-55'}">${b.icon}</div>
                    <div class="text-xs font-black text-navy-800">${b.title}</div>
                    <div class="text-[10px] text-slate-600 font-semibold leading-snug">${b.desc}</div>
                    <div class="h-2 rounded-full bg-slate-200 overflow-hidden mt-1">
                      <div class="h-full ${b.unlocked ? 'xp-bar-fill' : 'bg-navy-600'}" style="width:${b.pct}%"></div>
                    </div>
                    <div class="text-[10px] font-black font-latin ${b.unlocked ? 'text-emerald-700' : 'text-slate-500'}">${Math.min(b.current, b.target)}/${b.target} ${b.unlocked ? '✓ مُحققة' : ''}</div>
                  </div>`).join('')}
              </div>
            </div>`;
        })() : ''}
      </section>`;
  }

  window.PDQuizzes = {
    getQuestionsForScientist,
    getQuestionsForUnit,
    getQuestionsForGrade,
    mountQuiz,
    renderAssessmentsDashboard
  };
})();

