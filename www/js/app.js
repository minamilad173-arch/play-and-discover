// =========================================================
// MAIN APPLICATION CONTROLLER — PLAY & DISCOVER v4.0
// العب واكتشف | كل اكتشاف عظيم بدأ بسؤال!
// =========================================================
(function () {
  let db = window.PDStorage.loadDB();
  let progress = window.PDStorage.loadProgress();
  const av = window.PDAudioVideo;

  const state = {
    view: 'stages', // 'stages' | 'grades' | 'units' | 'scientists' | 'lesson' | 'search' | 'challenge' | 'randomChallenge' | 'games' | 'detail' | 'assessments' | 'unitQuiz' | 'gradeQuiz' | 'map' | 'about' | 'teacher'
    stageId: null,
    gradeId: null,
    selectedTerm: 1,
    unitId: null,
    lessonId: null,
    scientistId: null,
    sciScene: 'gate', // 'gate' | 'challenge' | 'meet' | 'discovery' | 'lab' | 'certificate' | 'quiz'
    sciTab: 'story', // kept synced for compatibility & Demo Mode
    demo: { active: false, step: 0 },
    labSubTab: 'game', // 'game' | 'video'
    searchQuery: '',
    searchFilter: 'all', // 'all' | 'physics' | 'chemistry' | 'biology' | 'space' | 'geology' | 'unlocked' | 'locked' | 'favorites'
    searchGrade: 'all', // 'all' | gradeId
    gamesHubTab: 'detective',
    mapTrack: 'all',
    teacherBypass: false,
    pendingImageData: '',
    pendingIntroVideoFile: null,
    pendingExpVideoFile: null,
    pendingAudioFile: null,
    clearIntroLocalVid: false,
    clearExpLocalVid: false,
    clearLocalAudio: false,
    pendingDeleteId: null,
    deferredInstallPrompt: null,
    challenge: {
      sciId: null,
      gameType: 'detective', // 'detective' | 'vault' | 'order' | 'match' | 'fix'
      cluesRevealed: 1,
      options: [],
      wrongIds: [],
      solved: false,
      earnedPts: 0,
      orderItems: [],
      orderCorrect: [],
      matchLeft: [],
      matchRight: [],
      matchSelectedLeft: null,
      matchSolvedPairs: [],
      fixStatement: '',
      fixWrong: '',
      fixCorrect: '',
      fixOptions: []
    },
    rand: {
      phase: 'intro',
      difficulty: 'easy',
      scope: 'stage', // 'stage' (student's stage if set) | 'all'
      streak: 0,
      qType: null,
      sci: null,
      prompt: '',
      clues: [],
      cluesShown: 1,
      hint: '',
      hintShown: false,
      options: [],
      correctAnswer: '',
      explanation: '',
      isCorrect: false,
      earnedPts: 0
    }
  };

  // --- Utilities ---
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const box = document.getElementById('toastBox');
    const txt = document.getElementById('toastMsg');
    if (!box || !txt) return;
    txt.textContent = msg;
    box.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add('hidden'), 3400);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let confettiAnimId = null;
  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    canvas.classList.remove('hidden');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    const colors = ['#10B981', '#0D9488', '#F59E0B', '#38BDF8', '#F43F5E', '#FACC15'];
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width, y: -20 - Math.random() * 110,
      r: 4 + Math.random() * 6, vx: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    function tick() {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.rot += p.vrot;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.65); ctx.restore();
      });
      if (frames < 110) confettiAnimId = requestAnimationFrame(tick);
      else { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.classList.add('hidden'); confettiAnimId = null; }
    }
    tick();
  }

  function getStage(id) { return db.stages.find(s => s.id === id) || null; }
  function getGrade(stId, grId) { const st = getStage(stId); return st ? (st.grades.find(g => g.id === grId) || null) : null; }
  function getUnit(stId, grId, uId) { const gr = getGrade(stId, grId); return gr ? (gr.units.find(u => u.id === uId) || null) : null; }
  function getScientist(id) { return db.scientists.find(s => s.id === id) || null; }
  function getScientistsForUnit(unitId) {
    return db.scientists.filter(s => s.unitId === unitId || (Array.isArray(s.extraUnitIds) && s.extraUnitIds.includes(unitId)));
  }
  function getLessonsForUnit(unitId) {
    return (db.lessons || []).filter(l => l.unitId === unitId);
  }
  function isUnlocked(id) { return state.teacherBypass || progress.unlockedIds.includes(id); }
  function isFavorite(id) { return (progress.favorites || []).includes(id); }

  function toggleFavorite(sciId) {
    if (!Array.isArray(progress.favorites)) progress.favorites = [];
    const idx = progress.favorites.indexOf(sciId);
    if (idx >= 0) {
      progress.favorites.splice(idx, 1);
      showToast('تمت إزالة العالم من المفضلة');
    } else {
      progress.favorites.push(sciId);
      av.sfxClue();
      showToast('⭐ تم حفظ العالم في المفضلة');
    }
    window.PDStorage.saveProgress(progress);
    render();
  }

  // --- 5 Scientific Ranks ---
  function getRankInfo() {
    const pts = progress.points || 0;
    const unl = progress.unlockedIds.length;
    if (pts >= 600 || unl >= 22) return { level: 5, title: 'أستاذ الاكتشافات 🏆', next: 'وصلت لأعلى رتبة علمية!', color: 'text-amber-300' };
    if (pts >= 380 || unl >= 14) return { level: 4, title: 'عبقري العلوم 🔬', next: 'الرتبة القادمة: أستاذ الاكتشافات (600 نقطة)', color: 'text-emerald-300' };
    if (pts >= 200 || unl >= 8)  return { level: 3, title: 'عالم ناشئ 🌟', next: 'الرتبة القادمة: عبقري العلوم (380 نقطة)', color: 'text-sky-300' };
    if (pts >= 80  || unl >= 3)  return { level: 2, title: 'باحث صغير 🔎', next: 'الرتبة القادمة: عالم ناشئ (200 نقطة)', color: 'text-teal-200' };
    return { level: 1, title: 'مستكشف مبتدئ 🚀', next: 'الرتبة القادمة: باحث صغير (80 نقطة)', color: 'text-slate-200' };
  }

  function getOverallCompletionPct() {
    const totalSci = Math.max(1, db.scientists.length);
    const sciScore = (progress.unlockedIds.length / totalSci) * 45;
    const labScore = ((progress.completedLabs || []).length / totalSci) * 30;
    const masteryScore = ((progress.masteryBadges || []).length / totalSci) * 25;
    return Math.min(100, Math.round(sciScore + labScore + masteryScore));
  }

  function getScientistCompletionPct(sciId) {
    if (!sciId) return 0;
    let pct = 0;
    if ((progress.unlockedIds || []).includes(sciId)) pct += 25;
    const opened = (progress.openedStoryCards && Array.isArray(progress.openedStoryCards[sciId])) ? progress.openedStoryCards[sciId].length : 0;
    pct += Math.min(25, Math.round((Math.min(5, opened) / 5) * 25));
    if ((progress.completedLabs || []).includes(sciId)) pct += 30;
    if ((progress.masteryBadges || []).includes(sciId)) pct += 20;
    return Math.min(100, pct);
  }

  function recordVirtualLabCompletion(sciId, scorecard = null) {
    const sci = getScientist(sciId);
    if (!sci) return;
    if (!Array.isArray(progress.completedLabs)) progress.completedLabs = [];
    if (!progress.labRecords || typeof progress.labRecords !== 'object') progress.labRecords = {};

    let earnedXp = 0;
    const bonusLabels = [];

    if (!progress.unlockedIds.includes(sciId)) {
      progress.unlockedIds.push(sciId);
    }

    const isFirstLabDone = !progress.completedLabs.includes(sciId);
    if (isFirstLabDone) {
      progress.completedLabs.push(sciId);
      earnedXp += 25;
      bonusLabels.push('+25 XP إتمام المعمل');
    }

    const prev = progress.labRecords[sciId] || {};
    const card = scorecard || {
      completed: true,
      accuracyPct: 90,
      stepsAccuracy: 95,
      observationOk: true,
      conclusionOk: true,
      quizScore: 3,
      quizTotal: 3,
      attempts: 1,
      mistakes: 0,
      flawless: true,
      masteryLevel: 'عالم متمكّن 🏆',
      completedAt: new Date().toLocaleDateString('ar-EG')
    };

    let flawlessBonusAwarded = Boolean(prev.flawlessBonusAwarded);
    let evalBonusAwarded = Boolean(prev.evalBonusAwarded);

    if (card.flawless && !flawlessBonusAwarded) {
      earnedXp += 15;
      flawlessBonusAwarded = true;
      bonusLabels.push('+15 XP تنفيذ بدون أخطاء');
    }
    if (card.conclusionOk && (card.accuracyPct || 0) >= 85 && !evalBonusAwarded) {
      earnedXp += 10;
      evalBonusAwarded = true;
      bonusLabels.push('+10 XP إتقان الاستنتاج والتقييم');
    }

    progress.labRecords[sciId] = {
      completed: true,
      accuracyPct: Math.max(prev.accuracyPct || 0, card.accuracyPct || 85),
      stepsAccuracy: Math.max(prev.stepsAccuracy || 0, card.stepsAccuracy || 85),
      observationOk: Boolean(prev.observationOk || card.observationOk),
      conclusionOk: Boolean(prev.conclusionOk || card.conclusionOk),
      quizScore: Math.max(prev.quizScore || 0, card.quizScore || 0),
      quizTotal: card.quizTotal || prev.quizTotal || 3,
      attempts: card.attempts || prev.attempts || 1,
      mistakes: typeof card.mistakes === 'number' ? card.mistakes : (prev.mistakes || 0),
      flawless: Boolean(prev.flawless || card.flawless),
      masteryLevel: (card.accuracyPct || 0) >= (prev.accuracyPct || 0) ? (card.masteryLevel || 'باحث متقن ⭐') : (prev.masteryLevel || card.masteryLevel),
      predictionChoice: card.predictionChoice != null ? card.predictionChoice : prev.predictionChoice,
      flawlessBonusAwarded,
      evalBonusAwarded,
      completedAt: card.completedAt || new Date().toLocaleDateString('ar-EG')
    };

    if (earnedXp > 0) {
      progress.points += earnedXp;
      progress.history.unshift({
        type: 'vlab',
        sciId: sci.id,
        name: `معمل ${sci.nameAr}`,
        pts: earnedXp,
        date: new Date().toLocaleDateString('ar-EG')
      });
      progress.history = progress.history.slice(0, 20);
      av.sfxFanfare();
      launchConfetti();
      showToast(`🧪 أحسنت في معمل ${sci.nameAr}! (${bonusLabels.join(' • ')})`);
    }

    window.PDStorage.saveProgress(progress);
    updateHud();
    const badge = document.getElementById('labCompleteBadge');
    if (badge) badge.classList.remove('hidden');
    const studioPctEl = document.getElementById('vlabSciProgressPct');
    if (studioPctEl) studioPctEl.textContent = `${getScientistCompletionPct(sciId)}%`;
  }

  // --- Consistent Educational Illustration Avatar ---
  function renderAvatar(sci, sizeClass = 'w-full h-full', extraImgClass = '') {
    if (sci.image && sci.image.startsWith('data:image')) {
      return `<img src="${sci.image}" alt="${esc(sci.nameAr)}" class="${sizeClass} object-cover transition-all duration-500 ${extraImgClass}" />`;
    }
    const bg = sci.avatarColor || '#0F294A';
    const domainIcon = {
      physics: '⚡',
      chemistry: '⚗️',
      biology: '🧬',
      space: '🔭',
      geology: '🌋'
    }[sci.domain] || '🔬';
    const parts = (sci.nameAr || 'ع').trim().split(/\s+/);
    const initials = parts.length >= 2 ? (parts[0][0] + ' ' + parts[parts.length - 1][0]) : parts[0].slice(0, 2);

    return `
      <div class="${sizeClass} relative flex flex-col items-center justify-center text-white select-none overflow-hidden transition-all duration-500 ${extraImgClass}"
           style="background: radial-gradient(circle at 28% 22%, ${bg}, #0A1C34 88%);">
        <svg class="absolute inset-0 w-full h-full opacity-15 pointer-events-none" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="78" fill="none" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 6"/>
          <circle cx="100" cy="100" r="54" fill="none" stroke="#F59E0B" stroke-width="1"/>
        </svg>
        <div class="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-amber-300/70 bg-white/10 backdrop-blur-sm flex flex-col items-center justify-center shadow-inner">
          <span class="text-xl sm:text-2xl leading-none mb-0.5">${domainIcon}</span>
          <span class="text-sm sm:text-base font-black tracking-wide">${esc(initials)}</span>
        </div>
        <span class="relative z-10 mt-2 text-[10px] sm:text-[11px] font-bold text-amber-200/95 px-2 text-center truncate max-w-full">${esc(sci.field)}</span>
      </div>`;
  }

  function updateHud() {
    const pts = document.getElementById('hudPoints');
    const unl = document.getElementById('hudUnlocked');
    const sfxI = document.getElementById('sfxIcon');
    if (pts) pts.textContent = progress.points;
    if (unl) unl.textContent = `${progress.unlockedIds.length}/${db.scientists.length}`;
    if (sfxI) sfxI.textContent = av.engine.sfxEnabled ? '🔔' : '🔕';

    const offBanner = document.getElementById('offlineBanner');
    if (offBanner) {
      offBanner.classList.toggle('hidden', navigator.onLine !== false);
    }

    document.querySelectorAll('#mobileBottomNav [data-mnav]').forEach(btn => {
      const target = btn.dataset.mnav;
      const isHomeFamily = target === 'stages' && ['stages', 'grades', 'units', 'scientists', 'lesson', 'detail', 'virtualLab', 'search'].includes(state.view);
      btn.classList.toggle('active', state.view === target || isHomeFamily);
    });
  }

  // --- Navigation ---
  function cleanupBeforeNav() {
    av.stop(false);
    window.PDLabs.stopLabAnim();
    window.PDGames.stopGamesTimers();
  }

  function goToStages() {
    cleanupBeforeNav();
    state.view = 'stages'; state.stageId = null; state.gradeId = null; state.unitId = null; state.lessonId = null; state.scientistId = null;
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToGrades(stId) {
    cleanupBeforeNav(); av.sfxClick();
    state.stageId = stId; state.gradeId = null; state.unitId = null; state.scientistId = null; state.view = 'grades';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToUnits(stId, grId) {
    cleanupBeforeNav(); av.sfxClick();
    state.stageId = stId; state.gradeId = grId; state.unitId = null; state.scientistId = null; state.view = 'units';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToScientists(stId, grId, uId) {
    cleanupBeforeNav(); av.sfxClick();
    state.stageId = stId; state.gradeId = grId; state.unitId = uId; state.scientistId = null; state.view = 'scientists';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToLesson(lessonId) {
    cleanupBeforeNav(); av.sfxClick();
    const les = (db.lessons || []).find(l => l.id === lessonId);
    if (!les) return;
    state.stageId = les.stageId; state.gradeId = les.gradeId; state.unitId = les.unitId; state.lessonId = les.id;
    progress.lastVisited = { type: 'lesson', id: les.id, label: `درس: ${les.title}` };
    window.PDStorage.saveProgress(progress);
    state.view = 'lesson';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToSearch(q = '', filter = 'all', grade = 'all') {
    cleanupBeforeNav();
    state.searchQuery = q; state.searchFilter = filter; state.searchGrade = grade; state.view = 'search';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToAssessments() {
    cleanupBeforeNav(); av.sfxClick();
    state.view = 'assessments';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToTeacher() {
    cleanupBeforeNav(); av.sfxClick();
    state.view = 'teacher';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToGamesHub(tab = 'detective') {
    cleanupBeforeNav(); av.sfxClick();
    state.gamesHubTab = tab; state.view = 'games';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToUnitQuiz(stId, grId, uId) {
    cleanupBeforeNav(); av.sfxClick();
    state.stageId = stId; state.gradeId = grId; state.unitId = uId; state.view = 'unitQuiz';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToGradeQuiz(stId, grId) {
    cleanupBeforeNav(); av.sfxClick();
    state.stageId = stId; state.gradeId = grId; state.view = 'gradeQuiz';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToMap() {
    cleanupBeforeNav(); av.sfxClick();
    state.view = 'map';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToAbout() {
    cleanupBeforeNav(); av.sfxClick();
    state.view = 'about';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Prepare Interactive Scene 2 Challenge (5 Diverse Mechanics!) ---
  function prepareScientistChallenge(sci, forcedType = null) {
    const others = shuffle(db.scientists.filter(s => s.id !== sci.id));
    const options = shuffle([sci, ...others.slice(0, 3)]).map(s => ({ id: s.id, nameAr: s.nameAr }));
    const hasVault = Boolean(sci.vault && sci.vault.sentence && sci.vault.answer);
    const hasTimeline = Array.isArray(sci.timeline) && sci.timeline.length >= 3;

    // Build chronological ordering data
    const orderCorrect = hasTimeline
      ? sci.timeline.slice(0, 4).map((t, i) => ({ idx: i, year: t.year, event: t.event }))
      : [];
    let orderItems = shuffle(orderCorrect);
    if (orderItems.length > 1 && orderItems.every((x, i) => x.idx === i)) {
      [orderItems[0], orderItems[1]] = [orderItems[1], orderItems[0]];
    }

    // Build concept matching pairs (3 real facts of this scientist)
    const matchPairs = [
      { id: 'field', left: 'التخصص العلمي', right: sci.field || 'العلوم' },
      { id: 'title', left: 'اللقب / الاكتشاف', right: sci.title || 'عالم بارز' },
      { id: 'origin', left: 'الموطن والحقبة', right: `${sci.origin || ''} (${sci.years || ''})` }
    ];

    // Build error-fixing statement
    const wrongDistractor = others[0] || { title: 'مكتشف قانون الطفو' };
    const fixOptions = shuffle([
      sci.title,
      wrongDistractor.title,
      (others[1] && others[1].title) || 'مكتشف الجاذبية الكونية',
      (others[2] && others[2].title) || 'مؤسس علم البصريات'
    ]);

    const availableTypes = ['detective', ...(hasVault ? ['vault'] : []), ...(hasTimeline ? ['order'] : []), 'match', 'fix'];
    const chosenType = (forcedType && availableTypes.includes(forcedType))
      ? forcedType
      : availableTypes[Math.floor(Math.random() * availableTypes.length)];

    state.challenge = {
      sciId: sci.id,
      gameType: chosenType,
      cluesRevealed: 1,
      options,
      wrongIds: [],
      solved: false,
      earnedPts: 0,
      orderItems,
      orderCorrect,
      matchLeft: matchPairs.map(p => ({ id: p.id, label: p.left })),
      matchRight: shuffle(matchPairs.map(p => ({ id: p.id, label: p.right }))),
      matchSelectedLeft: null,
      matchSolvedPairs: [],
      fixStatement: `يُعرف العالم «${sci.nameAr}» (${sci.field}) بكونه «${wrongDistractor.title}».`,
      fixWrong: wrongDistractor.title,
      fixCorrect: sci.title,
      fixOptions
    };
  }

  function goToDetail(sciId, initialScene = 'gate') {
    cleanupBeforeNav();
    const sci = getScientist(sciId);
    if (!sci) return;
    // Map legacy tab names smoothly to 6 scenes
    const sceneMap = { story: 'gate', experiment: 'lab', life: 'discovery', quiz: 'quiz' };
    const resolvedScene = sceneMap[initialScene] || initialScene || 'gate';
    state.stageId = sci.stageId; state.gradeId = sci.gradeId; state.unitId = sci.unitId; state.scientistId = sci.id;
    state.sciScene = resolvedScene;
    state.sciTab = resolvedScene === 'lab' ? 'experiment' : (resolvedScene === 'quiz' ? 'quiz' : 'story');
    if (resolvedScene === 'challenge') prepareScientistChallenge(sci);
    const hasRealIntro = Boolean((sci.videoUrl && sci.videoUrl.trim()) || sci.hasLocalIntroVideo);
    av.engine.useCustomVideo = false;
    state.labSubTab = 'game';
    if (resolvedScene === 'certificate') {
      if (!progress.unlockedIds.includes(sci.id)) {
        progress.unlockedIds.push(sci.id);
        progress.points += 15;
      }
    }
    progress.lastVisited = { type: 'scientist', id: sci.id, label: `العالم: ${sci.nameAr}` };
    window.PDStorage.saveProgress(progress);
    state.view = 'detail';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToVirtualLab(sciId) {
    cleanupBeforeNav();
    const sci = getScientist(sciId);
    if (!sci) return;
    av.sfxClick();
    state.stageId = sci.stageId;
    state.gradeId = sci.gradeId;
    state.unitId = sci.unitId;
    state.scientistId = sci.id;
    state.sciScene = 'lab';
    state.labSubTab = 'game';
    progress.lastVisited = { type: 'vlab', id: sci.id, label: `المعمل الافتراضي: ${sci.nameAr}` };
    window.PDStorage.saveProgress(progress);
    state.view = 'virtualLab';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleScientistClick(sciId) {
    // Non-punitive 6-scene journey: always opens Scene 1 (Discovery Gate) where student starts Scene 2 Challenge or explores freely!
    goToDetail(sciId, 'gate');
  }

  function startChallenge(sciId, forcedType = null) {
    cleanupBeforeNav();
    const sci = getScientist(sciId);
    if (!sci) return;
    av.sfxClick();
    state.stageId = sci.stageId; state.gradeId = sci.gradeId; state.unitId = sci.unitId; state.scientistId = sci.id;
    prepareScientistChallenge(sci, forcedType);
    state.sciScene = 'challenge';
    state.view = 'detail';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function solveChallenge(pts) {
    const sci = getScientist(state.challenge.sciId);
    if (!sci) return;
    state.challenge.solved = true;
    state.challenge.earnedPts = pts;
    if (!progress.unlockedIds.includes(sci.id)) {
      progress.unlockedIds.push(sci.id);
      progress.points += pts;
      progress.history.unshift({ type: 'unlock', sciId: sci.id, name: sci.nameAr, pts, date: new Date().toLocaleDateString('ar-EG') });
      progress.history = progress.history.slice(0, 15);
      window.PDStorage.saveProgress(progress);
    } else {
      progress.points += Math.round(pts / 3);
      window.PDStorage.saveProgress(progress);
    }
    av.sfxFanfare();
    launchConfetti();
    updateHud();
    render();
  }

  // --- Committee 15-Stop Demo Mode ---
  function applyDemoStep(idx) {
    if (!window.PDJourney) return;
    const steps = window.PDJourney.DEMO_STEPS;
    const clamped = Math.max(0, Math.min(steps.length - 1, idx));
    state.demo.active = true;
    state.demo.step = clamped;
    document.body.classList.add('demo-active');
    const act = steps[clamped].action || {};
    cleanupBeforeNav();
    if (act.view === 'about') { state.view = 'about'; }
    else if (act.view === 'stages') { state.view = 'stages'; }
    else if (act.view === 'grades') { state.view = 'grades'; state.stageId = act.stageId; }
    else if (act.view === 'units') { state.view = 'units'; state.stageId = act.stageId; state.gradeId = act.gradeId; state.selectedTerm = act.term || 1; }
    else if (act.view === 'scientists') { state.view = 'scientists'; state.stageId = act.stageId; state.gradeId = act.gradeId; state.unitId = act.unitId; state.selectedTerm = act.term || 2; }
    else if (act.view === 'detail') {
      const targetSci = getScientist(act.sciId) || db.scientists[0];
      if (targetSci) {
        state.stageId = targetSci.stageId; state.gradeId = targetSci.gradeId; state.unitId = targetSci.unitId;
        state.scientistId = targetSci.id;
        state.sciScene = act.scene || 'gate';
        state.sciTab = act.tab || 'story';
        if (state.sciScene === 'challenge') prepareScientistChallenge(targetSci, 'detective');
        if (state.sciScene === 'lab') state.labSubTab = 'game';
        if (act.tab === 'life') {
          if (!progress.openedStoryCards || typeof progress.openedStoryCards !== 'object') progress.openedStoryCards = {};
          progress.openedStoryCards[targetSci.id] = [0, 1, 2, 3, 4];
        }
        state.view = 'detail';
      }
    } else if (act.view === 'map') { state.view = 'map'; }
    else if (act.view === 'randomChallenge') {
      state.rand.phase = 'intro';
      state.view = 'randomChallenge';
    } else if (act.view === 'assessments') { state.view = 'assessments'; }
    render();
    if (act.tab === 'life') {
      setTimeout(() => {
        const el = document.getElementById('dailyLifeSection');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function startDemoMode(step = 0) {
    av.sfxClue();
    applyDemoStep(step);
  }

  function renderDemoOverlay() {
    const mount = document.getElementById('demoBarMount');
    if (!mount || !window.PDJourney) return;
    mount.innerHTML = window.PDJourney.renderDemoBar(state.demo);
    document.body.classList.toggle('demo-active', Boolean(state.demo.active));
    const prev = document.getElementById('demoPrevBtn');
    const next = document.getElementById('demoNextBtn');
    const exit = document.getElementById('demoExitBtn');
    const jump = document.getElementById('demoJumpSelect');
    if (prev) prev.addEventListener('click', () => { av.sfxClick(); applyDemoStep(state.demo.step - 1); });
    if (next) next.addEventListener('click', () => { av.sfxClick(); applyDemoStep(state.demo.step + 1); });
    if (jump) jump.addEventListener('change', (e) => { av.sfxClick(); applyDemoStep(parseInt(e.target.value, 10)); });
    if (exit) exit.addEventListener('click', () => {
      av.sfxClick();
      state.demo.active = false;
      document.body.classList.remove('demo-active');
      renderDemoOverlay();
    });
  }

  // --- Breadcrumb (FIXED: properly shown on inner views!) ---
  function renderBreadcrumb() {
    const bar = document.getElementById('breadcrumbBar');
    const inner = document.getElementById('breadcrumbInner') || bar;
    if (!bar || !inner) return;
    if (state.view === 'stages') {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const items = [{ label: '🏠 الرئيسية', action: 'stages', active: false }];
    if (state.view === 'games') items.push({ label: '🎮 ساحة الألعاب', active: true });
    else if (state.view === 'randomChallenge') items.push({ label: '🎲 التحدّي العشوائي', active: true });
    else if (state.view === 'assessments') items.push({ label: '📊 التقييمات والشارات', active: true });
    else if (state.view === 'map') items.push({ label: '🗺️ خريطة اكتشافاتي', active: true });
    else if (state.view === 'about') items.push({ label: 'ℹ️ عن المشروع', active: true });
    else if (state.view === 'teacher') items.push({ label: '🛡️ لوحة المعلم', active: true });
    else if (state.view === 'search') items.push({ label: '🔍 البحث والعلماء', active: true });
    else {
      const st = getStage(state.stageId);
      const gr = getGrade(state.stageId, state.gradeId);
      const un = getUnit(state.stageId, state.gradeId, state.unitId);
      const sc = getScientist(state.scientistId);
      if (st) items.push({ label: st.name, action: 'grades', active: state.view === 'grades' });
      if (gr) items.push({ label: gr.name, action: 'units', active: state.view === 'units' });
      if (state.view === 'gradeQuiz') items.push({ label: '🏆 مراجعة الصف الشاملة', active: true });
      if (un) items.push({ label: un.title.split(':')[0], action: 'scientists', active: state.view === 'scientists' });
      if (state.view === 'unitQuiz') items.push({ label: '📝 اختبار الوحدة', active: true });
      if (state.view === 'lesson') {
        const les = (db.lessons || []).find(l => l.id === state.lessonId);
        items.push({ label: les ? les.title : 'الدرس', active: true });
      }
      if (state.view === 'detail' && sc) items.push({ label: sc.nameAr, active: true });
      if (state.view === 'virtualLab' && sc) {
        items.push({ label: sc.nameAr, action: 'detail', active: false });
        items.push({ label: '🧪 المعمل الافتراضي', active: true });
      }
    }
    inner.innerHTML = items.map((it, i) => {
      const sep = i > 0 ? `<span class="text-slate-400 mx-0.5">‹</span>` : '';
      if (it.active || !it.action) return `${sep}<span class="text-emerald-300 font-extrabold px-2 py-0.5 rounded-md bg-white/10">${esc(it.label)}</span>`;
      return `${sep}<button type="button" data-bc="${it.action}" class="bc-btn text-slate-200 hover:text-white px-2 py-0.5 rounded-md hover:bg-white/10 font-bold">${esc(it.label)}</button>`;
    }).join('');
    inner.querySelectorAll('.bc-btn').forEach(btn => btn.addEventListener('click', () => {
      const act = btn.dataset.bc;
      if (act === 'stages') goToStages();
      else if (act === 'grades') goToGrades(state.stageId);
      else if (act === 'units') goToUnits(state.stageId, state.gradeId);
      else if (act === 'scientists') goToScientists(state.stageId, state.gradeId, state.unitId);
      else if (act === 'detail' && state.scientistId) goToDetail(state.scientistId, 'gate');
    }));
  }

  // =========================================================
  // PHASE 1 & 2: STUDENT STAGE/GRADE PERSONALIZATION + KID-FRIENDLY HOME
  // =========================================================
  function getStudentStageLabel() {
    const st = progress.studentStageId ? getStage(progress.studentStageId) : null;
    const gr = (st && progress.studentGradeId) ? getGrade(st.id, progress.studentGradeId) : null;
    if (gr && st) return `${st.name} • ${gr.name}`;
    if (st) return st.name;
    return '';
  }

  function getDailyScientist() {
    const all = db.scientists || [];
    if (!all.length) return null;
    let pool = all;
    if (progress.studentGradeId) {
      const byGrade = all.filter(s => s.gradeId === progress.studentGradeId);
      if (byGrade.length) pool = byGrade;
    } else if (progress.studentStageId) {
      const byStage = all.filter(s => s.stageId === progress.studentStageId);
      if (byStage.length) pool = byStage;
    }
    const now = new Date();
    const daySeed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 37 + now.getDate();
    return pool[daySeed % pool.length];
  }

  function populateProfileGrades(stageId, selectedGradeId = '') {
    const sel = document.getElementById('studentGradeSelect');
    const hiddenStage = document.getElementById('studentStageInput');
    if (hiddenStage) hiddenStage.value = stageId || 'primary';
    document.querySelectorAll('.pick-stage-btn').forEach(btn => {
      const active = btn.dataset.pickStage === (stageId || 'primary');
      btn.classList.toggle('border-[#10B981]', active);
      btn.classList.toggle('bg-emerald-50/70', active);
      btn.classList.toggle('ring-2', active);
      btn.classList.toggle('ring-emerald-300', active);
    });
    if (!sel) return;
    const st = getStage(stageId || 'primary') || db.stages[0];
    if (!st) return;
    sel.innerHTML = `<option value="" ${!selectedGradeId ? 'selected' : ''}>كل صفوف ${esc(st.name)}</option>` +
      st.grades.map(g => `<option value="${g.id}" ${g.id === selectedGradeId ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
  }

  function openProfileModal(isFirstVisit = false) {
    const modal = document.getElementById('studentNameModal');
    if (!modal) return;
    const nameInp = document.getElementById('studentNameInput');
    const titleEl = document.getElementById('studentNameModalTitle');
    if (nameInp) nameInp.value = progress.studentName || '';
    if (titleEl) titleEl.textContent = isFirstVisit ? 'أهلًا بك يا بطل العلوم!' : 'تعديل اسمك ومرحلتك الدراسية';
    const initStage = progress.studentStageId || 'primary';
    populateProfileGrades(initStage, progress.studentGradeId || '');
    modal.classList.remove('hidden');
  }

  function renderStagesView() {
    const rank = getRankInfo();
    const overallPct = getOverallCompletionPct();
    const favScis = (progress.favorites || []).map(id => getScientist(id)).filter(Boolean);
    const recentScis = progress.unlockedIds.slice(-6).reverse().map(id => getScientist(id)).filter(Boolean);
    const badges = window.PDJourney ? window.PDJourney.computeBadges(db, progress) : [];
    const earnedBadges = badges.filter(b => b.unlocked).length;
    const dailySci = getDailyScientist();
    const dailyDone = dailySci && progress.unlockedIds.includes(dailySci.id);
    const studentStageLabel = getStudentStageLabel();
    const myStageObj = progress.studentStageId ? getStage(progress.studentStageId) : null;
    const myGradeObj = (myStageObj && progress.studentGradeId) ? getGrade(myStageObj.id, progress.studentGradeId) : null;
    const dailyScopeLabel = myGradeObj ? myGradeObj.short : (myStageObj ? myStageObj.name : 'كل المراحل');

    const quickFilterChips = [
      { key: 'physics',   label: '⚡ الفيزياء' },
      { key: 'chemistry', label: '⚗️ الكيمياء' },
      { key: 'biology',   label: '🧬 الأحياء' },
      { key: 'space',     label: '🔭 الفلك' },
      { key: 'geology',   label: '🌋 الأرض' },
      { key: 'favorites', label: '⭐ المفضلة' }
    ];

    // Put student's selected stage first in the 2-card grid on mobile so their stage is always right in front of them
    const orderedStages = db.stages.slice().sort((a, b) => {
      if (progress.studentStageId) {
        if (a.id === progress.studentStageId) return -1;
        if (b.id === progress.studentStageId) return 1;
      }
      return 0;
    });

    return `
      <section class="fade-in space-y-6">
        <!-- Compact Friendly Welcome Bar (1 Simple Row — Never Blocks the Stages!) -->
        <div class="hero-arena rounded-3xl px-4 py-3.5 sm:px-6 sm:py-4 text-white shadow-lg border-2 border-[#10B981]/35">
          <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-[#F59E0B] text-[#0F294A] flex items-center justify-center text-2xl shadow shrink-0">👋</div>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h1 class="text-base sm:text-xl font-black text-white">
                    أهلًا يا <span class="text-[#FBBF24]">${esc(progress.studentName || 'بطل العلوم')}</span>!
                  </h1>
                  ${studentStageLabel ? `
                    <span class="text-[11px] font-black bg-[#10B981]/25 text-emerald-100 border border-emerald-400/40 px-2.5 py-0.5 rounded-full">
                      🎓 ${esc(studentStageLabel)}
                    </span>` : ''}
                  <button id="editNameBtn" type="button" class="text-[11px] font-extrabold text-amber-200 hover:text-white underline">
                    ${progress.studentName ? '✏️ تعديل الاسم والمرحلة' : '✏️ اكتب اسمك واختار مرحلتك'}
                  </button>
                </div>
                <p class="text-xs text-slate-200 font-semibold mt-0.5">اختار مرحلتك أو اضغط على صفّك الدراسي بالأسفل وابدأ فورًا!</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${myGradeObj ? `
                <button id="goToMyStageBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5">
                  <span>🚀</span> افتح ${esc(myGradeObj.short)}
                </button>` : (myStageObj ? `
                <button id="goToMyStageBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5">
                  <span>🚀</span> افتح ${esc(myStageObj.name)}
                </button>` : '')}
              ${progress.lastVisited ? `
                <button id="continueLastBtn" type="button" class="btn-3d btn-3d-white px-3.5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5">
                  <span>▶️</span> كمّل آخر درس
                </button>` : ''}
            </div>
          </div>
        </div>

        <!-- 1. STAGES FIRST! Big, Clear Educational Stages + 1-Tap Direct Grade Buttons -->
        <div class="space-y-3">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h2 class="text-lg sm:text-2xl font-black text-navy-800 flex items-center gap-2">
              <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white text-base flex items-center justify-center shadow-sm">1</span>
              اختر مرحلتك أو اضغط على صفّك الدراسي
            </h2>
            <span class="text-xs font-bold text-slate-500">منهج العلوم المصري 2026/2027</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            ${orderedStages.map((stage) => {
              const total = db.scientists.filter(s => s.stageId === stage.id).length;
              const unlocked = db.scientists.filter(s => s.stageId === stage.id && progress.unlockedIds.includes(s.id)).length;
              const pct = total ? Math.round((unlocked / total) * 100) : 0;
              const isPrimary = stage.id === 'primary';
              const worldIcon = isPrimary ? '🌱' : '🔭';
              const isMyStage = progress.studentStageId === stage.id;
              return `
                <div class="game-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 ${isMyStage ? 'ring-4 ring-[#10B981]/30 border-[#10B981]' : ''}">
                  <div class="space-y-3.5">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <div class="flex items-center gap-2">
                        <span class="w-12 h-12 rounded-2xl bg-gradient-to-br ${stage.accentBg} text-white text-2xl flex items-center justify-center shadow-md">${worldIcon}</span>
                        <div>
                          <div class="flex items-center gap-2 flex-wrap">
                            <h3 class="text-xl sm:text-2xl font-black text-navy-800">${stage.name}</h3>
                            ${isMyStage ? `<span class="text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full">⭐ مرحلتك</span>` : ''}
                          </div>
                          <p class="text-xs text-slate-500 font-bold mt-0.5">${isPrimary ? 'الصف الرابع • الخامس • السادس الابتدائي' : 'الصف الأول • الثاني • الثالث الإعدادي'}</p>
                        </div>
                      </div>
                      <span class="text-xs font-black px-3 py-1 rounded-full border ${stage.badgeColor}">⭐ ${unlocked}/${total}</span>
                    </div>

                    <!-- 1-Tap Direct Grade Buttons (Saves a Step for Students!) -->
                    <div class="bg-[#F6FAFD] border border-slate-200/80 rounded-2xl p-3 space-y-2">
                      <div class="text-xs font-extrabold text-slate-600">👇 اضغط على صفّك للدخول مباشرةً:</div>
                      <div class="grid grid-cols-3 gap-2">
                        ${stage.grades.map(g => {
                          const isMyGrade = progress.studentGradeId === g.id;
                          const cleanShort = g.short.replace(/\s*\(.*?\)/g, '');
                          return `
                            <button type="button" data-direct-stage="${stage.id}" data-direct-grade="${g.id}"
                              class="direct-grade-btn py-2.5 px-2 rounded-xl font-black text-xs sm:text-sm text-center transition border-2 ${
                                isMyGrade
                                  ? 'btn-3d btn-3d-gold'
                                  : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-[#10B981] text-navy-800 shadow-sm'
                              }">
                              ${isMyGrade ? '⭐ ' : ''}${esc(cleanShort)}
                            </button>`;
                        }).join('')}
                      </div>
                    </div>

                    <div class="space-y-1">
                      <div class="flex justify-between text-[11px] font-bold text-slate-500">
                        <span>تقدمك في المرحلة</span>
                        <span class="font-latin text-[#0D9488]">${pct}%</span>
                      </div>
                      <div class="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div class="h-full bg-gradient-to-l from-[#10B981] to-[#0D9488] rounded-full transition-all" style="width:${pct}%"></div>
                      </div>
                    </div>
                  </div>

                  <button type="button" data-stage-id="${stage.id}" class="stage-card btn-3d ${isPrimary ? 'btn-3d-gold' : 'btn-3d-emerald'} w-full py-3 px-4 rounded-2xl flex items-center justify-between text-sm font-black">
                    <span>📚 عرض كل صفوف ${stage.name}</span>
                    <span>←</span>
                  </button>
                </div>`;
            }).join('')}
          </div>
        </div>

        <!-- 2. PLAY & DAILY CHALLENGE (Right Below Stages — Big Visual Cards) -->
        <div class="space-y-3 pt-1">
          <h2 class="text-lg sm:text-xl font-black text-navy-800 flex items-center gap-2">
            <span class="w-8 h-8 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-amber-500 text-[#0F294A] text-sm font-black flex items-center justify-center shadow-sm">2</span>
            العب وتحدَّ نفسك
          </h2>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <!-- Stage-Personalized Daily Quest Card -->
            ${dailySci ? `
              <div class="lg:col-span-5 hero-arena text-white rounded-3xl p-5 border-2 border-[#F59E0B]/60 shadow-lg flex flex-col justify-between gap-4">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <span class="text-xs font-black bg-[#F59E0B] text-[#0F294A] px-3 py-1 rounded-full">🎯 تحدّي اليوم (${esc(dailyScopeLabel)})</span>
                  ${dailyDone ? `<span class="text-xs font-black text-emerald-300">✓ أنجزته اليوم!</span>` : `<span class="text-xs font-black text-amber-200">+30 نقطة هدية</span>`}
                </div>
                <div class="flex items-center gap-3.5">
                  <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#FBBF24] shrink-0 bg-navy-900 shadow-md">
                    ${renderAvatar(dailySci, 'w-full h-full')}
                  </div>
                  <div class="flex-1 min-w-0 text-right">
                    <div class="text-base sm:text-lg font-black text-white">${esc(dailySci.nameAr)}</div>
                    <div class="text-xs text-emerald-200 font-bold mt-0.5 line-clamp-2">${esc(dailySci.title)}</div>
                  </div>
                </div>
                <button id="dailyQuestBtn" type="button" data-daily-sci="${dailySci.id}" class="btn-3d btn-3d-gold w-full py-3 rounded-2xl text-sm font-black">
                  🚀 ابدأ تحدّي اليوم ←
                </button>
              </div>` : ''}

            <!-- 3 Simple Big Game / Explore Buttons -->
            <div class="${dailySci ? 'lg:col-span-7' : 'lg:col-span-12'} grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <button id="randomChallengeBtn" type="button" class="game-card rounded-3xl p-4 sm:p-5 text-center flex flex-col items-center justify-between gap-2.5 bg-amber-50/50 border-amber-200">
                <span class="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FBBF24] to-[#F59E0B] text-[#0F294A] text-3xl flex items-center justify-center shadow">🎲</span>
                <div>
                  <div class="text-base font-black text-navy-800">التحدّي العشوائي</div>
                  <p class="text-xs text-slate-500 font-bold mt-0.5">خمّن العالم من الأدلة واكسب نقاط</p>
                </div>
                <span class="btn-3d btn-3d-gold w-full py-2 rounded-xl text-xs font-black">العب الآن ←</span>
              </button>

              <button id="homeGamesHubBtn" type="button" class="game-card rounded-3xl p-4 sm:p-5 text-center flex flex-col items-center justify-between gap-2.5 bg-emerald-50/50 border-emerald-200">
                <span class="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white text-3xl flex items-center justify-center shadow">🎮</span>
                <div>
                  <div class="text-base font-black text-navy-800">ساحة الألعاب</div>
                  <p class="text-xs text-slate-500 font-bold mt-0.5">5 ألعاب مسلّية: عجلة، ذاكرة، سرعة</p>
                </div>
                <span class="btn-3d btn-3d-emerald w-full py-2 rounded-xl text-xs font-black">افتح الألعاب ←</span>
              </button>

              <button id="homeMapBtn" type="button" class="game-card rounded-3xl p-4 sm:p-5 text-center flex flex-col items-center justify-between gap-2.5 bg-sky-50/50 border-sky-200">
                <span class="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-600 text-white text-3xl flex items-center justify-center shadow">🗺️</span>
                <div>
                  <div class="text-base font-black text-navy-800">خريطة العلماء</div>
                  <p class="text-xs text-slate-500 font-bold mt-0.5">شاهد كل العلماء الـ ${db.scientists.length} في مكان واحد</p>
                </div>
                <span class="btn-3d btn-3d-sky w-full py-2 rounded-xl text-xs font-black">افتح الخريطة ←</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 3. SIMPLE QUICK SEARCH (Clean White Card) -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h2 class="text-base sm:text-lg font-black text-navy-800 flex items-center gap-2">
              <span>🔍</span> ابحث عن عالم أو درس بسرعة
            </h2>
            <button id="showAllBtn" type="button" class="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-black text-[#0D9488]">
              عرض كل العلماء (${db.scientists.length}) ←
            </button>
          </div>
          <div class="flex gap-2">
            <input id="homeSearchInput" type="text" value="${esc(state.searchQuery)}" placeholder="اكتب اسم العالم أو التجربة (مثل: نيوتن، الضوء، الكهرباء)..."
              class="flex-1 rounded-2xl bg-[#F6FAFD] border-2 border-slate-200 text-[#0F294A] placeholder-slate-400 px-4 py-3 text-sm font-bold focus:outline-none focus:border-[#0D9488]" />
            <button id="homeSearchBtn" type="button" class="btn-3d btn-3d-emerald px-5 py-3 rounded-2xl text-sm font-black shrink-0">ابحث</button>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-bold text-slate-500 ml-1">تصفّح حسب المجال:</span>
            ${quickFilterChips.map(ch => `
              <button type="button" data-home-filter="${ch.key}" class="home-domain-chip px-3 py-1.5 rounded-full bg-[#F6FAFD] hover:bg-emerald-50 border border-slate-200 hover:border-[#10B981] text-xs font-extrabold text-navy-800 transition">
                ${ch.label}
              </button>`).join('')}
          </div>
        </div>

        <!-- 4. MY PROGRESS & BADGES SUMMARY (Simple & Calm at the Bottom) -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 shadow-sm space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div class="flex items-center gap-3">
              <span class="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 text-2xl flex items-center justify-center">🏆</span>
              <div>
                <h2 class="text-base sm:text-lg font-black text-navy-800">إنجازاتي وشاراتي — ${rank.title}</h2>
                <p class="text-xs font-bold text-slate-500">${rank.next}</p>
              </div>
            </div>
            <button id="homeAssessmentsBtn" type="button" class="btn-3d btn-3d-navy px-4 py-2 rounded-2xl text-xs font-black">
              🏆 عرض شاراتي وتقييماتي (${earnedBadges}/${badges.length}) ←
            </button>
          </div>

          <div class="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full xp-bar-fill rounded-full transition-all duration-500" style="width:${Math.max(4, overallPct)}%"></div>
          </div>

          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="bg-[#F6FAFD] rounded-2xl p-3 border border-slate-200">
              <div class="text-lg sm:text-xl font-black text-amber-600 font-latin">${progress.points}</div>
              <div class="text-xs text-slate-600 font-bold">⭐ نقاطي</div>
            </div>
            <div class="bg-[#F6FAFD] rounded-2xl p-3 border border-slate-200">
              <div class="text-lg sm:text-xl font-black text-[#0D9488] font-latin">${progress.unlockedIds.length}/${db.scientists.length}</div>
              <div class="text-xs text-slate-600 font-bold">🔬 علماء اكتشفتهم</div>
            </div>
            <div class="bg-[#F6FAFD] rounded-2xl p-3 border border-slate-200">
              <div class="text-lg sm:text-xl font-black text-sky-600 font-latin">${(progress.completedLabs || []).length}</div>
              <div class="text-xs text-slate-600 font-bold">🧪 تجارب نفّذتها</div>
            </div>
          </div>

          ${(favScis.length > 0 || recentScis.length > 0) ? `
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              ${favScis.length > 0 ? `<span class="text-xs font-black text-amber-700">⭐ المفضلة:</span>` + favScis.slice(0, 4).map(s => `<button type="button" data-quick-sci="${s.id}" class="quick-sci-btn px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-extrabold text-navy-800">⭐ ${esc(s.nameAr)}</button>`).join('') : ''}
              ${recentScis.length > 0 ? `<span class="text-xs font-black text-emerald-700 mr-2">📜 آخر ما فتحته:</span>` + recentScis.slice(0, 4).map(s => `<button type="button" data-quick-sci="${s.id}" class="quick-sci-btn px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-extrabold text-navy-800">${esc(s.nameAr)}</button>`).join('') : ''}
            </div>` : ''}
        </div>

        ${window.PDMediaLib ? window.PDMediaLib.renderAttachmentCards(
          window.PDMediaLib.getAssetsFor(db, 'general'),
          '📚 مكتبة المعلم (فيديوهات وملفات تعليمية إضافية)'
        ) : ''}

        <!-- Quiet Bottom Bar for Teacher & Project Info (Keeps Student Screen Super Clean!) -->
        <div class="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
          <button id="homeDemoBtn" type="button" class="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 text-slate-600 font-bold">🎤 جولة العرض السريع</button>
          <button id="homeAboutBtn" type="button" class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-bold">ℹ️ عن المشروع والفريق</button>
          <button id="homeTeacherBtn" type="button" class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-bold">🔐 لوحة المعلم</button>
        </div>
      </section>`;
  }

  // =========================================================
  // GRADES, UNITS, LESSONS & SCIENTISTS LIST VIEWS (Gamified)
  // =========================================================
  function renderGradesView() {
    const stage = getStage(state.stageId);
    if (!stage) return renderStagesView();
    return `
      <section class="fade-in space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div class="space-y-1.5">
            <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
              <span>→</span> رجوع للمراحل الدراسية
            </button>
            <h2 class="text-xl sm:text-2xl font-black text-navy-800">🎯 اختر صفّك الدراسي — ${stage.name}</h2>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          ${stage.grades.map((grade, i) => {
            const total = db.scientists.filter(s => s.gradeId === grade.id).length;
            const unlocked = db.scientists.filter(s => s.gradeId === grade.id && progress.unlockedIds.includes(s.id)).length;
            const pct = total ? Math.round((unlocked / total) * 100) : 0;
            const t1Count = grade.units.filter(u => (u.term || 1) === 1).length;
            const t2Count = grade.units.filter(u => u.term === 2).length;
            return `
              <div data-card-grade="${grade.id}" class="grade-card-box game-card cursor-pointer rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="w-11 h-11 rounded-2xl bg-gradient-to-br ${stage.accentBg} text-white font-latin font-black text-lg flex items-center justify-center shadow-sm">${i + 1}</span>
                    <span class="text-xs font-black px-3 py-1 rounded-full border ${stage.badgeColor}">⭐ ${unlocked}/${total} عالم</span>
                  </div>
                  <h3 class="text-xl font-black text-navy-800">${grade.name}</h3>
                  <div class="flex flex-wrap gap-1.5 text-xs font-bold">
                    <span class="px-2.5 py-1 rounded-xl bg-sky-50 text-sky-800 border border-sky-200">📘 ترم أول (${t1Count} وحدات)</span>
                    <span class="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">📗 ترم ثانٍ (${t2Count} وحدات)</span>
                  </div>
                  <div class="space-y-1">
                    <div class="flex justify-between text-[11px] font-bold text-slate-500"><span>تقدمك</span><span class="font-latin text-[#0D9488]">${pct}%</span></div>
                    <div class="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-[#10B981] rounded-full" style="width:${pct}%"></div></div>
                  </div>
                </div>
                <div class="space-y-2 pt-3 border-t border-slate-100">
                  <button type="button" data-grade-id="${grade.id}" class="grade-card btn-3d btn-3d-emerald w-full py-3 rounded-2xl text-xs sm:text-sm font-black">📚 افتح وحدات الصف ←</button>
                  <button type="button" data-grade-quiz="${grade.id}" class="grade-quiz-btn w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-navy-800 text-xs font-black">🏆 اختبار مراجعة الصف</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      </section>`;
  }

  function renderUnitsView() {
    const stage = getStage(state.stageId);
    const grade = getGrade(state.stageId, state.gradeId);
    if (!stage || !grade) return renderStagesView();
    const t1Units = grade.units.filter(u => (u.term || 1) === 1);
    const t2Units = grade.units.filter(u => u.term === 2);
    const activeUnits = state.selectedTerm === 2 ? t2Units : t1Units;

    return `
      <section class="fade-in space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
                <span>→</span> صفوف ${stage.name}
              </button>
              <button id="backToHomeShortcutBtn" type="button" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-800 text-xs font-bold">
                🏠 المراحل
              </button>
            </div>
            <h2 class="text-xl sm:text-2xl font-black text-navy-800">📚 ${grade.name} — اختر الترم ثم اضغط على الوحدة</h2>
          </div>
          <button type="button" id="gradeReviewShortcutBtn" class="btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs font-black">🏆 اختبار مراجعة الصف</button>
        </div>

        <div class="grid grid-cols-2 gap-3 bg-white p-2 rounded-2xl border-2 border-slate-200 shadow-sm">
          <button type="button" data-select-term="1" class="term-tab-btn py-3.5 px-4 rounded-xl font-black text-sm sm:text-base transition ${state.selectedTerm === 1 ? 'btn-3d btn-3d-navy' : 'text-slate-600 hover:bg-slate-50'}">
            📘 الترم الأول (${t1Units.length} وحدات)
          </button>
          <button type="button" data-select-term="2" class="term-tab-btn py-3.5 px-4 rounded-xl font-black text-sm sm:text-base transition ${state.selectedTerm === 2 ? 'btn-3d btn-3d-emerald' : 'text-slate-600 hover:bg-slate-50'}">
            📗 الترم الثاني (${t2Units.length} وحدات)
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${activeUnits.map((unit, idx) => {
            const list = getScientistsForUnit(unit.id);
            const lessons = getLessonsForUnit(unit.id);
            const unlocked = list.filter(s => progress.unlockedIds.includes(s.id)).length;
            return `
              <div data-card-unit="${unit.id}" class="unit-card-box game-card cursor-pointer rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black px-3 py-1 rounded-full bg-navy-800 text-white">الوحدة ${idx + 1}</span>
                    <span class="text-xs font-bold px-2.5 py-1 rounded-full border ${stage.badgeColor}">
                      ${list.length > 0 ? `👨‍🔬 ${unlocked}/${list.length} عالم` : `📖 ${lessons.length} دروس`}
                    </span>
                  </div>
                  <h3 class="text-lg sm:text-xl font-black text-navy-800">${esc(unit.title)}</h3>
                  <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${esc(unit.desc || '')}</p>
                  <div class="flex flex-wrap gap-1.5 pt-0.5">
                    ${list.length > 0
                      ? list.map(s => isUnlocked(s.id)
                          ? `<span class="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-xl">⭐ ${esc(s.nameAr)}</span>`
                          : `<span class="text-xs font-bold bg-[#F6FAFD] text-navy-800 border border-slate-200 px-2.5 py-1 rounded-xl">👨‍🔬 ${esc(s.nameAr)}</span>`).join('')
                      : `<span class="text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-1 rounded-xl">📘 دروس وتجارب واختبار</span>`}
                  </div>
                </div>
                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button type="button" data-unit-id="${unit.id}" class="unit-card btn-3d btn-3d-emerald flex-1 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🚀 افتح الوحدة ←</button>
                  <button type="button" data-unit-quiz="${unit.id}" class="unit-quiz-btn btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs font-black">📝 اختبار</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      </section>`;
  }

  function renderScientistsView() {
    const stage = getStage(state.stageId);
    const grade = getGrade(state.stageId, state.gradeId);
    const unit = getUnit(state.stageId, state.gradeId, state.unitId);
    if (!stage || !grade || !unit) return renderStagesView();

    const list = getScientistsForUnit(unit.id);
    const lessons = getLessonsForUnit(unit.id);

    return `
      <section class="fade-in space-y-6">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div class="space-y-1.5">
            <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
              <span>→</span> رجوع لوحدات ${grade.name}
            </button>
            <h2 class="text-xl sm:text-2xl font-black text-navy-800">${esc(unit.title)}</h2>
            <p class="text-xs sm:text-sm text-slate-600">${esc(unit.desc || '')}</p>
          </div>
          <button id="openUnitQuizTopBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black">📝 اختبار الوحدة</button>
        </div>

        <!-- Scientists First When Available so Kids Jump Right Into Playing! -->
        <div class="space-y-3">
          <h3 class="text-base sm:text-lg font-black text-navy-800">👨‍🔬 علماء هذه الوحدة (${list.length})</h3>
          ${list.length === 0
            ? `<div class="bg-sky-50 border-2 border-sky-200 rounded-3xl p-5 space-y-2">
                 <div class="text-sm sm:text-base font-black text-navy-800">📘 هذه وحدة دروس وأنشطة عملية ممتعة!</div>
                 <p class="text-xs sm:text-sm text-slate-700 leading-relaxed font-semibold">لا يوجد عالم محدد مقرر في هذه الوحدة بالمنهج — اقرأ ملخص الدرس بالأسفل ثم جرّب «اختبار الوحدة» لتكسب النقاط!</p>
               </div>`
            : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">${list.map((s, i) => renderScientistCard(s, i)).join('')}</div>`}
        </div>

        ${lessons.length > 0 ? `
          <div class="space-y-3">
            <h3 class="text-base sm:text-lg font-black text-navy-800">📖 ملخص دروس الوحدة</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${lessons.map(l => `
                <div class="game-card rounded-3xl p-5 space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <h4 class="text-base font-black text-navy-800">${esc(l.title)}</h4>
                    <button type="button" data-open-lesson="${l.id}" class="open-lesson-btn btn-3d btn-3d-navy px-3.5 py-2 rounded-xl text-xs font-black shrink-0">📖 افتح الدرس ←</button>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    ${(l.concepts || []).map(c => `<span class="px-2.5 py-1 rounded-xl bg-emerald-50 text-[#0D9488] border border-emerald-200 text-xs font-bold">${esc(c)}</span>`).join('')}
                  </div>
                  <p class="text-xs text-slate-600 font-semibold">${esc((l.objectives && l.objectives[0]) || '')}</p>
                </div>`).join('')}
            </div>
          </div>` : ''}
      </section>`;
  }

  function renderLessonView() {
    const les = (db.lessons || []).find(l => l.id === state.lessonId);
    if (!les) return renderStagesView();
    const linkedScis = (les.scientistIds || []).map(id => getScientist(id)).filter(Boolean);
    const grade = (db.grades || []).find(g => g.id === les.gradeId);

    return `
      <section class="fade-in max-w-4xl mx-auto space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
            <span>→</span> رجوع للوحدة
          </button>
          <span class="px-3 py-1 rounded-full bg-navy-800 text-white text-xs font-bold">${grade ? grade.name : ''} • الترم ${les.term || 1}</span>
        </div>

        <div class="bg-white rounded-3xl border-2 border-slate-200 shadow-lg p-6 space-y-5">
          <div>
            <span class="text-xs font-extrabold text-[#0D9488]">📖 ملخص الدرس المبسّط</span>
            <h2 class="text-2xl font-black text-navy-800 mt-1">${esc(les.title)}</h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2">
              <h3 class="text-sm font-black text-emerald-900">🎯 ماذا سنتعلّم؟</h3>
              <ul class="space-y-1.5 text-xs sm:text-sm text-navy-800 font-semibold">
                ${(les.objectives || []).map(o => `<li>• ${esc(o)}</li>`).join('')}
              </ul>
            </div>
            <div class="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2">
              <h3 class="text-sm font-black text-amber-900">🧩 كلمات مهمة</h3>
              <div class="flex flex-wrap gap-2">
                ${(les.concepts || []).map(c => `<span class="px-3 py-1 rounded-xl bg-white border border-amber-300 text-xs font-extrabold text-navy-800">${esc(c)}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="bg-[#F6FAFD] border border-slate-200 rounded-2xl p-4 space-y-2">
            <h3 class="text-sm font-black text-navy-800">🧪 أنشطة وتجارب الدرس</h3>
            <ul class="space-y-1.5 text-xs sm:text-sm text-slate-700 font-semibold">
              ${(les.activities || []).map(a => `<li>• ${esc(a)}</li>`).join('')}
            </ul>
            ${les.experimentNote ? `<p class="text-xs font-bold text-[#0D9488] pt-1">${esc(les.experimentNote)}</p>` : ''}
          </div>

          ${linkedScis.length > 0 ? `
            <div class="space-y-2.5">
              <h3 class="text-sm font-black text-navy-800">👨‍🔬 ابدأ مغامرة العالم المرتبط بالدرس:</h3>
              <div class="flex flex-wrap gap-2.5">
                ${linkedScis.map(s => `
                  <button type="button" data-open-sci="${s.id}" class="lesson-sci-btn btn-3d btn-3d-emerald px-5 py-3 rounded-2xl text-xs sm:text-sm font-black">
                    ${isUnlocked(s.id) ? '⭐' : '🚀'} ${esc(s.nameAr)} ←
                  </button>`).join('')}
              </div>
            </div>` : ''}

          ${window.PDMediaLib ? window.PDMediaLib.renderAttachmentCards(
            window.PDMediaLib.getAssetsFor(db, 'lesson', les.id),
            '🎬 فيديوهات وملفات هذا الدرس'
          ) : ''}

          <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs text-slate-500"><strong>المراجع:</strong> ${(les.references || []).map(r => esc(r.title)).join(' | ')}</div>
            <button id="lessonUnitQuizBtn" type="button" class="btn-3d btn-3d-gold px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">📝 اختبر فهمك في الوحدة</button>
          </div>
        </div>
      </section>`;
  }

  function renderScientistCard(sci, idxInUnit = 0) {
    const grade = getGrade(sci.stageId, sci.gradeId);
    const unlocked = isUnlocked(sci.id);
    const fav = isFavorite(sci.id);
    const mastered = (progress.masteryBadges || []).includes(sci.id);
    const labDone = (progress.completedLabs || []).includes(sci.id);
    const sciPct = getScientistCompletionPct(sci.id);
    const dm = window.PDJourney ? window.PDJourney.domainInfo(sci.domain) : { icon: '🔬', label: sci.field };
    const firstClue = (sci.clues && sci.clues[0]) ? sci.clues[0] : `عالم بارز في ${sci.field}`;

    return `
      <article class="game-card rounded-3xl ${unlocked ? 'border-emerald-300' : 'border-slate-200'} overflow-hidden flex flex-col">
        <div class="relative aspect-square bg-navy-900 overflow-hidden cursor-pointer open-sci-trigger" data-sci-id="${sci.id}">
          ${renderAvatar(sci, 'w-full h-full')}
          <span class="absolute top-3 right-3 text-[11px] font-extrabold ${unlocked ? 'bg-[#10B981] text-white' : 'bg-navy-900/85 text-amber-300 border border-amber-400/40'} px-2.5 py-1 rounded-full shadow-sm">
            ${mastered ? '🎖️ متقن' : (labDone ? '🧪 أنجزت المعمل' : (unlocked ? '⭐ مكتشَف' : `${dm.icon} ${dm.label}`))}
          </span>
          <button type="button" data-fav-sci="${sci.id}" title="حفظ في المفضلة" class="fav-card-btn absolute top-3 left-3 w-9 h-9 rounded-full bg-navy-900/75 text-base flex items-center justify-center hover:scale-110">
            ${fav ? '⭐' : '☆'}
          </button>
          <span class="absolute bottom-3 left-3 text-[11px] font-bold bg-navy-900/85 text-white px-2.5 py-1 rounded-lg">${grade ? esc(grade.short) : esc(sci.years || '')}</span>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-2">
            <div>
              <h3 class="text-lg font-black text-navy-800">${esc(sci.nameAr)}</h3>
              <p class="text-xs font-bold text-[#0D9488] mb-1">${esc(sci.title)}</p>
              <p class="text-xs text-slate-600 line-clamp-2 leading-relaxed">${esc(unlocked ? sci.whoAmI : firstClue)}</p>
            </div>
            <div class="space-y-1 pt-0.5">
              <div class="flex items-center justify-between text-[10px] font-extrabold text-slate-500">
                <span>نسبة تقدمك مع العالم</span>
                <span class="font-latin text-[#0D9488]">${sciPct}%</span>
              </div>
              <div class="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full bg-gradient-to-l from-[#10B981] to-[#0D9488] rounded-full transition-all" style="width:${sciPct}%"></div>
              </div>
            </div>
          </div>
          <div class="space-y-2">
            <button type="button" data-sci-id="${sci.id}" class="open-sci-trigger btn-3d ${unlocked ? 'btn-3d-navy' : 'btn-3d-emerald'} w-full py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-black">
              ${unlocked ? '🚀 افتح مغامرة العالم ←' : '🚀 ابدأ مغامرة العالم ←'}
            </button>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" data-open-vlab="${sci.id}" class="open-vlab-btn py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 text-[11px] font-black">
                🧪 المعمل الافتراضي
              </button>
              <button type="button" data-replay-sci="${sci.id}" class="replay-sci-btn py-2 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-navy-800 text-[11px] font-extrabold">
                🧩 العب اللغز
              </button>
            </div>
          </div>
        </div>
      </article>`;
  }

  // =========================================================
  // INSTANT SEARCH & FILTERS VIEW (Name, Discovery, Field, Grade, Favorites)
  // =========================================================
  function renderSearchView() {
    const q = state.searchQuery.trim().toLowerCase();
    const f = state.searchFilter;
    const grF = state.searchGrade;

    const list = db.scientists.filter(s => {
      const gr = (db.grades || []).find(g => g.id === s.gradeId);
      const un = (db.units || []).find(u => u.id === s.unitId);
      const matchesQ = !q ||
        (s.nameAr || '').toLowerCase().includes(q) ||
        (s.nameEn || '').toLowerCase().includes(q) ||
        (s.field || '').toLowerCase().includes(q) ||
        (s.title || '').toLowerCase().includes(q) ||
        (s.famousExperiment || '').toLowerCase().includes(q) ||
        (s.lessonName || '').toLowerCase().includes(q) ||
        (gr && gr.name.toLowerCase().includes(q)) ||
        (un && un.title.toLowerCase().includes(q));

      if (!matchesQ) return false;
      if (grF !== 'all' && s.gradeId !== grF) return false;
      if (f === 'physics') return s.domain === 'physics';
      if (f === 'chemistry') return s.domain === 'chemistry';
      if (f === 'biology') return s.domain === 'biology';
      if (f === 'space') return s.domain === 'space';
      if (f === 'geology') return s.domain === 'geology';
      if (f === 'unlocked') return progress.unlockedIds.includes(s.id);
      if (f === 'locked') return !progress.unlockedIds.includes(s.id);
      if (f === 'favorites') return isFavorite(s.id);
      return true;
    });

    const filters = [
      ['all', 'الكل'], ['physics', '⚡ الفيزياء'], ['chemistry', '⚗️ الكيمياء'],
      ['biology', '🧬 الأحياء'], ['space', '🔭 الفلك'], ['geology', '🌋 علوم الأرض'],
      ['unlocked', '🔓 مكتشفون'], ['favorites', '⭐ المفضلة']
    ];

    return `
      <section class="fade-in space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <button id="backBtn" type="button" class="text-xs font-bold text-slate-500 hover:text-navy-800 mb-1">→ العودة للرئيسية</button>
            <h2 class="text-xl font-black text-navy-800">🔍 محرك البحث والفلاتر الفورية (${list.length} عالم)</h2>
          </div>
          <div class="flex flex-wrap gap-2">
            <input id="searchPageInput" type="text" value="${esc(state.searchQuery)}" placeholder="الاسم، الاكتشاف، التخصص، الوحدة..."
              class="w-full sm:w-64 rounded-xl bg-white border border-slate-300 px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#10B981]" />
            <select id="searchGradeSelect" aria-label="تصفية حسب الصف" class="rounded-xl bg-white border border-slate-300 px-3 py-2.5 text-xs sm:text-sm font-bold text-navy-800">
              <option value="all" ${grF === 'all' ? 'selected' : ''}>جميع الصفوف (6)</option>
              ${(db.grades || []).map(g => `<option value="${g.id}" ${grF === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          ${filters.map(([k, lbl]) => `
            <button type="button" data-sfilter="${k}" class="sfilter-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
              f === k ? 'bg-navy-800 text-white border-navy-800 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }">${lbl}</button>
          `).join('')}
        </div>

        ${list.length === 0
          ? `<div class="bg-white rounded-2xl border p-8 text-center text-slate-500 font-bold">لا توجد نتائج مطابقة للبحث أو الفلتر المختار.</div>`
          : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">${list.map((s, i) => renderScientistCard(s, i)).join('')}</div>`}
      </section>`;
  }

  // =========================================================
  // SCENE 2 EMBEDDED CHALLENGE RENDERER (5 GENUINE MECHANICS)
  // =========================================================
  function renderScene2Challenge(sci) {
    if (!state.challenge || state.challenge.sciId !== sci.id) {
      prepareScientistChallenge(sci);
    }
    const ch = state.challenge;
    const clues = (sci.clues && sci.clues.length) ? sci.clues : [sci.title];
    const hasVault = Boolean(sci.vault && sci.vault.sentence && sci.vault.answer);
    const hasTimeline = Array.isArray(sci.timeline) && sci.timeline.length >= 3;
    const blurClass = ch.solved ? 'mystery-clear' : (ch.cluesRevealed === 1 ? 'mystery-blur-3' : (ch.cluesRevealed === 2 ? 'mystery-blur-2' : 'mystery-blur-1'));
    const potentialPts = ch.gameType === 'detective' ? (ch.cluesRevealed === 1 ? 30 : (ch.cluesRevealed === 2 ? 20 : 15)) : 25;

    const modeTabs = [
      { id: 'detective', label: '🔍 أدلة تدريجية' },
      ...(hasVault ? [{ id: 'vault', label: '🔐 فك الرموز' }] : []),
      ...(hasTimeline ? [{ id: 'order', label: '⏳ ترتيب زمني' }] : []),
      { id: 'match', label: '🔗 مطابقة علمية' },
      { id: 'fix', label: '✏️ تصحيح خطأ' }
    ];

    let innerBody = '';
    if (ch.solved) {
      innerBody = `
        <div class="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-6 text-center space-y-4 fade-in">
          <div class="inline-block bg-[#F59E0B] text-navy-900 font-black text-xs px-4 py-1.5 rounded-full">🎉 أحسنت يا مكتشف! +${ch.earnedPts} نقطة</div>
          <h3 class="text-2xl font-black text-navy-800">${esc(sci.nameAr)}</h3>
          <p class="text-sm font-bold text-[#0D9488]">${esc(sci.title)}</p>
          <p class="text-xs text-slate-700 bg-white rounded-xl p-3 border border-emerald-200 leading-relaxed">${esc(sci.famousExperiment || sci.whoAmI)}</p>
          <div class="flex flex-wrap justify-center gap-2.5">
            <button type="button" data-journey-scene="meet" class="journey-next-btn glow-pulse px-6 py-3 rounded-2xl bg-[#0D9488] hover:bg-[#10B981] text-white text-sm font-black shadow-lg">
              🎙️ التالي: المشهد 3 — لقاء العالم ←
            </button>
            <button id="replayChallengeAgainBtn" type="button" class="px-4 py-3 rounded-2xl bg-white border border-slate-300 text-navy-800 text-xs font-bold">🔄 جرّب تحديًا بنمط آخر</button>
          </div>
        </div>`;
    } else if (ch.gameType === 'vault' && hasVault) {
      const vaultOpts = shuffle(sci.vault.options || [sci.vault.answer]);
      innerBody = `
        <div class="space-y-4">
          <div class="bg-navy-900 text-white rounded-2xl p-5">
            <span class="text-[11px] font-extrabold text-amber-300">🔐 فك رموز خزنة الاكتشاف (+25 نقطة)</span>
            <p class="text-base sm:text-lg font-extrabold mt-2 leading-relaxed">${esc(sci.vault.sentence)}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${vaultOpts.map(opt => `<button type="button" data-vault-opt="${esc(opt)}" class="vault-opt-btn py-3.5 px-4 rounded-2xl bg-[#F6FAFD] hover:bg-emerald-50 border-2 border-slate-200 hover:border-[#0D9488] text-navy-800 font-extrabold text-sm">${esc(opt)}</button>`).join('')}
          </div>
        </div>`;
    } else if (ch.gameType === 'order' && ch.orderItems.length >= 2) {
      innerBody = `
        <div class="space-y-3">
          <div class="text-xs font-black text-navy-800">⏳ رتّب المحطات الزمنية لـ «${esc(sci.nameAr)}» من الأقدم (1) إلى الأحدث (${ch.orderItems.length}) ثم اضغط تحقّق (+25 نقطة):</div>
          <div class="space-y-2">
            ${ch.orderItems.map((it, idx) => `
              <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6FAFD] border border-slate-200">
                <div class="flex items-center gap-2.5 flex-1 min-w-0">
                  <span class="w-7 h-7 rounded-lg bg-navy-800 text-white text-xs font-latin font-black flex items-center justify-center shrink-0">${idx + 1}</span>
                  <span class="text-xs sm:text-sm font-bold text-navy-800 leading-snug">${esc(it.event)}</span>
                </div>
                <div class="flex gap-1 shrink-0">
                  <button type="button" data-ch-up="${idx}" ${idx === 0 ? 'disabled' : ''} class="ch-up-btn w-7 h-7 rounded-lg bg-white border border-slate-300 disabled:opacity-35 font-black text-xs">↑</button>
                  <button type="button" data-ch-down="${idx}" ${idx === ch.orderItems.length - 1 ? 'disabled' : ''} class="ch-down-btn w-7 h-7 rounded-lg bg-white border border-slate-300 disabled:opacity-35 font-black text-xs">↓</button>
                </div>
              </div>`).join('')}
          </div>
          <button id="chCheckOrderBtn" type="button" class="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#10B981] text-white text-xs sm:text-sm font-black">✓ تحقّق من الترتيب</button>
        </div>`;
    } else if (ch.gameType === 'match') {
      innerBody = `
        <div class="space-y-3">
          <div class="text-xs font-black text-navy-800">🔗 مطابقة البطاقة العلمية (+25 نقطة): اضغط على عنصر من اليمين ثم ما يطابقه من اليسار (${ch.matchSolvedPairs.length}/${ch.matchLeft.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-2">
              ${ch.matchLeft.map(l => {
                const done = ch.matchSolvedPairs.includes(l.id);
                const sel = ch.matchSelectedLeft === l.id;
                return `<button type="button" data-mleft="${l.id}" ${done ? 'disabled' : ''} class="ch-mleft-btn w-full text-right p-3 rounded-xl border-2 text-xs font-black transition ${
                  done ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : (sel ? 'bg-navy-800 border-navy-800 text-white' : 'bg-[#F6FAFD] border-slate-200 hover:border-navy-600 text-navy-800')
                }">${done ? '✅ ' : '📌 '}${esc(l.label)}</button>`;
              }).join('')}
            </div>
            <div class="space-y-2">
              ${ch.matchRight.map(r => {
                const done = ch.matchSolvedPairs.includes(r.id);
                return `<button type="button" data-mright="${r.id}" ${done ? 'disabled' : ''} class="ch-mright-btn w-full text-right p-3 rounded-xl border-2 text-xs font-bold transition ${
                  done ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-white border-slate-200 hover:border-[#0D9488] text-navy-800'
                }">${done ? '✓ ' : ''}${esc(r.label)}</button>`;
              }).join('')}
            </div>
          </div>
        </div>`;
    } else if (ch.gameType === 'fix') {
      innerBody = `
        <div class="space-y-4">
          <div class="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 space-y-1.5">
            <span class="text-[11px] font-black text-rose-700">✏️ تصحيح خطأ علمي (+25 نقطة)</span>
            <p class="text-sm sm:text-base font-black text-navy-800 leading-relaxed">«${esc(ch.fixStatement)}»</p>
            <p class="text-xs text-slate-600 font-semibold">اختر التصحيح العلمي الصحيح بدلاً من «${esc(ch.fixWrong)}»:</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${ch.fixOptions.map(opt => `<button type="button" data-ch-fix="${esc(opt)}" class="ch-fix-btn text-right py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 border-2 border-slate-200 hover:border-[#0D9488] text-navy-800 font-extrabold text-xs sm:text-sm">${esc(opt)}</button>`).join('')}
          </div>
        </div>`;
    } else {
      innerBody = `
        <div class="space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-extrabold text-navy-800">🔍 تحدّي الأدلة التدريجية (الجائزة: +${potentialPts} نقطة)</span>
            ${ch.cluesRevealed < clues.length ? `<button id="revealNextClueBtn" type="button" class="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-extrabold">💡 دليل إضافي (${ch.cluesRevealed}/${clues.length})</button>` : ''}
          </div>
          <div class="space-y-2">
            ${clues.slice(0, ch.cluesRevealed).map((c, i) => `
              <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs sm:text-sm font-bold text-navy-800 fade-in">
                <span class="inline-block w-5 h-5 rounded bg-[#F59E0B] text-navy-900 text-center text-xs font-black ml-2">${i + 1}</span>${esc(c)}
              </div>`).join('')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${ch.options.map(opt => {
              const isW = ch.wrongIds.includes(opt.id);
              return `<button type="button" data-guess-id="${opt.id}" ${isW ? 'disabled' : ''} class="guess-btn py-3 px-4 rounded-2xl font-extrabold text-sm border-2 text-right transition ${isW ? 'bg-rose-50 border-rose-200 text-rose-400 line-through' : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-[#0D9488] text-navy-800'}">${esc(opt.nameAr)}</button>`;
            }).join('')}
          </div>
        </div>`;
    }

    return `
      <div class="fade-in space-y-4">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <span class="text-xs font-black bg-amber-100 text-amber-900 px-3 py-1 rounded-full">🧩 خطوة 2: العب واكتشف سر العالم!</span>
          <div class="flex items-center flex-wrap gap-2">
            <div class="flex flex-wrap bg-white border border-slate-200 rounded-xl p-1 gap-1 text-[11px] font-extrabold">
              ${modeTabs.map(mt => `
                <button type="button" data-switch-game="${mt.id}" class="switch-game-btn px-2.5 py-1 rounded-lg ${ch.gameType === mt.id ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-50'}">${mt.label}</button>
              `).join('')}
            </div>
            ${!ch.solved ? `<button type="button" data-journey-scene="discovery" class="journey-next-btn px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#0D9488] text-xs font-black">📖 تخطّي واقرأ القصة ←</button>` : ''}
          </div>
        </div>

        <div class="bg-white rounded-3xl border-2 border-slate-200 shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div class="md:col-span-4 bg-navy-900 p-6 flex flex-col items-center justify-center gap-3 text-center">
            <div class="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl overflow-hidden border-4 ${ch.solved ? 'border-[#10B981]' : 'border-[#F59E0B]/70'} relative shadow-xl">
              ${renderAvatar(sci, 'w-full h-full', ch.gameType === 'detective' ? blurClass : (ch.solved ? 'mystery-clear' : ''))}
              ${!ch.solved && ch.gameType === 'detective' ? `<div class="absolute inset-0 flex items-center justify-center"><div class="w-12 h-12 rounded-2xl bg-[#F59E0B] text-navy-900 text-2xl font-black flex items-center justify-center shadow-lg">؟</div></div>` : ''}
            </div>
            <p class="text-xs text-slate-200 font-semibold">${ch.solved ? `🎉 فتحت بطاقة ${esc(sci.nameAr)}!` : 'حل اللغز لتكسب نقاطًا أو اضغط تخطّي لقراءة القصة بحرية'}</p>
          </div>
          <div class="md:col-span-8 p-5 sm:p-6 flex flex-col justify-center">${innerBody}</div>
        </div>
      </div>`;
  }

  // =========================================================
  // 6-SCENE SCIENTIST JOURNEY VIEW
  // =========================================================
  function renderDetailView() {
    const sci = getScientist(state.scientistId);
    if (!sci) return renderStagesView();
    const stage = getStage(sci.stageId);
    const grade = getGrade(sci.stageId, sci.gradeId);
    const unit = getUnit(sci.stageId, sci.gradeId, sci.unitId);
    const expCfg = (db.experiments || {})[sci.labId || sci.id] || (db.experiments || {}).none;
    const labDone = (progress.completedLabs || []).includes(sci.id);
    const mastered = (progress.masteryBadges || []).includes(sci.id);
    const fav = isFavorite(sci.id);
    const dm = window.PDJourney ? window.PDJourney.domainInfo(sci.domain) : { icon: '🔬', label: sci.field };
    const hasCustomVideo = Boolean((sci.videoUrl && sci.videoUrl.trim()) || sci.hasLocalIntroVideo);
    const hasExpVideo = Boolean((sci.expVideoUrl && sci.expVideoUrl.trim()) || sci.hasLocalExpVideo);
    const voiceInfo = av.getVoiceStatusSummary(sci);

    const jScenes = [
      { id: 'gate',        icon: '🚪', label: '1. البداية' },
      { id: 'challenge',   icon: '🧩', label: '2. اللعبة' },
      { id: 'meet',        icon: '🎙️', label: '3. اسمعني' },
      { id: 'discovery',   icon: '🎁', label: '4. الأسرار' },
      { id: 'lab',         icon: '🧪', label: '5. التجربة' },
      { id: 'certificate', icon: '🏅', label: '6. شهادتي' }
    ];

    const sceneOrder = ['gate', 'challenge', 'meet', 'discovery', 'lab', 'certificate'];
    const curIdx = sceneOrder.indexOf(state.sciScene);

    let sceneBodyHtml = '';

    if (state.sciScene === 'gate') {
      sceneBodyHtml = window.PDJourney
        ? window.PDJourney.renderDiscoveryGateCard(sci, grade, unit, renderAvatar, isUnlocked(sci.id))
        : '';
    } else if (state.sciScene === 'challenge') {
      sceneBodyHtml = renderScene2Challenge(sci);
    } else if (state.sciScene === 'meet') {
      const script = window.PDJourney ? window.PDJourney.buildInterviewScript(sci) : [];
      sceneBodyHtml = `
        <div class="space-y-5 fade-in">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-black bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">🎙️ المشهد 3 من 6: لقاء العالم — ميزة «العالم يتحدث»</span>
            <button type="button" data-journey-scene="discovery" class="journey-next-btn px-4 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-black">التالي: اكتشاف العالم ←</button>
          </div>

          <div id="videoStageCard" class="bg-navy-900 text-white rounded-3xl shadow-xl overflow-hidden border border-navy-700">
            <div class="px-4 sm:px-6 py-3 bg-black/35 border-b border-white/10 flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-2">
                <span id="liveDot" class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span class="text-xs sm:text-sm font-extrabold">🎙️ مقابلة علمية حية مع ${esc(sci.nameAr)}</span>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                ${hasCustomVideo ? `
                  <div class="flex bg-white/10 rounded-lg p-0.5 text-[11px] font-bold">
                    <button type="button" id="useStoryVideoBtn" class="px-2.5 py-1 rounded-md ${!av.engine.useCustomVideo ? 'bg-[#10B981] text-white' : 'text-slate-300'}">اللقاء الصوتي</button>
                    <button type="button" id="useCustomVideoBtn" class="px-2.5 py-1 rounded-md ${av.engine.useCustomVideo ? 'bg-[#10B981] text-white' : 'text-slate-300'}">فيديو العالم المرفوع</button>
                  </div>` : ''}
                <span id="videoSceneBadge" class="text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-full">جاهز للتشغيل</span>
              </div>
            </div>

            ${hasCustomVideo && av.engine.useCustomVideo ? `
              <div id="introVideoMount" class="aspect-video w-full bg-black flex items-center justify-center">
                ${sci.videoUrl ? av.getEmbedVideoHtml(sci.videoUrl, sci.image || '') : '<span class="text-xs text-slate-300 font-bold">جارٍ تحميل فيديو العالم...</span>'}
              </div>
            ` : `
              <div class="p-5 sm:p-6 space-y-5">
                <div class="flex flex-col sm:flex-row items-center gap-5">
                  <div class="relative shrink-0">
                    <div class="speaking-aura w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 border-[#10B981]/60 shadow-2xl bg-navy-900">
                      ${renderAvatar(sci, 'w-full h-full cinema-portrait')}
                    </div>
                    <div id="waveBox" class="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-navy-900/95 border border-emerald-400/50 px-3 py-1 rounded-full flex items-center gap-1 h-7 shadow-lg">
                      <span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span>
                    </div>
                  </div>
                  <div class="flex-1 text-center sm:text-right space-y-2.5">
                    <div class="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[11px] font-bold">
                      <span class="bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full">${dm.icon} ${esc(sci.field)} • ${esc(sci.years || '')}</span>
                      <span class="bg-white/10 text-slate-200 px-2.5 py-0.5 rounded-full">${sci.imageType === 'historical' ? '🖼️ صورة تاريخية' : '🎨 رسم توضيحي تعليمي'}</span>
                    </div>
                    <h3 class="text-xl sm:text-2xl font-black">${esc(sci.nameAr)} <span class="text-xs font-latin text-slate-300 font-semibold">(${esc(sci.nameEn || '')})</span></h3>
                    <p class="text-xs sm:text-sm text-emerald-300 font-bold">${esc(sci.title)}</p>
                    <div class="bg-black/50 border border-white/15 rounded-2xl p-4 text-right min-h-[82px] flex items-center">
                      <p id="cinemaSubtitle" class="text-xs sm:text-sm font-bold text-white leading-relaxed">${esc((script[0] && script[0].text) || sci.whoAmI)}</p>
                    </div>
                  </div>
                </div>

                <!-- Audio Progress & Full Controls (Play / Pause / Resume / Replay / Stop) -->
                <div class="space-y-3 pt-3 border-t border-white/10">
                  <div class="flex items-center gap-3">
                    <div class="flex-1 h-2 rounded-full bg-white/15 overflow-hidden"><div id="videoProgressFill" class="h-full bg-gradient-to-l from-[#10B981] to-[#F59E0B] transition-all" style="width:0%"></div></div>
                    <span id="videoTimeLabel" class="text-[11px] font-latin text-slate-300 font-bold">00:00 / 00:45</span>
                  </div>
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                      <button id="playPauseBtn" type="button" class="btn-3d btn-3d-emerald px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5">
                        <span id="playBtnText">▶ تشغيل المقابلة الصوتية</span>
                      </button>
                      <button id="replaySpeechBtn" type="button" class="btn-3d btn-3d-gold px-3.5 py-2 rounded-2xl text-xs font-black">🔁 إعادة الاستماع</button>
                      <button id="stopSpeechBtn" type="button" class="px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-bold">⏹ إيقاف</button>
                    </div>
                    <div class="text-[11px] font-bold ${voiceInfo.type === 'recorded' ? 'text-emerald-300' : (voiceInfo.type === 'tts' ? 'text-sky-200' : 'text-amber-300')}">${voiceInfo.label}</div>
                  </div>

                  <!-- Synchronized Interactive Interview Transcript -->
                  <div class="pt-2 space-y-2">
                    <div class="text-[11px] font-black text-slate-300">📜 نص المقابلة العلمية المتزامن (اضغط على أي فقرة للاستماع منها مباشرةً):</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      ${script.map((line, i) => `
                        <button type="button" data-script-idx="${i}" class="transcript-line text-right p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition">
                          <div class="text-[10px] font-black text-emerald-300 mb-0.5">${i + 1}. ${esc(line.label)}</div>
                          <p class="text-[11px] leading-relaxed line-clamp-3">${esc(line.text)}</p>
                        </button>`).join('')}
                    </div>
                  </div>
                </div>
              </div>`}
          </div>
        </div>`;
    } else if (state.sciScene === 'discovery') {
      const apps = (sci.dailyLifeApps && typeof sci.dailyLifeApps === 'object')
        ? sci.dailyLifeApps
        : { tech: sci.realLife, medicine: 'تطبيقات علمية وصحية متعددة', industry: 'تطوير الصناعات الحديثة', daily: sci.realLife };
      const problemSolved = window.PDJourney ? window.PDJourney.formatProblemSolved(sci) : (sci.famousExperiment || sci.title);
      if (!progress.openedStoryCards || typeof progress.openedStoryCards !== 'object') progress.openedStoryCards = {};
      const openedSet = new Set(progress.openedStoryCards[sci.id] || [0]);
      const storyCards = [
        {
          idx: 0, icon: '👤', badge: 'السر 1', title: `من هو ${sci.nameAr}؟`,
          color: 'from-sky-500 to-navy-800', border: 'border-sky-300', bg: 'bg-sky-50/70',
          body: `
            <p class="text-sm text-navy-800 font-semibold leading-loose">${esc(sci.whoAmI)}</p>
            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-sky-200/70 text-xs">
              <div><span class="text-slate-500 block">الموطن والحقبة:</span><strong class="text-navy-800">${esc(sci.origin || '')} (${esc(sci.years || '')})</strong></div>
              <div><span class="text-slate-500 block">التكريم العلمي:</span><strong class="text-[#0D9488]">${esc(sci.honor || sci.title)}</strong></div>
            </div>`
        },
        {
          idx: 1, icon: '💡', badge: 'السر 2', title: 'كيف بدأت شرارة الفضول لديه؟',
          color: 'from-amber-500 to-orange-500', border: 'border-amber-300', bg: 'bg-amber-50/75',
          body: `<p class="text-sm text-navy-800 font-semibold leading-loose">${esc(sci.howStarted || 'بدأت رحلته بالملاحظة العلمية الدقيقة وطرح الأسئلة الفضولية حول الظواهر الطبيعية.')}</p>`
        },
        {
          idx: 2, icon: '🔬', badge: 'السر 3', title: 'ما اكتشافه؟ وما المشكلة التي حلّها؟',
          color: 'from-[#10B981] to-[#0D9488]', border: 'border-emerald-300', bg: 'bg-emerald-50/70',
          body: `
            <div class="p-3 rounded-xl bg-white border border-emerald-200 text-xs sm:text-sm text-navy-800 font-bold leading-relaxed mb-2.5">
              🧩 <strong>المشكلة التي حلّها:</strong> ${esc(problemSolved)}
            </div>
            <ul class="space-y-1.5 text-xs sm:text-sm text-slate-800 font-semibold">
              ${(sci.achievements || []).map(a => `<li class="flex items-start gap-2"><span class="mt-2 w-2 h-2 rounded-full bg-[#10B981] shrink-0"></span><span>${esc(a)}</span></li>`).join('')}
            </ul>`
        },
        {
          idx: 3, icon: '🌍', badge: 'السر 4', title: 'كيف نستخدم اكتشافه في حياتنا اليوم؟',
          color: 'from-teal-600 to-sky-600', border: 'border-teal-300', bg: 'bg-teal-50/70',
          body: `
            <p class="text-xs sm:text-sm text-navy-800 font-bold leading-relaxed mb-3">${esc(sci.realLife)}</p>
            <div id="dailyLifeSection" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div class="bg-white rounded-xl border border-slate-200 p-3"><strong class="text-sky-700 block mb-0.5">💻 التكنولوجيا</strong>${esc(apps.tech)}</div>
              <div class="bg-white rounded-xl border border-slate-200 p-3"><strong class="text-rose-700 block mb-0.5">🏥 الطب والصحة</strong>${esc(apps.medicine)}</div>
              <div class="bg-white rounded-xl border border-slate-200 p-3"><strong class="text-amber-700 block mb-0.5">🏭 الصناعة والهندسة</strong>${esc(apps.industry)}</div>
              <div class="bg-white rounded-xl border border-slate-200 p-3"><strong class="text-[#0D9488] block mb-0.5">🏠 الحياة اليومية</strong>${esc(apps.daily)}</div>
            </div>`
        },
        {
          idx: 4, icon: '✨', badge: 'السر 5', title: 'معلومة مدهشة + رابط المنهج المصري',
          color: 'from-indigo-600 to-navy-800', border: 'border-indigo-300', bg: 'bg-indigo-50/60',
          body: `
            <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-navy-800 font-bold leading-relaxed mb-2.5">
              🌟 <strong>هل تعلم؟</strong> ${esc(sci.funFact || sci.honor || '')}
            </div>
            <div class="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <strong class="text-navy-800">📚 ارتباطه بالمنهج المصري 2026/2027:</strong>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${sci.curriculumRole === 'explicit' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}">
                  ${sci.curriculumRole === 'explicit' ? '✅ مذكور صراحةً في المنهج' : '💡 توسّع إثرائي مرتبط بالوحدة'}
                </span>
              </div>
              <p class="text-slate-700 leading-relaxed">${esc(sci.curriculum)}</p>
              ${grade || unit ? `<p class="font-extrabold text-[#0D9488]">📍 ${grade ? esc(grade.name) : ''} ${unit ? '— ' + esc(unit.title) : ''}</p>` : ''}
              <div class="pt-1.5 border-t border-slate-100 text-[11px] text-slate-500">
                <strong>المراجع الموثّقة:</strong>
                ${(sci.references || []).map(r => r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="text-navy-700 underline font-bold mx-1">${esc(r.title)} ↗</a>` : `<span class="mx-1">${esc(r.title)}</span>`).join('•')}
              </div>
            </div>`
        }
      ];
      const openedCount = storyCards.filter(c => openedSet.has(c.idx)).length;
      const storyPct = Math.round((openedCount / storyCards.length) * 100);

      sceneBodyHtml = `
        <div class="space-y-5 fade-in">
          <!-- Interactive Story-Quest Game Header -->
          <div class="hero-arena rounded-3xl p-5 text-white shadow-lg border-2 border-[#10B981]/35 space-y-3">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span class="inline-block text-[11px] font-black bg-[#F59E0B] text-navy-900 px-3 py-0.5 rounded-full mb-1">🎮 المشهد 4 من 6: لعبة أسرار ${esc(sci.nameAr)}</span>
                <h3 class="text-lg sm:text-xl font-black">افتح بطاقات الأسرار الـ 5 لتجمع القصة وتكسب +5 XP عن كل سر!</h3>
              </div>
              <div class="flex items-center gap-2">
                ${openedCount < storyCards.length ? `<button id="revealAllStoryCardsBtn" type="button" class="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-black">📖 افتح الكل للقراءة</button>` : `<span class="px-3.5 py-1.5 rounded-full bg-[#10B981] text-white text-xs font-black">🏆 اكتشفت كل الأسرار!</span>`}
                <button type="button" data-journey-scene="lab" class="journey-next-btn btn-3d btn-3d-gold px-4 py-2 rounded-xl text-xs font-black">التالي: المختبر الذكي ←</button>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="flex-1 h-3 rounded-full bg-navy-900/80 overflow-hidden p-0.5">
                <div class="h-full xp-bar-fill rounded-full transition-all duration-500" style="width:${storyPct}%"></div>
              </div>
              <span class="text-xs font-black font-latin text-[#FBBF24] shrink-0">${openedCount}/${storyCards.length} أسرار (${storyPct}%)</span>
            </div>
          </div>

          <!-- 5 Interactive Unlockable Story Quest Cards -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${storyCards.map(card => {
              const isOpen = openedSet.has(card.idx);
              const spanFull = card.idx >= 2 ? 'md:col-span-2' : '';
              if (!isOpen) {
                return `
                  <button type="button" data-open-story-card="${card.idx}" class="story-secret-btn game-card ${spanFull} text-right rounded-3xl p-5 flex items-center justify-between gap-4 bg-gradient-to-l from-white to-[#F6FAFD]">
                    <div class="flex items-center gap-3.5">
                      <span class="w-14 h-14 rounded-2xl bg-gradient-to-br ${card.color} text-white text-2xl flex items-center justify-center shadow-md shrink-0">${card.icon}</span>
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">🔒 ${card.badge}</span>
                          <span class="text-[11px] font-black text-[#0D9488]">+5 XP</span>
                        </div>
                        <h4 class="text-base sm:text-lg font-black text-navy-800 mt-1">${esc(card.title)}</h4>
                        <p class="text-xs text-slate-500 font-bold">اضغط هنا لفتح هذا السر واكتشاف المعلومة!</p>
                      </div>
                    </div>
                    <span class="btn-3d btn-3d-gold px-3.5 py-2 rounded-xl text-xs font-black shrink-0">افتح 🔓</span>
                  </button>`;
              }
              return `
                <div class="${spanFull} pop-in bg-white rounded-3xl border-2 ${card.border} p-5 shadow-sm space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                      <span class="w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} text-white text-xl flex items-center justify-center shadow-sm shrink-0">${card.icon}</span>
                      <h4 class="text-base font-black text-navy-800">${esc(card.title)}</h4>
                    </div>
                    <span class="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">✓ تم الاكتشاف</span>
                  </div>
                  <div class="${card.bg} rounded-2xl p-4 border ${card.border}/40">${card.body}</div>
                </div>`;
            }).join('')}
          </div>

          <!-- Interactive Timeline -->
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-3 shadow-sm">
            <h4 class="text-base font-black text-navy-800">⏳ الخط الزمني التفاعلي لمحطات ${esc(sci.nameAr)}</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              ${(sci.timeline || []).map((t, idx) => `
                <button type="button" data-tl-idx="${idx}" class="timeline-item ${idx === 0 ? 'active bg-emerald-50 border-emerald-300' : 'bg-[#F6FAFD] border-slate-200'} text-right p-3.5 rounded-2xl border-2 transition hover:border-emerald-400">
                  <div class="flex items-center gap-2 mb-1.5">
                    <span class="timeline-dot w-3 h-3 rounded-full bg-navy-800 shrink-0"></span>
                    <span class="text-xs font-black text-[#0D9488] font-latin">${esc(t.year)}</span>
                  </div>
                  <p class="text-xs font-bold text-navy-800 leading-relaxed">${esc(t.event)}</p>
                </button>`).join('')}
            </div>
          </div>

          <!-- Personal Note -->
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-4 space-y-2 shadow-sm">
            <h4 class="text-xs sm:text-sm font-black text-navy-800">📝 ملاحظتي الشخصية حول ${esc(sci.nameAr)} (تُحفظ محليًا)</h4>
            <div class="flex gap-2">
              <input id="sciNoteInput" type="text" value="${esc(progress.notes[sci.id] || '')}" placeholder="اكتب فكرة تذكّرك باكتشاف ${esc(sci.nameAr)}..."
                class="flex-1 rounded-2xl border-2 border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold focus:border-[#0D9488] outline-none" />
              <button id="saveSciNoteBtn" type="button" class="btn-3d btn-3d-navy px-4 py-2 rounded-2xl text-xs font-black shrink-0">حفظ</button>
            </div>
          </div>

          ${window.PDMediaLib ? window.PDMediaLib.renderAttachmentCards(
            window.PDMediaLib.getAssetsFor(db, 'scientist', sci.id),
            '📎 ملفات وفيديوهات إضافية مرفوعة لهذا العالم'
          ) : ''}

          <!-- Local Grounded Exploration Assistant -->
          ${window.PDJourney ? window.PDJourney.renderAssistantWidget(sci) : ''}
        </div>`;
    } else if (state.sciScene === 'lab') {
      sceneBodyHtml = `
        <div class="space-y-5 fade-in">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-black bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">🔬 المشهد 5 من 6: المختبر الذكي — مختبر الاكتشاف</span>
            <div class="flex items-center gap-2">
              <button type="button" data-journey-scene="quiz" class="journey-next-btn btn-3d btn-3d-gold px-3.5 py-1.5 rounded-xl text-xs font-black">📝 اختبر فهمك</button>
              <button type="button" data-journey-scene="certificate" class="journey-next-btn btn-3d btn-3d-navy px-4 py-1.5 rounded-xl text-xs font-black">التالي: شهادة الاكتشاف ←</button>
            </div>
          </div>

          <!-- Mandatory Student Safety Reminder Banner -->
          <div class="bg-amber-50 border-2 border-[#F59E0B] rounded-2xl p-4 flex items-start gap-3 shadow-sm">
            <span class="text-2xl shrink-0" aria-hidden="true">🛡️</span>
            <div class="space-y-0.5">
              <div class="text-xs sm:text-sm font-black text-amber-950">تذكير بسلامة الطالب في المختبر الذكي</div>
              <p class="text-xs text-amber-900 font-semibold leading-relaxed">
                جميع التجارب هنا <strong>محاكاة علمية افتراضية آمنة 100%</strong> للتجريب والاستنتاج. يُمنع إجراء تجارب كهربائية أو كيميائية أو حرارية أو إشعاعية خطرة في المنزل دون إشراف مباشر من المعلم أو ولي الأمر.
              </p>
            </div>
          </div>

          <!-- Experiment Pedagogical Card + Prominent Enter Virtual Lab CTA -->
          <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-4 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span class="text-xs font-extrabold text-[#0D9488]">🔬 التجربة العلمية المرتبطة بالعالم</span>
                <h3 class="text-lg sm:text-xl font-black text-navy-800">${esc(expCfg.title)}</h3>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                <span id="labCompleteBadge" class="${labDone ? '' : 'hidden'} px-3 py-1.5 rounded-full bg-[#F59E0B] text-navy-900 text-xs font-black">🏆 تجربة مكتملة (+25 XP)</span>
                <button type="button" id="enterVirtualLabHeroBtn" data-open-vlab="${esc(sci.id)}" class="open-vlab-btn btn-3d btn-3d-emerald glow-pulse px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 shadow-md">
                  <span>🧪</span>
                  <span>ادخل المعمل الافتراضي – Enter Virtual Lab</span>
                </button>
              </div>
            </div>
            <p class="text-xs sm:text-sm text-slate-700 font-semibold">${esc(sci.famousExperiment || expCfg.goal)}</p>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div class="p-3.5 rounded-2xl bg-[#F6FAFD] border border-slate-200 space-y-1.5">
                <div class="font-black text-navy-800">🧰 الأدوات المستخدمة</div>
                <ul class="space-y-1 text-slate-700">${(expCfg.tools || []).map(t => `<li>• ${esc(t)}</li>`).join('') || '<li>أدوات المحاكاة التفاعلية</li>'}</ul>
              </div>
              <div class="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
                <div class="font-black text-emerald-900">📋 خطوات التجربة</div>
                <ol class="space-y-1 text-slate-700 list-decimal list-inside">${(expCfg.steps || []).map(st => `<li>${esc(st)}</li>`).join('') || `<li>${esc(expCfg.goal)}</li>`}</ol>
              </div>
              <div class="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div class="font-black text-amber-900">💡 التفسير العلمي</div>
                <p class="text-slate-700 leading-relaxed">${esc(expCfg.explanation || expCfg.goal)}</p>
              </div>
            </div>
          </div>

          <!-- Interactive Simulation Lab -->
          <div class="glass-card rounded-3xl border-2 border-emerald-200 overflow-hidden">
            <div class="bg-gradient-to-l from-[#10B981] via-[#0D9488] to-[#0F294A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs sm:text-sm font-black">🧪 ${esc(expCfg.goal)}</div>
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" data-open-vlab="${esc(sci.id)}" class="open-vlab-btn px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black">🖥️ وضع المعمل الكامل</button>
                <div class="flex bg-black/25 p-1 rounded-xl gap-1 text-xs font-extrabold">
                  <button type="button" data-lab-tab="game" class="lab-tab-btn px-3 py-1.5 rounded-lg ${state.labSubTab === 'game' ? 'bg-[#F59E0B] text-navy-900' : 'text-white/85'}">🎮 المحاكاة التفاعلية</button>
                  <button type="button" data-lab-tab="video" class="lab-tab-btn px-3 py-1.5 rounded-lg ${state.labSubTab === 'video' ? 'bg-white text-navy-900' : 'text-white/85'}">🎬 فيديو المعلم ${hasExpVideo ? '✓' : ''}</button>
                </div>
              </div>
            </div>
            ${state.labSubTab === 'video' ? `
              <div class="p-5 bg-[#F6FAFD]">
                ${hasExpVideo ? `
                  <div id="expVideoMount" class="aspect-video w-full max-w-3xl mx-auto rounded-2xl overflow-hidden bg-black shadow-lg flex items-center justify-center">
                    ${sci.expVideoUrl ? av.getEmbedVideoHtml(sci.expVideoUrl, sci.image || '') : '<span class="text-xs text-slate-300">جارٍ تحميل فيديو التجربة...</span>'}
                  </div>
                ` : `
                  <div class="text-center py-8 space-y-3">
                    <div class="text-3xl">🎬</div>
                    <p class="text-xs sm:text-sm font-bold text-slate-600">لم يرفع المعلم فيديو محليًا مخصصًا بعد — يمكنك مشاهدة فيديو YouTube الموثّق بالأسفل أو تشغيل المحاكاة الآن.</p>
                    <button type="button" data-lab-tab="game" class="lab-tab-btn btn-3d btn-3d-emerald px-5 py-2 rounded-xl text-xs font-black">🎮 العودة للمحاكاة التفاعلية</button>
                  </div>`}
              </div>
            ` : `<div id="interactiveLabRoot" class="p-3 sm:p-5 bg-[#F6FAFD]"></div>`}
          </div>

          <!-- Verified YouTube Experiment Videos Section (youtube-nocookie.com, 16:9, no autoplay) -->
          ${window.PDExpVideos ? window.PDExpVideos.renderStudentExpVideosSection(db, sci) : ''}
        </div>`;
    } else if (state.sciScene === 'certificate') {
      sceneBodyHtml = window.PDJourney
        ? window.PDJourney.renderCertificateCard(sci, progress, dm, getStudentStageLabel())
        : '';
    } else if (state.sciScene === 'quiz') {
      sceneBodyHtml = `
        <div class="space-y-4 fade-in">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-black bg-amber-100 text-amber-900 px-3 py-1 rounded-full">📝 اختبر فهمك حول ${esc(sci.nameAr)}</span>
            <button type="button" data-journey-scene="certificate" class="journey-next-btn px-4 py-1.5 rounded-xl bg-navy-800 text-white text-xs font-black">🏅 اعرض شهادة الاكتشاف ←</button>
          </div>
          <div id="scientistQuizMount"></div>
        </div>`;
    }

    const sciPct = getScientistCompletionPct(sci.id);

    return `
      <section class="fade-in space-y-5">
        <!-- Top Action Bar -->
        <div class="flex items-center justify-between flex-wrap gap-2 no-print">
          <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
            <span>→</span> رجوع إلى ${unit ? esc(unit.title.split(':')[0]) : 'الوحدة'}
          </button>
          <div class="flex items-center gap-2 flex-wrap">
            <button type="button" data-open-vlab="${esc(sci.id)}" class="open-vlab-btn btn-3d btn-3d-emerald px-3.5 py-2 rounded-xl text-xs font-black">
              🧪 ادخل المعمل الافتراضي
            </button>
            <button id="toggleFavDetailBtn" type="button" class="px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold ${fav ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-white border-slate-200 text-slate-700'}">
              ${fav ? '⭐ في المفضلة' : '☆ أضف للمفضلة'}
            </button>
            <button type="button" data-journey-scene="quiz" class="journey-next-btn px-3.5 py-2 rounded-xl ${state.sciScene === 'quiz' ? 'bg-navy-800 text-white' : 'btn-3d btn-3d-gold'} text-xs font-black">
              📝 اختبار سريع
            </button>
            <span class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0D9488] text-xs font-black font-latin" title="نسبة تقدمك مع هذا العالم">تقدّم ${sciPct}%</span>
            ${mastered ? `<span class="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black">🎖️ متقن</span>` : ''}
            <span class="text-xs font-bold px-3 py-1.5 rounded-full border ${stage ? stage.badgeColor : ''}">${grade ? esc(grade.name) : ''}</span>
          </div>
        </div>

        <!-- 6-Scene Guided Journey Stepper (Big Clear Buttons!) -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-3.5 shadow-sm no-print">
          <div class="flex items-center justify-between mb-2.5 px-1 flex-wrap gap-1">
            <span class="text-xs sm:text-sm font-black text-navy-800">🧭 خطوات مغامرة «${esc(sci.nameAr)}» — اضغط على أي خطوة:</span>
          </div>
          <div class="grid grid-cols-3 lg:grid-cols-6 gap-2">
            ${jScenes.map(js => `
              <button type="button" data-journey-scene="${js.id}" class="journey-step-btn ${state.sciScene === js.id ? 'active shadow-md' : 'bg-[#F6FAFD] text-navy-800 hover:bg-emerald-50 border-slate-200'} border-2 rounded-2xl px-2.5 py-3 text-xs font-black transition flex items-center justify-center gap-1.5">
                <span class="text-base leading-none">${js.icon}</span><span class="truncate">${js.label}</span>
              </button>`).join('')}
          </div>
        </div>

        <!-- Active Scene Body -->
        ${sceneBodyHtml}

        <!-- Bottom Scene Prev / Next Navigation -->
        ${curIdx >= 0 ? `
          <div class="flex items-center justify-between gap-3 pt-2 no-print">
            ${curIdx > 0
              ? `<button type="button" data-journey-scene="${sceneOrder[curIdx - 1]}" class="journey-next-btn btn-3d btn-3d-white px-5 py-3 rounded-2xl text-xs sm:text-sm font-black">→ الخطوة السابقة</button>`
              : `<span></span>`}
            ${curIdx < sceneOrder.length - 1
              ? `<button type="button" data-journey-scene="${sceneOrder[curIdx + 1]}" class="journey-next-btn btn-3d btn-3d-emerald px-6 py-3 rounded-2xl text-xs sm:text-sm font-black">الخطوة التالية ←</button>`
              : `<span></span>`}
          </div>` : ''}
      </section>`;
  }

  // =========================================================
  // DEDICATED FULL-SCREEN VIRTUAL SCIENCE LABORATORY STUDIO
  // =========================================================
  function renderVirtualLabStudioView() {
    const sci = getScientist(state.scientistId);
    if (!sci) return renderStagesView();
    const grade = getGrade(sci.stageId, sci.gradeId);
    const unit = getUnit(sci.stageId, sci.gradeId, sci.unitId);
    const expCfg = (db.experiments || {})[sci.labId || sci.id] || (db.experiments || {}).needs_review || (db.experiments || {}).none;
    const sciPct = getScientistCompletionPct(sci.id);
    const skill = (window.PDLabs && window.PDLabs.getLabSkillInfo) ? window.PDLabs.getLabSkillInfo(progress) : { title: 'عالم معمل 🚀', level: 1 };
    const dm = window.PDJourney ? window.PDJourney.domainInfo(sci.domain) : { icon: '🔬', label: sci.field };

    return `
      <section class="fade-in space-y-4">
        <!-- Studio Top Navigation & Skill Bar -->
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <button id="vlabBackToSciBtn" type="button" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">
              <span>→</span> صفحة العالم (${esc(sci.nameAr)})
            </button>
            <button id="vlabBackToUnitBtn" type="button" class="px-3 py-2 rounded-xl bg-[#F6FAFD] hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-extrabold">
              📚 ${unit ? esc(unit.title.split(':')[0]) : 'الوحدة الدراسية'}
            </button>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-black">
              ${dm.icon} ${esc(skill.title)}
            </span>
            <span class="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-black">
              تقدمك مع ${esc(sci.nameAr)}: <strong id="vlabSciProgressPct" class="font-latin">${sciPct}%</strong>
            </span>
            <button id="vlabOpenQuizBtn" type="button" class="btn-3d btn-3d-gold px-3.5 py-1.5 rounded-xl text-xs font-black">📝 اختبار العالم</button>
            <button id="vlabOpenBadgesBtn" type="button" class="px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-black">🏆 شارات المعامل</button>
          </div>
        </div>

        <!-- Safety & Curriculum Strip -->
        <div class="bg-amber-50/90 border-2 border-[#F59E0B] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
          <div class="flex items-start sm:items-center gap-2.5">
            <span class="text-xl shrink-0">🛡️</span>
            <p class="text-xs text-amber-950 font-bold leading-relaxed">
              <strong>تذكير بسلامة الطالب:</strong> أنت الآن داخل معمل علوم افتراضي آمن 100% — نفّذ الخطوات بنفسك ولا تُجرِ التجارب الخطرة منزليًا دون إشراف معلمك.
            </p>
          </div>
          ${grade ? `<span class="text-[11px] font-black bg-white border border-amber-300 text-navy-800 px-3 py-1 rounded-full shrink-0">📍 ${esc(grade.name)}</span>` : ''}
        </div>

        <!-- Main Dedicated Virtual Laboratory Mount -->
        <div id="virtualLabStudioRoot"></div>

        <!-- Optional Curriculum Reference & Verified Experiment Videos Accordion -->
        <details class="bg-white rounded-3xl border-2 border-slate-200 p-4 sm:p-5 shadow-sm">
          <summary class="cursor-pointer text-xs sm:text-sm font-black text-navy-800 flex items-center justify-between">
            <span>📖 مرجع التجربة في المنهج المصري وفيديوهات الشرح الموثّقة (${esc(expCfg.title)})</span>
            <span class="text-xs font-bold text-[#0D9488]">اضغط للعرض / الإخفاء ▾</span>
          </summary>
          <div class="pt-4 space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div class="p-3.5 rounded-2xl bg-[#F6FAFD] border border-slate-200 space-y-1.5">
                <div class="font-black text-navy-800">🧰 أدوات ومواد التجربة</div>
                <ul class="space-y-1 text-slate-700">${(expCfg.tools || []).map(t => `<li>• ${esc(t)}</li>`).join('')}</ul>
              </div>
              <div class="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
                <div class="font-black text-emerald-900">📚 الارتباط بالمنهج المصري</div>
                <p class="text-slate-700 leading-relaxed font-semibold">${esc(sci.curriculum || expCfg.goal)}</p>
              </div>
              <div class="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div class="font-black text-amber-900">💡 الخلاصة العلمية</div>
                <p class="text-slate-700 leading-relaxed font-semibold">${esc(expCfg.explanation || expCfg.goal)}</p>
              </div>
            </div>
            ${window.PDExpVideos ? window.PDExpVideos.renderStudentExpVideosSection(db, sci) : ''}
          </div>
        </details>
      </section>`;
  }

  function bindVirtualLabStudioEvents() {
    const sci = getScientist(state.scientistId);
    if (!sci) return;
    const backSci = document.getElementById('vlabBackToSciBtn');
    if (backSci) backSci.addEventListener('click', () => goToDetail(sci.id, 'gate'));
    const backUnit = document.getElementById('vlabBackToUnitBtn');
    if (backUnit) backUnit.addEventListener('click', () => goToScientists(sci.stageId, sci.gradeId, sci.unitId));
    const openQuiz = document.getElementById('vlabOpenQuizBtn');
    if (openQuiz) openQuiz.addEventListener('click', () => goToDetail(sci.id, 'quiz'));
    const openBadges = document.getElementById('vlabOpenBadgesBtn');
    if (openBadges) openBadges.addEventListener('click', goToAssessments);

    if (window.PDExpVideos) window.PDExpVideos.bindStudentExpVideosEvents(db, sci, render);
    const expCfg = (db.experiments || {})[sci.labId || sci.id] || (db.experiments || {}).needs_review || (db.experiments || {}).none;
    window.PDLabs.mountInteractiveLab(document.getElementById('virtualLabStudioRoot'), sci, expCfg, {
      showToast,
      savedRecord: (progress.labRecords || {})[sci.id] || null,
      onComplete: (id, card) => recordVirtualLabCompletion(id, card)
    });
  }

  function updateAudioUi() {
    const playBtnText = document.getElementById('playBtnText');
    const waveBox = document.getElementById('waveBox');
    const stageCard = document.getElementById('videoStageCard');
    const sceneBadge = document.getElementById('videoSceneBadge');
    const subtitleEl = document.getElementById('cinemaSubtitle');
    const liveDot = document.getElementById('liveDot');
    const isSpeaking = av.engine.status === 'speaking';
    const isPaused = av.engine.status === 'paused';
    if (playBtnText) playBtnText.textContent = isSpeaking ? '⏸ إيقاف مؤقت' : (isPaused ? '▶ استكمال الاستماع' : '▶ تشغيل المقابلة الصوتية');
    if (waveBox) waveBox.classList.toggle('speaking', isSpeaking);
    if (stageCard) stageCard.classList.toggle('video-playing', isSpeaking);
    if (liveDot) liveDot.className = 'w-2.5 h-2.5 rounded-full ' + (isSpeaking ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500');
    const curScene = av.engine.scenes[av.engine.sceneIndex];
    if (sceneBadge) sceneBadge.textContent = isSpeaking && curScene ? curScene.badge : (isPaused ? 'متوقف مؤقتًا' : 'جاهز للتشغيل');
    if (subtitleEl && curScene) subtitleEl.textContent = curScene.text;

    document.querySelectorAll('.transcript-line').forEach(el => {
      const idx = parseInt(el.dataset.scriptIdx, 10);
      el.classList.toggle('active-line', (isSpeaking || isPaused) && idx === av.engine.sceneIndex);
    });
  }
  av.engine.onUiUpdate = updateAudioUi;

  // =========================================================
  // RANDOM CHALLENGE («تحدّي العلماء | Scientist Challenge»)
  // =========================================================
  function startRandomChallenge() {
    cleanupBeforeNav(); av.sfxClick();
    state.rand.phase = 'intro';
    state.view = 'randomChallenge';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function generateRandomQuestion() {
    const r = state.rand;
    let pool = db.scientists || [];
    if (r.scope === 'stage' && progress.studentStageId) {
      const stagePool = pool.filter(s => s.stageId === progress.studentStageId);
      if (stagePool.length >= 2) pool = stagePool;
    }
    const sci = pool[Math.floor(Math.random() * pool.length)] || db.scientists[0];
    const others = shuffle(db.scientists.filter(s => s.id !== sci.id));
    const types = ['clues', 'discovery', 'reallife', 'truefalse'];
    const qt = types[Math.floor(Math.random() * types.length)];
    const rawClues = (sci.clues && sci.clues.length >= 2)
      ? sci.clues.slice(0, 3)
      : [sci.title, `تخصصه: ${sci.field}`, `أثره في حياتنا: ${sci.realLife}`];

    r.sci = sci;
    r.qType = qt;
    r.clues = rawClues;
    r.cluesShown = r.difficulty === 'easy' ? 2 : 1;
    r.hintShown = false;

    const optCount = r.difficulty === 'hard' ? 4 : (r.difficulty === 'medium' ? 4 : 3);
    const nameOpts = shuffle([sci.nameAr, ...others.slice(0, optCount - 1).map(o => o.nameAr)]);

    if (qt === 'truefalse') {
      const isT = Math.random() > 0.45;
      r.prompt = `صح أم خطأ؟ — اشتهر العالم «${sci.nameAr}» بكونه ${isT ? sci.title : others[0].title}.`;
      r.hint = `تخصصه العلمي: ${sci.field} — الموطن: ${sci.origin}.`;
      r.options = ['صح ✅', 'خطأ ❌'];
      r.correctAnswer = isT ? 'صح ✅' : 'خطأ ❌';
      r.explanation = `${sci.nameAr} (${sci.years}) هو ${sci.title}. ${sci.famousExperiment || ''}`;
    } else if (qt === 'reallife') {
      r.prompt = `تطبيق حياتي: اكتشاف أي عالم نستخدمه اليوم في حياتنا: «${sci.realLife}»؟`;
      r.hint = `تخصصه: ${sci.field} — لقبه: ${sci.title}.`;
      r.options = nameOpts;
      r.correctAnswer = sci.nameAr;
      r.explanation = `الإجابة الصحيحة هي ${sci.nameAr} (${sci.title}) — ${sci.famousExperiment || ''}`;
    } else if (qt === 'clues') {
      r.prompt = `أدلة متتابعة: اقرأ الأدلة وتأمّل الصورة التي تتضح مع كل تلميح — من هو هذا العالم؟`;
      r.hint = `الموطن والحقبة: ${sci.origin} (${sci.years}).`;
      r.options = nameOpts;
      r.correctAnswer = sci.nameAr;
      r.explanation = `إنه العالم ${sci.nameAr} (${sci.title}) — ${sci.famousExperiment || sci.whoAmI}`;
    } else {
      r.prompt = `من أنا؟ — لقبي العلمي «${sci.title}» وتخصصي «${sci.field}». من أكون؟`;
      r.hint = rawClues[0];
      r.options = nameOpts;
      r.correctAnswer = sci.nameAr;
      r.explanation = `إنه العالم ${sci.nameAr} (${sci.years}) — ${sci.famousExperiment || ''}`;
    }
    r.phase = 'play';
    render();
  }

  function renderRandomChallengeView() {
    const r = state.rand;
    const myStage = progress.studentStageId ? getStage(progress.studentStageId) : null;

    if (r.phase === 'intro') {
      return `
        <section class="fade-in max-w-2xl mx-auto space-y-5">
          <button id="backBtn" type="button" class="text-xs font-bold text-slate-500 hover:text-navy-800">→ العودة للرئيسية</button>
          <div class="hero-arena text-white rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl border-2 border-[#10B981]/35">
            <div class="text-6xl float-slow inline-block">🎲</div>
            <div>
              <span class="inline-block px-3.5 py-1 rounded-full bg-[#F59E0B] text-navy-900 text-xs font-black mb-2 font-latin">Scientist Challenge</span>
              <h2 class="text-2xl sm:text-3xl font-black">التحدّي العشوائي — تحدّي العلماء</h2>
            </div>
            <p class="text-sm text-emerald-100/95 leading-relaxed max-w-xl mx-auto font-semibold">
              اختر مستوى الصعوبة وابدأ مغامرة عشوائية بـ 4 أنماط مختلفة (من أنا؟، أدلة متتابعة، تطبيق حياتي، صح أم خطأ) مع صورة ضبابية تتضح تدريجيًا وسلسلة انتصارات!
            </p>

            ${myStage ? `
              <div class="bg-white/10 rounded-2xl p-3 space-y-2 border border-white/15">
                <div class="text-[11px] font-black text-amber-300">🎯 نطاق العلماء في التحدّي:</div>
                <div class="grid grid-cols-2 gap-2">
                  <button type="button" data-rscope="stage" class="rscope-btn py-2 px-3 rounded-xl text-xs font-black transition ${r.scope === 'stage' ? 'bg-[#10B981] text-white shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}">🎓 ${esc(myStage.name)} فقط</button>
                  <button type="button" data-rscope="all" class="rscope-btn py-2 px-3 rounded-xl text-xs font-black transition ${r.scope === 'all' ? 'bg-[#10B981] text-white shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}">🌍 كل العلماء (${db.scientists.length})</button>
                </div>
              </div>` : ''}

            <div class="space-y-2">
              <div class="text-[11px] font-black text-emerald-200">⚡ اختر مستوى الصعوبة:</div>
              <div class="grid grid-cols-3 gap-2.5">
                ${[['easy','🌱 سهل (+15)'],['medium','⚡ متوسط (+25)'],['hard','🔥 متقدم (+35)']].map(([k, l]) => `
                  <button type="button" data-rdiff="${k}" class="rdiff-btn py-3 rounded-2xl text-xs sm:text-sm font-black border-2 transition ${r.difficulty === k ? 'bg-[#10B981] border-emerald-200 text-white shadow-md scale-[1.02]' : 'bg-white/10 border-white/20 text-slate-200 hover:bg-white/15'}">${l}</button>
                `).join('')}
              </div>
            </div>
            <button id="startRandNowBtn" type="button" class="btn-3d btn-3d-gold glow-pulse px-9 py-4 rounded-2xl text-base font-black">🚀 ابدأ التحدّي الآن!</button>
          </div>
        </section>`;
    }

    if (r.phase === 'play') {
      const revealedStep = r.qType === 'clues' ? r.cluesShown : (r.hintShown ? 2 : 1);
      const blurCls = revealedStep >= 3 ? 'mystery-blur-1' : (revealedStep === 2 ? 'mystery-blur-2' : 'mystery-blur-3');
      const clarityPct = revealedStep >= 3 ? 85 : (revealedStep === 2 ? 55 : 25);
      const modeBadges = { clues: '🔍 أدلة متتابعة', discovery: '❓ من أنا؟', reallife: '🌍 تطبيق حياتي', truefalse: '✅ صح أم خطأ' };

      return `
        <section class="fade-in max-w-2xl mx-auto space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <button id="backBtn" type="button" class="text-xs font-bold text-slate-500 hover:text-navy-800">→ الرئيسية</button>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-3 py-1 rounded-full bg-navy-800 text-white text-xs font-black">${modeBadges[r.qType] || 'تحدّي'}</span>
              <span class="px-3 py-1 rounded-full bg-[#F59E0B] text-navy-900 text-xs font-black shadow-sm">🔥 سلسلة انتصارات: ${r.streak}</span>
            </div>
          </div>

          <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 space-y-5 shadow-lg">
            <div class="flex items-center gap-4 bg-gradient-to-l from-[#F6FAFD] to-amber-50/60 border-2 border-amber-200/80 rounded-2xl p-4">
              <div class="w-24 h-24 rounded-2xl overflow-hidden shrink-0 border-4 border-[#F59E0B] bg-navy-900 shadow-md relative">
                ${r.sci ? renderAvatar(r.sci, 'w-full h-full', blurCls) : ''}
                <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-navy-900/85 text-amber-300 text-[10px] font-black font-latin">${clarityPct}%</span>
              </div>
              <div class="flex-1 text-right space-y-2">
                <div class="text-xs font-black text-[#0D9488]">🎲 تحدّي العلماء | Scientist Challenge</div>
                <div class="text-xs font-bold text-slate-600">تتضح الصورة تدريجيًا مع كل دليل تكشفه!</div>
                <div class="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div class="h-full xp-bar-fill rounded-full transition-all duration-500" style="width:${clarityPct}%"></div>
                </div>
              </div>
            </div>

            <h3 class="text-base sm:text-lg font-black text-navy-800 leading-relaxed">${esc(r.prompt)}</h3>

            ${r.qType === 'clues' ? `
              <div class="space-y-2.5">
                ${r.clues.slice(0, r.cluesShown).map((c, i) => `
                  <div class="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-xs sm:text-sm font-bold text-navy-800 pop-in">
                    <span class="inline-block w-6 h-6 rounded-lg bg-[#F59E0B] text-navy-900 text-center text-xs font-black ml-2 leading-6">${i + 1}</span>${esc(c)}
                  </div>`).join('')}
                ${r.cluesShown < r.clues.length ? `
                  <button id="randMoreClueBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2 rounded-2xl text-xs font-black">
                    💡 اكشف الدليل التالي (${r.cluesShown}/${r.clues.length}) لتوضيح الصورة
                  </button>` : ''}
              </div>
            ` : (r.hintShown
              ? `<div class="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-xs sm:text-sm font-bold text-amber-950 pop-in">💡 تلميح: ${esc(r.hint)}</div>`
              : `<button id="showRandHintBtn" type="button" class="btn-3d btn-3d-gold px-4 py-2 rounded-2xl text-xs font-black">💡 اكشف تلميحًا لتوضيح الصورة</button>`)}

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${r.options.map(opt => `<button type="button" data-ropt="${esc(opt)}" class="ropt-btn game-card py-3.5 px-4 rounded-2xl bg-[#F6FAFD] hover:bg-emerald-50 border-2 border-slate-200 hover:border-[#0D9488] text-navy-800 font-black text-sm transition">${esc(opt)}</button>`).join('')}
            </div>
          </div>
        </section>`;
    }

    const rGrade = r.sci ? getGrade(r.sci.stageId, r.sci.gradeId) : null;
    const rUnit = r.sci ? getUnit(r.sci.stageId, r.sci.gradeId, r.sci.unitId) : null;
    return `
      <section class="fade-in max-w-2xl mx-auto">
        <div class="pop-in bg-white rounded-3xl border-4 ${r.isCorrect ? 'border-[#10B981]' : 'border-[#F59E0B]'} p-6 sm:p-7 text-center space-y-4 shadow-xl">
          <div class="w-32 h-32 mx-auto rounded-3xl overflow-hidden border-4 ${r.isCorrect ? 'border-[#10B981]' : 'border-[#F59E0B]'} shadow-lg">
            ${r.sci ? renderAvatar(r.sci, 'w-full h-full mystery-clear') : ''}
          </div>
          <div class="inline-block px-4 py-1.5 rounded-full text-xs sm:text-sm font-black ${r.isCorrect ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'}">
            ${r.isCorrect ? `🎉 إجابة صحيحة! +${r.earnedPts} نقطة • 🔥 سلسلة ${r.streak}` : '💡 تعرّف على التفسير العلمي الصحيح!'}
          </div>
          <h3 class="text-2xl font-black text-navy-800">${esc(r.sci.nameAr)}</h3>
          <p class="text-sm text-slate-700 font-semibold leading-relaxed bg-[#F6FAFD] p-4 rounded-2xl border-2 border-slate-200">${esc(r.explanation)}</p>
          ${rGrade || rUnit ? `
            <div class="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-xs font-extrabold text-emerald-900">
              <span>📚 الارتباط بالمنهج:</span>
              <span>${rGrade ? esc(rGrade.name) : ''}</span>
              ${rUnit ? `<span>•</span><span>${esc(rUnit.title)}</span>` : ''}
            </div>` : ''}
          <div class="flex flex-wrap justify-center gap-2.5 pt-2">
            <button id="randVisitSciBtn" type="button" class="btn-3d btn-3d-navy px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🚀 اكتشف هذا العالم</button>
            <button id="randNextBtn" type="button" class="btn-3d btn-3d-emerald px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🎲 تحدٍ جديد</button>
            <button id="backBtn" type="button" class="btn-3d btn-3d-white px-4 py-2.5 rounded-2xl text-xs font-black">الرئيسية</button>
          </div>
        </div>
      </section>`;
  }

  // =========================================================
  // SCIENTIST MODAL (Teacher Add/Edit — Fixed Term & Domain!)
  // =========================================================
  function populateSelectsForModal(initStage, initGrade, initTerm, initUnit, initLabId) {
    const fStage = document.getElementById('fStage');
    const fGrade = document.getElementById('fGrade');
    const fTerm = document.getElementById('fTerm');
    const fUnit = document.getElementById('fUnit');
    const fLab = document.getElementById('fLabSelect');

    fStage.innerHTML = db.stages.map(s => `<option value="${s.id}" ${s.id === initStage ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    const st = getStage(initStage) || db.stages[0];
    fGrade.innerHTML = st.grades.map(g => `<option value="${g.id}" ${g.id === initGrade ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    const termNum = parseInt(String(initTerm || 1).replace(/\D/g, ''), 10) || 1;
    fTerm.value = String(termNum);
    const gr = getGrade(st.id, initGrade) || st.grades[0];
    const uList = gr.units.filter(u => (u.term || 1) === termNum);
    const finalUnits = uList.length ? uList : gr.units;
    fUnit.innerHTML = finalUnits.map(u => `<option value="${u.id}" ${u.id === initUnit ? 'selected' : ''}>${esc(u.title)}</option>`).join('');

    const labKeys = Object.keys(db.experiments || {});
    fLab.innerHTML = `
      <option value="needs_review" ${initLabId === 'needs_review' ? 'selected' : ''}>⚠️ التجربة تحتاج إلى مراجعة علمية وتوثيق منهجي</option>
      <option value="none" ${initLabId === 'none' ? 'selected' : ''}>🚫 ترك التجربة التفاعلية غير متاحة مؤقتًا</option>
      <option value="generic_observation" ${initLabId === 'generic_observation' ? 'selected' : ''}>🧪 معمل الملاحظة وتسجيل الفرضيات (قالب عام)</option>
      ${labKeys.filter(k => k !== 'none' && k !== 'needs_review' && k !== 'generic_observation').map(k => `
        <option value="${k}" ${initLabId === k ? 'selected' : ''}>🔬 ${esc(db.experiments[k].title)}</option>
      `).join('')}
    `;
  }

  function openScientistModal(sciId = null) {
    av.stop(false);
    const modal = document.getElementById('scientistModal');
    const existing = sciId ? getScientist(sciId) : null;
    document.getElementById('scientistModalTitle').textContent = existing ? `تعديل بيانات: ${existing.nameAr}` : 'إضافة عالم جديد';

    const initStage = existing ? existing.stageId : db.stages[0].id;
    const stObj = getStage(initStage) || db.stages[0];
    const initGrade = existing ? existing.gradeId : stObj.grades[0].id;
    const grObj = getGrade(initStage, initGrade) || stObj.grades[0];
    const initUnit = existing ? existing.unitId : grObj.units[0].id;
    const uObj = grObj.units.find(u => u.id === initUnit) || grObj.units[0];
    const initTerm = uObj ? (uObj.term || 1) : 1;
    const initLab = existing ? (existing.labId || existing.id) : 'generic_observation';

    populateSelectsForModal(initStage, initGrade, initTerm, initUnit, initLab);

    document.getElementById('fId').value = existing ? existing.id : '';
    document.getElementById('fNameAr').value = existing ? existing.nameAr : '';
    document.getElementById('fNameEn').value = existing ? (existing.nameEn || '') : '';
    document.getElementById('fTitle').value = existing ? existing.title : '';
    document.getElementById('fField').value = existing ? existing.field : '';
    document.getElementById('fDomain').value = existing ? (existing.domain || 'physics') : 'physics';
    document.getElementById('fRole').value = existing ? (existing.curriculumRole || 'explicit') : 'explicit';
    document.getElementById('fYears').value = existing ? existing.years : '';
    document.getElementById('fOrigin').value = existing ? existing.origin : '';
    document.getElementById('fClues').value = existing ? (existing.clues || []).join('\n') : '';
    document.getElementById('fWhoAmI').value = existing ? existing.whoAmI : '';
    document.getElementById('fHowStarted').value = existing ? (existing.howStarted || '') : '';
    document.getElementById('fAchievements').value = existing ? (existing.achievements || []).join('\n') : '';
    document.getElementById('fCurriculum').value = existing ? existing.curriculum : '';
    document.getElementById('fRealLife').value = existing ? existing.realLife : '';
    document.getElementById('fHonor').value = existing ? (existing.honor || '') : '';
    document.getElementById('fSourceUrl').value = existing ? (existing.sourceUrl || '') : '';
    document.getElementById('fVideoUrl').value = existing ? (existing.videoUrl || '') : '';
    document.getElementById('fExpVideoUrl').value = existing ? (existing.expVideoUrl || '') : '';

    state.pendingImageData = existing ? (existing.image || '') : '';
    state.pendingIntroVideoFile = null; state.pendingExpVideoFile = null; state.pendingAudioFile = null;
    state.clearIntroLocalVid = false; state.clearExpLocalVid = false; state.clearLocalAudio = false;
    document.getElementById('fPhotoFile').value = '';
    document.getElementById('fIntroVideoFile').value = '';
    document.getElementById('fExpVideoFile').value = '';
    document.getElementById('fAudioFile').value = '';
    document.getElementById('fIntroVidStatus').textContent = (existing && existing.hasLocalIntroVideo) ? '✅ يوجد فيديو تعريفي محفوظ في IndexedDB' : 'لا يوجد فيديو محلي';
    document.getElementById('fExpVidStatus').textContent = (existing && existing.hasLocalExpVideo) ? '✅ يوجد فيديو تجربة محفوظ في IndexedDB' : 'لا يوجد فيديو تجربة محلي';
    document.getElementById('fAudioStatus').textContent = (existing && (existing.hasLocalAudio || existing.audioData)) ? '✅ يوجد تسجيل صوتي عربي محفوظ في IndexedDB' : 'لا يوجد صوت محلي مسجل';
    modal.classList.remove('hidden');
  }

  function openDeleteConfirm(sciId) {
    const sci = getScientist(sciId);
    if (!sci) return;
    state.pendingDeleteId = sciId;
    document.getElementById('confirmDeleteText').textContent = `هل أنت متأكد من حذف العالم "${sci.nameAr}"؟`;
    document.getElementById('confirmDeleteModal').classList.remove('hidden');
  }

  function recordQuizFinish(res) {
    const prev = progress.quizResults[res.quizKey];
    const isNewBest = !prev || res.score > prev.bestScore;
    progress.quizResults[res.quizKey] = {
      title: res.title,
      level: res.level,
      domain: res.domain || 'physics',
      bestScore: prev ? Math.max(prev.bestScore, res.score) : res.score,
      total: res.total,
      attempts: (prev ? prev.attempts : 0) + 1,
      passed: (prev && prev.passed) || res.passed,
      lastDate: new Date().toLocaleDateString('ar-EG')
    };
    if (isNewBest && res.earnedPts > 0) {
      progress.points += res.earnedPts;
    }
    if (res.passed && res.level === 'scientist' && res.scientistId) {
      if (!progress.masteryBadges.includes(res.scientistId)) {
        progress.masteryBadges.push(res.scientistId);
        av.sfxFanfare();
        launchConfetti();
      }
    }
    window.PDStorage.saveProgress(progress);
    updateHud();
  }

  // =========================================================
  // MAIN RENDER ROUTER
  // =========================================================
  function render() {
    Promise.resolve().then(() => { if (window.PDMediaLib) window.PDMediaLib.bindAttachmentButtons(db, showToast); });
    updateHud();
    renderBreadcrumb();
    const main = document.getElementById('appMain');
    if (!main) return;

    if (state.view === 'stages') {
      main.innerHTML = renderStagesView();
      bindStagesEvents();
    } else if (state.view === 'grades') {
      main.innerHTML = renderGradesView();
      document.getElementById('backBtn').addEventListener('click', goToStages);
      document.querySelectorAll('.grade-card-box').forEach(box => box.addEventListener('click', () => goToUnits(state.stageId, box.dataset.cardGrade)));
      document.querySelectorAll('.grade-card').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); goToUnits(state.stageId, b.dataset.gradeId); }));
      document.querySelectorAll('.grade-quiz-btn').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); goToGradeQuiz(state.stageId, b.dataset.gradeQuiz); }));
    } else if (state.view === 'units') {
      main.innerHTML = renderUnitsView();
      document.getElementById('backBtn').addEventListener('click', () => goToGrades(state.stageId));
      const homeSh = document.getElementById('backToHomeShortcutBtn');
      if (homeSh) homeSh.addEventListener('click', goToStages);
      const grQ = document.getElementById('gradeReviewShortcutBtn');
      if (grQ) grQ.addEventListener('click', () => goToGradeQuiz(state.stageId, state.gradeId));
      document.querySelectorAll('.term-tab-btn').forEach(b => b.addEventListener('click', () => { av.sfxClick(); state.selectedTerm = parseInt(b.dataset.selectTerm, 10); render(); }));
      document.querySelectorAll('.unit-card-box').forEach(box => box.addEventListener('click', () => goToScientists(state.stageId, state.gradeId, box.dataset.cardUnit)));
      document.querySelectorAll('.unit-card').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); goToScientists(state.stageId, state.gradeId, b.dataset.unitId); }));
      document.querySelectorAll('.unit-quiz-btn').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); goToUnitQuiz(state.stageId, state.gradeId, b.dataset.unitQuiz); }));
    } else if (state.view === 'scientists') {
      main.innerHTML = renderScientistsView();
      document.getElementById('backBtn').addEventListener('click', () => goToUnits(state.stageId, state.gradeId));
      const uq = document.getElementById('openUnitQuizTopBtn');
      if (uq) uq.addEventListener('click', () => goToUnitQuiz(state.stageId, state.gradeId, state.unitId));
      document.querySelectorAll('.open-lesson-btn').forEach(b => b.addEventListener('click', () => goToLesson(b.dataset.openLesson)));
      bindCardActions();
    } else if (state.view === 'lesson') {
      main.innerHTML = renderLessonView();
      document.getElementById('backBtn').addEventListener('click', () => goToScientists(state.stageId, state.gradeId, state.unitId));
      document.querySelectorAll('.lesson-sci-btn').forEach(b => b.addEventListener('click', () => handleScientistClick(b.dataset.openSci)));
      const luq = document.getElementById('lessonUnitQuizBtn');
      if (luq) luq.addEventListener('click', () => goToUnitQuiz(state.stageId, state.gradeId, state.unitId));
    } else if (state.view === 'search') {
      main.innerHTML = renderSearchView();
      document.getElementById('backBtn').addEventListener('click', goToStages);
      const inp = document.getElementById('searchPageInput');
      if (inp) inp.addEventListener('input', e => {
        state.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const ni = document.getElementById('searchPageInput');
        if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      });
      const grSel = document.getElementById('searchGradeSelect');
      if (grSel) grSel.addEventListener('change', e => { av.sfxClick(); state.searchGrade = e.target.value; render(); });
      document.querySelectorAll('.sfilter-btn').forEach(b => b.addEventListener('click', () => { av.sfxClick(); state.searchFilter = b.dataset.sfilter; render(); }));
      bindCardActions();
    } else if (state.view === 'randomChallenge') {
      main.innerHTML = renderRandomChallengeView();
      bindRandomEvents();
    } else if (state.view === 'games') {
      main.innerHTML = window.PDGames.renderGamesHubShell(state.gamesHubTab);
      document.getElementById('backBtn').addEventListener('click', goToStages);
      document.querySelectorAll('.gtab-btn').forEach(b => b.addEventListener('click', () => goToGamesHub(b.dataset.gtab)));
      window.PDGames.mountGamesHubBody(state.gamesHubTab, db, progress, {
        onProgressUpdate: () => { window.PDStorage.saveProgress(progress); updateHud(); },
        launchConfetti,
        showToast,
        switchTab: (t) => goToGamesHub(t),
        openScientist: (id, tab) => {
          if (!progress.unlockedIds.includes(id)) { progress.unlockedIds.push(id); window.PDStorage.saveProgress(progress); }
          goToDetail(id, tab || 'gate');
        },
        startChallenge
      });
    } else if (state.view === 'detail') {
      main.innerHTML = renderDetailView();
      bindDetailEvents();
    } else if (state.view === 'virtualLab') {
      main.innerHTML = renderVirtualLabStudioView();
      bindVirtualLabStudioEvents();
    } else if (state.view === 'assessments') {
      main.innerHTML = window.PDQuizzes.renderAssessmentsDashboard(db, progress);
      document.getElementById('backBtn').addEventListener('click', goToStages);
      document.querySelectorAll('.open-vlab-btn').forEach(b => b.addEventListener('click', () => goToVirtualLab(b.dataset.openVlab)));
    } else if (state.view === 'unitQuiz') {
      const un = getUnit(state.stageId, state.gradeId, state.unitId);
      main.innerHTML = `<section class="fade-in max-w-3xl mx-auto space-y-4"><button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">→ رجوع للوحدة</button><h2 class="text-xl font-black text-navy-800">📝 اختبار الوحدة: ${un ? esc(un.title) : ''}</h2><div id="unitQuizMount"></div></section>`;
      document.getElementById('backBtn').addEventListener('click', () => goToScientists(state.stageId, state.gradeId, state.unitId));
      window.PDQuizzes.mountQuiz(document.getElementById('unitQuizMount'), {
        quizKey: 'unit_' + state.unitId,
        title: `اختبار ${un ? un.title : 'الوحدة'}`,
        level: 'unit',
        domain: 'physics',
        questions: window.PDQuizzes.getQuestionsForUnit(db, state.unitId)
      }, { onFinish: recordQuizFinish, onBack: () => goToScientists(state.stageId, state.gradeId, state.unitId) });
    } else if (state.view === 'gradeQuiz') {
      const gr = getGrade(state.stageId, state.gradeId);
      main.innerHTML = `<section class="fade-in max-w-3xl mx-auto space-y-4"><button id="backBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-navy-800 text-xs sm:text-sm font-black shadow-sm">→ رجوع للصف</button><h2 class="text-xl font-black text-navy-800">🏆 اختبار مراجعة الصف — ${gr ? esc(gr.name) : ''}</h2><div id="gradeQuizMount"></div></section>`;
      document.getElementById('backBtn').addEventListener('click', () => goToUnits(state.stageId, state.gradeId));
      window.PDQuizzes.mountQuiz(document.getElementById('gradeQuizMount'), {
        quizKey: 'grade_' + state.gradeId,
        title: `مراجعة شاملة — ${gr ? gr.name : ''}`,
        level: 'grade',
        domain: 'physics',
        questions: window.PDQuizzes.getQuestionsForGrade(db, state.gradeId)
      }, { onFinish: recordQuizFinish, onBack: () => goToUnits(state.stageId, state.gradeId) });
    } else if (state.view === 'map') {
      main.innerHTML = window.PDJourney ? window.PDJourney.renderDiscoveryMapView(db, progress, renderAvatar, state.mapTrack) : renderStagesView();
      const bb = document.getElementById('backBtn');
      if (bb) bb.addEventListener('click', goToStages);
      document.querySelectorAll('.map-track-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick();
        state.mapTrack = b.dataset.mapTrack || 'all';
        render();
      }));
      document.querySelectorAll('.map-node-btn').forEach(b => b.addEventListener('click', () => goToDetail(b.dataset.mapSci, 'gate')));
    } else if (state.view === 'about') {
      main.innerHTML = window.PDJourney ? window.PDJourney.renderAboutProjectView(db) : renderStagesView();
      const bb = document.getElementById('backBtn');
      if (bb) bb.addEventListener('click', goToStages);
      const sd = document.getElementById('startDemoFromAboutBtn');
      if (sd) sd.addEventListener('click', () => startDemoMode(0));
    } else if (state.view === 'teacher') {
      const teacherApi = {
        goHome: goToStages,
        render,
        showToast,
        saveDB: () => window.PDStorage.saveDB(db),
        getTeacherBypass: () => state.teacherBypass,
        setTeacherBypass: (v) => { state.teacherBypass = v; showToast(v ? 'تم تفعيل معاينة العلماء بدون قفل' : 'تمت العودة للوضع القياسي'); },
        openScientistModal,
        openDeleteConfirm,
        replaceState: (ndb, nprog) => { db = ndb; progress = nprog; },
        resetProgress: () => {
          progress = window.PDStorage.createDefaultProgress();
          window.PDStorage.saveProgress(progress);
          showToast('تم تصفير تقدم الطالب بنجاح');
          render();
        },
        resetDatabase: async () => {
          db = window.PDStorage.createDefaultDB();
          await window.PDStorage.clearAllMediaBlobs();
          window.PDStorage.saveDB(db);
          showToast('تمت استعادة بيانات المنهج الافتراضية');
          render();
        }
      };
      main.innerHTML = window.PDTeacher.renderDashboardView(db, progress, teacherApi);
      window.PDTeacher.bindTeacherEvents(db, progress, teacherApi);
    }
    renderDemoOverlay();
  }

  function bindStagesEvents() {
    document.querySelectorAll('.stage-card').forEach(b => b.addEventListener('click', () => goToGrades(b.dataset.stageId)));
    document.querySelectorAll('.direct-grade-btn').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      goToUnits(b.dataset.directStage, b.dataset.directGrade);
    }));
    const rnd = document.getElementById('randomChallengeBtn');
    if (rnd) rnd.addEventListener('click', startRandomChallenge);
    const hgb = document.getElementById('homeGamesHubBtn');
    if (hgb) hgb.addEventListener('click', () => goToGamesHub('detective'));
    const has = document.getElementById('homeAssessmentsBtn');
    if (has) has.addEventListener('click', goToAssessments);
    const hmb = document.getElementById('homeMapBtn');
    if (hmb) hmb.addEventListener('click', goToMap);
    const hdb = document.getElementById('homeDemoBtn');
    if (hdb) hdb.addEventListener('click', () => startDemoMode(0));
    const hab = document.getElementById('homeAboutBtn');
    if (hab) hab.addEventListener('click', goToAbout);
    const htb = document.getElementById('homeTeacherBtn');
    if (htb) htb.addEventListener('click', goToTeacher);
    const oas = document.getElementById('openAboutFromStageBtn');
    if (oas) oas.addEventListener('click', goToAbout);
    const omr = document.getElementById('openMapFromRecentBtn');
    if (omr) omr.addEventListener('click', goToMap);
    const asb = document.getElementById('openAssessFromBadges');
    if (asb) asb.addEventListener('click', goToAssessments);
    const allB = document.getElementById('showAllBtn');
    if (allB) allB.addEventListener('click', () => goToSearch('', 'all', 'all'));
    const favAll = document.getElementById('viewAllFavsBtn');
    if (favAll) favAll.addEventListener('click', () => goToSearch('', 'favorites', 'all'));
    const cont = document.getElementById('continueLastBtn');
    if (cont && progress.lastVisited) {
      cont.addEventListener('click', () => {
        if (progress.lastVisited.type === 'lesson') goToLesson(progress.lastVisited.id);
        else if (progress.lastVisited.type === 'vlab') goToVirtualLab(progress.lastVisited.id);
        else goToDetail(progress.lastVisited.id, 'gate');
      });
    }
    const editN = document.getElementById('editNameBtn');
    if (editN) editN.addEventListener('click', () => openProfileModal(false));
    const myStageBtn = document.getElementById('goToMyStageBtn');
    if (myStageBtn) myStageBtn.addEventListener('click', () => {
      const stId = progress.studentStageId || 'primary';
      if (progress.studentGradeId) goToUnits(stId, progress.studentGradeId);
      else goToGrades(stId);
    });
    document.querySelectorAll('.quick-sci-btn').forEach(b => b.addEventListener('click', () => goToDetail(b.dataset.quickSci, 'gate')));
    const dailyBtn = document.getElementById('dailyQuestBtn');
    if (dailyBtn) dailyBtn.addEventListener('click', () => goToDetail(dailyBtn.dataset.dailySci, 'gate'));
    document.querySelectorAll('.home-domain-chip').forEach(b => b.addEventListener('click', () => {
      av.sfxClick();
      goToSearch('', b.dataset.homeFilter || 'all', 'all');
    }));
    const inp = document.getElementById('homeSearchInput');
    const sBtn = document.getElementById('homeSearchBtn');
    const run = () => goToSearch(inp ? inp.value : '', 'all', 'all');
    if (sBtn) sBtn.addEventListener('click', run);
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  }

  function bindCardActions() {
    document.querySelectorAll('.open-sci-trigger').forEach(el => el.addEventListener('click', () => handleScientistClick(el.dataset.sciId)));
    document.querySelectorAll('.open-vlab-btn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); goToVirtualLab(b.dataset.openVlab); }));
    document.querySelectorAll('.replay-sci-btn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); startChallenge(b.dataset.replaySci); }));
    document.querySelectorAll('.fav-card-btn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleFavorite(b.dataset.favSci); }));
  }

  function bindRandomEvents() {
    const bk = document.getElementById('backBtn');
    if (bk) bk.addEventListener('click', goToStages);
    document.querySelectorAll('.rscope-btn').forEach(b => b.addEventListener('click', () => { av.sfxClick(); state.rand.scope = b.dataset.rscope; render(); }));
    document.querySelectorAll('.rdiff-btn').forEach(b => b.addEventListener('click', () => { av.sfxClick(); state.rand.difficulty = b.dataset.rdiff; render(); }));
    const st = document.getElementById('startRandNowBtn');
    if (st) st.addEventListener('click', () => { av.sfxClick(); generateRandomQuestion(); });
    const hb = document.getElementById('showRandHintBtn');
    if (hb) hb.addEventListener('click', () => { av.sfxClue(); state.rand.hintShown = true; render(); });
    const mc = document.getElementById('randMoreClueBtn');
    if (mc) mc.addEventListener('click', () => { av.sfxClue(); state.rand.cluesShown = Math.min(state.rand.clues.length, state.rand.cluesShown + 1); render(); });
    document.querySelectorAll('.ropt-btn').forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.ropt === state.rand.correctAnswer;
      state.rand.isCorrect = ok;
      if (ok) {
        const pts = state.rand.difficulty === 'hard' ? 35 : (state.rand.difficulty === 'medium' ? 25 : 15);
        state.rand.earnedPts = pts; state.rand.streak++;
        progress.points += pts; progress.randomWon = (progress.randomWon || 0) + 1;
        window.PDStorage.saveProgress(progress); updateHud(); av.sfxFanfare(); launchConfetti();
      } else {
        state.rand.earnedPts = 0; state.rand.streak = 0; av.sfxWrong();
      }
      state.rand.phase = 'result'; render();
    }));
    const vis = document.getElementById('randVisitSciBtn');
    if (vis && state.rand.sci) vis.addEventListener('click', () => {
      if (!progress.unlockedIds.includes(state.rand.sci.id)) { progress.unlockedIds.push(state.rand.sci.id); window.PDStorage.saveProgress(progress); }
      goToDetail(state.rand.sci.id, 'gate');
    });
    const nx = document.getElementById('randNextBtn');
    if (nx) nx.addEventListener('click', () => { av.sfxClick(); generateRandomQuestion(); });
  }

  function bindDetailEvents() {
    const sci = getScientist(state.scientistId);
    if (!sci) return;

    const backBtn = document.getElementById('backBtn');
    if (backBtn) backBtn.addEventListener('click', () => goToScientists(state.stageId, state.gradeId, state.unitId));
    const favBtn = document.getElementById('toggleFavDetailBtn');
    if (favBtn) favBtn.addEventListener('click', () => toggleFavorite(sci.id));
    document.querySelectorAll('.open-vlab-btn').forEach(b => b.addEventListener('click', () => goToVirtualLab(b.dataset.openVlab || sci.id)));

    // 6-Scene Stepper + Next/Prev Navigation
    document.querySelectorAll('.journey-step-btn, .journey-next-btn').forEach(b => b.addEventListener('click', () => {
      av.stop(false); window.PDLabs.stopLabAnim(); av.sfxClick();
      const target = b.dataset.journeyScene;
      state.sciScene = target;
      if (target === 'challenge') {
        prepareScientistChallenge(sci);
      } else if (target === 'lab') {
        state.labSubTab = 'game';
      } else if (target === 'certificate') {
        if (!progress.unlockedIds.includes(sci.id)) {
          progress.unlockedIds.push(sci.id);
          progress.points += 15;
          window.PDStorage.saveProgress(progress);
        }
        launchConfetti(); av.sfxFanfare();
      }
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }));

    // Scene 2 Challenge Bindings (All 5 Mechanics)
    if (state.sciScene === 'challenge') {
      document.querySelectorAll('.switch-game-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick();
        prepareScientistChallenge(sci, b.dataset.switchGame);
        render();
      }));
      const rpa = document.getElementById('replayChallengeAgainBtn');
      if (rpa) rpa.addEventListener('click', () => { av.sfxClick(); prepareScientistChallenge(sci); render(); });
      const clueBtn = document.getElementById('revealNextClueBtn');
      if (clueBtn) clueBtn.addEventListener('click', () => { av.sfxClue(); state.challenge.cluesRevealed = Math.min(3, state.challenge.cluesRevealed + 1); render(); });
      document.querySelectorAll('.guess-btn').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.guessId === sci.id) {
          solveChallenge(state.challenge.cluesRevealed === 1 ? 30 : (state.challenge.cluesRevealed === 2 ? 20 : 15));
        } else {
          av.sfxWrong(); state.challenge.wrongIds.push(b.dataset.guessId); showToast('إجابة قريبة! جرّب خيارًا آخر أو اكشف دليلًا إضافيًا 💡'); render();
        }
      }));
      document.querySelectorAll('.vault-opt-btn').forEach(b => b.addEventListener('click', () => {
        if (sci.vault && b.dataset.vaultOpt === sci.vault.answer) solveChallenge(25);
        else { av.sfxWrong(); showToast('حاول فك الرمز مرة أخرى يا بطل!'); }
      }));
      document.querySelectorAll('.ch-up-btn').forEach(b => b.addEventListener('click', () => {
        const i = parseInt(b.dataset.chUp, 10);
        if (i > 0) { av.sfxClick(); [state.challenge.orderItems[i - 1], state.challenge.orderItems[i]] = [state.challenge.orderItems[i], state.challenge.orderItems[i - 1]]; render(); }
      }));
      document.querySelectorAll('.ch-down-btn').forEach(b => b.addEventListener('click', () => {
        const i = parseInt(b.dataset.chDown, 10);
        if (i < state.challenge.orderItems.length - 1) { av.sfxClick(); [state.challenge.orderItems[i + 1], state.challenge.orderItems[i]] = [state.challenge.orderItems[i], state.challenge.orderItems[i + 1]]; render(); }
      }));
      const chkOrd = document.getElementById('chCheckOrderBtn');
      if (chkOrd) chkOrd.addEventListener('click', () => {
        const ok = state.challenge.orderItems.every((it, idx) => it.idx === idx);
        if (ok) solveChallenge(25);
        else { av.sfxWrong(); showToast('الترتيب يحتاج تعديلًا بسيطًا — فكّر أي حدث جاء أولًا!'); }
      });
      document.querySelectorAll('.ch-mleft-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick(); state.challenge.matchSelectedLeft = b.dataset.mleft; render();
      }));
      document.querySelectorAll('.ch-mright-btn').forEach(b => b.addEventListener('click', () => {
        if (!state.challenge.matchSelectedLeft) { showToast('اختر عنصرًا من العمود الأيمن أولًا'); return; }
        if (b.dataset.mright === state.challenge.matchSelectedLeft) {
          av.sfxClue();
          state.challenge.matchSolvedPairs.push(b.dataset.mright);
          state.challenge.matchSelectedLeft = null;
          if (state.challenge.matchSolvedPairs.length === state.challenge.matchLeft.length) {
            solveChallenge(25);
          } else {
            render();
          }
        } else {
          av.sfxWrong();
          showToast('مطابقة غير صحيحة — حاول مرة أخرى!');
        }
      }));
      document.querySelectorAll('.ch-fix-btn').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.chFix === state.challenge.fixCorrect) solveChallenge(25);
        else { av.sfxWrong(); showToast('تصحيح غير دقيق — تذكّر تخصص هذا العالم وحاول مجددًا!'); }
      }));
    }

    // Scene 3 Meet Bindings
    if (state.sciScene === 'meet') {
      const pp = document.getElementById('playPauseBtn');
      if (pp) pp.addEventListener('click', () => av.togglePlayPause(sci));
      const rep = document.getElementById('replaySpeechBtn');
      if (rep) rep.addEventListener('click', () => av.replay(sci));
      const stp = document.getElementById('stopSpeechBtn');
      if (stp) stp.addEventListener('click', () => av.stop(true));
      const us = document.getElementById('useStoryVideoBtn');
      const uc = document.getElementById('useCustomVideoBtn');
      if (us) us.addEventListener('click', () => { av.stop(false); av.engine.useCustomVideo = false; render(); });
      if (uc) uc.addEventListener('click', () => { av.stop(false); av.engine.useCustomVideo = true; render(); });
      document.querySelectorAll('.transcript-line').forEach(btn => btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.scriptIdx, 10) || 0;
        av.start(sci, 'interview', idx);
      }));
      if (av.engine.useCustomVideo && sci.hasLocalIntroVideo && !sci.videoUrl) {
        window.PDStorage.getMediaUrl('intro_' + sci.id).then(url => {
          const el = document.getElementById('introVideoMount');
          if (el && url) el.innerHTML = av.getEmbedVideoHtml(url, sci.image || '');
        });
      }
    }

    // Scene 4 Discovery Bindings (Interactive 5-Secret-Card Story Game)
    if (state.sciScene === 'discovery') {
      document.querySelectorAll('.story-secret-btn').forEach(btn => btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.openStoryCard, 10);
        if (!progress.openedStoryCards || typeof progress.openedStoryCards !== 'object') progress.openedStoryCards = {};
        const arr = Array.isArray(progress.openedStoryCards[sci.id]) ? progress.openedStoryCards[sci.id].slice() : [0];
        if (!arr.includes(idx)) {
          arr.push(idx);
          progress.openedStoryCards[sci.id] = arr;
          progress.points += 5;
          if (arr.length >= 5) {
            progress.points += 15;
            window.PDStorage.saveProgress(progress);
            av.sfxFanfare();
            launchConfetti();
            showToast(`🏆 رائع! فتحت كل أسرار ${sci.nameAr} وكسبت +15 نقطة مكافأة!`);
          } else {
            window.PDStorage.saveProgress(progress);
            av.sfxClue();
            showToast(`✨ فتحت السر ${idx + 1} من 5 (+5 XP)!`);
          }
          updateHud();
          render();
        }
      }));
      const revealAllBtn = document.getElementById('revealAllStoryCardsBtn');
      if (revealAllBtn) revealAllBtn.addEventListener('click', () => {
        if (!progress.openedStoryCards || typeof progress.openedStoryCards !== 'object') progress.openedStoryCards = {};
        progress.openedStoryCards[sci.id] = [0, 1, 2, 3, 4];
        window.PDStorage.saveProgress(progress);
        av.sfxClick();
        showToast('📖 تم فتح جميع البطاقات للقراءة الحرة');
        render();
      });
      document.querySelectorAll('.timeline-item').forEach(btn => btn.addEventListener('click', () => {
        av.sfxClick();
        document.querySelectorAll('.timeline-item').forEach(x => {
          x.classList.remove('active', 'bg-emerald-50', 'border-emerald-300');
          x.classList.add('bg-[#F6FAFD]', 'border-slate-200');
        });
        btn.classList.add('active', 'bg-emerald-50', 'border-emerald-300');
        btn.classList.remove('bg-[#F6FAFD]', 'border-slate-200');
      }));
      const saveNoteBtn = document.getElementById('saveSciNoteBtn');
      if (saveNoteBtn) saveNoteBtn.addEventListener('click', () => {
        progress.notes[sci.id] = document.getElementById('sciNoteInput').value.trim();
        window.PDStorage.saveProgress(progress);
        av.sfxClue();
        showToast('📝 تم حفظ ملاحظتك الشخصية بنجاح');
      });
      if (window.PDJourney) window.PDJourney.bindAssistantWidget(sci, db, () => av.sfxClick());
    }

    // Scene 5 Lab Bindings
    if (state.sciScene === 'lab') {
      if (window.PDExpVideos) window.PDExpVideos.bindStudentExpVideosEvents(db, sci, render);
      document.querySelectorAll('.lab-tab-btn').forEach(b => b.addEventListener('click', () => {
        av.sfxClick(); window.PDLabs.stopLabAnim(); state.labSubTab = b.dataset.labTab; render();
      }));
      if (state.labSubTab === 'game') {
        const expCfg = (db.experiments || {})[sci.labId || sci.id] || (db.experiments || {}).needs_review || (db.experiments || {}).none;
        window.PDLabs.mountInteractiveLab(document.getElementById('interactiveLabRoot'), sci, expCfg, {
          showToast,
          savedRecord: (progress.labRecords || {})[sci.id] || null,
          onComplete: (id, card) => recordVirtualLabCompletion(id, card)
        });
      } else if (sci.hasLocalExpVideo && !sci.expVideoUrl) {
        window.PDStorage.getMediaUrl('exp_' + sci.id).then(url => {
          const el = document.getElementById('expVideoMount');
          if (el && url) el.innerHTML = av.getEmbedVideoHtml(url, sci.image || '');
        });
      }
    }

    // Scene 6 Certificate Bindings (Clean Certificate-Only Print!)
    if (state.sciScene === 'certificate') {
      const certCel = document.getElementById('certCelebrateBtn');
      if (certCel) certCel.addEventListener('click', () => { launchConfetti(); av.sfxFanfare(); showToast('🎉 فخورون بإنجازك العلمي!'); });
      const certMap = document.getElementById('certOpenMapBtn');
      if (certMap) certMap.addEventListener('click', goToMap);
      const certPrt = document.getElementById('certPrintBtn');
      if (certPrt) certPrt.addEventListener('click', () => {
        document.body.classList.add('printing-certificate');
        try { window.print(); } catch (e) { showToast('استخدم Ctrl+P لطباعة الشهادة'); }
        setTimeout(() => document.body.classList.remove('printing-certificate'), 500);
      });
    }

    // Scientist Quiz Bindings
    if (state.sciScene === 'quiz') {
      window.PDQuizzes.mountQuiz(document.getElementById('scientistQuizMount'), {
        quizKey: 'sci_' + sci.id,
        title: `اختبار فهم: ${sci.nameAr}`,
        level: 'scientist',
        domain: sci.domain || 'physics',
        scientistId: sci.id,
        questions: window.PDQuizzes.getQuestionsForScientist(db, sci.id)
      }, { onFinish: recordQuizFinish, onBack: () => { state.sciScene = 'lab'; render(); } });
    }
  }

  // =========================================================
  // GLOBAL STATIC LISTENERS, MODALS & REAL SERVICE WORKER
  // =========================================================
  function bindGlobalListeners() {
    document.getElementById('homeLogoBtn').addEventListener('click', goToStages);
    document.getElementById('openGamesHubBtn').addEventListener('click', () => goToGamesHub('detective'));
    document.getElementById('openAssessNavBtn').addEventListener('click', goToAssessments);
    const _mapNav = document.getElementById('openMapNavBtn');
    if (_mapNav) _mapNav.addEventListener('click', goToMap);
    const _demoNav = document.getElementById('openDemoNavBtn');
    if (_demoNav) _demoNav.addEventListener('click', () => startDemoMode(0));
    const _aboutNav = document.getElementById('openAboutNavBtn');
    if (_aboutNav) _aboutNav.addEventListener('click', goToAbout);
    document.getElementById('openTeacherNavBtn').addEventListener('click', goToTeacher);
    document.querySelectorAll('#mobileBottomNav [data-mnav]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dest = btn.dataset.mnav;
        if (dest === 'stages') goToStages();
        else if (dest === 'randomChallenge') startRandomChallenge();
        else if (dest === 'games') goToGamesHub('detective');
        else if (dest === 'map') goToMap();
        else if (dest === 'assessments') goToAssessments();
      });
    });
    document.getElementById('toggleSfxBtn').addEventListener('click', () => {
      av.engine.sfxEnabled = !av.engine.sfxEnabled;
      updateHud();
      showToast(av.engine.sfxEnabled ? 'تم تشغيل المؤثرات الصوتية' : 'تم كتم المؤثرات الصوتية');
    });

    // Student Onboarding & Profile Modal (Name + Stage + Grade)
    document.querySelectorAll('.pick-stage-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        av.sfxClick();
        populateProfileGrades(btn.dataset.pickStage, '');
      });
    });
    document.getElementById('studentNameForm').addEventListener('submit', (e) => {
      e.preventDefault();
      progress.studentName = document.getElementById('studentNameInput').value.trim();
      const stageInp = document.getElementById('studentStageInput');
      const gradeSel = document.getElementById('studentGradeSelect');
      progress.studentStageId = (stageInp && stageInp.value) ? stageInp.value : 'primary';
      progress.studentGradeId = gradeSel ? gradeSel.value : '';
      progress.onboarded = true;
      window.PDStorage.saveProgress(progress);
      document.getElementById('studentNameModal').classList.add('hidden');
      av.sfxClue();
      const stLbl = getStudentStageLabel();
      showToast(`🚀 أهلًا يا ${progress.studentName || 'بطل العلوم'}! تم تخصيص تحدّي اليوم لـ ${stLbl || 'مرحلتك'}`);
      render();
    });
    const dismissProfileModal = () => {
      progress.onboarded = true;
      window.PDStorage.saveProgress(progress);
      document.getElementById('studentNameModal').classList.add('hidden');
    };
    const closeProfileBtn = document.getElementById('closeNameModalBtn');
    if (closeProfileBtn) closeProfileBtn.addEventListener('click', dismissProfileModal);
    const skipOnboardBtn = document.getElementById('skipOnboardingBtn');
    if (skipOnboardBtn) skipOnboardBtn.addEventListener('click', dismissProfileModal);

    // Scientist Modal Selects & Uploads
    document.getElementById('fStage').addEventListener('change', (e) => {
      const st = getStage(e.target.value);
      populateSelectsForModal(st.id, st.grades[0].id, 1, st.grades[0].units[0].id, document.getElementById('fLabSelect').value);
    });
    document.getElementById('fGrade').addEventListener('change', (e) => {
      const stId = document.getElementById('fStage').value;
      const gr = getGrade(stId, e.target.value);
      populateSelectsForModal(stId, gr.id, document.getElementById('fTerm').value, gr.units[0].id, document.getElementById('fLabSelect').value);
    });
    document.getElementById('fTerm').addEventListener('change', (e) => {
      populateSelectsForModal(document.getElementById('fStage').value, document.getElementById('fGrade').value, e.target.value, '', document.getElementById('fLabSelect').value);
    });

    document.getElementById('fPhotoFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const max = 360;
          let w = img.width, h = img.height;
          if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          state.pendingImageData = c.toDataURL('image/jpeg', 0.82);
          showToast('تم تجهيز صورة العالم');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('fIntroVideoFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.pendingIntroVideoFile = f; state.clearIntroLocalVid = false;
      document.getElementById('fIntroVidStatus').textContent = `🎬 ${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`;
    });
    document.getElementById('fClearIntroVidBtn').addEventListener('click', () => {
      state.pendingIntroVideoFile = null; state.clearIntroLocalVid = true;
      document.getElementById('fIntroVideoFile').value = ''; document.getElementById('fVideoUrl').value = '';
      document.getElementById('fIntroVidStatus').textContent = 'سيتم حذف الفيديو عند الحفظ';
    });
    document.getElementById('fExpVideoFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.pendingExpVideoFile = f; state.clearExpLocalVid = false;
      document.getElementById('fExpVidStatus').textContent = `🎬 ${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`;
    });
    document.getElementById('fClearExpVidBtn').addEventListener('click', () => {
      state.pendingExpVideoFile = null; state.clearExpLocalVid = true;
      document.getElementById('fExpVideoFile').value = ''; document.getElementById('fExpVideoUrl').value = '';
      document.getElementById('fExpVidStatus').textContent = 'سيتم حذف فيديو التجربة عند الحفظ';
    });
    document.getElementById('fAudioFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.pendingAudioFile = f; state.clearLocalAudio = false;
      document.getElementById('fAudioStatus').textContent = `🎙️ ${f.name} (${(f.size / 1024).toFixed(0)} KB)`;
    });
    document.getElementById('fClearAudioBtn').addEventListener('click', () => {
      state.pendingAudioFile = null; state.clearLocalAudio = true;
      document.getElementById('fAudioFile').value = '';
      document.getElementById('fAudioStatus').textContent = 'سيتم حذف الصوت المسجل عند الحفظ';
    });

    document.getElementById('scientistForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const idVal = document.getElementById('fId').value.trim();
      const sciId = idVal || ('sci_' + Date.now());
      const prevIdx = db.scientists.findIndex(s => s.id === sciId);
      const prevRec = prevIdx >= 0 ? db.scientists[prevIdx] : null;
      const cluesList = document.getElementById('fClues').value.split('\n').map(x => x.trim()).filter(Boolean);

      const hasLocalIntroVideo = state.clearIntroLocalVid ? false : (Boolean(state.pendingIntroVideoFile) || Boolean(prevRec && prevRec.hasLocalIntroVideo));
      const hasLocalExpVideo = state.clearExpLocalVid ? false : (Boolean(state.pendingExpVideoFile) || Boolean(prevRec && prevRec.hasLocalExpVideo));
      const hasLocalAudio = state.clearLocalAudio ? false : (Boolean(state.pendingAudioFile) || Boolean(prevRec && prevRec.hasLocalAudio));

      if (state.clearIntroLocalVid) await window.PDStorage.deleteMediaBlob('intro_' + sciId);
      if (state.pendingIntroVideoFile) await window.PDStorage.saveMediaBlob('intro_' + sciId, state.pendingIntroVideoFile, { ownerId: sciId, kind: 'intro_video' });
      if (state.clearExpLocalVid) await window.PDStorage.deleteMediaBlob('exp_' + sciId);
      if (state.pendingExpVideoFile) await window.PDStorage.saveMediaBlob('exp_' + sciId, state.pendingExpVideoFile, { ownerId: sciId, kind: 'exp_video' });
      if (state.clearLocalAudio) await window.PDStorage.deleteMediaBlob('audio_' + sciId);
      if (state.pendingAudioFile) await window.PDStorage.saveMediaBlob('audio_' + sciId, state.pendingAudioFile, { ownerId: sciId, kind: 'arabic_audio' });

      const obj = Object.assign({}, prevRec || {}, {
        id: sciId,
        stageId: document.getElementById('fStage').value,
        gradeId: document.getElementById('fGrade').value,
        unitId: document.getElementById('fUnit').value,
        labId: document.getElementById('fLabSelect').value,
        nameAr: document.getElementById('fNameAr').value.trim(),
        nameEn: document.getElementById('fNameEn').value.trim(),
        title: document.getElementById('fTitle').value.trim(),
        field: document.getElementById('fField').value.trim(),
        domain: document.getElementById('fDomain').value,
        curriculumRole: document.getElementById('fRole').value,
        years: document.getElementById('fYears').value.trim(),
        origin: document.getElementById('fOrigin').value.trim(),
        honor: document.getElementById('fHonor').value.trim(),
        clues: cluesList.length ? cluesList : [`عالم في مجال ${document.getElementById('fField').value.trim()}`, document.getElementById('fTitle').value.trim()],
        whoAmI: document.getElementById('fWhoAmI').value.trim(),
        howStarted: document.getElementById('fHowStarted').value.trim(),
        achievements: document.getElementById('fAchievements').value.split('\n').map(x => x.trim()).filter(Boolean),
        curriculum: document.getElementById('fCurriculum').value.trim(),
        realLife: document.getElementById('fRealLife').value.trim(),
        sourceUrl: document.getElementById('fSourceUrl').value.trim(),
        videoUrl: document.getElementById('fVideoUrl').value.trim(),
        expVideoUrl: document.getElementById('fExpVideoUrl').value.trim(),
        image: state.pendingImageData || '',
        imageType: state.pendingImageData ? 'historical' : 'illustration',
        imageSource: state.pendingImageData ? 'صورة مرفوعة بواسطة المعلم' : 'رسم توضيحي تعليمي موحد (منصة العب واكتشف)',
        hasLocalIntroVideo,
        hasLocalExpVideo,
        hasLocalAudio,
        avatarColor: (prevRec && prevRec.avatarColor) || '#0F294A'
      });

      if (prevIdx >= 0) db.scientists[prevIdx] = obj;
      else db.scientists.push(obj);

      window.PDStorage.saveDB(db);
      document.getElementById('scientistModal').classList.add('hidden');
      showToast(prevIdx >= 0 ? `تم تحديث "${obj.nameAr}"` : `تمت إضافة "${obj.nameAr}" بنجاح`);
      render();
    });

    document.getElementById('closeScientistModalBtn').addEventListener('click', () => document.getElementById('scientistModal').classList.add('hidden'));
    document.getElementById('cancelScientistModalBtn').addEventListener('click', () => document.getElementById('scientistModal').classList.add('hidden'));

    document.getElementById('cancelDeleteBtn').addEventListener('click', () => { state.pendingDeleteId = null; document.getElementById('confirmDeleteModal').classList.add('hidden'); });
    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
      if (state.pendingDeleteId) {
        db.scientists = db.scientists.filter(s => s.id !== state.pendingDeleteId);
        window.PDStorage.saveDB(db);
        showToast('تم حذف العالم بنجاح');
        state.pendingDeleteId = null;
      }
      document.getElementById('confirmDeleteModal').classList.add('hidden');
      render();
    });

    // Offline / Online listeners & PWA Install
    window.addEventListener('online', updateHud);
    window.addEventListener('offline', updateHud);
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      const btn = document.getElementById('pwaInstallBtn');
      if (btn) btn.classList.remove('hidden');
    });
    const instBtn = document.getElementById('pwaInstallBtn');
    if (instBtn) {
      instBtn.addEventListener('click', async () => {
        if (!state.deferredInstallPrompt) return;
        state.deferredInstallPrompt.prompt();
        await state.deferredInstallPrompt.userChoice;
        state.deferredInstallPrompt = null;
        instBtn.classList.add('hidden');
      });
    }

    // Real Service Worker Registration (works on HTTPS, localhost, and Capacitor webview; safely skipped on file://)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    window.addEventListener('beforeunload', () => av.stop(false));
  }

  // Boot
  bindGlobalListeners();
  render();
  if (!progress.onboarded && !progress.studentName) {
    openProfileModal(true);
  }
})();
