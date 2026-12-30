// =========================================================
// PLAY & DISCOVER v6.0 — MODULAR VIRTUAL SCIENCE LAB ENGINE
// - Full 5-Region Laboratory Workstation (Main Bench Canvas, Toolbox,
//   Instructions & Smart Hints, Live Observations Log, 5 Lab Controls)
// - True Desktop Drag & Drop + Mobile Pointer/Touch Drag + Tap-to-Place
// - Direct Canvas Pointer Manipulation (Magnet, Mirror, 3D Globe, Organelles)
// - 4-Phase Scientific Inquiry Pedagogy (Predict -> Execute -> Conclude -> Evaluate)
// - Bespoke Scientific Simulations for ALL 28 Curriculum Scientists + 12 Presets
// =========================================================
(function () {
  let labAnimId = null;
  let activeCleanup = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stopLabAnim() {
    if (labAnimId) {
      cancelAnimationFrame(labAnimId);
      labAnimId = null;
    }
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (e) {}
      activeCleanup = null;
    }
    document.querySelectorAll('.vlab-drag-ghost').forEach(el => el.remove());
  }

  function getScientistLabSpec(sci, expCfg) {
    const dbSpecs = window.PD_VIRTUAL_LABS || {};
    const key = (expCfg && expCfg.id) || (sci && (sci.labId || sci.id)) || '';
    if (key === 'none' || key === 'needs_review' || (expCfg && (expCfg.engine === 'none' || expCfg.engine === 'needs_review'))) {
      return { id: 'needs_review', simType: 'needs_review' };
    }
    if (expCfg && expCfg.engine === 'generic') {
      return { id: 'generic_observation', simType: 'generic_observation', expCfg };
    }
    if (dbSpecs[key]) return dbSpecs[key];
    if (sci && dbSpecs[sci.id]) return dbSpecs[sci.id];
    return { id: 'needs_review', simType: 'needs_review' };
  }

  // ---------------------------------------------------------
  // VIRTUAL LAB BADGES & SCIENTIFIC SKILL LEVEL CALCULATOR
  // ---------------------------------------------------------
  function computeLabBadges(db, progress) {
    const scis = (db && db.scientists) || [];
    const doneSet = new Set((progress && progress.completedLabs) || []);
    const records = (progress && progress.labRecords) || {};
    const doneScis = scis.filter(s => doneSet.has(s.id));
    const byDom = (d) => doneScis.filter(s => s.domain === d).length;
    const flawlessCount = Object.values(records).filter(r => r && r.flawless).length;
    const highMasteryCount = Object.values(records).filter(r => r && (r.accuracyPct || 0) >= 80).length;

    const defs = [
      { id: 'vlab_junior',    en: 'Junior Scientist',     icon: '🧪', title: 'عالم ناشئ (Junior Scientist)',           desc: 'أكمل أول تجربة داخل المعمل الافتراضي',           current: doneSet.size, target: 1 },
      { id: 'vlab_chem',      en: 'Chemistry Explorer',   icon: '⚗️', title: 'مستكشف الكيمياء (Chemistry Explorer)',   desc: 'أنجز 3 معامل كيمياء وروابط وجدول دوري',          current: byDom('chemistry'), target: 3 },
      { id: 'vlab_phys',      en: 'Physics Master',       icon: '⚡', title: 'أستاذ الفيزياء (Physics Master)',        desc: 'أنجز 5 معامل فيزياء (ضوء، كهرباء، حركة، ذرة)',    current: byDom('physics'), target: 5 },
      { id: 'vlab_bio',       en: 'Biology Explorer',     icon: '🧬', title: 'مستكشف الأحياء (Biology Explorer)',      desc: 'أنجز 3 معامل أحياء ومجهر ووراثة',                current: byDom('biology'), target: 3 },
      { id: 'vlab_earth',     en: 'Earth & Space Lab',    icon: '🌍', title: 'رائد الحفريات والكون (Earth & Space)',   desc: 'أنجز معملي علوم الأرض والحفريات والفلك',         current: byDom('geology') + byDom('space'), target: 2 },
      { id: 'vlab_precision', en: 'Precision Scientist',  icon: '🎯', title: 'دقة معملية فائقة (Precision Scientist)', desc: 'نفّذ تجربة كاملة من أول محاولة دون أخطاء',       current: flawlessCount, target: 1 },
      { id: 'vlab_expert',    en: 'Virtual Lab Expert',   icon: '🏆', title: 'خبير المعامل الافتراضية (Lab Expert)',   desc: 'أتمّ 10 معامل افتراضية في مختلف فروع العلوم',    current: Math.max(doneSet.size, highMasteryCount), target: 10 }
    ];

    return defs.map(d => ({
      ...d,
      unlocked: d.current >= d.target,
      pct: Math.min(100, Math.round((d.current / Math.max(1, d.target)) * 100))
    }));
  }

  function getLabSkillInfo(progress) {
    const count = ((progress && progress.completedLabs) || []).length;
    const records = Object.values((progress && progress.labRecords) || {});
    const avgAcc = records.length
      ? Math.round(records.reduce((s, r) => s + (r.accuracyPct || 85), 0) / records.length)
      : 0;
    if (count >= 18) return { level: 5, title: 'كبير خبراء المعامل 🏆', avgAcc, next: 'أعلى درجة مهارة معملية!' };
    if (count >= 10) return { level: 4, title: 'خبير المعمل الافتراضي 🔬', avgAcc, next: 'أكمل 18 معملًا للوصول لكبير الخبراء' };
    if (count >= 5)  return { level: 3, title: 'مجرّب علمي متمكّن ⚗️', avgAcc, next: 'أكمل 10 معامل للوصول لخبير المعمل' };
    if (count >= 2)  return { level: 2, title: 'مساعد معمل واعد 🧭', avgAcc, next: 'أكمل 5 معامل للوصول لمجرّب متمكّن' };
    if (count >= 1)  return { level: 1, title: 'عالم معمل مبتدئ 🌱', avgAcc, next: 'أكمل معملين لترقية مهارتك المعملية' };
    return { level: 0, title: 'مستعد لدخول المعمل 🚀', avgAcc: 0, next: 'ابدأ أول تجربة معملية لفتح مستويات المهارة' };
  }

  // ---------------------------------------------------------
  // MAIN MOUNT ENTRYPOINT
  // ---------------------------------------------------------
  function mountInteractiveLab(root, sci, expCfg, callbacks) {
    stopLabAnim();
    if (!root || !sci) return;

    const av = window.PDAudioVideo || {
      sfxClick: () => {}, sfxClue: () => {}, sfxWrong: () => {}, sfxFanfare: () => {}, playTone: () => {}
    };
    const showToast = (m) => {
      if (callbacks && typeof callbacks.showToast === 'function') callbacks.showToast(m);
    };

    const spec = getScientistLabSpec(sci, expCfg);

    // Honest Scientific Review Notice (Never fabricates unverified science!)
    if (!spec || spec.simType === 'needs_review') {
      root.innerHTML = `
        <div class="bg-amber-50/80 rounded-3xl border-2 border-dashed border-amber-400 p-7 text-center space-y-3">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-3xl shadow-sm">⚠️</div>
          <span class="inline-block px-3.5 py-1 rounded-full bg-amber-200 text-amber-950 text-xs font-black">أمانة علمية ومنهجية</span>
          <h4 class="text-base sm:text-lg font-black text-navy-800">هذه التجربة تحتاج إلى مراجعة علمية وتوثيق منهجي</h4>
          <p class="text-xs sm:text-sm text-slate-700 max-w-lg mx-auto leading-relaxed font-semibold">
            التزامًا بالدقة العلمية وعدم اختلاق تجارب غير موثقة في المنهج المصري، تم وضع علامة «تحتاج إلى مراجعة علمية» لهذا السجل حتى يقوم المعلم باعتماد قالب التجربة المناسب من لوحة التحكم.
          </p>
        </div>`;
      return;
    }

    // Generic Teacher Observation Template
    if (spec.simType === 'generic_observation') {
      root.innerHTML = `
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-4">
          <div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs font-black text-emerald-900">
            🧪 معمل الملاحظة العلمية العام — طبّق خطوات المنهج العلمي: (توقّع ← ملاحظة ← استنتاج)
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">1. توقّعك (الفرضية):</label>
              <textarea id="genHyp" rows="3" placeholder="ماذا تتوقع أن يحدث في التجربة؟" class="w-full rounded-xl border-2 border-slate-200 p-2.5 text-xs font-semibold"></textarea>
            </div>
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">2. مشاهدتك (الملاحظة):</label>
              <textarea id="genObs" rows="3" placeholder="ما التغيرات التي لاحظتها؟" class="w-full rounded-xl border-2 border-slate-200 p-2.5 text-xs font-semibold"></textarea>
            </div>
            <div>
              <label class="block text-xs font-extrabold text-navy-800 mb-1">3. خلاصتك (الاستنتاج):</label>
              <textarea id="genCon" rows="3" placeholder="ما القاعدة العلمية التي توصلت إليها؟" class="w-full rounded-xl border-2 border-slate-200 p-2.5 text-xs font-semibold"></textarea>
            </div>
          </div>
          <div class="flex justify-end">
            <button id="genSubmitBtn" type="button" class="btn-3d btn-3d-emerald px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">✅ حفظ الملاحظات وإتمام التجربة</button>
          </div>
        </div>`;
      const btn = root.querySelector('#genSubmitBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          const h = root.querySelector('#genHyp').value.trim();
          const o = root.querySelector('#genObs').value.trim();
          const c = root.querySelector('#genCon').value.trim();
          if (!h || !o || !c) {
            av.sfxWrong();
            showToast('أكمل التوقع والملاحظة والاستنتاج أولاً لإتمام التجربة!');
            return;
          }
          if (callbacks && typeof callbacks.onComplete === 'function') {
            callbacks.onComplete(sci.id, { accuracyPct: 95, stepsAccuracy: 100, observationOk: true, conclusionOk: true, quizScore: 3, quizTotal: 3, attempts: 1, mistakes: 0, flawless: true, masteryLevel: 'عالم متمكّن 🏆' });
          }
        });
      }
      return;
    }

    mountFullVirtualWorkstation(root, sci, expCfg, spec, callbacks, av, showToast);
  }

  // ---------------------------------------------------------
  // FULL 5-REGION + 4-PHASE VIRTUAL LAB WORKSTATION
  // ---------------------------------------------------------
  function mountFullVirtualWorkstation(root, sci, expCfg, spec, callbacks, av, showToast) {
    const savedRec = (callbacks && callbacks.savedRecord) || null;

    // Build initial control values map
    const initParams = {};
    (spec.controls || []).forEach(c => {
      if (c.type !== 'action') initParams[c.id] = c.value;
    });

    const labState = {
      phase: 'predict', // 'predict' | 'execute' | 'conclude' | 'evaluate'
      running: true,
      paused: false,
      predictionIdx: savedRec && typeof savedRec.predictionChoice === 'number' ? savedRec.predictionChoice : null,
      placedZones: {}, // { z1: toolId, ... }
      selectedToolId: null,
      params: Object.assign({}, initParams),
      sim: createInitialSimState(spec),
      interacted: false,
      goalReached: false,
      attempts: 1,
      mistakes: 0,
      hintMsg: 'اسحب الأدوات العلمية من «صندوق الأدوات» إلى مواضعها المرقمة على طاولة التجربة (أو اضغط على الأداة ثم اضغط موضع التركيب).',
      hintTone: 'info', // 'info' | 'warn' | 'ok'
      observations: [],
      conclusionIdx: null,
      conclusionSolved: false,
      quizIdx: 0,
      quizAnswers: [],
      quizFinished: false,
      reportedCompletion: false,
      tick: 0
    };

    function addObservation(text) {
      if (!text) return;
      if (labState.observations.includes(text)) return;
      labState.observations.unshift(text);
      if (labState.observations.length > 7) labState.observations.pop();
      refreshObservationsDom();
    }

    function setHint(msg, tone = 'info') {
      labState.hintMsg = msg;
      labState.hintTone = tone;
      const box = root.querySelector('#vlabHintBox');
      if (!box) return;
      const styles = {
        info: 'bg-sky-50 border-sky-200 text-sky-950',
        warn: 'bg-amber-50 border-amber-400 text-amber-950 shake-wrong',
        ok:   'bg-emerald-50 border-emerald-400 text-emerald-950'
      };
      box.className = `rounded-2xl border-2 p-3 text-xs font-bold leading-relaxed transition ${styles[tone] || styles.info}`;
      box.innerHTML = msg;
      const mCount = root.querySelector('#vlabMistakesCount');
      if (mCount) mCount.textContent = String(labState.mistakes);
    }

    function allZonesFilled() {
      return (spec.dropZones || []).every(z => labState.placedZones[z.id] === z.accepts);
    }

    function checkStepPredicate(pred) {
      if (pred === 'allZonesFilled') return allZonesFilled();
      if (pred === 'interacted') return allZonesFilled() && labState.interacted;
      if (pred === 'goalReached') return labState.goalReached;
      if (pred === 'readyToMix') return allZonesFilled() && Boolean(labState.params.sealed);
      if (pred === 'circuitClosed') return allZonesFilled() && Boolean(labState.params.switchClosed);
      if (pred === 'f2Selected') return allZonesFilled() && labState.params.crossMode === 'f2';
      if (pred === 'inFocus') return allZonesFilled() && Math.abs((labState.params.focus || 0) - 75) <= 7;
      if (pred === 'step2Done') return Boolean(labState.sim.markedZero);
      if (pred === 'isCarbon12') return allZonesFilled() && Number(labState.params.protons) === 6 && Number(labState.params.neutrons) === 6;
      if (pred === 'correctDots') {
        const mol = labState.params.molecule;
        const req = mol === 'CH4' ? 4 : (mol === 'H2O' ? 6 : 1);
        return allZonesFilled() && Number(labState.params.dotsPlaced) === req;
      }
      if (pred === 'atPasteurTemp') return allZonesFilled() && Number(labState.params.heatTemp) >= 72 && Number(labState.params.heatTemp) <= 78;
      if (pred === 'incubated') return allZonesFilled() && Number(labState.params.incubateHours) >= 18;
      if (pred === 'safePower') return allZonesFilled() && Number(labState.params.rodDepth) >= 45 && Number(labState.params.rodDepth) <= 75;
      if (pred === 'fossilsFound') return allZonesFilled() && Boolean(labState.sim.fossilsExcavated);
      return false;
    }

    function getCurrentStepIndex() {
      const steps = spec.steps || [];
      for (let i = 0; i < steps.length; i++) {
        if (!checkStepPredicate(steps[i].check)) return i;
      }
      return steps.length;
    }

    function evaluateGoal() {
      if (!allZonesFilled()) return false;
      const p = labState.params;
      const s = labState.sim;
      let ok = false;

      switch (spec.simType) {
        case 'lavoisier_chem':
          ok = Boolean(s.mixed && s.mixedSealed);
          break;
        case 'ohm_circuit':
          ok = Boolean(p.switchClosed) && Math.abs((Number(p.voltage) / Math.max(1, Number(p.resistance))) - 2) < 0.05;
          break;
        case 'mendel_genetics':
          ok = Boolean(s.pollinated && p.crossMode === 'f2' && Number(p.lightLevel) >= 50);
          break;
        case 'haytham_optics':
          ok = (p.expMode === 'mirror' && Math.abs(Number(p.angle) - 45) <= 3) || (p.expMode === 'camera' && Number(p.pinhole) >= 4 && Number(p.pinhole) <= 10 && labState.interacted);
          break;
        case 'newton_mechanics':
          ok = (p.station === 'motion' && s.launchedCount >= 1 && s.lastAcc >= 10) || (p.station === 'prism' && Math.abs(Number(p.forceN) - 42) <= 5);
          break;
        case 'faraday_induction':
          ok = s.peakEmf >= 4.0 && s.fluxMoves >= 6;
          break;
        case 'hooke_microscope':
          ok = Math.abs(Number(p.focus) - 75) <= 7 && Boolean(p.stained) && (s.inspectedSpecimens.size >= 2 || Number(p.objective) === 40);
          break;
        case 'celsius_thermal':
          ok = Boolean(s.markedZero && s.markedHundred);
          break;
        case 'mendeleev_periodic':
          ok = Boolean(s.placedGe);
          break;
        case 'moseley_xray':
          ok = Boolean(s.confirmedMoseley);
          break;
        case 'lewis_bonding':
          ok = Boolean(s.bondedOk);
          break;
        case 'rutherford_goldfoil':
          ok = s.alphaPassed >= 10 && s.alphaBounced >= 1;
          break;
        case 'chadwick_nucleus':
          ok = Boolean(s.testedCarbon12);
          break;
        case 'coulomb_electrostatics':
          ok = p.chargePair === 'plus_minus' && Number(p.distance) <= 2;
          break;
        case 'leeuwenhoek_microbes':
          ok = p.waterType === 'pond' && Math.abs(Number(p.focus) - 75) <= 7;
          break;
        case 'pasteur_swanneck':
          ok = Boolean(s.pasteurizedClean);
          break;
        case 'fleming_penicillin':
          ok = Boolean(s.measuredHalo) && Number(p.incubateHours) >= 18;
          break;
        case 'joule_calorimeter':
          ok = s.totalJoules >= 600;
          break;
        case 'brown_particles':
          ok = Number(p.liquidTemp) >= 70;
          break;
        case 'ampere_magnetic':
          ok = Number(p.currentA) >= 8 && s.testedDirs.size >= 2;
          break;
        case 'volta_electrochem':
          ok = p.connMode === 'series' && Number(p.cellsCount) >= 3;
          break;
        case 'becquerel_radiation':
          ok = Boolean(s.plateDeveloped);
          break;
        case 'mosharafa_nuclear':
          ok = Number(p.rodDepth) >= 45 && Number(p.rodDepth) <= 75 && p.sector === 'all';
          break;
        case 'beadle_neurospora':
          ok = Boolean(s.pathwayCompleted);
          break;
        case 'wegener_fossils_3d':
          ok = Boolean(s.fossilsExcavated) && Number(p.geoTime) >= 85;
          break;
        case 'laplace_nebula':
          ok = Number(p.stagePct) >= 88;
          break;
        case 'hoyle_supernova':
          ok = Number(p.timeline) >= 88;
          break;
        case 'hubble_redshift':
          ok = p.galaxyDist === 'far' && Number(p.cosmicTime) >= 85;
          break;
        case 'priestley_photosynthesis':
          ok = Boolean(p.hasPlant) && Number(p.sunLight) >= 70 && labState.interacted;
          break;
        case 'archimedes_buoyancy':
          ok = s.testedMaterials.size >= 2;
          break;
        case 'zewail_femto':
          ok = Boolean(s.capturedTransition);
          break;
        case 'bohr_orbits':
          ok = Boolean(s.emittedPhoton);
          break;
        case 'savart_sound':
          ok = Boolean(s.playedSavart);
          break;
        case 'generic_physics_wave':
          if (spec.mode === 'photon') ok = Number(p.freq) >= 700;
          else if (spec.mode === 'photoelec') ok = Number(p.freq) >= 560;
          else if (spec.mode === 'cloud') ok = s.cloudPoints >= 200;
          else if (spec.mode === 'hertz') ok = Number(p.hz) >= 8;
          else if (spec.mode === 'telescope') ok = Math.abs(Number(p.focus) - 70) <= 6;
          else if (spec.mode === 'dna') ok = Boolean(s.dnaExposed);
          else if (spec.mode === 'barometer') ok = Number(p.altM) >= 3000;
          break;
      }

      if (ok && !labState.goalReached) {
        labState.goalReached = true;
        av.sfxFanfare();
        addObservation('✅ اكتملت خطوات التجربة العملية بنجاح وظهرت النتيجة العلمية المتوقعة!');
        setHint('🎉 أحسنت يا عالم المستقبل! أنجزت التجربة عمليًا — اضغط زر «⏭️ أكمل التجربة» للانتقال للمرحلة 3 (الاستنتاج والتقييم).', 'ok');
        // Notify parent immediately so completedLabs is recorded even before quiz, then upgraded with full scorecard after Phase 4!
        if (callbacks && typeof callbacks.onComplete === 'function' && !labState.reportedCompletion) {
          labState.reportedCompletion = true;
          callbacks.onComplete(sci.id, buildScorecard());
        }
        refreshInstructionDom();
        refreshPhasesDom();
      }
      return ok;
    }

    function buildScorecard() {
      const stepsTotal = Math.max(1, (spec.steps || []).length);
      const stepsDone = Math.min(stepsTotal, getCurrentStepIndex());
      const stepPenalty = Math.min(35, labState.mistakes * 8);
      const stepsAccuracy = labState.goalReached ? Math.max(65, 100 - stepPenalty) : Math.round((stepsDone / stepsTotal) * 70);
      const qTotal = Math.max(1, (spec.postQuiz || []).length);
      const qCorrect = labState.quizAnswers.filter(a => a.ok).length;
      const quizPct = labState.quizFinished ? Math.round((qCorrect / qTotal) * 100) : 85;
      const obsOk = labState.observations.length >= 2;
      const concOk = labState.conclusionSolved;
      const accuracyPct = Math.round(stepsAccuracy * 0.45 + (concOk ? 20 : 12) + (quizPct * 0.35));
      const flawless = labState.mistakes === 0 && labState.goalReached && (!labState.quizFinished || qCorrect === qTotal);
      const masteryLevel = accuracyPct >= 90 ? 'عالم متمكّن 🏆' : (accuracyPct >= 75 ? 'باحث متقن ⭐' : 'مستكشف واعد 🌱');

      return {
        completed: true,
        accuracyPct,
        stepsAccuracy,
        observationOk: obsOk,
        conclusionOk: concOk,
        quizScore: labState.quizFinished ? qCorrect : qTotal,
        quizTotal: qTotal,
        attempts: labState.attempts,
        mistakes: labState.mistakes,
        flawless,
        masteryLevel,
        predictionChoice: labState.predictionIdx,
        completedAt: new Date().toLocaleDateString('ar-EG')
      };
    }

    // ---------------------------------------------------------
    // PLACE TOOL HANDLER (Supports Drag-Drop & Tap-to-Place)
    // ---------------------------------------------------------
    function tryPlaceToolInZone(toolId, zoneId) {
      const tool = (spec.toolbox || []).find(t => t.id === toolId);
      const zone = (spec.dropZones || []).find(z => z.id === zoneId);
      if (!tool || !zone) return;

      if (labState.placedZones[zone.id] === zone.accepts) {
        setHint(`✓ موضع «${esc(zone.label)}» مُركّب بالفعل بشكل سليم.`, 'info');
        return;
      }

      // Distractor tool check — Pedagogical Error Handling!
      if (tool.targetZone === 'distractor') {
        labState.mistakes++;
        labState.attempts++;
        av.sfxWrong();
        setHint(tool.wrongHint || '💡 فكّر علميًا: هذه الأداة لا تناسب هدف التجربة، راجع وظيفة كل أداة في صندوق الأدوات!', 'warn');
        const zEl = root.querySelector(`[data-vlab-zone="${zoneId}"]`);
        if (zEl) {
          zEl.classList.add('shake-wrong');
          setTimeout(() => zEl.classList.remove('shake-wrong'), 400);
        }
        return;
      }

      // Wrong socket check — Pedagogical Guidance!
      if (zone.accepts !== tool.id) {
        labState.mistakes++;
        labState.attempts++;
        av.sfxWrong();
        setHint(`💡 تلميح تركيب: أداة «${esc(tool.name)}» صحيحة للتجربة لكن هذا ليس موضعها! ${esc(tool.hint || 'جرّب الموضع المخصص لها على الطاولة.')}`, 'warn');
        return;
      }

      // Correct placement!
      labState.placedZones[zone.id] = tool.id;
      labState.selectedToolId = null;
      if (labState.phase === 'predict') labState.phase = 'execute';
      av.sfxClue();
      addObservation(`🔧 تم تركيب «${tool.name}» في (${zone.label}).`);

      if (allZonesFilled()) {
        setHint('✅ ممتاز! اكتمل تركيب جميع أدوات التجربة بنجاح — الآن غيّر المتغيرات وشغّل التجربة بنفسك!', 'ok');
        addObservation('🧪 اكتمل تجهيز طاولة المعمل وأصبحت الأجهزة جاهزة للتشغيل.');
      } else {
        const rem = (spec.dropZones || []).length - Object.keys(labState.placedZones).length;
        setHint(`👍 أحسنت! تم تثبيت «${esc(tool.name)}» — بقي تركيب ${rem} أداة لإكمال الجهاز.`, 'ok');
      }

      refreshToolboxAndZonesDom();
      refreshInstructionDom();
      refreshPhasesDom();
      evaluateGoal();
    }

    // ---------------------------------------------------------
    // ACTION BUTTONS & VARIABLE CHANGE HANDLER
    // ---------------------------------------------------------
    function handleControlAction(ctrlId) {
      if (!allZonesFilled()) {
        labState.mistakes++;
        av.sfxWrong();
        setHint('💡 تلميح عملي: لا يمكن تشغيل التفاعل قبل استكمال تركيب الأدوات الثلاث على طاولة المعمل! اسحب الأدوات المتبقية أولًا.', 'warn');
        return;
      }

      labState.interacted = true;
      const p = labState.params;
      const s = labState.sim;

      if (spec.simType === 'lavoisier_chem' && ctrlId === 'mixAction') {
        s.mixed = true;
        s.mixAnim = 0;
        if (p.reactionType === 'gas' && !p.sealed) {
          s.mixedSealed = false;
          labState.mistakes++;
          av.sfxWrong();
          addObservation(`⚠️ عند خلط المتفاعلات في دورق مفتوح تسرب غاز CO₂ للهواء فانخفضت قراءة الميزان ظاهريًا إلى ${(220 + Number(p.volumeMl) - 4.2).toFixed(2)} جم!`);
          setHint('💡 تلميح علمي مهم: لاحظتَ خروج فقاعات الغاز من فوهة الدورق المفتوح؟ الكتلة لم تفنَ بل هرب الغاز للهواء! أغلق «السدادة المطاطية المحكمة» وأعد المزج للتحقق.', 'warn');
        } else {
          s.mixedSealed = true;
          av.sfxClue();
          const totalMass = (220 + Number(p.volumeMl)).toFixed(2);
          if (p.reactionType === 'gas') {
            addObservation(`⚗️ تصاعدت فقاعات غاز CO₂ داخل الدورق المغلق وبقيت الكتلة ثابتة تمامًا: ${totalMass} جم قبل = ${totalMass} جم بعد!`);
          } else {
            addObservation(`⚗️ تكوّن راسب أبيض من كلوريد الفضة AgCl↓ في القاع وبقيت الكتلة ثابتة تمامًا: ${totalMass} جم!`);
          }
        }
      } else if (spec.simType === 'ohm_circuit' && ctrlId === 'logPoint') {
        if (!p.switchClosed) {
          labState.mistakes++;
          av.sfxWrong();
          setHint('💡 الدائرة مفتوحة حاليًا (I = 0 A)! أغلق المفتاح الكهربائي أولًا ليسري التيار ثم سجّل القراءة.', 'warn');
          return;
        }
        const v = Number(p.voltage);
        const r = Number(p.resistance);
        const i = Number((v / r).toFixed(2));
        s.loggedPoints.push({ v, r, i });
        av.sfxClick();
        addObservation(`📈 قراءة مسجلة: V = ${v} فولت، R = ${r} Ω  ⇒  شدة التيار I = ${i} أمبير.`);
      } else if (spec.simType === 'mendel_genetics' && ctrlId === 'pollinateAction') {
        s.pollinated = true;
        s.growAnim = 0.05;
        av.sfxClue();
        const ratioTxt = p.crossMode === 'f1' ? '100% سائد هجين (4:0)' : (p.crossMode === 'f2' ? '3 سائد : 1 متنحي (75% : 25%)' : '1 سائد : 1 متنحي (50% : 50%)');
        addObservation(`🌱 تم التلقيح الخلطي (${p.crossMode.toUpperCase()}) ونمت البادرات في الضوء بنسبة: ${ratioTxt}.`);
      } else if (spec.simType === 'newton_mechanics' && ctrlId === 'launchAction') {
        if (p.station === 'prism') {
          addObservation(`🌈 سقط الضوء الأبيض بزاوية ${p.forceN}° على المنشور الزجاجي وتحلل لألوان الطيف.`);
        } else {
          const mu = p.surface === 'ice' ? 0.02 : (p.surface === 'wood' ? 0.22 : 0.48);
          const fNet = Math.max(0.5, Number(p.forceN) - mu * Number(p.massKg) * 9.8);
          const acc = Number((fNet / Number(p.massKg)).toFixed(1));
          s.lastAcc = acc;
          s.cartX = 80;
          s.cartV = 1.5;
          s.launching = true;
          s.launchedCount++;
          av.sfxClick();
          addObservation(`🚀 انطلقت العربة (كتلة ${p.massKg} كجم، قوة ${p.forceN}N) بتسارع صافي a = ${acc} م/ث².`);
        }
      } else if (spec.simType === 'faraday_induction' && ctrlId === 'flipPoles') {
        s.polesFlipped = !s.polesFlipped;
        av.sfxClick();
        addObservation(`🧲 تم عكس قطبي المغناطيس (${s.polesFlipped ? 'S-N' : 'N-S'}) فانعكس اتجاه انحراف الجلفانومتر.`);
      } else if (spec.simType === 'celsius_thermal') {
        const t = Number(p.tempC);
        if (ctrlId === 'markZero') {
          if (t <= 1) {
            s.markedZero = true;
            av.sfxClue();
            addObservation('🧊 تم تثبيت العلامة السفلى لتجمد الماء النقي عند 0°C.');
            setHint('✓ ممتاز! عيّنت نقطة التجمد 0°C — الآن سخّن الماء إلى 100°C لتعيين علامة الغليان.', 'ok');
          } else {
            labState.mistakes++;
            av.sfxWrong();
            setHint(`💡 درجة الحرارة الآن ${t}°C والماء ما زال سائلًا! اخفض الحرارة بالتبريد حتى 0°C أولًا لتعيين نقطة التجمد.`, 'warn');
          }
        } else if (ctrlId === 'markHundred') {
          if (t >= 99) {
            s.markedHundred = true;
            av.sfxClue();
            addObservation('💨 تم تثبيت العلامة العليا لغليان الماء النقي عند 100°C وتقسيم المسافة إلى 100 درجة.');
          } else {
            labState.mistakes++;
            av.sfxWrong();
            setHint(`💡 درجة الحرارة الآن ${t}°C ولم يصل الماء للغليان بعد! ارفع الحرارة إلى 100°C أولًا.`, 'warn');
          }
        }
      } else if (spec.simType === 'mendeleev_periodic' && ctrlId === 'placeAction') {
        if (p.candidate === 'ge') {
          s.placedGe = true;
          av.sfxClue();
          addObservation('📌 تطابق الجيرمانيوم (Ge = 72.6، أكسيد GeO₂) تمامًا مع تنبؤ مندليف لعنصر إيكا-سيليكون!');
        } else {
          labState.mistakes++;
          av.sfxWrong();
          setHint('💡 انظر لقراءات جهاز التحليل: هذه العينة لا تطابق الوزن الذري المتوقع (~72) ولا صيغة الأكسيد RO₂ بين السيليكون والقصدير! افحص عينة أخرى.', 'warn');
        }
      } else if (spec.simType === 'moseley_xray' && ctrlId === 'scanAction') {
        av.sfxClick();
        addObservation(`☢️ فحص الأشعة السينية لعنصر (${p.targetEl}) أظهر خطًا طيفيًا يحدد عدده الذري بدقة.`);
        if (p.orderChoice === 'right_z') {
          s.confirmedMoseley = true;
          addObservation('✅ تم اعتماد ترتيب الجدول الدوري الحديث تصاعديًا حسب العدد الذري: التيلوريوم (52) قبل اليود (53).');
        } else if (p.orderChoice === 'wrong_weight') {
          labState.mistakes++;
          av.sfxWrong();
          setHint('💡 لو وضعنا اليود (53) قبل التيلوريوم (52) حسب الوزن الذري لاختل تسلسل البروتونات وخواص الهالوجينات! رتّبهما حسب العدد الذري Z.', 'warn');
        } else {
          setHint('💡 بعد فحص الأشعة السينية، اختر الترتيب الصحيح لزوج (التيلوريوم واليود) من القائمة ثم اعتمد النتيجة.', 'info');
        }
      } else if (spec.simType === 'lewis_bonding' && ctrlId === 'bondAction') {
        const req = p.molecule === 'CH4' ? 4 : (p.molecule === 'H2O' ? 6 : 1);
        if (Number(p.dotsPlaced) !== req) {
          labState.mistakes++;
          av.sfxWrong();
          setHint(`💡 راجع التوزيع الإلكتروني: الذرة المركزية في (${p.molecule}) تحتاج ${req} نقاط تكافؤ في مستواها الخارجي قبل تكوين الرابطة (وليس ${p.dotsPlaced})!`, 'warn');
        } else {
          s.bondedOk = true;
          av.sfxClue();
          addObservation(`🔗 اكتمل تركيب لويس وتكوّنت الروابط المستقرة في (${p.molecule}) بنجاح!`);
        }
      } else if (spec.simType === 'rutherford_goldfoil' && ctrlId === 'fireAlpha') {
        const count = Number(p.beamRate) || 16;
        av.sfxClick();
        for (let i = 0; i < count; i++) {
          const aimCore = (i === Math.floor(count / 2));
          const nearCore = (i === 2 || i === count - 3);
          const y = aimCore ? 170 : (nearCore ? 153 : (45 + Math.random() * 245));
          s.alphas.push({ x: 55 - i * 14, y, vx: 6.2, vy: 0, hit: false, col: '#34D399' });
        }
        addObservation(`☢️ أُطلقت دفعة من ${count} جسيم ألفا موجب نحو رقيقة الذهب.`);
      } else if (spec.simType === 'chadwick_nucleus' && ctrlId === 'testBeam') {
        const pr = Number(p.protons), nr = Number(p.neutrons);
        if (pr === 6 && nr === 6) {
          s.testedCarbon12 = true;
          av.sfxClue();
          addObservation('⚛️ نواة الكربون-12 مستقرة تمامًا (6 بروتونات موجبة + 6 نيوترونات متعادلة = عدد كتلي 12).');
        } else {
          labState.mistakes++;
          av.sfxWrong();
          setHint(`💡 لديك الآن ${pr} بروتونات و ${nr} نيوترونات (العدد الكتلي = ${pr + nr}). لبناء نواة الكربون-12 المستقرة اضبط 6 بروتونات و 6 نيوترونات!`, 'warn');
        }
      } else if (spec.simType === 'pasteur_swanneck' && ctrlId === 'coolNow') {
        const t = Number(p.heatTemp);
        if (p.flaskNeck === 'open') {
          labState.mistakes++;
          av.sfxWrong();
          setHint('💡 الدورق المفتوح مستقيم العنق سمح بدخول الغبار المحمّل بالبكتيريا بعد التبريد! اختر «دورق باستير ذا العنق المنحني».', 'warn');
        } else if (t < 70) {
          labState.mistakes++;
          av.sfxWrong();
          setHint(`💡 درجة الحرارة (${t}°C) غير كافية للقضاء على البكتيريا الممرضة في الحليب! ارفعها لنطاق البسترة (72°C – 78°C).`, 'warn');
        } else if (t > 88) {
          labState.mistakes++;
          av.sfxWrong();
          setHint(`💡 الغليان المرتفع (${t}°C) يغيّر طعم الحليب ويتلف بعض بروتيناته وفيتاميناته؛ البسترة المثالية تكون حول 72°C–76°C ثم تبريد مفاجئ!`, 'warn');
        } else {
          s.pasteurizedClean = true;
          av.sfxClue();
          addObservation(`🥛 نجحت البسترة عند ${t}°C متبوعة بالتبريد المفاجئ، وحجز العنق المنحني غبار الهواء فبقي الحليب نقيًا ومغذيًا!`);
        }
      } else if (spec.simType === 'fleming_penicillin' && ctrlId === 'measureHalo') {
        if (Number(p.incubateHours) < 18) {
          labState.mistakes++;
          av.sfxWrong();
          setHint('💡 زمن التحضين قصير جدًا لم تنمُ فيه المستعمرات بعد! ارفع زمن التحضين إلى 18 أو 24 ساعة عند 37°C أولًا.', 'warn');
        } else {
          s.measuredHalo = true;
          const diam = Math.round(14 + Number(p.concentration) * 0.22);
          av.sfxClue();
          addObservation(`📏 قُطْر هالة التثبيط الصافية حول قرص البنيسيليوم = ${diam} مم، بينما القطر حول قرص الماء الضابط = 0 مم!`);
        }
      } else if (spec.simType === 'joule_calorimeter' && ctrlId === 'dropAction') {
        const addJ = Number(p.weightKg) * 20;
        s.totalJoules += addJ;
        s.paddleSpin = 1.0;
        av.sfxClick();
        const waterT = (20 + s.totalJoules / 250).toFixed(2);
        addObservation(`🔄 سقط الثقل (${p.weightKg} كجم) فبذل شغلًا كليًا = ${s.totalJoules} جول وارتفعت حرارة الماء المعزول إلى ${waterT}°C.`);
      } else if (spec.simType === 'becquerel_radiation' && ctrlId === 'developPlate') {
        s.plateDeveloped = true;
        av.sfxClue();
        addObservation('🎞️ ظهر خيال المفتاح المعدني بوضوح على اللوح الفوتوغرافي داخل الدرج المظلم بفعل إشعاعات اليورانيوم غير المرئية!');
      } else if (spec.simType === 'beadle_neurospora' && ctrlId === 'runPathway') {
        if (p.geneState === 'mutated' && p.supplement === 'none') {
          s.pathwayHalted = true;
          addObservation('⚠️ الجين الطافر عجز عن إنتاج الإنزيم فتوقف التفاعل ولم ينمُ الفطر في البيئة الأساسية.');
          setHint('💡 لاحظتَ توقف المسار عند غياب الإنزيم؟ الآن جرّب تفعيل «جين سليم نشط» أو إضافة «الأرجينين» لتعويض التفاعل المتوقف!', 'info');
        } else {
          s.pathwayHalted = false;
          s.pathwayCompleted = true;
          av.sfxClue();
          addObservation('🧬 اكتمل المسار الحيوي (جين ← إنزيم ← تفاعل ← بروتين ← ظهور الصفة والنمو)!');
        }
      } else if (spec.simType === 'wegener_fossils_3d' && ctrlId === 'excavated') {
        s.fossilsExcavated = true;
        av.sfxClue();
        addObservation('⛏️ تم استخراج حفريات متطابقة لزاحف «الميزوصورس» ونبات «السرخس» في نفس الطبقة الصخرية بالبرازيل وغرب أفريقيا!');
      } else if (spec.simType === 'zewail_femto' && ctrlId === 'capture') {
        if (s.zewailDist < 74) {
          s.capturedTransition = true;
          s.zewailFlash = 0.85;
          av.sfxClue();
          addObservation('📸 لقطة فيمتو ثانية ناجحة! تم تصوير لحظة تكوّن الرابطة الكيميائية في الحالة الانتقالية.');
        } else {
          labState.mistakes++;
          av.sfxWrong();
          s.zewailFlash = 0.4;
          setHint('💡 الذرتان كانتا متباعدتين لحظة النبضة! راقب اقترابهما داخل المربع الذهبي واضغط في اللحظة المناسبة.', 'warn');
        }
      } else if (spec.simType === 'bohr_orbits') {
        if (ctrlId === 'excite') {
          s.bohrLevel = Math.min(3, s.bohrLevel + 1);
          av.sfxClick();
          addObservation(`⚡ امتص الإلكترون كم طاقة وقفز إلى المستوى (${['K', 'L', 'M', 'N'][s.bohrLevel]}).`);
        } else if (ctrlId === 'relax') {
          if (s.bohrLevel > 0) {
            s.bohrLevel = 0;
            s.photonWave = 24;
            s.emittedPhoton = true;
            av.sfxClue();
            addObservation('✨ عاد الإلكترون لمستواه المستقر K وأطلق فوتون طيف خطي محدد التردد!');
          } else {
            setHint('💡 الإلكترون في المستوى المستقر K بالفعل — أعطِه كم طاقة أولًا لإثارته!', 'info');
          }
        }
      } else if (spec.simType === 'savart_sound' && ctrlId === 'playTone') {
        const freq = Number(p.teeth) * Number(p.rps);
        s.playedSavart = true;
        s.wheelSpin = 1.0;
        av.playTone(Math.min(1200, Math.max(160, freq)), 0.65, 'sawtooth', 0.11);
        addObservation(`🔊 دار ترس عجلة سافار (${p.teeth} سن × ${p.rps} د/ث) فأصدر نغمة ترددها = ${freq} Hz.`);
      } else if (spec.simType === 'generic_physics_wave') {
        if (ctrlId === 'sampleCloud') {
          s.cloudPoints += 100;
          av.sfxClick();
          addObservation(`☁️ تم رصد ${s.cloudPoints} موضع احتمالي لتكثف السحابة الإلكترونية والأوربيتال.`);
        } else if (ctrlId === 'expose') {
          s.dnaExposed = true;
          av.sfxClue();
          addObservation('🧬 ظهرت خطوط الحيود المتصالبة على شكل حرف (X) في الصورة 51 مؤكدةً اللولب المزدوج لـ DNA!');
        }
      }

      refreshInstructionDom();
      evaluateGoal();
    }

    function handleParamChange(ctrlId, newVal) {
      labState.params[ctrlId] = newVal;
      if (allZonesFilled()) labState.interacted = true;
      const s = labState.sim;
      const p = labState.params;

      if (spec.simType === 'faraday_induction' && ctrlId === 'magPos' && allZonesFilled()) {
        const delta = Math.abs(Number(newVal) - s.lastMagPos);
        const dir = Number(newVal) >= s.lastMagPos ? 1 : -1;
        s.lastMagPos = Number(newVal);
        if (delta > 0.5) {
          const turnsFactor = Number(p.turns) / 100;
          const emf = Math.min(8.5, delta * 0.42 * turnsFactor);
          s.currentEmf = emf * dir * (s.polesFlipped ? -1 : 1);
          s.peakEmf = Math.max(s.peakEmf, emf);
          s.fluxMoves++;
          if (emf >= 3.5) addObservation(`⚡ ولّدت الحركة السريعة داخل ملف (${p.turns} لفة) قوة دافعة مستحثة = ${emf.toFixed(1)} فولت!`);
        }
      } else if (spec.simType === 'hooke_microscope' && allZonesFilled()) {
        if (Math.abs(Number(p.focus) - 75) <= 7) {
          s.inspectedSpecimens.add(p.specimen);
          addObservation(`🔬 اتضحت معالم (${p.specimen === 'cork' ? 'حجرات خلايا الفلين' : 'الخلية النباتية الحية والبلاستيدات الخضراء'}) بتكبير ${Number(p.objective) * 10}×.`);
        }
      } else if (spec.simType === 'ampere_magnetic' && allZonesFilled()) {
        s.testedDirs.add(p.wireDir);
        if (Number(p.currentA) >= 6) {
          addObservation(`🧲 عند تيار ${p.currentA}A (${p.wireDir === 'same' ? 'نفس الاتجاه' : 'اتجاهين متضادين'}) حدث ${p.wireDir === 'same' ? 'تجاذب' : 'تنافر'} واضح بين السلكين.`);
        }
      } else if (spec.simType === 'archimedes_buoyancy' && ctrlId === 'material' && allZonesFilled()) {
        s.testedMaterials.add(newVal);
        const dMap = { wood: 0.6, ice: 0.9, iron: 7.8 };
        const nMap = { wood: 'الخشب', ice: 'الثلج', iron: 'الحديد' };
        const rhoL = Number(p.liquidRho);
        addObservation(`🧪 عينة ${nMap[newVal]} (كثافة ${dMap[newVal]}): ${dMap[newVal] < rhoL ? 'طفت فوق السطح' : 'غاصت في القاع وأزاحت حجمها من الماء'}.`);
      } else if (spec.simType === 'ohm_circuit' && allZonesFilled() && p.switchClosed) {
        const iVal = (Number(p.voltage) / Math.max(1, Number(p.resistance))).toFixed(2);
        if (Math.abs(Number(iVal) - 2) < 0.05) {
          addObservation(`⚡ تحققت علاقة أوم بدقة: عند V = ${p.voltage}V و R = ${p.resistance}Ω أصبحت شدة التيار I = ${iVal}A.`);
        }
      } else if (spec.simType === 'volta_electrochem' && allZonesFilled()) {
        const emf = p.connMode === 'series' ? (Number(p.cellsCount) * 1.5) : 1.5;
        addObservation(`🔋 توصيل ${p.cellsCount} أعمدة على (${p.connMode === 'series' ? 'التوالي' : 'التوازي'}) أعطى قوة دافعة كلية = ${emf.toFixed(1)} فولت.`);
      }

      refreshInstructionDom();
      evaluateGoal();
    }

    // ---------------------------------------------------------
    // RENDER SHELL HTML
    // ---------------------------------------------------------
    function renderWorkstationShell() {
      const title = (expCfg && expCfg.title) || spec.envLabel;
      root.innerHTML = `
        <div class="vlab-shell rounded-3xl border-2 border-emerald-300/80 shadow-xl overflow-hidden space-y-0" dir="rtl">
          <!-- Lab Studio Header & 4-Phase Scientific Inquiry Bar -->
          <div class="bg-gradient-to-l from-[#0F294A] via-[#14375E] to-[#0A1C34] text-white p-4 sm:p-5 space-y-3.5 border-b border-white/10">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-navy-900 text-[11px] font-black">🧪 المعمل الافتراضي التفاعلي</span>
                  <span class="text-[11px] font-bold text-emerald-300">${esc(spec.envLabel)}</span>
                </div>
                <h4 class="text-base sm:text-xl font-black text-white">${esc(title)} — ${esc(sci.nameAr)}</h4>
              </div>
              <div id="vlabStatusPill" class="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-amber-200">
                🔬 نفّذ الخطوات بنفسك كعالم حقيقي
              </div>
            </div>

            <!-- 4-Phase Scientific Inquiry Tabs -->
            <div id="vlabPhaseBar" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
          </div>

          <!-- Phase 1 Banner: Hypothesis / Prediction (Collapsible / Always accessible) -->
          <div id="vlabPhase1Mount" class="px-4 sm:px-5 pt-4"></div>

          <!-- Phase 2 Main Hands-On Lab Studio (5 Mandatory Sections!) -->
          <div id="vlabPhase2Mount" class="p-4 sm:p-5 space-y-4">
            <!-- Section 5: 5 Explicit Lab Control Buttons -->
            <div class="flex flex-wrap items-center justify-between gap-2 bg-[#F6FAFD] border-2 border-slate-200 rounded-2xl p-2.5">
              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button type="button" id="vlabStartBtn" class="btn-3d btn-3d-emerald px-3.5 py-2 rounded-xl text-xs font-black">▶️ ابدأ التجربة</button>
                <button type="button" id="vlabRetryStepBtn" class="btn-3d btn-3d-white px-3 py-2 rounded-xl text-xs font-black">↩️ أعد الخطوة</button>
                <button type="button" id="vlabPauseBtn" class="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-black">⏸️ أوقف التجربة</button>
                <button type="button" id="vlabContinueBtn" class="btn-3d btn-3d-gold px-3.5 py-2 rounded-xl text-xs font-black">⏭️ أكمل التجربة</button>
              </div>
              <button type="button" id="vlabResetBtn" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs font-extrabold">🔄 إعادة التجربة من البداية</button>
            </div>

            <!-- Main 12-Col Responsive Lab Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <!-- Section 2: Toolbox & Materials Rack (Right Column in RTL — 4 cols) -->
              <div class="lg:col-span-4 space-y-3.5">
                <div class="bg-[#F6FAFD] rounded-3xl border-2 border-slate-200 p-4 space-y-3 shadow-sm">
                  <div class="flex items-center justify-between gap-2">
                    <h5 class="text-sm font-black text-navy-800 flex items-center gap-1.5"><span>🧰</span> صندوق الأدوات والمواد</h5>
                    <span class="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">سحب وإفلات أو لمس</span>
                  </div>
                  <p class="text-[11px] text-slate-600 font-bold leading-snug">اسحب كل أداة علمية مناسبة إلى موضعها على طاولة التجربة (واحذر الأداة غير المناسبة!):</p>
                  <div id="vlabToolboxList" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2"></div>
                </div>

                <!-- Section 3: Guided Instructions & Smart Hint Panel -->
                <div class="bg-white rounded-3xl border-2 border-slate-200 p-4 space-y-3 shadow-sm">
                  <div class="flex items-center justify-between gap-2">
                    <h5 class="text-sm font-black text-navy-800 flex items-center gap-1.5"><span>📋</span> لوحة التعليمات</h5>
                    <span id="vlabStepBadge" class="text-[11px] font-black bg-navy-800 text-white px-2.5 py-0.5 rounded-full">الخطوة 1</span>
                  </div>
                  <div id="vlabCurrentStepBox" class="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs font-extrabold text-navy-800 leading-relaxed"></div>
                  <div id="vlabStepsChecklist" class="space-y-1.5 text-[11px]"></div>
                  <div id="vlabHintBox" class="rounded-2xl border-2 bg-sky-50 border-sky-200 text-sky-950 p-3 text-xs font-bold leading-relaxed">${esc(labState.hintMsg)}</div>
                </div>
              </div>

              <!-- Section 1: Main Experiment Workbench + Section 4: Live Observations (8 cols) -->
              <div class="lg:col-span-8 space-y-4">
                <div class="vlab-bench-bg rounded-3xl border-2 border-slate-700 p-3.5 sm:p-4 shadow-xl space-y-3 text-white">
                  <div class="flex items-center justify-between flex-wrap gap-2 px-1">
                    <span class="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                      <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      منطقة التجربة الرئيسية — طاولة المختبر التفاعلية
                    </span>
                    <span id="vlabLiveReadoutBadge" class="text-[11px] font-latin font-black bg-black/45 border border-white/15 px-3 py-1 rounded-full text-amber-300">جاهز للتركيب</span>
                  </div>

                  <!-- Apparatus Drop Zones inside the Workbench -->
                  <div id="vlabDropZones" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5"></div>

                  <!-- Interactive High-DPI Simulation Canvas -->
                  <div class="relative rounded-2xl overflow-hidden border border-sky-400/25 bg-[#061121]">
                    <canvas id="vlabCanvas" width="760" height="330" style="aspect-ratio: 760 / 330;" class="w-full h-auto block touch-none select-none"></canvas>
                    <div id="vlabPausedOverlay" class="hidden absolute inset-0 bg-navy-900/75 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-white">
                      <div class="text-3xl">⏸️</div>
                      <div class="text-sm font-black">التجربة متوقفة مؤقتًا</div>
                      <button type="button" id="vlabResumeOverlayBtn" class="btn-3d btn-3d-emerald px-4 py-2 rounded-xl text-xs font-black">▶️ استئناف التجربة</button>
                    </div>
                  </div>

                  <!-- Interactive Variable Controls (Sliders, Selectors, Switches, Triggers) -->
                  <div id="vlabControlsMount" class="bg-white/95 text-navy-800 rounded-2xl p-3.5 sm:p-4 space-y-3"></div>
                </div>

                <!-- Section 4: Live Observations, Law/Equation & Variables Panel -->
                <div class="bg-white rounded-3xl border-2 border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-sm">
                  <div class="flex items-center justify-between flex-wrap gap-2">
                    <h5 class="text-sm font-black text-navy-800 flex items-center gap-1.5"><span>📓</span> لوحة الملاحظات والقياسات العلمية</h5>
                    <span class="text-[11px] font-bold text-slate-500">الأخطاء المصححة ذاتيًا: <strong id="vlabMistakesCount" class="text-navy-800 font-latin">0</strong></span>
                  </div>
                  ${spec.equation ? `
                    <div class="p-3 rounded-2xl bg-navy-900 text-amber-300 text-xs sm:text-sm font-black text-center dir-ltr font-latin tracking-wide">
                      ${esc(spec.equation)}
                    </div>` : ''}
                  ${spec.variables ? `
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                      <div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200"><strong class="text-sky-900 block">🎛️ المتغير المستقل:</strong><span class="text-slate-700 font-semibold">${esc(spec.variables.independent)}</span></div>
                      <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200"><strong class="text-emerald-900 block">📊 المتغير التابع:</strong><span class="text-slate-700 font-semibold">${esc(spec.variables.dependent)}</span></div>
                      <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200"><strong class="text-amber-900 block">🔒 العوامل الضابطة:</strong><span class="text-slate-700 font-semibold">${esc(spec.variables.controlled)}</span></div>
                    </div>` : ''}
                  <div id="vlabObservationsList" class="space-y-1.5 text-xs"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Phase 3 & Phase 4 Mount (Observation/Conclusion & Post-Lab Assessment + Scorecard) -->
          <div id="vlabPhase34Mount" class="hidden p-4 sm:p-6 bg-[#F6FAFD] border-t-2 border-slate-200"></div>
        </div>`;

      refreshPhasesDom();
      refreshPhase1Dom();
      refreshToolboxAndZonesDom();
      refreshControlsDom();
      refreshInstructionDom();
      refreshObservationsDom();
      bindShellEvents();
      startCanvasSimulation();
    }

    // ---------------------------------------------------------
    // SUB-DOM REFRESHERS
    // ---------------------------------------------------------
    function refreshPhasesDom() {
      const bar = root.querySelector('#vlabPhaseBar');
      if (!bar) return;
      const phases = [
        { id: 'predict',  icon: '🔮', label: '1. توقّع النتيجة',       done: labState.predictionIdx !== null },
        { id: 'execute',  icon: '🧪', label: '2. تنفيذ التجربة',       done: labState.goalReached },
        { id: 'conclude', icon: '💡', label: '3. الملاحظة والاستنتاج', done: labState.conclusionSolved },
        { id: 'evaluate', icon: '📊', label: '4. التقييم والتقرير',    done: labState.quizFinished }
      ];
      bar.innerHTML = phases.map(ph => {
        const isAct = labState.phase === ph.id;
        const cls = isAct ? 'vlab-phase-btn active' : (ph.done ? 'vlab-phase-btn done-phase' : 'bg-white/10 hover:bg-white/20 text-slate-100 border-white/15');
        return `
          <button type="button" data-vlab-phase="${ph.id}" class="${cls} border-2 rounded-2xl px-3 py-2 text-xs font-black flex items-center justify-center gap-1.5 transition">
            <span>${ph.done && !isAct ? '✅' : ph.icon}</span>
            <span class="truncate">${ph.label}</span>
          </button>`;
      }).join('');

      bar.querySelectorAll('[data-vlab-phase]').forEach(btn => {
        btn.addEventListener('click', () => {
          av.sfxClick();
          switchPhase(btn.dataset.vlabPhase);
        });
      });

      const pill = root.querySelector('#vlabStatusPill');
      if (pill) {
        pill.innerHTML = labState.quizFinished
          ? '🏆 اكتمل المعمل والتقييم بنجاح!'
          : (labState.goalReached ? '✅ نجحت التجربة! انتقل للاستنتاج والتقييم' : '🔬 نفّذ الخطوات بنفسك كعالم حقيقي');
      }
    }

    function switchPhase(targetPhase) {
      labState.phase = targetPhase;
      const p1 = root.querySelector('#vlabPhase1Mount');
      const p2 = root.querySelector('#vlabPhase2Mount');
      const p34 = root.querySelector('#vlabPhase34Mount');
      if (targetPhase === 'predict' || targetPhase === 'execute') {
        if (p1) p1.classList.toggle('hidden', targetPhase === 'execute' && labState.predictionIdx !== null);
        if (p2) p2.classList.remove('hidden');
        if (p34) p34.classList.add('hidden');
        refreshPhase1Dom();
      } else {
        if (p1) p1.classList.add('hidden');
        if (p2) p2.classList.add('hidden');
        if (p34) {
          p34.classList.remove('hidden');
          renderPhase3And4Dom();
        }
      }
      refreshPhasesDom();
    }

    function refreshPhase1Dom() {
      const m = root.querySelector('#vlabPhase1Mount');
      if (!m || !spec.prediction) return;
      if (labState.phase === 'execute' && labState.predictionIdx !== null) {
        m.classList.add('hidden');
        return;
      }
      m.classList.remove('hidden');
      const pred = spec.prediction;
      m.innerHTML = `
        <div class="rounded-3xl border-2 ${labState.predictionIdx !== null ? 'bg-emerald-50/90 border-emerald-300' : 'bg-amber-50/90 border-[#F59E0B]'} p-4 sm:p-5 space-y-3 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="px-3 py-1 rounded-full bg-[#0F294A] text-[#FBBF24] text-xs font-black">🔮 المرحلة 1 من 4: توقّع النتيجة قبل التجريب (الفرضية العلمية)</span>
            ${labState.predictionIdx !== null ? `<button type="button" id="hidePredBannerBtn" class="text-xs font-black text-[#0D9488] underline">الانتقال لطاولة التجربة ↓</button>` : ''}
          </div>
          <p class="text-xs sm:text-sm font-black text-navy-800 leading-relaxed">${esc(pred.question)}</p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            ${pred.options.map((opt, idx) => {
              const picked = labState.predictionIdx === idx;
              return `
                <button type="button" data-pred-opt="${idx}" class="pred-opt-btn text-right p-3 rounded-2xl border-2 text-xs font-extrabold leading-relaxed transition ${
                  picked ? 'bg-[#0F294A] text-white border-[#10B981] shadow-md' : 'bg-white hover:bg-amber-100/60 border-slate-200 text-navy-800'
                }">
                  <span class="inline-block w-5 h-5 rounded-md ${picked ? 'bg-[#10B981] text-white' : 'bg-amber-100 text-amber-900'} text-center font-black ml-1.5">${idx + 1}</span>
                  ${esc(opt)}
                </button>`;
            }).join('')}
          </div>
          ${labState.predictionIdx !== null ? `
            <div class="text-xs font-extrabold text-emerald-900 flex items-center justify-between flex-wrap gap-2 pt-1">
              <span>✓ تم حفظ فرضيتك العلمية! نفّذ التجربة عمليًا بالأسفل لتختبر صحة توقّعك بنفسك.</span>
            </div>` : ''}
        </div>`;

      m.querySelectorAll('.pred-opt-btn').forEach(b => {
        b.addEventListener('click', () => {
          labState.predictionIdx = parseInt(b.dataset.predOpt, 10);
          av.sfxClue();
          addObservation(`🔮 فرضيتك المسجلة قبل البدء: «${pred.options[labState.predictionIdx]}»`);
          labState.phase = 'execute';
          refreshPhasesDom();
          refreshPhase1Dom();
        });
      });
      const hideBtn = m.querySelector('#hidePredBannerBtn');
      if (hideBtn) hideBtn.addEventListener('click', () => { m.classList.add('hidden'); });
    }

    function refreshToolboxAndZonesDom() {
      const tb = root.querySelector('#vlabToolboxList');
      const dz = root.querySelector('#vlabDropZones');
      if (!tb || !dz) return;

      const installedSet = new Set(Object.values(labState.placedZones));

      tb.innerHTML = (spec.toolbox || []).map(tool => {
        const installed = installedSet.has(tool.id);
        const selected = labState.selectedToolId === tool.id;
        return `
          <div data-vlab-tool="${esc(tool.id)}" draggable="${installed ? 'false' : 'true'}"
               class="vlab-tool-card rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2 ${
                 installed ? 'installed-tool border-emerald-400' : (selected ? 'selected-tool border-amber-400' : 'bg-white border-slate-200 hover:border-[#0D9488]')
               }">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-9 h-9 rounded-xl ${installed ? 'bg-emerald-500 text-white' : 'bg-[#0F294A] text-amber-300'} flex items-center justify-center text-lg shrink-0">${tool.icon}</span>
              <span class="text-xs font-extrabold text-navy-800 leading-snug">${esc(tool.name)}</span>
            </div>
            <span class="text-[10px] font-black shrink-0 px-2 py-0.5 rounded-lg ${installed ? 'bg-emerald-100 text-emerald-800' : (selected ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-600')}">
              ${installed ? '✓ مُركّب' : (selected ? 'اختر موضعًا ←' : 'اسحب / اضغط')}
            </span>
          </div>`;
      }).join('');

      dz.innerHTML = (spec.dropZones || []).map(zone => {
        const placedId = labState.placedZones[zone.id];
        const placedTool = placedId ? (spec.toolbox || []).find(t => t.id === placedId) : null;
        const ready = Boolean(labState.selectedToolId) && !placedTool;
        return `
          <div data-vlab-zone="${esc(zone.id)}"
               class="vlab-dropzone rounded-2xl p-2.5 text-center cursor-pointer flex items-center justify-center gap-2 min-h-[54px] ${
                 placedTool ? 'zone-filled' : (ready ? 'ready-target' : '')
               }">
            ${placedTool
              ? `<span class="text-lg">${placedTool.icon}</span><div class="text-right"><div class="text-[10px] text-emerald-300 font-black">✓ ${esc(zone.label)}</div><div class="text-xs font-extrabold text-white">${esc(placedTool.name)}</div></div>`
              : `<span class="text-base opacity-80">➕</span><div class="text-right"><div class="text-xs font-black text-sky-200">${esc(zone.label)}</div><div class="text-[10px] text-slate-300 font-semibold">${ready ? 'اضغط هنا لتركيب الأداة المختارة' : 'أفلِت الأداة المناسبة هنا'}</div></div>`}
          </div>`;
      }).join('');

      bindDragAndTouchToolEvents();
    }

    function bindDragAndTouchToolEvents() {
      const tools = root.querySelectorAll('[data-vlab-tool]');
      const zones = root.querySelectorAll('[data-vlab-zone]');

      tools.forEach(el => {
        const toolId = el.dataset.vlabTool;
        const isInstalled = Object.values(labState.placedZones).includes(toolId);
        if (isInstalled) return;

        // 1. Click / Tap-to-Select
        el.addEventListener('click', () => {
          av.sfxClick();
          labState.selectedToolId = (labState.selectedToolId === toolId) ? null : toolId;
          refreshToolboxAndZonesDom();
        });

        // 2. HTML5 Desktop Drag & Drop
        el.addEventListener('dragstart', (e) => {
          labState.selectedToolId = toolId;
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', toolId);
            e.dataTransfer.effectAllowed = 'move';
          }
        });

        // 3. Mobile / Touch Pointer Drag Ghost
        el.addEventListener('touchstart', (e) => {
          if (!e.touches || !e.touches[0]) return;
          const t0 = e.touches[0];
          const toolObj = (spec.toolbox || []).find(x => x.id === toolId);
          let moved = false;
          let ghost = null;

          const onMove = (ev) => {
            const touch = ev.touches && ev.touches[0];
            if (!touch) return;
            if (!moved && Math.hypot(touch.clientX - t0.clientX, touch.clientY - t0.clientY) > 10) {
              moved = true;
              ghost = document.createElement('div');
              ghost.className = 'vlab-drag-ghost';
              ghost.innerHTML = `<span>${toolObj ? toolObj.icon : '🔧'}</span><span>${esc(toolObj ? toolObj.name : '')}</span>`;
              document.body.appendChild(ghost);
            }
            if (moved && ghost) {
              ev.preventDefault();
              ghost.style.left = touch.clientX + 'px';
              ghost.style.top = touch.clientY + 'px';
              zones.forEach(z => z.classList.remove('drag-over'));
              const hit = document.elementFromPoint(touch.clientX, touch.clientY);
              const zHit = hit && hit.closest && hit.closest('[data-vlab-zone]');
              if (zHit) zHit.classList.add('drag-over');
            }
          };

          const onEnd = (ev) => {
            window.removeEventListener('touchmove', onMove);
            window.removeEventListener('touchend', onEnd);
            zones.forEach(z => z.classList.remove('drag-over'));
            if (ghost) { ghost.remove(); ghost = null; }
            if (moved && ev.changedTouches && ev.changedTouches[0]) {
              const ct = ev.changedTouches[0];
              const hit = document.elementFromPoint(ct.clientX, ct.clientY);
              const zHit = hit && hit.closest && hit.closest('[data-vlab-zone]');
              if (zHit) {
                tryPlaceToolInZone(toolId, zHit.dataset.vlabZone);
              }
            }
          };

          window.addEventListener('touchmove', onMove, { passive: false });
          window.addEventListener('touchend', onEnd, { once: true });
        }, { passive: true });
      });

      zones.forEach(zEl => {
        const zoneId = zEl.dataset.vlabZone;
        zEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          zEl.classList.add('drag-over');
        });
        zEl.addEventListener('dragleave', () => zEl.classList.remove('drag-over'));
        zEl.addEventListener('drop', (e) => {
          e.preventDefault();
          zEl.classList.remove('drag-over');
          const toolId = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || labState.selectedToolId;
          if (toolId) tryPlaceToolInZone(toolId, zoneId);
        });
        zEl.addEventListener('click', () => {
          if (labState.selectedToolId) {
            tryPlaceToolInZone(labState.selectedToolId, zoneId);
          } else if (!labState.placedZones[zoneId]) {
            setHint('💡 اضغط أولًا على الأداة المناسبة من «صندوق الأدوات» أو اسحبها مباشرة إلى هذا الموضع.', 'info');
          }
        });
      });
    }

    function refreshControlsDom() {
      const mount = root.querySelector('#vlabControlsMount');
      if (!mount) return;
      const ctrls = spec.controls || [];
      mount.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          ${ctrls.map(c => {
            const val = labState.params[c.id];
            if (c.type === 'range') {
              return `
                <div class="bg-[#F6FAFD] border border-slate-200 rounded-2xl p-3 space-y-1.5">
                  <div class="flex items-center justify-between gap-2 text-xs font-extrabold text-navy-800">
                    <span>${esc(c.label)}</span>
                    <span id="vctrl_lbl_${c.id}" class="font-latin font-black text-[#0D9488]">${val}${c.unit || ''}</span>
                  </div>
                  <input type="range" data-vctrl-range="${c.id}" data-unit="${esc(c.unit || '')}"
                         min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${val}"
                         class="w-full accent-[#0D9488] cursor-pointer" />
                </div>`;
            }
            if (c.type === 'select') {
              return `
                <div class="bg-[#F6FAFD] border border-slate-200 rounded-2xl p-3 space-y-1.5">
                  <label class="block text-xs font-extrabold text-navy-800">${esc(c.label)}</label>
                  <select data-vctrl-select="${c.id}" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-black text-navy-800">
                    ${(c.options || []).map(o => `<option value="${esc(o.value)}" ${String(val) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                  </select>
                </div>`;
            }
            if (c.type === 'toggle') {
              const on = Boolean(val);
              return `
                <div class="bg-[#F6FAFD] border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <span class="text-xs font-extrabold text-navy-800">${esc(c.label)}</span>
                  <button type="button" data-vctrl-toggle="${c.id}" class="px-3.5 py-2 rounded-xl text-xs font-black transition ${
                    on ? 'bg-[#10B981] text-white shadow-sm' : 'bg-slate-200 text-slate-700'
                  }">${esc(on ? c.onText : c.offText)}</button>
                </div>`;
            }
            if (c.type === 'action') {
              return `
                <div class="sm:col-span-2">
                  <button type="button" data-vctrl-action="${c.id}" class="btn-3d btn-3d-gold w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-black">
                    ${esc(c.label)}
                  </button>
                </div>`;
            }
            return '';
          }).join('')}
        </div>`;

      mount.querySelectorAll('[data-vctrl-range]').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const id = inp.dataset.vctrlRange;
          const v = Number(e.target.value);
          const lbl = mount.querySelector(`#vctrl_lbl_${id}`);
          if (lbl) lbl.textContent = `${v}${inp.dataset.unit || ''}`;
          handleParamChange(id, v);
        });
      });
      mount.querySelectorAll('[data-vctrl-select]').forEach(sel => {
        sel.addEventListener('change', (e) => {
          av.sfxClick();
          handleParamChange(sel.dataset.vctrlSelect, e.target.value);
        });
      });
      mount.querySelectorAll('[data-vctrl-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          av.sfxClick();
          const id = btn.dataset.vctrlToggle;
          handleParamChange(id, !labState.params[id]);
          refreshControlsDom();
        });
      });
      mount.querySelectorAll('[data-vctrl-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          handleControlAction(btn.dataset.vctrlAction);
        });
      });
    }

    function refreshInstructionDom() {
      const steps = spec.steps || [];
      const curIdx = getCurrentStepIndex();
      const badge = root.querySelector('#vlabStepBadge');
      const curBox = root.querySelector('#vlabCurrentStepBox');
      const listEl = root.querySelector('#vlabStepsChecklist');
      const mCount = root.querySelector('#vlabMistakesCount');
      if (mCount) mCount.textContent = String(labState.mistakes);

      if (badge) {
        badge.textContent = curIdx >= steps.length ? `مكتمل (${steps.length}/${steps.length}) ✓` : `الخطوة ${curIdx + 1} من ${steps.length}`;
      }
      if (curBox) {
        curBox.innerHTML = curIdx >= steps.length
          ? '🎉 أحسنت! أتممت جميع خطوات التنفيذ العملي — اضغط «⏭️ أكمل التجربة» لتسجيل الاستنتاج والتقييم.'
          : `👉 <strong>المطلوب الآن:</strong> ${esc(steps[curIdx].text)}`;
      }
      if (listEl) {
        listEl.innerHTML = steps.map((st, idx) => {
          const done = idx < curIdx || checkStepPredicate(st.check);
          return `
            <div class="flex items-start gap-2 p-2 rounded-xl ${done ? 'bg-emerald-50 text-emerald-900 font-bold' : (idx === curIdx ? 'bg-amber-50/80 text-navy-800 font-bold' : 'text-slate-500 font-semibold')}">
              <span class="shrink-0">${done ? '✅' : (idx === curIdx ? '🔹' : '⚪')}</span>
              <span>${esc(st.text)}</span>
            </div>`;
        }).join('');
      }
    }

    function refreshObservationsDom() {
      const el = root.querySelector('#vlabObservationsList');
      if (!el) return;
      if (!labState.observations.length) {
        el.innerHTML = `<div class="p-3 rounded-2xl bg-[#F6FAFD] border border-dashed border-slate-300 text-slate-500 font-bold text-center">ستظهر هنا الملاحظات والنتائج العلمية التي تكتشفها بنفسك أثناء تركيب الأدوات وتغيير المتغيرات...</div>`;
        return;
      }
      el.innerHTML = labState.observations.map(o => `
        <div class="p-2.5 rounded-xl bg-[#F6FAFD] border border-slate-200 font-bold text-navy-800 flex items-start gap-2">
          <span class="text-emerald-600">•</span>
          <span>${esc(o)}</span>
        </div>`).join('');
    }

    // ---------------------------------------------------------
    // PHASE 3 (OBSERVATION & CONCLUSION) & PHASE 4 (QUIZ + SCORECARD)
    // ---------------------------------------------------------
    function renderPhase3And4Dom() {
      const mount = root.querySelector('#vlabPhase34Mount');
      if (!mount) return;

      if (labState.phase === 'conclude') {
        const conc = spec.conclusion;
        const predText = (spec.prediction && labState.predictionIdx !== null)
          ? spec.prediction.options[labState.predictionIdx]
          : 'لم يُسجّل توقع مسبق';
        const predWasScientific = spec.prediction && labState.predictionIdx === spec.prediction.scientificIndex;

        mount.innerHTML = `
          <div class="max-w-3xl mx-auto space-y-4 fade-in">
            <div class="bg-white rounded-3xl border-2 border-emerald-200 p-5 space-y-3 shadow-sm">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black">💡 المرحلة 3 من 4: الملاحظة وتفسير النتائج والاستنتاج</span>
                <button type="button" id="backToBenchBtn" class="text-xs font-extrabold text-[#0D9488] underline">← العودة لطاولة التجربة</button>
              </div>
              <div class="p-3.5 rounded-2xl bg-[#F6FAFD] border border-slate-200 text-xs space-y-1">
                <div class="font-black text-navy-800">🔮 مقارنة فرضيتك الأولى بما حدث في المعمل:</div>
                <p class="text-slate-700 font-bold">توقّعك كان: «${esc(predText)}» ${labState.predictionIdx !== null ? (predWasScientific ? '— 🌟 توقعك طابق النتيجة العملية تمامًا!' : '— 🧪 التجربة العملية أوضحت لك التفسير الأدق!') : ''}</p>
              </div>

              <h5 class="text-sm sm:text-base font-black text-navy-800 pt-1">${esc(conc.prompt)}</h5>
              <div class="space-y-2.5">
                ${conc.options.map((opt, idx) => {
                  const chosen = labState.conclusionIdx === idx;
                  const isOk = idx === conc.correctIndex;
                  let cls = 'bg-[#F6FAFD] hover:bg-emerald-50 border-slate-200 text-navy-800';
                  if (labState.conclusionSolved && isOk) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  else if (chosen && !isOk) cls = 'bg-amber-50 border-amber-400 text-amber-950';
                  return `
                    <button type="button" data-conc-opt="${idx}" ${labState.conclusionSolved ? 'disabled' : ''}
                            class="conc-opt-btn w-full text-right p-3.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition ${cls}">
                      ${esc(opt)}
                    </button>`;
                }).join('')}
              </div>
              <div id="concFeedbackBox" class="${labState.conclusionSolved ? '' : 'hidden'} p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-xs font-black text-emerald-900 flex items-center justify-between flex-wrap gap-2">
                <span>✅ استنتاج علمي دقيق وممتاز! أنت الآن جاهز للتقييم النهائي للتجربة.</span>
                <button type="button" id="goPhase4Btn" class="btn-3d btn-3d-gold px-4 py-2 rounded-xl text-xs font-black">📊 المرحلة 4: التقييم القصير ←</button>
              </div>
            </div>
          </div>`;

        mount.querySelector('#backToBenchBtn').addEventListener('click', () => switchPhase('execute'));
        mount.querySelectorAll('.conc-opt-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.concOpt, 10);
            labState.conclusionIdx = idx;
            if (idx === conc.correctIndex) {
              labState.conclusionSolved = true;
              av.sfxClue();
              addObservation(`💡 الاستنتاج العلمي المعتمد: ${conc.options[idx]}`);
              renderPhase3And4Dom();
              refreshPhasesDom();
            } else {
              labState.mistakes++;
              labState.attempts++;
              av.sfxWrong();
              const fb = mount.querySelector('#concFeedbackBox');
              if (fb) {
                fb.classList.remove('hidden');
                fb.className = 'p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-400 text-xs font-bold text-amber-950';
                fb.innerHTML = `💡 تلميح للوصول للاستنتاج بنفسك: ${esc(conc.hint)}`;
              }
            }
          });
        });
        const gp4 = mount.querySelector('#goPhase4Btn');
        if (gp4) gp4.addEventListener('click', () => switchPhase('evaluate'));
        return;
      }

      // Phase 4: 3-Question Post-Lab Evaluation + 5-Metric Scientific Performance Report Card
      const qs = spec.postQuiz || [];
      if (labState.quizFinished || qs.length === 0) {
        const card = buildScorecard();
        if (callbacks && typeof callbacks.onComplete === 'function') {
          labState.reportedCompletion = true;
          callbacks.onComplete(sci.id, card);
        }
        mount.innerHTML = `
          <div class="max-w-3xl mx-auto bg-white rounded-3xl border-4 border-[#10B981] p-6 sm:p-7 space-y-5 shadow-xl pop-in text-center">
            <div class="text-5xl">🏆</div>
            <div class="space-y-1">
              <span class="px-3.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">تقرير الأداء المعملي — ${esc(card.masteryLevel)}</span>
              <h4 class="text-xl sm:text-2xl font-black text-navy-800">أتممت المعمل الافتراضي للعالم ${esc(sci.nameAr)}!</h4>
              ${card.flawless ? `<p class="text-xs font-black text-emerald-700">🎯 إنجاز خالٍ من الأخطاء! استحققت مكافأة الدقة المعملية الكاملة!</p>` : ''}
            </div>

            <!-- 5 Required Performance Evaluation Metrics -->
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
              <div class="p-3 rounded-2xl bg-[#F6FAFD] border-2 border-emerald-200">
                <div class="text-lg font-black text-[#0D9488] font-latin">${card.stepsAccuracy}%</div>
                <div class="text-[11px] font-extrabold text-slate-600">دقة تنفيذ الخطوات</div>
              </div>
              <div class="p-3 rounded-2xl bg-[#F6FAFD] border-2 border-sky-200">
                <div class="text-lg font-black text-sky-700">${card.observationOk ? 'دقيقة ✓' : 'مكتملة'}</div>
                <div class="text-[11px] font-extrabold text-slate-600">صحة الملاحظات</div>
              </div>
              <div class="p-3 rounded-2xl bg-[#F6FAFD] border-2 border-amber-200">
                <div class="text-lg font-black text-amber-700">${card.conclusionOk ? 'صحيح ✓' : 'جيد'}</div>
                <div class="text-[11px] font-extrabold text-slate-600">صحة الاستنتاج</div>
              </div>
              <div class="p-3 rounded-2xl bg-[#F6FAFD] border-2 border-slate-200">
                <div class="text-lg font-black text-navy-800 font-latin">${card.attempts} (${card.mistakes} خطأ)</div>
                <div class="text-[11px] font-extrabold text-slate-600">عدد المحاولات</div>
              </div>
              <div class="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-400">
                <div class="text-sm font-black text-emerald-900">${esc(card.masteryLevel)}</div>
                <div class="text-[10px] font-extrabold text-emerald-700 font-latin">فهم ${card.accuracyPct}% (${card.quizScore}/${card.quizTotal})</div>
              </div>
            </div>

            <div class="flex flex-wrap justify-center gap-2.5 pt-2">
              <button type="button" id="vlabReturnBenchBtn" class="btn-3d btn-3d-emerald px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">🔬 العودة للتجريب الحر في المعمل</button>
              <button type="button" id="vlabRetakeEvalBtn" class="btn-3d btn-3d-white px-4 py-2.5 rounded-2xl text-xs font-black">🔄 إعادة تقييم التجربة</button>
            </div>
          </div>`;

        mount.querySelector('#vlabReturnBenchBtn').addEventListener('click', () => switchPhase('execute'));
        mount.querySelector('#vlabRetakeEvalBtn').addEventListener('click', () => {
          labState.quizIdx = 0;
          labState.quizAnswers = [];
          labState.quizFinished = false;
          renderPhase3And4Dom();
          refreshPhasesDom();
        });
        return;
      }

      const qItem = qs[labState.quizIdx];
      const answeredCur = labState.quizAnswers[labState.quizIdx];

      mount.innerHTML = `
        <div class="max-w-3xl mx-auto bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm fade-in">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="px-3 py-1 rounded-full bg-navy-800 text-white text-xs font-black">📊 المرحلة 4: تقييم فهم التجربة (سؤال ${labState.quizIdx + 1} من ${qs.length})</span>
            <button type="button" id="vlabQuizBackBench" class="text-xs font-bold text-slate-500 hover:text-navy-800">← راجع طاولة التجربة</button>
          </div>
          <h5 class="text-sm sm:text-base font-black text-navy-800 leading-relaxed">${esc(qItem.q)}</h5>
          <div class="grid grid-cols-1 gap-2.5">
            ${qItem.options.map((opt, oi) => {
              let cls = 'bg-[#F6FAFD] hover:bg-emerald-50 border-slate-200 text-navy-800';
              if (answeredCur) {
                if (oi === qItem.answer) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                else if (oi === answeredCur.picked) cls = 'bg-rose-50 border-rose-300 text-rose-900';
                else cls = 'bg-slate-50 border-slate-200 text-slate-400';
              }
              return `
                <button type="button" data-vlq-opt="${oi}" ${answeredCur ? 'disabled' : ''}
                        class="vlq-opt-btn text-right p-3.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition ${cls}">
                  <span class="inline-block w-6 h-6 rounded-lg bg-white border border-slate-200 text-center text-xs font-black ml-2">${oi + 1}</span>
                  ${esc(opt)}
                </button>`;
            }).join('')}
          </div>
          ${answeredCur ? `
            <div class="p-3.5 rounded-2xl border-2 ${answeredCur.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-amber-50 border-amber-300 text-amber-950'} space-y-2">
              <div class="text-xs font-black">${answeredCur.ok ? '🎉 إجابة علمية صحيحة!' : '💡 التفسير العلمي لما حدث في المعمل:'}</div>
              <p class="text-xs font-semibold leading-relaxed">${esc(qItem.exp)}</p>
              <div class="flex justify-end">
                <button type="button" id="vlqNextBtn" class="btn-3d btn-3d-navy px-5 py-2 rounded-xl text-xs font-black">
                  ${labState.quizIdx + 1 < qs.length ? 'السؤال التالي ←' : '🏆 عرض بطاقة تقييم الأداء المعملي'}
                </button>
              </div>
            </div>` : ''}
        </div>`;

      mount.querySelector('#vlabQuizBackBench').addEventListener('click', () => switchPhase('execute'));
      mount.querySelectorAll('.vlq-opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const picked = parseInt(btn.dataset.vlqOpt, 10);
          const ok = picked === qItem.answer;
          if (ok) av.sfxClue();
          else { av.sfxWrong(); labState.mistakes++; }
          labState.quizAnswers[labState.quizIdx] = { picked, ok };
          renderPhase3And4Dom();
        });
      });
      const nxt = mount.querySelector('#vlqNextBtn');
      if (nxt) {
        nxt.addEventListener('click', () => {
          av.sfxClick();
          if (labState.quizIdx + 1 < qs.length) labState.quizIdx++;
          else {
            labState.quizFinished = true;
            av.sfxFanfare();
          }
          renderPhase3And4Dom();
          refreshPhasesDom();
        });
      }
    }

    // ---------------------------------------------------------
    // BIND 5 EXPLICIT LAB CONTROL BUTTONS
    // ---------------------------------------------------------
    function bindShellEvents() {
      const startBtn = root.querySelector('#vlabStartBtn');
      const retryStepBtn = root.querySelector('#vlabRetryStepBtn');
      const pauseBtn = root.querySelector('#vlabPauseBtn');
      const contBtn = root.querySelector('#vlabContinueBtn');
      const resetBtn = root.querySelector('#vlabResetBtn');
      const resOverlayBtn = root.querySelector('#vlabResumeOverlayBtn');

      const setPaused = (flag) => {
        labState.paused = flag;
        const ov = root.querySelector('#vlabPausedOverlay');
        if (ov) ov.classList.toggle('hidden', !flag);
        if (pauseBtn) pauseBtn.innerHTML = flag ? '▶️ استئناف التجربة' : '⏸️ أوقف التجربة';
      };

      if (startBtn) {
        startBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(false);
          labState.phase = 'execute';
          const p1 = root.querySelector('#vlabPhase1Mount');
          if (p1 && labState.predictionIdx !== null) p1.classList.add('hidden');
          refreshPhasesDom();
          if (!allZonesFilled()) {
            setHint('▶️ بدأت جلسة المعمل! اسحب الأدوات الثلاث من «صندوق الأدوات» إلى مواضعها المرقمة على الطاولة.', 'info');
          } else {
            setHint('▶️ الأجهزة موصلة وجاهزة — غيّر المتغيرات ونفّذ الخطوة الحالية!', 'ok');
          }
        });
      }

      if (retryStepBtn) {
        retryStepBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(false);
          const curIdx = getCurrentStepIndex();
          if (curIdx === 0 && !allZonesFilled()) {
            labState.placedZones = {};
            labState.selectedToolId = null;
            refreshToolboxAndZonesDom();
          } else {
            Object.assign(labState.params, initParams);
            labState.sim = createInitialSimState(spec);
            refreshControlsDom();
          }
          refreshInstructionDom();
          setHint('↩️ تمت إعادة ضبط الخطوة الحالية لتجربتها بدقة مرة أخرى.', 'info');
        });
      }

      if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(!labState.paused);
        });
      }
      if (resOverlayBtn) {
        resOverlayBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(false);
        });
      }

      if (contBtn) {
        contBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(false);
          if (!labState.conclusionSolved) {
            switchPhase('conclude');
          } else {
            switchPhase('evaluate');
          }
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          av.sfxClick();
          setPaused(false);
          labState.phase = 'predict';
          labState.placedZones = {};
          labState.selectedToolId = null;
          Object.assign(labState.params, initParams);
          labState.sim = createInitialSimState(spec);
          labState.interacted = false;
          labState.goalReached = false;
          labState.attempts = 1;
          labState.mistakes = 0;
          labState.observations = [];
          labState.conclusionIdx = null;
          labState.conclusionSolved = false;
          labState.quizIdx = 0;
          labState.quizAnswers = [];
          labState.quizFinished = false;
          setHint('🔄 تمت إعادة التجربة من البداية — سجّل توقّعك ثم ركّب الأدوات على الطاولة!', 'info');
          switchPhase('predict');
          refreshToolboxAndZonesDom();
          refreshControlsDom();
          refreshInstructionDom();
          refreshObservationsDom();
        });
      }
    }

    // ---------------------------------------------------------
    // INTERACTIVE CANVAS RENDERER + DIRECT POINTER MANIPULATION
    // ---------------------------------------------------------
    function startCanvasSimulation() {
      const canvas = root.querySelector('#vlabCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const readoutBadge = root.querySelector('#vlabLiveReadoutBadge');

      // Direct Canvas Drag / Tap Manipulation (Magnet, Mirror, Globe 3D, Coulomb sphere, Organelles)
      let draggingCanvas = false;
      let lastPtrX = 0;

      const toCanvasCoords = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
          y: ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height
        };
      };

      const onPointerDown = (e) => {
        if (labState.paused) return;
        draggingCanvas = true;
        const pt = toCanvasCoords(e.clientX, e.clientY);
        lastPtrX = pt.x;

        // Organelle inspection click in Hooke's microscope
        if (spec.simType === 'hooke_microscope' && allZonesFilled() && labState.params.specimen === 'elodea') {
          const dCenter = Math.hypot(pt.x - 380, pt.y - 165);
          if (dCenter < 35) addObservation('🧬 فحصتَ «النواة»: مركز التحكم في نشاط الخلية وانقسامها.');
          else if (dCenter < 120) addObservation('🌿 فحصتَ «البلاستيدات الخضراء والفجوة العصارية»: مصنع البناء الضوئي وتخزين الماء والغذاء.');
        }
      };

      const onPointerMove = (e) => {
        if (!draggingCanvas || labState.paused || !allZonesFilled()) return;
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const dx = pt.x - lastPtrX;
        lastPtrX = pt.x;

        if (spec.simType === 'faraday_induction') {
          const pct = Math.max(5, Math.min(95, Math.round(((pt.x - 70) / 560) * 100)));
          const inp = root.querySelector('[data-vctrl-range="magPos"]');
          if (inp) { inp.value = pct; inp.dispatchEvent(new Event('input')); }
        } else if (spec.simType === 'haytham_optics' && labState.params.expMode === 'mirror') {
          const ang = Math.max(15, Math.min(75, Math.round(15 + ((pt.x - 140) / 480) * 60)));
          const inp = root.querySelector('[data-vctrl-range="angle"]');
          if (inp) { inp.value = ang; inp.dispatchEvent(new Event('input')); }
        } else if (spec.simType === 'wegener_fossils_3d') {
          const nextRot = Math.max(-90, Math.min(90, Math.round(Number(labState.params.globeRot || 0) + dx * 0.45)));
          const inp = root.querySelector('[data-vctrl-range="globeRot"]');
          if (inp) { inp.value = nextRot; inp.dispatchEvent(new Event('input')); }
        } else if (spec.simType === 'coulomb_electrostatics') {
          const dist = Math.max(1, Math.min(6, Math.round(Math.abs(pt.x - 270) / 48)));
          const inp = root.querySelector('[data-vctrl-range="distance"]');
          if (inp) { inp.value = dist; inp.dispatchEvent(new Event('input')); }
        }
      };

      const onPointerUp = () => { draggingCanvas = false; };

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      activeCleanup = () => {
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };

      function frame() {
        if (!labState.paused) {
          labState.tick++;
          const summary = drawSimulationFrame(ctx, canvas.width, canvas.height, spec, labState, allZonesFilled());
          if (readoutBadge && summary) readoutBadge.textContent = summary;
          if (spec.simType === 'faraday_induction' && labState.params.autoDynamo && allZonesFilled()) {
            const autoPos = Math.round(50 + Math.sin(labState.tick * 0.09) * 36);
            handleParamChange('magPos', autoPos);
          }
          if (spec.simType === 'rutherford_goldfoil' && labState.sim.updatedAlphaCounts) {
            labState.sim.updatedAlphaCounts = false;
            evaluateGoal();
          }
        }
        labAnimId = requestAnimationFrame(frame);
      }
      frame();
    }

    renderWorkstationShell();
  }

  // ---------------------------------------------------------
  // INITIAL SIMULATION STATE FACTORY
  // ---------------------------------------------------------
  function createInitialSimState(spec) {
    return {
      mixed: false,
      mixedSealed: false,
      mixAnim: 0,
      bubbles: Array.from({ length: 18 }, () => ({ x: Math.random() * 60 - 30, y: Math.random() * 50, r: 2 + Math.random() * 3, v: 0.7 + Math.random() })),
      loggedPoints: [],
      electronPhase: 0,
      pollinated: false,
      growAnim: 0,
      cartX: 80,
      cartV: 0,
      launching: false,
      launchedCount: 0,
      lastAcc: 0,
      lastMagPos: 18,
      currentEmf: 0,
      peakEmf: 0,
      fluxMoves: 0,
      polesFlipped: false,
      inspectedSpecimens: new Set(['elodea']),
      markedZero: false,
      markedHundred: false,
      placedGe: false,
      confirmedMoseley: false,
      bondedOk: false,
      alphas: [],
      alphaPassed: 0,
      alphaBounced: 0,
      updatedAlphaCounts: false,
      testedCarbon12: false,
      pasteurizedClean: false,
      measuredHalo: false,
      totalJoules: 0,
      paddleSpin: 0,
      pollenX: 380,
      pollenY: 165,
      pollenTrail: [],
      mols: Array.from({ length: 26 }, () => ({ x: 180 + Math.random() * 400, y: 40 + Math.random() * 250, vx: (Math.random() - 0.5) * 3.5, vy: (Math.random() - 0.5) * 3.5 })),
      testedDirs: new Set(['same']),
      plateDeveloped: false,
      pathwayHalted: false,
      pathwayCompleted: false,
      fossilsExcavated: false,
      testedMaterials: new Set(['wood']),
      zewailT: 0,
      zewailDist: 120,
      zewailFlash: 0,
      capturedTransition: false,
      bohrLevel: 0,
      photonWave: 0,
      emittedPhoton: false,
      playedSavart: false,
      wheelSpin: 0,
      cloudPoints: 40,
      dnaExposed: false
    };
  }

  // ---------------------------------------------------------
  // BESPOKE SCIENTIFIC CANVAS RENDERERS (ALL 28+ WORKBENCHES)
  // ---------------------------------------------------------
  function drawSimulationFrame(ctx, W, H, spec, labState, ready) {
    ctx.clearRect(0, 0, W, H);
    const p = labState.params;
    const s = labState.sim;
    const t = labState.tick;

    // Subtle bench surface line
    ctx.fillStyle = 'rgba(15, 41, 74, 0.55)';
    ctx.fillRect(0, H - 36, W, 36);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, H - 36); ctx.lineTo(W, H - 36); ctx.stroke();

    if (!ready) {
      const placedCount = Object.keys(labState.placedZones).length;
      const totalZ = (spec.dropZones || []).length;
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.strokeRect(110, 48, W - 220, H - 110);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 17px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🧰 طاولة المعمل بانتظار تركيب الأدوات (${placedCount} / ${totalZ})`, W / 2, H / 2 - 12);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText('اسحب كل أداة من صندوق الأدوات وأفلتها في موضعها المرقم أعلى الشاشة لتشغيل الجهاز العلمي', W / 2, H / 2 + 20);
      ctx.restore();
      return `تركيب الأدوات: ${placedCount}/${totalZ}`;
    }

    ctx.textAlign = 'center';

    // 1. LAVOISIER CHEMISTRY BENCH
    if (spec.simType === 'lavoisier_chem') {
      const baseMass = 220 + Number(p.volumeMl);
      const lostGas = (s.mixed && p.reactionType === 'gas' && !s.mixedSealed) ? 4.2 : 0;
      const shownMass = (baseMass - lostGas).toFixed(2);

      // Digital Balance
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.roundRect(230, 245, 300, 52, 12); ctx.fill();
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(275, 236, 210, 10);
      ctx.fillStyle = '#020617'; ctx.fillRect(295, 257, 170, 28);
      ctx.fillStyle = lostGas > 0 ? '#F59E0B' : '#34D399';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`\u200E${shownMass} g\u200E`, 380, 277);

      // Graduated cylinder on left
      ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 2;
      ctx.strokeRect(115, 130, 36, 155);
      const cylFill = (Number(p.volumeMl) / 50) * 120;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(117, 283 - cylFill, 32, cylFill);
      ctx.fillStyle = '#BAE6FD'; ctx.font = 'bold 11px Cairo, sans-serif';
      ctx.fillText(`مخبار ${p.volumeMl} مل`, 133, 118);

      // Erlenmeyer Conical Flask
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(358, 92); ctx.lineTo(402, 92);
      ctx.lineTo(402, 132); ctx.lineTo(455, 234);
      ctx.lineTo(305, 234); ctx.lineTo(358, 132); ctx.closePath();
      ctx.fillStyle = p.reactionType === 'precip' && s.mixed ? 'rgba(226, 232, 240, 0.32)' : 'rgba(20, 184, 166, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();

      // Rubber Stopper
      if (p.sealed) {
        ctx.fillStyle = '#92400E';
        ctx.beginPath(); ctx.roundRect(354, 72, 52, 24, 5); ctx.fill();
        ctx.fillStyle = '#FCD34D'; ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.fillText('سدادة محكمة ✓', 380, 62);
      } else {
        ctx.fillStyle = '#FCA5A5'; ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.fillText('فوهة مفتوحة ⚠️', 380, 74);
      }

      // Reaction animations (Gas CO2 bubbles vs White AgCl Precipitate)
      if (s.mixed) {
        s.mixAnim = Math.min(1, s.mixAnim + 0.02);
        if (p.reactionType === 'gas') {
          s.bubbles.forEach(b => {
            b.y += b.v;
            const maxRise = p.sealed ? 125 : 205;
            if (b.y > maxRise) b.y = 0;
            const by = 225 - b.y;
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.beginPath(); ctx.arc(380 + b.x * (by > 140 ? 1 : 0.35), by, b.r, 0, Math.PI * 2); ctx.fill();
          });
          ctx.fillStyle = '#A7F3D0'; ctx.font = 'bold 13px Cairo, sans-serif';
          ctx.fillText(p.sealed ? 'غاز CO₂ محبوس داخل الدورق — الكتلة محفوظة!' : '⚠️ يتسرب غاز CO₂ للهواء الخارجي!', 595, 150);
        } else {
          // White AgCl precipitate settling at bottom of flask
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(318, 216, 124, 15 * s.mixAnim, 6);
          ctx.fill();
          ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 13px Cairo, sans-serif';
          ctx.fillText('راسب أبيض AgCl↓ في القاع — الكتلة محفوظة!', 595, 150);
        }
      }
      return `قراءة الميزان: ${shownMass} جم`;
    }

    // 2. OHM ELECTRICAL CIRCUIT & V-I GRAPH
    if (spec.simType === 'ohm_circuit') {
      const closed = Boolean(p.switchClosed);
      const V = Number(p.voltage);
      const R = Math.max(1, Number(p.resistance));
      const I = closed ? (V / R) : 0;

      // Circuit Loop on Left (x: 55..455, y: 55..255)
      ctx.strokeStyle = closed ? '#38BDF8' : '#475569';
      ctx.lineWidth = 4;
      ctx.strokeRect(70, 65, 370, 185);

      // Moving electrons when closed
      if (closed) {
        s.electronPhase = (s.electronPhase + I * 1.35) % 40;
        ctx.fillStyle = '#FACC15';
        for (let d = s.electronPhase; d < 360; d += 40) {
          ctx.beginPath(); ctx.arc(75 + d, 65, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(435 - d, 250, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Battery (Bottom)
      ctx.fillStyle = '#0F172A'; ctx.fillRect(195, 232, 95, 36);
      ctx.fillStyle = '#F59E0B'; ctx.fillRect(205, 236, 14, 28);
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(228, 241, 8, 18);
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px monospace';
      ctx.fillText(`${V}V`, 262, 255);

      // Switch (Bottom-left)
      ctx.fillStyle = '#09192F'; ctx.fillRect(105, 240, 52, 20);
      ctx.strokeStyle = closed ? '#10B981' : '#F43F5E'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(110, 250);
      ctx.lineTo(152, closed ? 250 : 230); ctx.stroke();

      // Series Ammeter (Left wall)
      ctx.fillStyle = '#0F294A'; ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(70, 158, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34D399'; ctx.font = 'bold 12px monospace';
      ctx.fillText('A', 70, 153);
      ctx.fillText(`${I.toFixed(2)}`, 70, 169);

      // Resistor R (Top center) + Parallel Voltmeter above it
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.5;
      ctx.fillRect(205, 51, 95, 28); ctx.strokeRect(205, 51, 95, 28);
      ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 13px monospace';
      ctx.fillText(`R = ${R} Ω`, 252, 70);

      // Parallel Voltmeter loop
      ctx.strokeStyle = '#A78BFA'; ctx.lineWidth = 2;
      ctx.strokeRect(215, 16, 75, 35);
      ctx.fillStyle = '#1E1B4B'; ctx.beginPath(); ctx.arc(252, 24, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#DDD6FE'; ctx.font = 'bold 11px monospace';
      ctx.fillText(`${closed ? V : 0}V`, 252, 28);

      // Lamp (Right wall) glowing with power
      const glow = Math.min(1, I / 3.2);
      if (closed) {
        ctx.fillStyle = `rgba(250, 204, 21, ${0.15 + glow * 0.55})`;
        ctx.beginPath(); ctx.arc(440, 158, 42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = closed ? '#FDE047' : '#334155';
      ctx.beginPath(); ctx.arc(440, 158, 20, 0, Math.PI * 2); ctx.fill();

      // Live V-I Coordinate Graph on Right (x: 515..725, y: 55..255)
      ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
      ctx.fillRect(505, 45, 230, 220);
      ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(535, 65); ctx.lineTo(535, 235); ctx.lineTo(715, 235); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.font = 'bold 11px Cairo, sans-serif';
      ctx.fillText('منحنى قانون أوم (V - I)', 620, 62);

      // Current slope line for active R
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(535, 235);
      const maxI = 12 / R;
      ctx.lineTo(535 + Math.min(170, maxI * 28), 235 - 155);
      ctx.stroke();

      // Current active operating point
      if (closed) {
        const px = 535 + Math.min(170, I * 28);
        const py = 235 - (V / 12) * 155;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      }
      s.loggedPoints.forEach(pt => {
        const px = 535 + Math.min(170, pt.i * 28);
        const py = 235 - (pt.v / 12) * 155;
        ctx.fillStyle = '#34D399';
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      });

      return closed ? `I = ${I.toFixed(2)} A | V = ${V} V | R = ${R} Ω` : 'الدائرة مفتوحة (I = 0.00 A)';
    }

    // 3. MENDEL GENETICS & PLANT GROWTH GREENHOUSE
    if (spec.simType === 'mendel_genetics') {
      const traitMeta = {
        height: { dom: 'طويل الساق', rec: 'قصير الساق', symD: 'T', symR: 't', colD: '#10B981', colR: '#F59E0B' },
        flower: { dom: 'قرمزي الزهرة', rec: 'أبيض الزهرة', symD: 'R', symR: 'r', colD: '#F43F5E', colR: '#E2E8F0' },
        seed:   { dom: 'أصفر البذور', rec: 'أخضر البذور', symD: 'Y', symR: 'y', colD: '#FACC15', colR: '#22C55E' }
      }[p.trait || 'height'];

      const D = traitMeta.symD, r = traitMeta.symR;
      const parents = p.crossMode === 'f1' ? [[D, D], [r, r]] : (p.crossMode === 'f2' ? [[D, r], [D, r]] : [[D, r], [r, r]]);

      // Sunlight rays from top right (Photosynthesis intensity)
      const lightAlpha = Number(p.lightLevel) / 160;
      ctx.fillStyle = `rgba(250, 204, 21, ${lightAlpha})`;
      ctx.beginPath(); ctx.arc(695, 48, 34, 0, Math.PI * 2); ctx.fill();

      // Left: 2x2 Punnett Square
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
      ctx.fillRect(45, 55, 220, 205); ctx.strokeRect(45, 55, 220, 205);
      ctx.fillStyle = '#A7F3D0'; ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`مربع بانت (${parents[0].join('')} × ${parents[1].join('')})`, 155, 44);

      const cells = [
        parents[0][0] + parents[1][0],
        parents[0][1] + parents[1][0],
        parents[0][0] + parents[1][1],
        parents[0][1] + parents[1][1]
      ].map(g => g === r + D ? D + r : g);

      cells.forEach((g, idx) => {
        const cx = 65 + (idx % 2) * 95;
        const cy = 75 + Math.floor(idx / 2) * 82;
        const isDom = g.includes(D);
        ctx.fillStyle = isDom ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.22)';
        ctx.fillRect(cx, cy, 84, 70);
        ctx.strokeStyle = isDom ? '#10B981' : '#F59E0B';
        ctx.strokeRect(cx, cy, 84, 70);
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 18px monospace';
        ctx.fillText(s.pollinated ? g : '؟', cx + 42, cy + 34);
        ctx.fillStyle = '#CBD5E1'; ctx.font = 'bold 10px Cairo, sans-serif';
        ctx.fillText(s.pollinated ? (isDom ? traitMeta.dom : traitMeta.rec) : 'بانتظار التلقيح', cx + 42, cy + 56);
      });

      // Right: 4 Growing Pea Offspring Pots
      if (s.pollinated) s.growAnim = Math.min(1, s.growAnim + 0.025 * (Number(p.lightLevel) / 70));
      cells.forEach((g, idx) => {
        const px = 345 + idx * 95;
        const isDom = g.includes(D);
        // Terracotta pot
        ctx.fillStyle = '#B45309';
        ctx.fillRect(px - 24, 245, 48, 38);
        if (s.pollinated) {
          const stemH = ((p.trait === 'height' && !isDom) ? 45 : 105) * s.growAnim;
          ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(px, 245); ctx.lineTo(px, 245 - stemH); ctx.stroke();
          // Leaf & trait marker
          ctx.fillStyle = isDom ? traitMeta.colD : traitMeta.colR;
          ctx.beginPath(); ctx.arc(px, 240 - stemH, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px monospace';
          ctx.fillText(g, px, 270);
        }
      });

      const domCount = cells.filter(g => g.includes(D)).length;
      return s.pollinated ? `الجيل الناتج: ${domCount} سائد : ${4 - domCount} متنحي` : 'اضغط «أجرِ التلقيح الخلطي» لرؤية الجيل الناتج';
    }

    // 4. HAYTHAM OPTICS (Plane Mirror Protractor + Pinhole Camera القمرة)
    if (spec.simType === 'haytham_optics') {
      if (p.expMode === 'camera') {
        const hole = Number(p.pinhole);
        // Candle on left
        ctx.fillStyle = '#F8FAFC'; ctx.fillRect(110, 165, 22, 95);
        ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.ellipse(121, 142, 11, 22, 0, 0, Math.PI * 2); ctx.fill();
        // Dark chamber box on right
        ctx.fillStyle = '#020617'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
        ctx.fillRect(340, 65, 320, 210); ctx.strokeRect(340, 65, 320, 210);
        // Pinhole opening
        ctx.clearRect(338, 170 - hole / 2, 8, hole);
        // Straight intersecting rays
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(121, 124); ctx.lineTo(645, 232); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(121, 250); ctx.lineTo(645, 108); ctx.stroke();
        // Inverted image on screen
        ctx.save();
        ctx.filter = `blur(${Math.max(0, (hole - 6) * 0.45)}px)`;
        ctx.fillStyle = '#F8FAFC'; ctx.fillRect(632, 110, 12, 75);
        ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.ellipse(638, 205, 8, 17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#A7F3D0'; ctx.font = 'bold 13px Cairo, sans-serif';
        ctx.fillText('القمرة المظلمة: صورة مقلوبة لأن الضوء يسير في خطوط مستقيمة', 500, 52);
        return `ثقب القمرة: ${hole} مم (صورة مقلوبة)`;
      }

      const ang = Number(p.angle);
      const hitEye = Math.abs(ang - 45) <= 3;
      // Lamp source
      ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(115, 82, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px Cairo, sans-serif'; ctx.fillText('مصدر الضوء', 115, 125);
      // Protractor arc & Normal line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(380, 255, 88, Math.PI, 0); ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(380, 255); ctx.lineTo(380, 130); ctx.stroke();
      ctx.setLineDash([]);
      // Rotatable Mirror
      ctx.save(); ctx.translate(380, 255); ctx.rotate((ang - 45) * Math.PI / 180);
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(-75, -5, 150, 10);
      ctx.restore();
      // Eye model
      ctx.fillStyle = hitEye ? '#A7F3D0' : '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(645, 82, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F294A'; ctx.beginPath(); ctx.arc(638, 82, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.fillText(hitEye ? '👁️ تمت الرؤية!' : 'العين', 645, 122);
      // Rays
      ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(136, 92); ctx.lineTo(380, 252); ctx.stroke();
      const outY = 82 + (ang - 45) * 7.2;
      ctx.strokeStyle = hitEye ? '#10B981' : '#FDE047';
      ctx.beginPath(); ctx.moveTo(380, 252); ctx.lineTo(632, outY); ctx.stroke();
      return `زاوية المرآة: ${ang}° ${hitEye ? '✓ دخل الشعاع للعين!' : ''}`;
    }

    // 5. NEWTON MECHANICS & PRISM
    if (spec.simType === 'newton_mechanics') {
      if (p.station === 'prism') {
        const ang = Number(p.forceN);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'; ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(360, 65); ctx.lineTo(270, 255); ctx.lineTo(450, 255); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(55, 160 + (ang - 42) * 1.4); ctx.lineTo(315, 165); ctx.stroke();
        const spread = Math.max(0.15, 1 - Math.abs(ang - 42) / 28);
        ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#6366F1', '#A855F7'].forEach((c, i) => {
          ctx.strokeStyle = c; ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(405, 165); ctx.lineTo(700, 165 + (i - 3) * (5 + spread * 15)); ctx.stroke();
        });
        return `منشور نيوتن: زاوية ${ang}° (تحليل الطيف السباعي)`;
      }

      const surfColors = { ice: '#38BDF8', wood: '#D97706', sand: '#CA8A04' };
      ctx.fillStyle = surfColors[p.surface] || '#38BDF8';
      ctx.fillRect(50, 248, 660, 12);
      // Crash barrier
      ctx.fillStyle = '#F43F5E'; ctx.fillRect(675, 185, 22, 65);

      if (s.launching) {
        s.cartV += Math.max(0.08, s.lastAcc * 0.035);
        s.cartX += s.cartV;
        if (s.cartX >= 585) { s.cartX = 585; s.launching = false; }
      }

      // Cart + stacked masses
      ctx.fillStyle = '#10B981';
      ctx.beginPath(); ctx.roundRect(s.cartX, 198, 90, 34, 8); ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath(); ctx.arc(s.cartX + 20, 238, 10, 0, Math.PI * 2); ctx.arc(s.cartX + 70, 238, 10, 0, Math.PI * 2); ctx.fill();
      for (let m = 0; m < Number(p.massKg); m++) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(s.cartX + 10 + (m % 3) * 24, 176 - Math.floor(m / 3) * 20, 20, 18);
      }
      // Force vector arrow
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(s.cartX + 95, 214); ctx.lineTo(s.cartX + 95 + Number(p.forceN) * 1.3, 214); ctx.stroke();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`F = ${p.forceN} N  |  m = ${p.massKg} kg  |  التسارع a = ${s.lastAcc} م/ث²`, 380, 75);
      return `F=${p.forceN}N | m=${p.massKg}kg | a=${s.lastAcc} m/s²`;
    }

    // 6. FARADAY ELECTROMAGNETIC INDUCTION
    if (spec.simType === 'faraday_induction') {
      const turnsCount = Number(p.turns) === 200 ? 10 : (Number(p.turns) === 100 ? 7 : 4);
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5;
      for (let i = 0; i < turnsCount; i++) {
        ctx.beginPath(); ctx.ellipse(355 + i * (150 / turnsCount), 180, 11, 52, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // Draggable Magnet
      const mx = 60 + (Number(p.magPos) / 100) * 430;
      const leftN = !s.polesFlipped;
      ctx.fillStyle = leftN ? '#EF4444' : '#3B82F6'; ctx.fillRect(mx, 158, 56, 44);
      ctx.fillStyle = leftN ? '#3B82F6' : '#EF4444'; ctx.fillRect(mx + 56, 158, 56, 44);
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 15px monospace';
      ctx.fillText(leftN ? 'N' : 'S', mx + 28, 185);
      ctx.fillText(leftN ? 'S' : 'N', mx + 84, 185);

      // Center-zero Galvanometer + LED
      ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(645, 190, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const needleAng = Math.max(-1.1, Math.min(1.1, s.currentEmf * 0.22));
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(645, 205);
      ctx.lineTo(645 + Math.sin(needleAng) * 34, 205 - Math.cos(needleAng) * 34); ctx.stroke();

      const glow = Math.min(1, Math.abs(s.currentEmf) / 4.5);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.15 + glow * 0.85})`;
      ctx.beginPath(); ctx.arc(645, 88, 26, 0, Math.PI * 2); ctx.fill();
      s.currentEmf *= 0.90; // decays to 0 when stationary!
      return `EMF المستحثة = ${Math.abs(s.currentEmf).toFixed(2)} V (أقصى قيمة: ${s.peakEmf.toFixed(1)} V)`;
    }

    // 7. HOOKE COMPOUND MICROSCOPE
    if (spec.simType === 'hooke_microscope') {
      const blurPx = Math.abs(Number(p.focus) - 75) / 4.2;
      // Circular Microscope Viewport
      ctx.save();
      ctx.beginPath(); ctx.arc(380, 162, 128, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = p.specimen === 'cork' ? '#1C1917' : '#064E3B';
      ctx.fillRect(240, 25, 280, 280);
      ctx.filter = `blur(${blurPx}px)`;

      const scale = Number(p.objective) === 40 ? 1.45 : (Number(p.objective) === 10 ? 1.0 : 0.72);
      ctx.translate(380, 162); ctx.scale(scale, scale);

      if (p.specimen === 'cork') {
        ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3;
        for (let r = -3; r <= 2; r++) {
          for (let c = -3; c <= 2; c++) {
            ctx.strokeRect(c * 46 + (r % 2) * 18, r * 32, 42, 28);
          }
        }
      } else {
        // Living Elodea green plant cell
        ctx.fillStyle = '#065F46'; ctx.strokeStyle = '#34D399'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(-95, -62, 190, 124, 18); ctx.fill(); ctx.stroke();
        // Central Vacuole
        ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
        ctx.beginPath(); ctx.ellipse(18, 0, 52, 34, 0, 0, Math.PI * 2); ctx.fill();
        // Nucleus (visible clearly when iodine-stained!)
        ctx.fillStyle = p.stained ? '#92400E' : 'rgba(146, 64, 14, 0.25)';
        ctx.beginPath(); ctx.arc(-42, -8, 20, 0, Math.PI * 2); ctx.fill();
        // Streaming Chloroplasts
        for (let i = 0; i < 9; i++) {
          const ang = (t * 0.015) + (i * Math.PI * 2 / 9);
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath(); ctx.ellipse(Math.cos(ang) * 74, Math.sin(ang) * 44, 8, 5, ang, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(380, 162, 128, 0, Math.PI * 2); ctx.stroke();
      return `التكبير الكلي: ${Number(p.objective) * 10}× | وضوح البؤرة: ${Math.max(0, 100 - Math.round(blurPx * 12))}%`;
    }

    // 8. CELSIUS THERMOMETER & MOLECULAR STATES
    if (spec.simType === 'celsius_thermal') {
      const temp = Number(p.tempC);
      // Beaker
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 3;
      ctx.strokeRect(140, 105, 160, 165);
      ctx.fillStyle = temp <= 0 ? 'rgba(186, 230, 253, 0.7)' : (temp >= 100 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(14, 165, 233, 0.45)');
      ctx.fillRect(143, 145, 154, 122);
      // Flame or Ice below
      ctx.fillStyle = temp <= 0 ? '#7DD3FC' : (temp > 50 ? '#F97316' : '#64748B');
      ctx.font = 'bold 20px Cairo, sans-serif';
      ctx.fillText(temp <= 0 ? '🧊 حوض ثلج' : (temp >= 95 ? '🔥 لهب غليان' : '🌡️ ماء سائل'), 220, 290);

      // Thermometer stem
      ctx.fillStyle = '#1E293B'; ctx.fillRect(345, 55, 22, 215);
      const hMerc = Math.max(8, Math.min(195, ((temp + 10) / 120) * 195));
      ctx.fillStyle = '#EF4444'; ctx.fillRect(351, 260 - hMerc, 10, hMerc);
      if (s.markedZero) { ctx.fillStyle = '#38BDF8'; ctx.fillText('← 0°C ✓', 410, 246); }
      if (s.markedHundred) { ctx.fillStyle = '#FACC15'; ctx.fillText('← 100°C ✓', 415, 82); }

      // Molecular Zoom Circle
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(590, 165, 95, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 16; i++) {
        let mx, my;
        if (temp <= 0) {
          mx = 542 + (i % 4) * 32 + Math.sin(t * 0.2 + i) * 1.2;
          my = 118 + Math.floor(i / 4) * 32;
        } else if (temp >= 100) {
          mx = 590 + Math.cos(t * 0.09 * (1 + i % 3) + i * 2) * 70;
          my = 165 + Math.sin(t * 0.11 * (1 + i % 2) + i) * 70;
        } else {
          mx = 535 + (i % 4) * 35 + Math.sin(t * 0.06 + i) * (4 + temp * 0.12);
          my = 135 + Math.floor(i / 4) * 24 + Math.cos(t * 0.06 + i) * 5;
        }
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
      }
      return `الحرارة: ${temp}°C | علامتا المعايرة: (${s.markedZero ? '0°C ✓' : '—'} / ${s.markedHundred ? '100°C ✓' : '—'})`;
    }

    // 9. MENDELEEV PERIODIC ANALYZER
    if (spec.simType === 'mendeleev_periodic') {
      const data = {
        na: { sym: 'Na', mass: '23.0', dens: '0.97', ox: 'Na₂O', ok: false },
        ge: { sym: 'Ge', mass: '72.6', dens: '5.35', ox: 'GeO₂ (RO₂)', ok: true },
        ar: { sym: 'Ar', mass: '39.9', dens: '0.0017', ox: 'لا يكوّن أكسيدًا', ok: false },
        au: { sym: 'Au', mass: '197.0', dens: '19.3', ox: 'Au₂O₃', ok: false }
      }[p.candidate || 'na'];

      // Group IV Column on Left
      const cards = [
        { title: 'Si السيليكون', sub: 'وزن ذري: 28 | SiO₂', col: '#1E293B' },
        { title: s.placedGe ? '✅ Ge الجيرمانيوم' : '❓ إيكا-سيليكون (فارغة)', sub: s.placedGe ? 'وزن: 72.6 | GeO₂' : 'توقع مندليف: ~72 | RO₂', col: s.placedGe ? '#065F46' : '#78350F' },
        { title: 'Sn القصدير', sub: 'وزن ذري: 118 | SnO₂', col: '#1E293B' }
      ];
      cards.forEach((c, i) => {
        ctx.fillStyle = c.col; ctx.strokeStyle = i === 1 ? '#F59E0B' : '#475569'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(70, 48 + i * 82, 230, 68, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 15px Cairo, sans-serif'; ctx.fillText(c.title, 185, 76 + i * 82);
        ctx.fillStyle = '#CBD5E1'; ctx.font = 'bold 12px Cairo, sans-serif'; ctx.fillText(c.sub, 185, 100 + i * 82);
      });

      // Analyzer Screen on Right
      ctx.fillStyle = '#020617'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(365, 55, 330, 225, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38BDF8'; ctx.font = 'bold 16px Cairo, sans-serif';
      ctx.fillText(`نتائج فحص العينة (${data.sym})`, 530, 90);
      ctx.fillStyle = '#F8FAFC'; ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.fillText(`• الوزن الذري المقاس: ${data.mass}`, 530, 135);
      ctx.fillText(`• الكثافة المقاسة: ${data.dens} جم/سم³`, 530, 172);
      ctx.fillText(`• صيغة الأكسيد الكيميائي: ${data.ox}`, 530, 209);
      return `فحص العينة: ${data.sym} (الوزن الذري = ${data.mass})`;
    }

    // 10. MOSELEY X-RAY & ATOMIC NUMBER
    if (spec.simType === 'moseley_xray') {
      const zMap = { H: [1, '1.0'], He: [2, '4.0'], Li: [3, '6.9'], Te: [52, '127.6'], I: [53, '126.9'] };
      const [Z, Wgt] = zMap[p.targetEl] || [52, '127.6'];
      // X-ray beam
      ctx.fillStyle = '#1E293B'; ctx.fillRect(65, 135, 110, 65);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(175, 168); ctx.lineTo(350, 168); ctx.stroke();
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(365, 168, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A'; ctx.font = 'bold 15px monospace'; ctx.fillText(p.targetEl, 365, 173);

      // Spectrometer readout
      ctx.fillStyle = '#020617'; ctx.strokeStyle = '#10B981'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(435, 62, 275, 205, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34D399'; ctx.font = 'bold 16px Cairo, sans-serif';
      ctx.fillText(`العدد الذري المقاس Z = ${Z} بروتون`, 572, 112);
      ctx.fillStyle = '#CBD5E1'; ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`الوزن الذري التقليدي = ${Wgt}`, 572, 150);
      ctx.fillStyle = '#FDE047';
      ctx.fillText(s.confirmedMoseley ? '✅ الترتيب الحديث: ₅₂Te ثم ₅₃I' : 'قارن Z بين Te (52) و I (53)!', 572, 205);
      return `العنصر ${p.targetEl}: العدد الذري Z = ${Z}`;
    }

    // 11. LEWIS DOT & BONDING
    if (spec.simType === 'lewis_bonding') {
      const mol = p.molecule;
      const sym = mol === 'CH4' ? 'C' : (mol === 'H2O' ? 'O' : 'Na');
      const dots = Number(p.dotsPlaced);
      ctx.fillStyle = '#1E3A8A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(380, 165, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 26px monospace'; ctx.fillText(sym, 380, 174);

      const offsets = [[0, -58], [58, 0], [0, 58], [-58, 0], [-16, -58], [16, 58]];
      for (let i = 0; i < dots; i++) {
        const [ox, oy] = offsets[i];
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(380 + ox, 165 + oy, 7, 0, Math.PI * 2); ctx.fill();
      }

      if (s.bondedOk) {
        if (mol === 'CH4') {
          [[0, -108], [108, 0], [0, 108], [-108, 0]].forEach(([hx, hy]) => {
            ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(380 + hx * 0.4, 165 + hy * 0.4); ctx.lineTo(380 + hx * 0.78, 165 + hy * 0.78); ctx.stroke();
            ctx.fillStyle = '#0D9488'; ctx.beginPath(); ctx.arc(380 + hx, 165 + hy, 22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFF'; ctx.font = 'bold 16px monospace'; ctx.fillText('H', 380 + hx, 171 + hy);
          });
        } else if (mol === 'H2O') {
          [[105, 45], [-105, 45]].forEach(([hx, hy]) => {
            ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(380 + hx * 0.35, 165 + hy * 0.35); ctx.lineTo(380 + hx * 0.78, 165 + hy * 0.78); ctx.stroke();
            ctx.fillStyle = '#0D9488'; ctx.beginPath(); ctx.arc(380 + hx, 165 + hy, 22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFF'; ctx.font = 'bold 16px monospace'; ctx.fillText('H', 380 + hx, 171 + hy);
          });
        } else {
          ctx.fillStyle = '#065F46'; ctx.beginPath(); ctx.arc(525, 165, 38, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFF'; ctx.font = 'bold 20px monospace'; ctx.fillText('Cl⁻', 525, 172);
          ctx.fillStyle = '#FDE047'; ctx.font = 'bold 14px Cairo, sans-serif'; ctx.fillText('رابطة أيونية (Na⁺ Cl⁻)', 455, 95);
        }
      }
      return `${mol} | نقاط التكافؤ: ${dots} ${s.bondedOk ? '✓ رابطة مستقرة' : ''}`;
    }

    // 12. RUTHERFORD GOLD FOIL
    if (spec.simType === 'rutherford_goldfoil') {
      // ZnS ring
      ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(410, 170, 122, -2.6, 2.6); ctx.stroke();
      // Gold foil & positive nucleus
      ctx.fillStyle = '#FACC15'; ctx.fillRect(406, 52, 8, 236);
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(410, 170, p.zoomAtom ? 14 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 11px monospace'; ctx.fillText('+', 410, 174);

      s.alphas.forEach(a => {
        a.x += a.vx; a.y += a.vy;
        if (!a.hit && a.x >= 398 && a.x <= 416) {
          a.hit = true;
          const dy = a.y - 170;
          if (Math.abs(dy) < 10) {
            a.vx = -a.vx * 0.88; a.vy = dy >= 0 ? 2.2 : -2.2; a.col = '#F43F5E'; s.alphaBounced++;
          } else if (Math.abs(dy) < 24) {
            a.vy = dy > 0 ? 2.8 : -2.8; a.col = '#FBBF24'; s.alphaPassed++;
          } else {
            s.alphaPassed++;
          }
          s.updatedAlphaCounts = true;
        }
        ctx.fillStyle = a.col; ctx.beginPath(); ctx.arc(a.x, a.y, 4.5, 0, Math.PI * 2); ctx.fill();
      });
      s.alphas = s.alphas.filter(a => a.x > 15 && a.x < W - 15 && a.y > 15 && a.y < H - 15);
      return `نفذت عبر الفراغ: ${s.alphaPassed} | ارتدّت من النواة: ${s.alphaBounced}`;
    }

    // 13. CHADWICK NUCLEUS BUILDER
    if (spec.simType === 'chadwick_nucleus') {
      const pr = Number(p.protons), nr = Number(p.neutrons);
      const total = pr + nr;
      for (let i = 0; i < total; i++) {
        const isP = i < pr;
        const ang = i * 2.39996 + t * 0.01;
        const rad = 11 * Math.sqrt(i);
        const nx = 380 + Math.cos(ang) * rad;
        const ny = 165 + Math.sin(ang) * rad;
        ctx.fillStyle = isP ? '#EF4444' : '#94A3B8';
        ctx.beginPath(); ctx.arc(nx, ny, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px monospace';
        ctx.fillText(isP ? '+' : '±', nx, ny + 4);
      }
      const names = ['', 'هيدروجين', 'هيليوم', 'ليثيوم', 'بريليوم', 'بورون', 'كربون', 'نيتروجين', 'أكسجين'];
      ctx.fillStyle = '#A7F3D0'; ctx.font = 'bold 15px Cairo, sans-serif';
      ctx.fillText(`نواة ${names[pr] || ''}-${total}  |  العدد الذري Z = ${pr}  |  العدد الكتلي A = ${total}`, 380, 52);
      return `Z = ${pr} بروتون | N = ${nr} نيوترون | A = ${total}`;
    }

    // 14. COULOMB ELECTROSTATICS
    if (spec.simType === 'coulomb_electrostatics') {
      const r = Number(p.distance);
      const q = Number(p.magnitude);
      const attract = p.chargePair === 'plus_minus';
      const force = ((q * q * 36) / (r * r)).toFixed(1);
      const sepPx = 45 + r * 42;
      const x1 = 380 - sepPx / 2, x2 = 380 + sepPx / 2;
      const c1Positive = p.chargePair !== 'minus_minus';
      const c2Positive = p.chargePair === 'plus_plus';

      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, 45); ctx.lineTo(x1, 165); ctx.moveTo(x2, 45); ctx.lineTo(x2, 165); ctx.stroke();

      ctx.fillStyle = c1Positive ? '#EF4444' : '#3B82F6'; ctx.beginPath(); ctx.arc(x1, 165, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2Positive ? '#EF4444' : '#3B82F6'; ctx.beginPath(); ctx.arc(x2, 165, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 20px monospace';
      ctx.fillText(c1Positive ? '+' : '-', x1, 172);
      ctx.fillText(c2Positive ? '+' : '-', x2, 172);

      ctx.fillStyle = attract ? '#34D399' : '#FBBF24'; ctx.font = 'bold 15px Cairo, sans-serif';
      ctx.fillText(`${attract ? '← قوة تجاذب كهربائي →' : '→ قوة تنافر كهربائي ←'}  (F = ${force} وحدات)`, 380, 265);
      return `${attract ? 'تجاذب' : 'تنافر'} | المسافة r=${r}سم | القوة=${force}`;
    }

    // 15. LEEUWENHOEK MICROBES
    if (spec.simType === 'leeuwenhoek_microbes') {
      const blur = Math.abs(Number(p.focus) - 75) / 4.2;
      ctx.save();
      ctx.beginPath(); ctx.arc(380, 162, 124, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#082F49'; ctx.fillRect(250, 30, 260, 265);
      ctx.filter = `blur(${blur}px)`;
      if (p.waterType === 'pond') {
        for (let i = 0; i < 7; i++) {
          const mx = 380 + Math.cos(t * 0.025 + i * 1.4) * (35 + i * 11);
          const my = 162 + Math.sin(t * 0.03 + i * 1.9) * (28 + i * 9);
          ctx.fillStyle = i % 2 === 0 ? '#34D399' : '#38BDF8';
          ctx.beginPath(); ctx.ellipse(mx, my, 18, 7, t * 0.03 + i, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#94A3B8'; ctx.font = 'bold 14px Cairo, sans-serif';
        ctx.fillText('ماء مغلي معقم (خالٍ من الميكروبات الحية)', 380, 165);
      }
      ctx.restore();
      ctx.strokeStyle = '#D97706'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(380, 162, 124, 0, Math.PI * 2); ctx.stroke();
      return `عينة: ${p.waterType === 'pond' ? 'ماء بركة' : 'ماء معقم'} | التركيز: ${p.focus}%`;
    }

    // 16. PASTEUR SWAN-NECK & PASTEURIZATION
    if (spec.simType === 'pasteur_swanneck') {
      const temp = Number(p.heatTemp);
      // Flask bulb
      ctx.fillStyle = s.pasteurizedClean ? '#FEFCE8' : (temp < 55 && p.flaskNeck === 'open' ? '#BEF264' : '#FDE68A');
      ctx.beginPath(); ctx.arc(360, 210, 58, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 4; ctx.stroke();
      // Neck (straight vs S-curved swan neck)
      ctx.beginPath(); ctx.moveTo(360, 152);
      if (p.flaskNeck === 'swan') {
        ctx.bezierCurveTo(360, 75, 455, 75, 455, 145);
        ctx.bezierCurveTo(455, 195, 515, 185, 520, 110);
      } else {
        ctx.lineTo(360, 68);
      }
      ctx.stroke();
      ctx.fillStyle = '#A7F3D0'; ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.fillText(s.pasteurizedClean ? '✅ حليب مبستر وسليم (الميكروبات محتجزة في انحناء العنق)' : `درجة المعالجة الحرارية: ${temp}°C`, 380, 46);
      return `الحرارة: ${temp}°C | ${p.flaskNeck === 'swan' ? 'عنق منحني' : 'عنق مفتوح'}`;
    }

    // 17. FLEMING PENICILLIN PETRI DISH
    if (spec.simType === 'fleming_penicillin') {
      const hrs = Number(p.incubateHours);
      const haloR = hrs >= 6 ? (16 + (Number(p.concentration) * 0.34) * (hrs / 24)) : 12;
      // Agar Dish
      ctx.fillStyle = hrs >= 12 ? '#FDE68A' : '#FEF3C7';
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(380, 165, 118, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Clear Zone of Inhibition around Penicillium (left disc)
      if (hrs >= 6) {
        ctx.fillStyle = '#065F46';
        ctx.beginPath(); ctx.arc(330, 165, haloR, 0, Math.PI * 2); ctx.fill();
      }
      // Penicillium Disc
      ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(330, 165, 12, 0, Math.PI * 2); ctx.fill();
      // Control Water Disc (no halo!)
      ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(445, 165, 12, 0, Math.PI * 2); ctx.fill();

      if (s.measuredHalo) {
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(330 - haloR, 165); ctx.lineTo(330 + haloR, 165); ctx.stroke();
      }
      return `التحضين: ${hrs} ساعة | هالة البنسلين: ${hrs >= 12 ? Math.round(14 + Number(p.concentration) * 0.22) + ' مم' : 'قيد النمو'}`;
    }

    // 18. JOULE CALORIMETER
    if (spec.simType === 'joule_calorimeter') {
      const waterT = (20 + s.totalJoules / 250).toFixed(2);
      // Calorimeter vessel
      ctx.fillStyle = '#0EA5E9'; ctx.fillRect(275, 130, 160, 140);
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 6; ctx.strokeRect(270, 125, 170, 150);
      // Rotating paddle
      s.paddleSpin *= 0.94;
      const bladeW = 48 * Math.cos(t * 0.25 * (0.1 + s.paddleSpin));
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(355 - bladeW, 165, bladeW * 2, 70);
      ctx.fillRect(351, 80, 8, 175);
      // Pulley & Hanging weight
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(355, 92); ctx.lineTo(560, 92); ctx.lineTo(560, 165 + s.paddleSpin * 65); ctx.stroke();
      ctx.fillStyle = '#F43F5E'; ctx.fillRect(538, 165 + s.paddleSpin * 65, 44, 42);
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px Cairo, sans-serif'; ctx.fillText(`${p.weightKg} كجم`, 560, 190 + s.paddleSpin * 65);
      return `الشغل: ${s.totalJoules} J → حرارة الماء: ${waterT}°C`;
    }

    // 19. BROWNIAN MOTION
    if (spec.simType === 'brown_particles') {
      const temp = Number(p.liquidTemp);
      const visc = p.medium === 'glycerin' ? 0.38 : 1.0;
      const spd = (temp / 25) * visc;
      s.mols.forEach(m => {
        m.x += m.vx * spd; m.y += m.vy * spd;
        if (m.x < 120 || m.x > 640) m.vx *= -1;
        if (m.y < 35 || m.y > 280) m.vy *= -1;
        if (p.showMolecules) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
          ctx.beginPath(); ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        if (Math.hypot(m.x - s.pollenX, m.y - s.pollenY) < 22) {
          s.pollenX += m.vx * spd * 1.3;
          s.pollenY += m.vy * spd * 1.3;
        }
      });
      s.pollenX = Math.max(150, Math.min(610, s.pollenX + (Math.random() - 0.5) * spd * 3.2));
      s.pollenY = Math.max(60, Math.min(255, s.pollenY + (Math.random() - 0.5) * spd * 3.2));
      s.pollenTrail.push([s.pollenX, s.pollenY]);
      if (s.pollenTrail.length > 65) s.pollenTrail.shift();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)'; ctx.lineWidth = 2;
      ctx.beginPath();
      s.pollenTrail.forEach(([tx, ty], i) => { if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty); });
      ctx.stroke();
      ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(s.pollenX, s.pollenY, 15, 0, Math.PI * 2); ctx.fill();
      return `الحرارة: ${temp}°C | الوسط: ${p.medium === 'water' ? 'ماء' : 'جلسرين'}`;
    }

    // 20. AMPERE PARALLEL WIRES
    if (spec.simType === 'ampere_magnetic') {
      const I = Number(p.currentA);
      const same = p.wireDir === 'same';
      const bend = (same ? 1 : -1) * I * 3.2;
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 6;
      // Left wire
      ctx.beginPath(); ctx.moveTo(315, 45); ctx.quadraticCurveTo(315 + bend, 165, 315, 280); ctx.stroke();
      // Right wire
      ctx.beginPath(); ctx.moveTo(445, 45); ctx.quadraticCurveTo(445 - bend, 165, 445, 280); ctx.stroke();
      ctx.fillStyle = '#34D399'; ctx.font = 'bold 15px Cairo, sans-serif';
      ctx.fillText(I === 0 ? 'لا يمر تيار (0 A)' : (same ? '← قوة تجاذب مغناطيسي بين السلكين →' : '→ قوة تنافر مغناطيسي بين السلكين ←'), 380, 35);
      return `شدة التيار I = ${I} A (${I} كولوم/ث)`;
    }

    // 21. VOLTA SERIES & PARALLEL CELLS
    if (spec.simType === 'volta_electrochem') {
      const n = Number(p.cellsCount);
      const series = p.connMode === 'series';
      const emf = series ? (n * 1.5) : 1.5;
      for (let i = 0; i < n; i++) {
        const bx = series ? (115 + i * 92) : 210;
        const by = series ? 155 : (65 + i * 52);
        ctx.fillStyle = '#0D9488'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(bx, by, 72, 36, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 12px monospace'; ctx.fillText('1.5V', bx + 36, by + 23);
      }
      // Voltmeter & Bulb
      ctx.fillStyle = `rgba(250, 204, 21, ${Math.min(1, emf / 6)})`;
      ctx.beginPath(); ctx.arc(605, 130, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 18px monospace';
      ctx.fillText(`EMF = ${emf.toFixed(1)} V`, 605, 235);
      return `${n} أعمدة (${series ? 'توالي' : 'توازي'}) = ${emf.toFixed(1)} V`;
    }

    // 22. BECQUEREL RADIOACTIVITY
    if (spec.simType === 'becquerel_radiation') {
      const cpm = p.shield === 'paper' ? 420 : (p.shield === 'aluminum' ? 145 : 18);
      // Uranium sample
      ctx.fillStyle = '#84CC16'; ctx.beginPath(); ctx.arc(170, 165, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A'; ctx.font = 'bold 13px monospace'; ctx.fillText('U-238', 170, 170);
      // Shield barrier
      ctx.fillStyle = p.shield === 'lead' ? '#475569' : (p.shield === 'aluminum' ? '#CBD5E1' : '#1E293B');
      ctx.fillRect(345, 75, p.shield === 'lead' ? 36 : 14, 180);
      // Photographic plate with Key silhouette
      ctx.fillStyle = s.plateDeveloped ? '#E2E8F0' : '#1E293B';
      ctx.fillRect(515, 90, 155, 150);
      if (s.plateDeveloped) {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath(); ctx.arc(565, 165, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(580, 160, 58, 10); ctx.fillRect(622, 170, 8, 14);
      }
      return `عداد جايجر: ${cpm} نبضة/دقيقة ${s.plateDeveloped ? '| ظهر الأثر الإشعاعي ✓' : ''}`;
    }

    // 23. MOSHARAFA PEACEFUL NUCLEAR REACTOR
    if (spec.simType === 'mosharafa_nuclear') {
      const depth = Number(p.rodDepth);
      const safe = depth >= 45 && depth <= 75;
      // Shielded Reactor Core
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = safe ? '#10B981' : '#F59E0B'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(110, 95, 210, 175, 18); ctx.fill(); ctx.stroke();
      // Boron control rods sliding down
      const rodH = (depth / 100) * 135;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(150 + i * 55, 65, 16, rodH);
      }
      // Peaceful output sectors
      const sectors = [
        { id: 'elec', lbl: '⚡ الكهرباء', y: 95 },
        { id: 'med',  lbl: '🏥 الطب النووي', y: 165 },
        { id: 'agri', lbl: '🌾 الزراعة', y: 235 }
      ];
      sectors.forEach(sec => {
        const on = safe && (p.sector === 'all' || p.sector === sec.id);
        ctx.fillStyle = on ? '#065F46' : '#1E293B';
        ctx.strokeStyle = on ? '#34D399' : '#475569'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(455, sec.y - 22, 220, 44, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 14px Cairo, sans-serif';
        ctx.fillText(`${sec.lbl} ${on ? '✓ نشط بأمان' : ''}`, 565, sec.y + 5);
      });
      return safe ? `تفاعل سلمي مستقر (قضبان التحكم ${depth}%)` : `اضبط قضبان التحكم في النطاق الآمن (45%-75%)`;
    }

    // 24. BEADLE & TATUM GENE -> ENZYME -> TRAIT
    if (spec.simType === 'beadle_neurospora') {
      const ok = p.geneState === 'active' || p.supplement === 'arginine';
      const nodes = [
        { lbl: 'الجين (DNA)', ok: p.geneState === 'active' },
        { lbl: 'الإنزيم الخاص', ok: p.geneState === 'active' },
        { lbl: 'التفاعل الحيوي', ok },
        { lbl: 'البروتين والصفة', ok }
      ];
      nodes.forEach((nd, i) => {
        const nx = 95 + i * 165;
        ctx.fillStyle = nd.ok ? '#065F46' : '#7F1D1D';
        ctx.strokeStyle = nd.ok ? '#34D399' : '#F87171'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(nx - 62, 125, 124, 72, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF'; ctx.font = 'bold 13px Cairo, sans-serif';
        ctx.fillText(nd.lbl, nx, 160);
        ctx.fillText(nd.ok ? '✓ نشط' : '✕ متوقف', nx, 182);
      });
      return ok ? 'المسار الحيوي مكتمل وتظهر الصفة ✓' : 'المسار متوقف بسبب طفرة الجين';
    }

    // 25. WEGENER FOSSILS STRATA + INTERACTIVE 3D ROTATING PANGAEA GLOBE
    if (spec.simType === 'wegener_fossils_3d') {
      const drift = Number(p.geoTime) / 100;
      const rotRad = (Number(p.globeRot) * Math.PI) / 180;

      // Left Panel: Sedimentary Rock Strata & Fossils
      ctx.fillStyle = '#292524'; ctx.fillRect(35, 55, 275, 220);
      ['#78350F', '#92400E', '#B45309'].forEach((c, i) => {
        ctx.fillStyle = c; ctx.fillRect(35, 75 + i * 65, 275, 58);
      });
      ctx.fillStyle = '#FEF3C7'; ctx.font = 'bold 12px Cairo, sans-serif';
      ctx.fillText('طبقات الصخور والحفريات المتقابلة', 172, 44);
      if (s.fossilsExcavated) {
        ctx.fillStyle = '#34D399';
        ctx.fillText('🦎 حفرية الميزوصورس (البرازيل = أفريقيا) ✓', 172, 170);
        ctx.fillStyle = '#FDE047';
        ctx.fillText('🌿 حفرية السرخس Glossopteris متطابقة ✓', 172, 232);
      } else {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText('⛏️ اضغط زر التنقيب لكشف الحفريات في الصخور', 172, 172);
      }

      // Right Panel: 3D Orthographic Earth Globe with Drifting Continents!
      const gx = 535, gy = 165, R = 112;
      const grad = ctx.createRadialGradient(gx - 30, gy - 30, 15, gx, gy, R);
      grad.addColorStop(0, '#0284C7'); grad.addColorStop(1, '#082F49');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(gx, gy, R, 0, Math.PI * 2); ctx.fill();

      // 3D Longitude meridians
      ctx.save();
      ctx.beginPath(); ctx.arc(gx, gy, R, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)'; ctx.lineWidth = 1;
      for (let lon = -120; lon <= 120; lon += 40) {
        const lRad = (lon * Math.PI) / 180 + rotRad;
        ctx.beginPath();
        ctx.ellipse(gx, gy, Math.abs(Math.sin(lRad)) * R, R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Project 3D continents (Pangaea at drift=0 -> Separated Americas & Africa/Eurasia at drift=1)
      const projectContinent = (lonDeg, latDeg, w, h, color, name) => {
        const lam = (lonDeg * Math.PI) / 180 + rotRad;
        const phi = (latDeg * Math.PI) / 180;
        const cosC = Math.cos(phi) * Math.cos(lam);
        if (cosC < -0.15) return; // behind 3D globe!
        const sx = gx + R * Math.cos(phi) * Math.sin(lam);
        const sy = gy - R * Math.sin(phi);
        const persp = Math.max(0.25, cosC);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(sx, sy, w * persp, h, 0.15, 0, Math.PI * 2); ctx.fill();
        if (persp > 0.45) {
          ctx.fillStyle = '#0F172A'; ctx.font = 'bold 10px Cairo, sans-serif';
          ctx.fillText(name, sx, sy + 4);
        }
      };

      projectContinent(-8 - drift * 48, -12, 26, 40, '#10B981', 'أمريكا ج');
      projectContinent(-12 - drift * 55, 28, 32, 28, '#34D399', 'أمريكا ش');
      projectContinent(10 + drift * 12, -4, 30, 42, '#F59E0B', 'أفريقيا');
      projectContinent(22 + drift * 28, 34, 48, 26, '#FBBF24', 'أوراسيا');
      ctx.restore();

      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(gx, gy, R, 0, Math.PI * 2); ctx.stroke();
      return `${drift < 0.2 ? 'قارة بانجيا الأم (قبل 200 مليون سنة)' : `تفكك القارات (${Math.round(drift * 100)}%)`}`;
    }

    // 26, 27, 28. ASTROPHYSICS (LAPLACE, HOYLE, HUBBLE)
    if (spec.simType === 'laplace_nebula' || spec.simType === 'hoyle_supernova') {
      const v = Number(spec.simType === 'laplace_nebula' ? p.stagePct : p.timeline);
      for (let i = 0; i < 32; i++) { ctx.fillStyle = '#FFF'; ctx.fillRect((i * 97) % W, (i * 53) % (H - 45), 2, 2); }
      if (spec.simType === 'hoyle_supernova' && v >= 35 && v <= 58) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'; ctx.beginPath(); ctx.arc(460, 155, 95, 0, Math.PI * 2); ctx.fill();
      }
      const coreR = spec.simType === 'laplace_nebula' ? (58 - v * 0.34) : 28;
      ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(380, 165, coreR, 0, Math.PI * 2); ctx.fill();
      if (v > 40) {
        [75, 120, 170, 215].forEach((r, idx) => {
          ctx.strokeStyle = 'rgba(148,163,184,0.3)';
          ctx.beginPath(); ctx.ellipse(380, 165, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
          if (v > 75) {
            const a = t * (0.04 - idx * 0.006) + idx * 1.7;
            ctx.fillStyle = ['#38BDF8', '#10B981', '#F97316', '#A78BFA'][idx];
            ctx.beginPath(); ctx.arc(380 + Math.cos(a) * r, 165 + Math.sin(a) * r * 0.42, 7 + idx, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      return `تطور النموذج الفلكي: ${v}%`;
    }

    if (spec.simType === 'hubble_redshift') {
      const shift = p.galaxyDist === 'far' ? 46 : (p.galaxyDist === 'mid' ? 22 : 6);
      const expScale = 0.45 + (Number(p.cosmicTime) / 100) * 1.1;
      // Expanding galaxy field
      [[-130, -45], [140, -35], [-110, 42], [125, 45], [0, -52]].forEach(([gx, gy]) => {
        ctx.fillStyle = shift > 30 ? '#F43F5E' : '#38BDF8';
        ctx.beginPath(); ctx.ellipse(380 + gx * expScale, 115 + gy * expScale, 16, 7, 0.4, 0, Math.PI * 2); ctx.fill();
      });
      // Dual Spectral Bar (Reference vs Redshifted)
      const grad = ctx.createLinearGradient(160, 0, 600, 0);
      grad.addColorStop(0, '#7C3AED'); grad.addColorStop(0.5, '#22C55E'); grad.addColorStop(1, '#EF4444');
      ctx.fillStyle = grad;
      ctx.fillRect(160, 212, 440, 22);
      ctx.fillRect(160, 248, 440, 22);
      ctx.fillStyle = '#000';
      [230, 320, 430].forEach(lx => {
        ctx.fillRect(lx, 212, 3, 22);           // Reference lab lines
        ctx.fillRect(lx + shift, 248, 3, 22);   // Redshifted galaxy lines!
      });
      return `الإزاحة الحمراء Δλ = +${shift} nm | تمدد الفضاء ${p.cosmicTime}%`;
    }

    // EXTRA TEACHER PRESETS RENDERERS
    if (spec.simType === 'priestley_photosynthesis') {
      const o2 = p.hasPlant ? Math.round(12 + Number(p.sunLight) * 0.14) : 6;
      ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(380, 235, 115, Math.PI, 0); ctx.lineTo(495, 275); ctx.lineTo(265, 275); ctx.closePath(); ctx.stroke();
      ctx.font = '32px sans-serif';
      ctx.fillText(o2 >= 18 ? '🕯️🔥' : '🕯️💨', 340, 245);
      if (p.hasPlant) ctx.fillText('🌿', 420, 245);
      return `نسبة الأكسجين داخل الناقوس: ${o2}%`;
    }

    if (spec.simType === 'archimedes_buoyancy') {
      const d = { wood: 0.6, ice: 0.9, iron: 7.8 }[p.material] || 0.6;
      const rhoL = Number(p.liquidRho);
      const floats = d < rhoL;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.4)'; ctx.fillRect(220, 135, 260, 145);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3; ctx.strokeRect(220, 105, 260, 175);
      const blockY = floats ? 118 : 228;
      ctx.fillStyle = p.material === 'wood' ? '#B45309' : (p.material === 'ice' ? '#BAE6FD' : '#64748B');
      ctx.fillRect(320, blockY, 56, 46);
      return `كثافة الجسم = ${d} | كثافة السائل = ${rhoL} (${floats ? 'يطفو ↑' : 'يغوص ↓'})`;
    }

    if (spec.simType === 'zewail_femto') {
      s.zewailT += 0.045;
      s.zewailDist = s.capturedTransition ? 42 : (32 + Math.abs(Math.sin(s.zewailT)) * 165);
      ctx.strokeStyle = '#F59E0B'; ctx.setLineDash([6, 4]); ctx.strokeRect(300, 85, 160, 160); ctx.setLineDash([]);
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(380 - s.zewailDist, 165, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.arc(380 + s.zewailDist, 165, 24, 0, Math.PI * 2); ctx.fill();
      if (s.zewailDist < 72) {
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(380 - s.zewailDist, 165); ctx.lineTo(380 + s.zewailDist, 165); ctx.stroke();
      }
      if (s.zewailFlash > 0) {
        ctx.fillStyle = `rgba(16, 185, 129, ${s.zewailFlash})`; ctx.fillRect(0, 0, W, H);
        s.zewailFlash = Math.max(0, s.zewailFlash - 0.05);
      }
      return s.capturedTransition ? '📸 تم تجميد الحالة الانتقالية (50 فيمتو ثانية)!' : 'انتظر دخول الذرتين للمنطقة الذهبية';
    }

    if (spec.simType === 'bohr_orbits') {
      const radii = [36, 62, 88, 114];
      radii.forEach((r, idx) => {
        ctx.strokeStyle = idx === s.bohrLevel ? '#34D399' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = idx === s.bohrLevel ? 2.5 : 1.5;
        ctx.beginPath(); ctx.arc(380, 165, r, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(380, 165, 13, 0, Math.PI * 2); ctx.fill();
      const er = radii[s.bohrLevel];
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(380 + Math.cos(t * 0.06) * er, 165 + Math.sin(t * 0.06) * er, 7, 0, Math.PI * 2); ctx.fill();
      if (s.photonWave > 0) {
        ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(380, 165, s.photonWave, 0, Math.PI * 2); ctx.stroke();
        s.photonWave += 4; if (s.photonWave > 160) s.photonWave = 0;
      }
      return `مستوى الطاقة الحالي: ${['K', 'L', 'M', 'N'][s.bohrLevel]}`;
    }

    if (spec.simType === 'savart_sound') {
      const freq = Number(p.teeth) * Number(p.rps);
      ctx.save(); ctx.translate(320, 165); ctx.rotate(t * 0.015 * Number(p.rps));
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(392, 160, 95, 8);
      ctx.fillStyle = '#34D399'; ctx.font = 'bold 20px monospace'; ctx.fillText(`${freq} Hz`, 575, 172);
      return `تردد النغمة الصادرة = ${freq} Hz`;
    }

    // Generic Physics / Wave / DNA / Telescope / Barometer presets
    const fVal = Number(p.freq || p.hz || p.focus || p.altM || 50);
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3.5;
    if (spec.mode === 'dna' && s.dnaExposed) {
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 5;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(380 + i * 22 - 14, 165 + i * 18); ctx.lineTo(380 + i * 22 + 14, 165 + i * 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(380 - i * 22 - 14, 165 + i * 18); ctx.lineTo(380 - i * 22 + 14, 165 + i * 18); ctx.stroke();
      }
      return 'الصورة 51: نمط الحيود X للولب المزدوج ✓';
    }
    if (spec.mode === 'cloud') {
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(380, 165, 9, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < Math.min(350, s.cloudPoints); i++) {
        const a = i * 2.39996;
        const r = ((i * 19) % 95) * 0.85;
        ctx.fillStyle = 'rgba(167, 139, 250, 0.72)';
        ctx.fillRect(380 + Math.cos(a) * r, 165 + Math.sin(a) * r, 3, 3);
      }
      return `كثافة السحابة الإلكترونية: ${s.cloudPoints} رصدة`;
    }
    if (spec.mode === 'telescope') {
      const b = Math.abs(fVal - 70) / 5;
      ctx.save(); ctx.filter = `blur(${b}px)`;
      ctx.fillStyle = '#FDBA74'; ctx.beginPath(); ctx.arc(380, 165, 52, 0, Math.PI * 2); ctx.fill();
      [-125, -85, 90, 135].forEach(dx => { ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(380 + dx, 165, 5, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      return `بؤرة التلسكوب: ${fVal}%`;
    }
    if (spec.mode === 'barometer') {
      const hg = Math.max(40, (76 - fVal * 0.0068)).toFixed(1);
      ctx.fillStyle = '#475569'; ctx.fillRect(355, 55, 50, 220);
      const hPx = (Number(hg) / 76) * 185;
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(365, 265 - hPx, 30, hPx);
      return `الارتفاع ${fVal}m → عمود الزئبق ${hg} cmHg`;
    }

    ctx.beginPath();
    const cyc = spec.mode === 'hertz' ? fVal : (4 + (fVal - 400) / 45);
    for (let x = 60; x <= W - 60; x += 4) {
      const y = 165 + Math.sin(((x - 60) / (W - 120)) * Math.PI * 2 * cyc - t * 0.08) * 55;
      if (x === 60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    return `القراءة الحالية: ${fVal}`;
  }

  window.PDLabs = {
    mountInteractiveLab,
    stopLabAnim,
    computeLabBadges,
    getLabSkillInfo,
    getScientistLabSpec
  };
})();
