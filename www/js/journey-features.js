// =========================================================
// PLAY & DISCOVER v4.0 — Journey, Discovery Map, Assistant Adapter,
// Certificates, 10 Verifiable Badges, About & 15-Stop Demo Mode
// =========================================================
(function () {
  const DOMAIN_META = {
    physics:   { label: 'الفيزياء',       icon: '⚡', color: '#0284C7', bg: 'bg-sky-50',     border: 'border-sky-200',     text: 'text-sky-800',     bar: 'bg-sky-500' },
    chemistry: { label: 'الكيمياء',       icon: '⚗️', color: '#7C3AED', bg: 'bg-purple-50',  border: 'border-purple-200',  text: 'text-purple-800',  bar: 'bg-purple-500' },
    biology:   { label: 'الأحياء',        icon: '🧬', color: '#0D9488', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800', bar: 'bg-emerald-500' },
    space:     { label: 'الفضاء والفلك',  icon: '🔭', color: '#D97706', bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-900',   bar: 'bg-amber-500' },
    geology:   { label: 'علوم الأرض',     icon: '🌋', color: '#B45309', bg: 'bg-orange-50',  border: 'border-orange-200',  text: 'text-orange-900',  bar: 'bg-orange-500' }
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function domainInfo(domain) {
    return DOMAIN_META[domain] || DOMAIN_META.physics;
  }

  // Safely stringify sci.dailyLifeApps whether it is an object or a string
  function formatDailyLifeText(sci) {
    if (!sci) return '';
    if (typeof sci.dailyLifeApps === 'string' && sci.dailyLifeApps.trim()) {
      return sci.dailyLifeApps.trim();
    }
    if (sci.dailyLifeApps && typeof sci.dailyLifeApps === 'object') {
      const parts = [
        sci.realLife,
        sci.dailyLifeApps.daily,
        sci.dailyLifeApps.tech ? `في التكنولوجيا: ${sci.dailyLifeApps.tech}` : '',
        sci.dailyLifeApps.medicine ? `في الطب: ${sci.dailyLifeApps.medicine}` : ''
      ].filter(Boolean);
      const unique = Array.from(new Set(parts));
      if (unique.length) return unique.slice(0, 2).join(' — ');
    }
    return sci.realLife || 'يُعد اكتشافه أساسًا لعدة تطبيقات علمية حديثة نستخدمها يوميًا.';
  }

  function formatProblemSolved(sci) {
    if (!sci) return '';
    if (sci.problemSolved) return sci.problemSolved;
    const base = sci.famousExperiment || sci.title || '';
    const effect = sci.realLife || '';
    if (base && effect) {
      return `سعى ${sci.nameAr} للإجابة عن تساؤلات علمية معقدة في ${sci.field} عبر ${base}، مما مهّد الطريق لتطبيقات عملية مثل: ${effect}`;
    }
    return `قدّم تفسيرًا علميًا دقيقًا في مجال ${sci.field} ساعد البشرية على فهم الظواهر الطبيعية وتطويعها.`;
  }

  // ---------------------------------------------------------
  // 1. 10 VERIFIABLE ACHIEVEMENT BADGES (Unified across Home, Map, Assessments)
  // ---------------------------------------------------------
  function computeBadges(db, progress) {
    const scis = db.scientists || [];
    const unlockedIds = new Set(progress.unlockedIds || []);
    const labsDone = new Set(progress.completedLabs || []);
    const pts = progress.points || 0;
    const unlockedScis = scis.filter(s => unlockedIds.has(s.id));
    const countDomain = (d) => unlockedScis.filter(s => s.domain === d).length;
    const unitsExplored = new Set(unlockedScis.map(s => s.unitId).filter(Boolean)).size;
    const quizEntries = Object.values(progress.quizResults || {});
    const passedQuizzes = quizEntries.filter(r => r && r.passed).length;

    const defs = [
      { id: 'starter',   icon: '🌱', title: 'مكتشف مبتدئ',        desc: 'اكتشف أول عالم في المنصة',               current: unlockedScis.length, target: 1,   color: 'emerald' },
      { id: 'physics',   icon: '⚡', title: 'مستكشف الفيزياء',    desc: 'اكتشف 3 علماء في الفيزياء',              current: countDomain('physics'), target: 3, color: 'sky' },
      { id: 'chemistry', icon: '⚗️', title: 'مستكشف الكيمياء',    desc: 'اكتشف عالمين في الكيمياء',               current: countDomain('chemistry'), target: 2, color: 'purple' },
      { id: 'biology',   icon: '🧬', title: 'مستكشف الأحياء',     desc: 'اكتشف عالمين في الأحياء والوراثة',       current: countDomain('biology'), target: 2, color: 'teal' },
      { id: 'space_geo', icon: '🔭', title: 'رائد الفضاء والأرض', desc: 'اكتشف عالمين في الفلك أو علوم الأرض',    current: countDomain('space') + countDomain('geology'), target: 2, color: 'amber' },
      { id: 'lab_hero',  icon: '🔬', title: 'رائد المختبر الذكي', desc: 'نفّذ 3 معامل تفاعلية بنجاح',            current: labsDone.size, target: 3, color: 'cyan' },
      { id: 'units',     icon: '🧭', title: 'مكتشف الوحدات',      desc: 'اكتشف علماء من 4 وحدات دراسية مختلفة',   current: unitsExplored, target: 4, color: 'indigo' },
      { id: 'points',    icon: '🏆', title: 'بطل التحديات',       desc: 'اجمع 100 نقطة من التحديات والألعاب',     current: pts, target: 100, color: 'gold' },
      { id: 'curious',   icon: '⭐', title: 'صاحب الفضول العلمي', desc: 'اكتشف 10 علماء أو أكثر',                 current: unlockedScis.length, target: 10, color: 'rose' },
      { id: 'scholar',   icon: '🎓', title: 'نجم الاختبارات',     desc: 'أكمل اختبارين بنجاح (75%+)',             current: passedQuizzes, target: 2, color: 'navy' }
    ];

    return defs.map(d => ({
      ...d,
      unlocked: d.current >= d.target,
      pct: Math.min(100, Math.round((d.current / Math.max(1, d.target)) * 100))
    }));
  }

  // ---------------------------------------------------------
  // 2. DISTINCT FIRST-PERSON INTERVIEW DIALOGUE GENERATOR
  // ---------------------------------------------------------
  function buildInterviewScript(sci) {
    const openers = {
      physics:   `أهلًا بك في مختبر الفيزياء! أنا ${sci.nameAr}، ودعني أشاركك كيف حوّلتُ ملاحظةً دقيقة إلى قانون علمي غيّر رؤيتنا للكون.`,
      chemistry: `مرحبًا يا صديقي المستكشف! أنا ${sci.nameAr}، تعالَ نقترب من العناصر والمواد لنكتشف كيف تعمل الطبيعة في أدق صورها.`,
      biology:   `أهلًا بك في عالم الكائنات الحية! أنا ${sci.nameAr}، لطالما أدهشني ما تخفيه الخلايا والحياة من أسرار لا نراها إلا بالصبر والملاحظة.`,
      space:     `انظر معي إلى السماء الواسعة! أنا ${sci.nameAr}، ومهمتي كانت أن أفهم كيف تتحرك الكواكب وتتشكل النجوم والمجرات.`,
      geology:   `مرحبًا بك على كوكبنا المتغيّر! أنا ${sci.nameAr}، والأرض نفسها كتاب مفتوح لمن يتأمل صخورها وطبقاتها وقاراتها.`
    };
    const intro = openers[sci.domain] || `أهلًا بك! أنا ${sci.nameAr}، يسعدني أن ترافقني في رحلة اكتشافي.`;
    const dailyText = formatDailyLifeText(sci);
    const achText = Array.isArray(sci.achievements) && sci.achievements.length
      ? `${sci.famousExperiment ? sci.famousExperiment + ' — ' : ''}ومن أبرز ما قدّمتُه: ${sci.achievements.slice(0, 2).join('، و')}.`
      : (sci.famousExperiment || sci.title || '');

    return [
      { label: 'الترحيب وبداية اللقاء', text: intro },
      { label: 'من أنا؟', text: sci.whoAmI || `أنا ${sci.nameAr} — ${sci.title}.` },
      { label: 'كيف بدأت رحلتي؟', text: sci.howStarted || 'بدأت رحلتي بسؤال علمي فضولي وملاحظة دقيقة لما يحدث حولي.' },
      { label: 'اكتشافي الأبرز', text: achText },
      { label: 'علاقتي بمنهجك الدراسي', text: sci.curriculum || `يرتبط عملي بدروس ${sci.field} في منهج العلوم المصري.` },
      { label: 'أثره في حياتك اليوم', text: dailyText },
      { label: 'رسالتي لك قبل المغادرة', text: sci.funFact ? `سرّ صغير أشاركه معك: ${sci.funFact}` : 'الفضول هو بداية كل اكتشاف عظيم — لا تتوقف عن طرح الأسئلة!' }
    ];
  }

  // ---------------------------------------------------------
  // 3. LOCAL GROUNDED EXPLORATION ASSISTANT + PLUGGABLE ADAPTER
  //    Ready for future external AI provider without changing UI
  // ---------------------------------------------------------
  function localGroundedProvider(sci, rawQuestion, db) {
    const q = String(rawQuestion || '').trim().toLowerCase();
    const disclaimer = 'أنا «مساعد الاستكشاف» التعليمي — أُجيب فقط من البيانات المحلية الموثّقة لهذا العالم داخل التطبيق (لستُ العالم الحقيقي ولا أختلق معلومات).';
    if (!q) {
      return {
        title: 'كيف يمكنني مساعدتك؟',
        answer: `اسألني عن ${sci.nameAr}، مثل: من هو؟ كيف بدأت رحلته؟ ما اكتشافه؟ ما المشكلة التي حلّها؟ كيف يرتبط بالمنهج؟ أو ما تطبيقه في حياتنا اليوم؟`,
        source: sci.sourceName || 'قاعدة بيانات المنصة الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }

    const match = (words) => words.some(w => q.includes(w));
    const unitInfo = (() => {
      for (const st of (db.stages || [])) {
        for (const gr of (st.grades || [])) {
          for (const un of (gr.units || [])) {
            if (un.id === sci.unitId) return `${gr.name} — ${un.title}`;
          }
        }
      }
      return '';
    })();

    if (match(['مشكلة', 'حل', 'لماذا', 'السبب', 'فائدة اكتشاف', 'تحدي'])) {
      return {
        title: `المشكلة العلمية التي حلّها ${sci.nameAr}`,
        answer: formatProblemSolved(sci),
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['من هو', 'مين', 'عرفني', 'نبذة', 'حياته', 'سيرة', 'ولد', 'متى', 'أين', 'جنسية', 'who', 'موطن'])) {
      return {
        title: `من هو ${sci.nameAr}؟`,
        answer: `${sci.nameAr} (${sci.years || ''}) — ${sci.title}. الموطن: ${sci.origin || 'غير محدد'}. ${sci.whoAmI || ''}`,
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['بدأ', 'بداية', 'قصة', 'شغف', 'اهتمام', 'طفولة', 'كيف اصبح', 'كيف أصبح'])) {
      return {
        title: 'كيف بدأت رحلته العلمية؟',
        answer: sci.howStarted || sci.whoAmI || 'بدأت رحلته بالملاحظة العلمية الدقيقة وطرح الأسئلة.',
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['خط زمني', 'تواريخ', 'محطات', 'مراحل', 'زمن'])) {
      const tl = Array.isArray(sci.timeline) && sci.timeline.length
        ? sci.timeline.map(t => `${t.year}: ${t.event}`).join(' • ')
        : `عاش في الفترة (${sci.years || ''}) واشتهر بـ ${sci.title}.`;
      return {
        title: `أهم المحطات الزمنية لـ ${sci.nameAr}`,
        answer: tl,
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['اكتشف', 'اكتشاف', 'تجربة', 'اختراع', 'عمل ايه', 'انجاز', 'إنجاز', 'قانون', 'نظرية', 'معمل', 'مختبر'])) {
      const ach = Array.isArray(sci.achievements) && sci.achievements.length
        ? ` أبرز إنجازاته: ${sci.achievements.slice(0, 3).join('، ')}.`
        : '';
      return {
        title: `أبرز اكتشاف وتجربة لـ ${sci.nameAr}`,
        answer: `${sci.famousExperiment || sci.title}.${ach}`,
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['منهج', 'درس', 'صف', 'وحدة', 'امتحان', 'مقرر', 'مرتبط', 'علاقة'])) {
      return {
        title: 'ارتباطه بالمنهج المصري 2026/2027',
        answer: `${sci.curriculum || ''} ${unitInfo ? `(الموقع في المنهج: ${unitInfo}${sci.lessonName ? ' — ' + sci.lessonName : ''})` : ''}`.trim(),
        source: 'توزيع المنهج المصري للعلوم 2026/2027 داخل التطبيق',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['حياة', 'اليوم', 'نستخدم', 'تطبيق', 'فايدة', 'فائدة', 'مهم', 'اثر', 'أثر', 'عملي', 'تكنولوجيا', 'طب', 'صناعة'])) {
      const apps = sci.dailyLifeApps && typeof sci.dailyLifeApps === 'object' ? sci.dailyLifeApps : null;
      let ans = formatDailyLifeText(sci);
      if (apps) {
        if (q.includes('تكنولوجيا') && apps.tech) ans = `في التكنولوجيا: ${apps.tech}`;
        else if (q.includes('طب') && apps.medicine) ans = `في الطب والصحة: ${apps.medicine}`;
        else if (q.includes('صناعة') && apps.industry) ans = `في الصناعة والهندسة: ${apps.industry}`;
      }
      return {
        title: 'أثر اكتشافه في حياتنا اليوم',
        answer: ans,
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['معلومة', 'طريف', 'غريب', 'سر', 'مدهش', 'هل تعلم', 'تكريم', 'جائزة'])) {
      return {
        title: 'معلومة مدهشة وموثّقة',
        answer: sci.funFact || sci.honor || 'تُكرّم الأوساط العلمية إنجازاته حتى اليوم.',
        source: sci.sourceName || 'بيانات المنهج الموثّقة',
        note: disclaimer,
        inScope: true
      };
    }
    if (match(['مصدر', 'مرجع', 'موثوق', 'رابط'])) {
      const refs = Array.isArray(sci.references) && sci.references.length
        ? sci.references.map(r => r.title || r.name || r).join(' • ')
        : (sci.sourceName || 'مصادر علمية موثّقة');
      return {
        title: 'المصادر والمراجع الموثّقة',
        answer: `تم توثيق بيانات ${sci.nameAr} بالاعتماد على: ${refs}.`,
        source: sci.sourceName || 'سجل المراجع داخل التطبيق',
        note: disclaimer,
        inScope: true
      };
    }

    // Honest out-of-scope refusal — never hallucinates
    return {
      title: 'خارج نطاق البيانات الموثّقة لهذا العالم',
      answer: `عذرًا، لا أستطيع الإجابة عن هذا السؤال لأنني أعتمد فقط على المعلومات العلمية الموثّقة الخاصة بـ «${sci.nameAr}» داخل التطبيق حفاظًا على الدقة العلمية. جرّب سؤالي عن: من هو؟ كيف بدأت رحلته؟ ما المشكلة التي حلّها؟ ما اكتشافه؟ كيف يرتبط بالمنهج؟ أو ما تطبيقه في حياتنا اليوم؟`,
      source: 'نطاق الدقة العلمية المحلي (بدون اختلاق)',
      note: disclaimer,
      inScope: false
    };
  }

  // Pluggable Assistant Service Adapter (Local by default; future External AI plug-in ready)
  const AssistantAdapter = {
    mode: 'local', // 'local' | 'external'
    providerName: 'Local Grounded Curriculum Engine',
    _externalProvider: null,
    registerExternalProvider(providerFn, providerName = 'External AI Provider') {
      if (typeof providerFn === 'function') {
        this._externalProvider = providerFn;
        this.mode = 'external';
        this.providerName = providerName;
      }
    },
    resetToLocal() {
      this._externalProvider = null;
      this.mode = 'local';
      this.providerName = 'Local Grounded Curriculum Engine';
    },
    async ask(sci, rawQuestion, db) {
      if (this.mode === 'external' && typeof this._externalProvider === 'function') {
        try {
          const extRes = await this._externalProvider({ scientist: sci, question: rawQuestion, db });
          if (extRes && extRes.answer) return extRes;
        } catch (e) {
          // Graceful fallback to local grounded provider
        }
      }
      return localGroundedProvider(sci, rawQuestion, db);
    }
  };
  window.PDAssistantAdapter = AssistantAdapter;

  function renderAssistantWidget(sci) {
    const chips = [
      'كيف بدأت رحلته؟',
      'ما أهم اكتشافه وتجربته؟',
      'ما المشكلة التي حلّها؟',
      'كيف يرتبط بالمنهج؟',
      'ما تطبيقه في حياتنا اليوم؟',
      'معلومة مدهشة عنه'
    ];
    return `
      <div class="bg-gradient-to-l from-slate-50 via-white to-emerald-50/40 rounded-3xl border border-emerald-200/80 p-5 shadow-sm space-y-4">
        <div class="flex items-start justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-2xl bg-navy-800 text-emerald-300 flex items-center justify-center text-xl shadow-sm shrink-0">🧭</div>
            <div>
              <h4 class="text-sm sm:text-base font-black text-navy-800">اسأل مساعد الاستكشاف عن ${esc(sci.nameAr)}</h4>
              <p class="text-[11px] font-bold text-slate-500">مساعد تعليمي محلي موثّق يجيب فقط من بيانات هذا العالم الموثّقة (لا يدّعي أنه العالم الحقيقي)</p>
            </div>
          </div>
          <span class="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">✓ موثّق محليًا • Adapter جاهز</span>
        </div>

        <div class="flex flex-wrap gap-2">
          ${chips.map(c => `
            <button type="button" data-ask-chip="${esc(c)}" class="ask-chip-btn px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-xs font-bold text-navy-800 transition">
              ${esc(c)}
            </button>`).join('')}
        </div>

        <div class="flex gap-2">
          <input id="assistantQuestionInput" type="text" placeholder="اكتب سؤالك عن ${esc(sci.nameAr)} أو اكتشافه..."
            class="flex-1 px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-[#0D9488] focus:ring-2 focus:ring-emerald-200 outline-none text-sm font-bold bg-white" />
          <button id="assistantAskBtn" type="button" class="btn-3d btn-3d-navy px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black shrink-0">اسأل 💬</button>
        </div>

        <div id="assistantAnswerBox" class="hidden rounded-2xl bg-white border border-emerald-200 p-4 space-y-1.5 shadow-sm"></div>
      </div>`;
  }

  function bindAssistantWidget(sci, db, sfxClick) {
    const inp = document.getElementById('assistantQuestionInput');
    const btn = document.getElementById('assistantAskBtn');
    const box = document.getElementById('assistantAnswerBox');
    if (!box) return;

    const showAnswer = async (q) => {
      if (sfxClick) sfxClick();
      const res = await AssistantAdapter.ask(sci, q, db);
      box.classList.remove('hidden');
      box.className = `rounded-2xl bg-white border-2 p-4 space-y-1.5 shadow-sm pop-in ${res.inScope === false ? 'border-amber-300 bg-amber-50/40' : 'border-emerald-300'}`;
      box.innerHTML = `
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-black ${res.inScope === false ? 'text-amber-800' : 'text-emerald-700'}">💬 ${esc(res.title)}</span>
          <span class="text-[10px] font-bold text-slate-400">المصدر: ${esc(res.source)}</span>
        </div>
        <p class="text-xs sm:text-sm text-navy-800 leading-relaxed font-semibold">${esc(res.answer)}</p>
        <p class="text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">${esc(res.note)}</p>
      `;
    };

    if (btn && inp) {
      btn.addEventListener('click', () => showAnswer(inp.value));
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') showAnswer(inp.value); });
    }
    document.querySelectorAll('.ask-chip-btn').forEach(ch => {
      ch.addEventListener('click', () => {
        const txt = ch.dataset.askChip || '';
        if (inp) inp.value = txt;
        showAnswer(txt);
      });
    });
  }

  // ---------------------------------------------------------
  // 4. SCENE 1: DISCOVERY GATE & SCENE 6: PRINTABLE CERTIFICATE
  // ---------------------------------------------------------
  function renderDiscoveryGateCard(sci, grade, unit, renderAvatarFn, unlocked) {
    const dm = domainInfo(sci.domain);
    const teaser = (sci.clues && sci.clues[0])
      ? sci.clues[0]
      : `ساعدنا هذا العالم في فهم ${sci.field}`;
    return `
      <div class="fade-in hero-arena text-white rounded-3xl p-5 sm:p-8 shadow-2xl border-2 border-[#10B981]/40">
        <div class="relative z-10 flex flex-col md:flex-row items-center gap-6">
          <div class="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 border-[#F59E0B] shadow-2xl shrink-0 bg-navy-900 float-slow">
            ${renderAvatarFn(sci, 'w-full h-full')}
          </div>
          <div class="flex-1 text-center md:text-right space-y-3.5">
            <div class="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span class="text-xs font-black px-3 py-1 rounded-full bg-[#F59E0B] text-navy-900 shadow-sm">🚪 أهلًا بك عند العالم!</span>
              <span class="text-xs font-bold px-3 py-1 rounded-full bg-white/15 text-slate-100">${dm.icon} ${dm.label}</span>
              ${grade ? `<span class="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/35 text-emerald-100">${esc(grade.name)}</span>` : ''}
            </div>
            <div>
              <h3 class="text-2xl sm:text-3xl font-black">${esc(sci.nameAr)}</h3>
              <p class="text-xs sm:text-sm font-bold text-emerald-300 mt-1">${esc(sci.title)} • ${esc(sci.years || '')}</p>
            </div>
            <div class="bg-white/10 backdrop-blur-sm border-2 border-amber-300/35 rounded-2xl p-4 text-right">
              <p class="text-xs font-black text-[#FBBF24] mb-1">💡 معلومة سريعة قبل أن تبدأ:</p>
              <p class="text-sm sm:text-base font-extrabold leading-relaxed">«${esc(teaser)}»</p>
            </div>
            <div class="pt-1 space-y-2.5">
              <button type="button" data-open-vlab="${esc(sci.id)}" class="open-vlab-btn btn-3d btn-3d-emerald glow-pulse w-full px-5 py-3.5 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg">
                <span>🧪</span>
                <span>ادخل المعمل الافتراضي – Enter Virtual Lab</span>
              </button>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button type="button" data-journey-scene="challenge" class="journey-next-btn btn-3d btn-3d-gold px-5 py-3 rounded-2xl font-black text-xs sm:text-sm">
                  🧩 العب اللغز واكسب نقاط
                </button>
                <button type="button" data-journey-scene="discovery" class="journey-next-btn btn-3d btn-3d-white px-5 py-3 rounded-2xl font-black text-xs sm:text-sm">
                  🎁 افتح أسرار وقصة العالم
                </button>
                <button type="button" data-journey-scene="meet" class="journey-next-btn btn-3d btn-3d-white px-5 py-2.5 rounded-2xl font-black text-xs sm:text-sm">
                  🎙️ اسمع العالم يتكلم بالصوت
                </button>
                <button type="button" data-journey-scene="lab" class="journey-next-btn btn-3d btn-3d-sky px-5 py-2.5 rounded-2xl font-black text-xs sm:text-sm">
                  🔬 بطاقة وفيديو التجربة
                </button>
              </div>
            </div>
            ${unit ? `<p class="text-[11px] text-slate-300/90">📚 الدرس: ${esc(unit.title)} • ${unlocked ? '⭐ اكتشفته من قبل' : '🚀 مغامرة جديدة'}</p>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderCertificateCard(sci, progress, dm, studentGradeLabel = '') {
    const studentName = progress.studentName || 'مستكشف العلوم';
    const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const labDone = (progress.completedLabs || []).includes(sci.id);
    const mastered = (progress.masteryBadges || []).includes(sci.id);
    return `
      <div id="printableCertificate" class="pop-in bg-white rounded-3xl border-4 border-[#F59E0B] shadow-2xl p-6 sm:p-10 text-center relative overflow-hidden">
        <div class="absolute inset-2.5 border-2 border-dashed border-[#0D9488]/45 rounded-2xl pointer-events-none"></div>
        <div class="relative z-10 space-y-4 max-w-2xl mx-auto">
          <div class="flex items-center justify-center gap-2 text-xs font-black text-[#0D9488]">
            <span>العب واكتشف | PLAY &amp; DISCOVER</span>
            <span>•</span>
            <span>فريق «فكرة × علم»</span>
          </div>
          <div class="text-5xl float-slow">🏅</div>
          <div class="inline-block px-4 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">شهادة الاكتشاف العلمي — المشهد 6 من 6</div>
          <h3 class="text-2xl sm:text-3xl font-black text-navy-800">نُشهد بأن البطل المستكشف: ${esc(studentName)}</h3>
          ${studentGradeLabel ? `<div class="inline-block px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-800">🎓 ${esc(studentGradeLabel)}</div>` : ''}
          <p class="text-sm sm:text-base text-slate-700 leading-relaxed font-semibold">
            قد أتمّ بنجاح رحلة الاستكشاف التفاعلية والتعرّف على العالِم
            <span class="font-black text-navy-800">«${esc(sci.nameAr)}»</span>
            (${esc(sci.title)})
            وأُضيف رسميًا إلى سجل اكتشافاته العلمية في مجال
            <span class="font-black text-[#0D9488]">${dm.icon} ${dm.label}</span>.
          </p>
          <div class="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
            <div class="bg-[#F6FAFD] border-2 border-emerald-200 rounded-2xl p-3">
              <div class="text-lg font-black text-emerald-600">✓</div>
              <div class="text-[11px] font-bold text-slate-600">رحلة العالم</div>
            </div>
            <div class="bg-[#F6FAFD] border-2 ${labDone ? 'border-emerald-200' : 'border-slate-200'} rounded-2xl p-3">
              <div class="text-lg font-black ${labDone ? 'text-emerald-600' : 'text-amber-500'}">${labDone ? '✓' : '🔬'}</div>
              <div class="text-[11px] font-bold text-slate-600">${labDone ? 'أنجزت المختبر' : 'المختبر جاهز'}</div>
            </div>
            <div class="bg-[#F6FAFD] border-2 ${mastered ? 'border-emerald-200' : 'border-slate-200'} rounded-2xl p-3">
              <div class="text-lg font-black ${mastered ? 'text-emerald-600' : 'text-sky-500'}">${mastered ? '✓' : '📝'}</div>
              <div class="text-[11px] font-bold text-slate-600">${mastered ? 'أتقنت الاختبار' : 'الاختبار جاهز'}</div>
            </div>
          </div>
          <div class="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500">
            <span>📅 تاريخ الإنجاز: ${esc(today)}</span>
            <span>🔬 المجال: ${esc(sci.field)}</span>
          </div>
          <div class="flex flex-wrap justify-center gap-2.5 pt-2 no-print">
            <button id="certCelebrateBtn" type="button" class="btn-3d btn-3d-gold px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🎉 احتفل بإنجازي</button>
            <button id="certOpenMapBtn" type="button" class="btn-3d btn-3d-emerald px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🗺️ اعرض خريطة اكتشافاتي</button>
            <button id="certPrintBtn" type="button" class="btn-3d btn-3d-navy px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🖨️ طباعة الشهادة</button>
          </div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------
  // 5. MY DISCOVERY MAP («خريطة اكتشافاتي» — 5 Open Tracks + 10 Badges)
  // ---------------------------------------------------------
  function renderDiscoveryMapView(db, progress, renderAvatarFn, activeTrack = 'all') {
    const scis = db.scientists || [];
    const unlockedSet = new Set(progress.unlockedIds || []);
    const labsSet = new Set(progress.completedLabs || []);
    const badges = computeBadges(db, progress);
    const unlockedBadgesCount = badges.filter(b => b.unlocked).length;
    const unitsExplored = new Set(scis.filter(s => unlockedSet.has(s.id)).map(s => s.unitId).filter(Boolean)).size;
    const totalUnits = (db.units || []).length || 30;
    const overallPct = scis.length ? Math.round((unlockedSet.size / scis.length) * 100) : 0;
    const domains = ['physics', 'chemistry', 'biology', 'space', 'geology'];
    const gradeById = Object.fromEntries((db.grades || []).map(g => [g.id, g]));

    const hasMyStage = Boolean(progress.studentStageId);
    const visibleDomains = (activeTrack === 'all' || activeTrack === 'myStage')
      ? domains
      : domains.filter(d => d === activeTrack);

    const filterPills = [
      { id: 'all', label: '🌍 كل المسارات (5)' },
      ...(hasMyStage ? [{ id: 'myStage', label: '🎓 علماء مرحلتي فقط' }] : []),
      { id: 'physics', label: '⚡ الفيزياء' },
      { id: 'chemistry', label: '⚗️ الكيمياء' },
      { id: 'biology', label: '🧬 الأحياء' },
      { id: 'space', label: '🔭 الفلك' },
      { id: 'geology', label: '🌋 علوم الأرض' }
    ];

    return `
      <section class="fade-in space-y-6">
        <div class="hero-arena text-white rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-[#10B981]/35 space-y-5">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <button id="backBtn" type="button" class="text-xs font-extrabold text-emerald-200 hover:text-white">→ العودة للرئيسية</button>
            <span class="text-[11px] font-black bg-[#10B981]/25 border border-emerald-300/40 text-emerald-100 px-3 py-1 rounded-full">✓ مسار استكشاف مفتوح وغير عقابي — جميع العلماء متاحون</span>
          </div>

          <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
            <div class="space-y-2">
              <span class="inline-block text-xs font-black bg-[#F59E0B] text-navy-900 px-3 py-0.5 rounded-full">🗺️ خريطة اكتشافاتي</span>
              <h2 class="text-2xl sm:text-3xl font-black">رحلتك البصرية عبر مسارات العلوم الخمسة</h2>
              <p class="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
                اضغط على أي عالم في أي مسار لفتح رحلته التفاعلية فورًا! كل عالم تكتشفه يضيء على خريطتك ويقرّبك من الشارات العشر.
              </p>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full lg:w-auto">
              <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 text-center">
                <div class="text-xl font-black text-emerald-300 font-latin">${unlockedSet.size}/${scis.length}</div>
                <div class="text-[10px] text-slate-100 font-bold">علماء مكتشفون</div>
              </div>
              <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 text-center">
                <div class="text-xl font-black text-[#FBBF24] font-latin">${unitsExplored}/${totalUnits}</div>
                <div class="text-[10px] text-slate-100 font-bold">وحدات مستكشفة</div>
              </div>
              <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 text-center">
                <div class="text-xl font-black text-sky-300 font-latin">${labsSet.size}</div>
                <div class="text-[10px] text-slate-100 font-bold">مختبرات مُجرّبة</div>
              </div>
              <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 text-center">
                <div class="text-xl font-black text-rose-300 font-latin">${unlockedBadgesCount}/${badges.length}</div>
                <div class="text-[10px] text-slate-100 font-bold">شارات إنجاز</div>
              </div>
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-extrabold">
              <span class="text-emerald-200">إجمالي استكشاف الخريطة</span>
              <span class="font-latin text-[#FBBF24]">${overallPct}%</span>
            </div>
            <div class="w-full h-3 rounded-full bg-navy-900/80 overflow-hidden p-0.5">
              <div class="h-full xp-bar-fill rounded-full transition-all duration-500" style="width:${Math.max(4, overallPct)}%"></div>
            </div>
          </div>

          <!-- Interactive Track Filter Pills -->
          <div class="flex flex-wrap gap-2 pt-1">
            ${filterPills.map(fp => `
              <button type="button" data-map-track="${fp.id}" class="map-track-btn px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
                activeTrack === fp.id
                  ? 'bg-[#F59E0B] text-navy-900 shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
              }">${fp.label}</button>`).join('')}
          </div>
        </div>

        <!-- 5 Domain Adventure Paths -->
        <div class="space-y-4">
          ${visibleDomains.map(dom => {
            let list = scis.filter(s => s.domain === dom);
            if (activeTrack === 'myStage' && progress.studentStageId) {
              list = list.filter(s => s.stageId === progress.studentStageId);
            }
            if (!list.length) return '';
            const dm = domainInfo(dom);
            const done = list.filter(s => unlockedSet.has(s.id)).length;
            const pct = Math.round((done / list.length) * 100);
            return `
              <div class="bg-white rounded-3xl border-2 ${dm.border} p-5 shadow-sm space-y-4">
                <div class="flex items-center justify-between flex-wrap gap-3">
                  <div class="flex items-center gap-3">
                    <span class="w-12 h-12 rounded-2xl ${dm.bg} flex items-center justify-center text-2xl shadow-sm">${dm.icon}</span>
                    <div>
                      <h3 class="text-base sm:text-lg font-black text-navy-800">مسار ${dm.label}</h3>
                      <p class="text-xs font-bold text-slate-500">اكتشفت ${done} من أصل ${list.length} عالِمًا في هذا المسار</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 min-w-[160px]">
                    <div class="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div class="h-full ${dm.bar} rounded-full transition-all" style="width:${pct}%"></div>
                    </div>
                    <span class="text-xs font-black font-latin ${dm.text}">${pct}%</span>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2.5">
                  ${list.map((sci, idx) => {
                    const isUnl = unlockedSet.has(sci.id);
                    const hasLab = labsSet.has(sci.id);
                    const gr = gradeById[sci.gradeId];
                    return `
                      <button type="button" data-map-sci="${esc(sci.id)}" class="map-node-btn game-card group flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border-2 transition ${
                        isUnl
                          ? 'bg-emerald-50/90 border-[#10B981] shadow-sm'
                          : 'bg-[#F6FAFD] border-slate-200 hover:border-[#0D9488]'
                      }">
                        <div class="w-10 h-10 rounded-xl overflow-hidden shrink-0 border-2 ${isUnl ? 'border-[#10B981]' : 'border-slate-300'}">
                          ${renderAvatarFn(sci, 'w-full h-full')}
                        </div>
                        <div class="text-right">
                          <div class="text-xs sm:text-sm font-black text-navy-800 group-hover:text-[#0D9488]">${esc(sci.nameAr)}</div>
                          <div class="text-[10px] font-bold flex items-center gap-1 ${isUnl ? 'text-emerald-700' : 'text-slate-500'}">
                            <span>${isUnl ? '⭐ مُكتشف' : '🚀 افتح الرحلة'}</span>
                            ${gr ? `<span class="opacity-75">• ${esc(gr.short)}</span>` : ''}
                            ${hasLab ? '<span>• 🔬</span>' : ''}
                          </div>
                        </div>
                      </button>
                      ${idx < list.length - 1 ? '<span class="text-slate-300 font-black hidden sm:inline">←</span>' : ''}
                    `;
                  }).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>

        <!-- 10 Verifiable Badges Trophy Shelf -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="text-lg font-black text-navy-800">🏆 شارات الإنجاز العشر القابلة للتحقق (${unlockedBadgesCount}/${badges.length})</h3>
            <span class="text-xs font-bold text-[#0D9488] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">محسوبة تلقائيًا من تقدمك المحفوظ في LocalStorage</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            ${badges.map(b => `
              <div class="game-card rounded-2xl border-2 p-3.5 text-center space-y-1.5 ${b.unlocked ? 'bg-amber-50/90 border-[#F59E0B] shadow-sm pop-in' : 'bg-[#F6FAFD] border-slate-200 opacity-85'}">
                <div class="text-3xl ${b.unlocked ? '' : 'grayscale opacity-55'}">${b.icon}</div>
                <div class="text-xs font-black text-navy-800">${esc(b.title)}</div>
                <div class="text-[10px] text-slate-600 font-semibold leading-snug">${esc(b.desc)}</div>
                <div class="h-2 rounded-full bg-slate-200 overflow-hidden mt-1">
                  <div class="h-full ${b.unlocked ? 'xp-bar-fill' : 'bg-navy-600'}" style="width:${b.pct}%"></div>
                </div>
                <div class="text-[10px] font-black font-latin ${b.unlocked ? 'text-emerald-700' : 'text-slate-500'}">${Math.min(b.current, b.target)}/${b.target} ${b.unlocked ? '✓ مُحققة' : ''}</div>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  }

  // ---------------------------------------------------------
  // 6. COMMITTEE-READY ABOUT PROJECT PAGE («عن المشروع»)
  // ---------------------------------------------------------
  function renderAboutProjectView(db) {
    const team = [
      'مينا ميلاد', 'مريم إيهاب', 'إيناس يوسف', 'أسماء طه', 'آلاء صوان', 'يوساب جرجس', 'مينا صفوت'
    ];
    const expVideosCount = (db.experiment_videos || []).length || 45;
    const quizCount = (() => {
      const bySci = (db.quizzes && db.quizzes.byScientist) || {};
      return Object.values(bySci).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0) || 112;
    })();
    const techStack = [
      { icon: '🌐', name: 'HTML5 & CSS3 (RTL)', desc: 'تصميم متجاوب بالكامل (Mobile-First) يدعم الهاتف والتابلت والكمبيوتر' },
      { icon: '🎨', name: 'Tailwind CSS (مُجمّع محليًا)', desc: 'تنسيق مجمّع محليًا بالكامل للعمل دون إنترنت بهوية #0F294A و #0D9488 و #F59E0B' },
      { icon: '⚙️', name: 'Modular Vanilla JavaScript', desc: 'معمارية معيارية تفصل البيانات عن المنطق والواجهات مع سكربت بناء موحّد' },
      { icon: '💾', name: 'IndexedDB & LocalStorage', desc: 'حفظ محلي لتقدم الطالب والملفات الصوتية والفيديوهات مع نسخ احتياطي ZIP' },
      { icon: '🎙️', name: 'Audio + Web Speech & Web Audio', desc: 'أولوية للصوت المسجل (MP3/M4A) مع رجوع تلقائي لـ Web Speech ومؤثرات تفاعلية' },
      { icon: '🎬', name: 'YouTube Privacy-Enhanced Embed', desc: 'تشغيل 45 فيديو تجربة موثقًا داخل التطبيق عبر youtube-nocookie.com' },
      { icon: '📲', name: 'PWA & Service Worker', desc: 'ملف manifest.json و sw.js للتثبيت والعمل دون اتصال للأساسيات' },
      { icon: '🤖', name: 'Capacitor Android Ready', desc: 'مجلد www/ وإعدادات capacitor.config.json جاهزة لتوليد APK/AAB' }
    ];

    return `
      <section class="fade-in space-y-6 max-w-6xl mx-auto">
        <div class="hero-arena text-white rounded-3xl p-7 sm:p-10 shadow-2xl border-2 border-[#10B981]/35 space-y-5">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <button id="backBtn" type="button" class="text-xs font-extrabold text-emerald-200 hover:text-white">→ العودة للرئيسية</button>
            <button id="startDemoFromAboutBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2 rounded-2xl text-xs font-black">🎤 تشغيل وضع العرض أمام اللجنة (15 محطة)</button>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-100 text-xs font-black">مشروع تخرّج — EdTech PWA</span>
            <span class="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-xs font-black">فريق «فكرة × علم»</span>
          </div>
          <h2 class="text-3xl sm:text-4xl font-black">العب واكتشف | PLAY &amp; DISCOVER</h2>
          <p class="text-sm sm:text-base text-emerald-100/95 max-w-3xl leading-loose font-semibold">
            منصة تعليمية تفاعلية تحوّل تعلّم العلوم في المناهج المصرية من الحفظ والتلقين إلى رحلة استكشاف ولعب حيّة: يخصّص الطالب اسمه ومرحلته الدراسية ليصله تحدّي يومي يناسب صفّه، ثم يخوض رحلة من 6 مشاهد تضم لعبة بطاقات الأسرار الـ 5 ولقاء العالم بالصوت والمختبر الذكي الآمن وشهادة الاكتشاف!
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center"><div class="text-2xl font-black text-[#FBBF24] font-latin">${(db.scientists || []).length}</div><div class="text-[11px] text-slate-100 font-bold">عالمًا موثّقًا</div></div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center"><div class="text-2xl font-black text-emerald-300 font-latin">${(db.units || []).length || 30}</div><div class="text-[11px] text-slate-100 font-bold">وحدة و 30 درسًا</div></div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center"><div class="text-2xl font-black text-sky-300 font-latin">${expVideosCount}</div><div class="text-[11px] text-slate-100 font-bold">فيديو تجربة موثق</div></div>
            <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center"><div class="text-2xl font-black text-rose-300 font-latin">${quizCount}</div><div class="text-[11px] text-slate-100 font-bold">سؤال تقييم تفاعلي</div></div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-2.5 shadow-sm">
            <h3 class="text-lg font-black text-navy-800">🎯 المشكلة التعليمية التي يعالجها المشروع</h3>
            <p class="text-sm text-slate-700 leading-relaxed font-semibold">
              يتعامل كثير من الطلاب مع أسماء العلماء واكتشافاتهم في كتب العلوم كحقائق صامتة للحفظ قبل الامتحان فقط، مما يضعف فهمهم لكيفية وصول العالم للاكتشاف، ويفصل بين التجربة المعملية والتطبيقات الحياتية اليومية.
            </p>
          </div>
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-2.5 shadow-sm">
            <h3 class="text-lg font-black text-navy-800">💡 الابتكار في «العب واكتشف»</h3>
            <p class="text-sm text-slate-700 leading-relaxed font-semibold">
              تقديم <strong>رحلة تفاعلية من 6 مشاهد</strong> لكل عالم (بوابة الاكتشاف ← التحدّي بـ 5 آليات ← لقاء العالم بالصوت ← لعبة بطاقات الأسرار الـ 5 ومساعد الاستكشاف ← المختبر الذكي وفيديو التجربة ← شهادة الاكتشاف)، مدعومةً بـ 5 ألعاب تعليمية، وتحدّي يومي مخصّص لمرحلة الطالب، وخريطة اكتشافات مفتوحة، ولوحة معلم متكاملة.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-3 shadow-sm">
            <h3 class="text-lg font-black text-navy-800">🚀 أهداف المشروع والفئة المستهدفة</h3>
            <ul class="text-sm text-slate-700 space-y-2 leading-relaxed font-semibold">
              <li>• <strong>الفئة المستهدفة:</strong> طلاب المناهج المصرية 2026/2027 (الرابع الابتدائي حتى الثالث الإعدادي — 6 صفوف، وبنية معيارية قابلة للتوسع لاحقًا).</li>
              <li>• تنمية الفضول العلمي والتفكير الاستنتاجي عبر التعلّم باللعب والمحاكاة الآمنة.</li>
              <li>• تمكين المعلم من إضافة العلماء والتسجيلات الصوتية والفيديوهات والملفات دون أي تعديل برمجي.</li>
              <li>• العمل السريع دون اتصال للأساسيات وقابلية التغليف كتطبيق أندرويد عبر Capacitor.</li>
            </ul>
          </div>
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-3 shadow-sm">
            <h3 class="text-lg font-black text-navy-800">🧭 كيفية الاستخدام</h3>
            <ol class="text-sm text-slate-700 space-y-2 leading-relaxed list-decimal list-inside font-semibold">
              <li>اكتب اسمك واختر مرحلتك الدراسية ليجهّز لك التطبيق تحدّيًا يوميًا خاصًا بصفّك.</li>
              <li>ادخل صفّك الدراسي أو جرّب «ساحة الألعاب الـ 5» أو «التحدّي العشوائي».</li>
              <li>اضغط على أي عالم لخوض رحلة المشاهد الستة، وافتح بطاقات الأسرار الـ 5 لربح النقاط!</li>
              <li>طبّق التجربة في المختبر الذكي وشاهد الفيديو الموثّق، ثم اطبع شهادة الاكتشاف باسمك وصفّك!</li>
            </ol>
          </div>
        </div>

        <!-- Actual Tech Stack -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-4 shadow-sm">
          <h3 class="text-lg font-black text-navy-800">🛠️ التقنيات المستخدمة فعليًا في النسخة الحالية</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${techStack.map(t => `
              <div class="game-card rounded-2xl bg-[#F6FAFD] border-2 border-slate-200 p-4 space-y-1">
                <div class="text-2xl">${t.icon}</div>
                <div class="text-xs font-black text-navy-800">${esc(t.name)}</div>
                <div class="text-[11px] text-slate-600 font-semibold leading-snug">${esc(t.desc)}</div>
              </div>`).join('')}
          </div>
        </div>

        <!-- Honesty / Transparency Roadmap -->
        <div class="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 space-y-2.5 shadow-sm">
          <h3 class="text-base font-black text-amber-950">📌 خارطة التطوير والشفافية العلمية والتقنية</h3>
          <ul class="text-xs sm:text-sm text-amber-950/90 space-y-1.5 leading-relaxed font-semibold">
            <li>• <strong>ما يعمل فعليًا الآن:</strong> قاعدة بيانات موثقة لـ 28 عالمًا (6 صفوف، 30 وحدة، 30 درسًا، 45 فيديو YouTube موثقًا، 112 سؤال تقييم)، 5 ألعاب مختلفة، معامل محاكاة تفاعلية، تخزين محلي كامل (LocalStorage + IndexedDB + ZIP)، ونسخة جاهزة لـ Capacitor.</li>
            <li>• <strong>خارطة التوسع المستقبلية:</strong> (1) إضافة بيانات المرحلة الثانوية فور اعتمادها المرجعي، (2) ربط طبقة «مساعد الاستكشاف» (<span class="font-latin">PDAssistantAdapter</span>) بخدمة AI سحابية موثّقة عبر خادم وسيط دون مفاتيح في الواجهة، (3) إضافة تسجيلات صوتية بشرية مسجّلة لكل عالم من لوحة المعلم، (4) مزامنة سحابية لحسابات الطلاب والمعلمين عبر <span class="font-latin">StorageAdapter</span>.</li>
          </ul>
        </div>

        <!-- Team -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-6 space-y-4 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="text-lg font-black text-navy-800">👥 فريق العمل — «فكرة × علم»</h3>
            <span class="text-xs sm:text-sm font-black bg-navy-800 text-[#FBBF24] px-4 py-1.5 rounded-full shadow-sm">تحت إشراف: د. وائل أحمد راضي</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            ${team.map(name => `
              <div class="game-card rounded-2xl bg-[#F6FAFD] border-2 border-slate-200 p-3 text-center">
                <div class="w-10 h-10 mx-auto rounded-full bg-gradient-to-br from-[#0F294A] to-[#0D9488] text-[#FBBF24] font-black text-sm flex items-center justify-center mb-1.5 shadow-sm">${name.charAt(0)}</div>
                <div class="text-xs font-black text-navy-800">${esc(name)}</div>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  }

  // ---------------------------------------------------------
  // 7. COMMITTEE DEMO MODE (15 Live Guided Stops)
  // ---------------------------------------------------------
  const DEMO_STEPS = [
    { title: '1. مقدمة فكرة المشروع',          note: 'صفحة «عن المشروع»: المشكلة التعليمية، الابتكار، التقنيات الفعلية، وفريق «فكرة × علم».', action: { view: 'about' } },
    { title: '2. الصفحة الرئيسية والمراحل',    note: 'الهوية البصرية «كل اكتشاف عظيم بدأ بسؤال!»، تقدم الطالب، التحدّي اليومي المخصص، والوصول السريع.', action: { view: 'stages' } },
    { title: '3. فتح مرحلة (الإعدادية)',       note: 'استعراض صفوف المرحلة الإعدادية داخل المنهج المصري 2026/2027.', action: { view: 'grades', stageId: 'prep' } },
    { title: '4. فتح صف (الثالث الإعدادي)',    note: 'عرض الفصلين الدراسيين والوحدات الدراسية واختبار مراجعة الصف.', action: { view: 'units', stageId: 'prep', gradeId: 'pr3', term: 2 } },
    { title: '5. فتح الفصل والوحدة (الكهربية)', note: 'عرض دروس الوحدة والعلماء المرتبطين بها بشكل مباشر.', action: { view: 'scientists', stageId: 'prep', gradeId: 'pr3', unitId: 'pr3_t2_u1', term: 2 } },
    { title: '6. بوابة العالم (أوم)',           note: 'المشهد 1: بوابة الاكتشاف بصورة العالم، مجاله، والسؤال التلميحي المشوّق.', action: { view: 'detail', sciId: 'ohm', scene: 'gate', tab: 'story' } },
    { title: '7. التحدّي التفاعلي',             note: 'المشهد 2: تحدٍ تفاعلي متعدد الآليات (أدلة، فك رموز، ترتيب، مطابقة، تصحيح خطأ).', action: { view: 'detail', sciId: 'ohm', scene: 'challenge', tab: 'story' } },
    { title: '8. لقاء العالم والصوت',           note: 'المشهد 3: «العالم يتحدث» بحوار بصيغة المتكلم وتحريك بصري وموجة صوتية.', action: { view: 'detail', sciId: 'ohm', scene: 'meet', tab: 'story' } },
    { title: '9. لعبة الأسرار ومساعد الاستكشاف', note: 'المشهد 4: لعبة 5 بطاقات أسرار (+XP)، المنهج، المراجع، ومساعد الاستكشاف المحلي.', action: { view: 'detail', sciId: 'ohm', scene: 'discovery', tab: 'story' } },
    { title: '10. المختبر الذكي والفيديو',      note: 'المشهد 5: محاكاة قانون أوم التفاعلية، تذكير السلامة، وفيديو YouTube الموثّق.', action: { view: 'detail', sciId: 'ohm', scene: 'lab', tab: 'experiment' } },
    { title: '11. التطبيق الحياتي اليومي',      note: 'ربط قانون أوم بالتكنولوجيا والصناعة والطب والأجهزة في حياتنا اليومية.', action: { view: 'detail', sciId: 'ohm', scene: 'discovery', tab: 'life' } },
    { title: '12. شهادة الاكتشاف',              note: 'المشهد 6: شهادة بصرية باسم الطالب وصفّه قابلة للطباعة وإضافة العالم لسجل الطالب.', action: { view: 'detail', sciId: 'ohm', scene: 'certificate', tab: 'story' } },
    { title: '13. خريطة اكتشافاتي',             note: 'مسار بصري مفتوح غير عقابي عبر المسارات الخمسة للعلوم مع الشارات العشر.', action: { view: 'map' } },
    { title: '14. التحدّي العشوائي',            note: '«تحدي العلماء» بنطاق المرحلة وأدلة تدريجية وصورة تتضح مع كل تلميح.', action: { view: 'randomChallenge' } },
    { title: '15. التقييمات والشارات',          note: 'لوحة التقييم الذاتي، نقاط القوة والمراجعة، والشارات العشر المحققة فعليًا.', action: { view: 'assessments' } }
  ];

  function renderDemoBar(demoState) {
    if (!demoState || !demoState.active) return '';
    const idx = Math.max(0, Math.min(DEMO_STEPS.length - 1, demoState.step || 0));
    const cur = DEMO_STEPS[idx];
    const pct = Math.round(((idx + 1) / DEMO_STEPS.length) * 100);
    return `
      <div id="demoModeBar" class="fixed bottom-20 md:bottom-4 left-3 right-3 sm:left-6 sm:right-6 z-[85] max-w-4xl mx-auto bg-navy-900/95 backdrop-blur-md text-white rounded-2xl border-2 border-[#F59E0B] shadow-2xl p-3 sm:p-4 no-print">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-navy-900 text-[10px] font-black">🎤 وضع العرض للجنة</span>
              <span class="text-xs font-black text-emerald-300 font-latin">محطة ${idx + 1} / ${DEMO_STEPS.length} (${pct}%)</span>
              <select id="demoJumpSelect" aria-label="الانتقال إلى محطة عرض" class="bg-white/10 border border-white/25 rounded-lg px-2 py-0.5 text-[11px] font-bold text-white max-w-[210px]">
                ${DEMO_STEPS.map((s, i) => `<option value="${i}" ${i === idx ? 'selected' : ''} class="text-navy-900">${esc(s.title)}</option>`).join('')}
              </select>
            </div>
            <div class="text-xs sm:text-sm font-black text-white truncate">${esc(cur.title)}</div>
            <p class="text-[11px] text-slate-200 leading-snug">${esc(cur.note)}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button id="demoPrevBtn" type="button" ${idx === 0 ? 'disabled' : ''} class="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-black">→ السابق</button>
            <button id="demoNextBtn" type="button" ${idx === DEMO_STEPS.length - 1 ? 'disabled' : ''} class="btn-3d btn-3d-emerald px-4 py-2 rounded-xl disabled:opacity-40 text-xs font-black">التالي ←</button>
            <button id="demoExitBtn" type="button" class="px-3 py-2 rounded-xl bg-rose-500/85 hover:bg-rose-600 text-white text-xs font-black">✕ إغلاق</button>
          </div>
        </div>
        <div class="w-full h-2 rounded-full bg-white/15 overflow-hidden mt-2.5">
          <div class="h-full xp-bar-fill transition-all duration-300" style="width:${pct}%"></div>
        </div>
      </div>`;
  }

  window.PDJourney = {
    DOMAIN_META,
    domainInfo,
    formatDailyLifeText,
    formatProblemSolved,
    computeBadges,
    buildInterviewScript,
    answerAssistantQuestion: localGroundedProvider,
    AssistantAdapter,
    renderAssistantWidget,
    bindAssistantWidget,
    renderDiscoveryGateCard,
    renderCertificateCard,
    renderDiscoveryMapView,
    renderAboutProjectView,
    DEMO_STEPS,
    renderDemoBar
  };
})();
