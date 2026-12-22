// =========================================================
// AUDIO, ARABIC TTS & DUAL VIDEO STUDIO ENGINE (v4.0)
// Priority: 1) Uploaded Recorded Arabic Audio (MP3/M4A in IndexedDB)
//           2) Strict Arabic-Only Web Speech API Fallback
//           3) Always-available Synchronized Written Interview Transcript
// Controls: Play, Pause, Resume, Replay, Stop, Rate
// =========================================================
(function () {
  let audioCtx = null;
  let customAudioEl = null;
  let sceneTimer = null;
  let tickInterval = null;
  let isCancelled = false;

  const engine = {
    sfxEnabled: true,
    autoSpeak: false,
    supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
    status: 'idle', // 'idle' | 'speaking' | 'paused'
    rate: 1.0,
    mode: 'interview', // 'interview' | 'all'
    activeSection: null,
    voices: [],
    arabicVoice: null,
    selectedVoiceURI: '',
    scenes: [],
    sceneIndex: 0,
    elapsedSec: 0,
    totalSec: 36,
    useCustomVideo: false,
    usingRecordedAudio: false,
    onUiUpdate: null
  };

  // --- Synthesized Game SFX (Web Audio API) ---
  function getAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
    if (!engine.sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function sfxClick() { playTone(520, 0.08, 'triangle', 0.08); }
  function sfxClue() { playTone(660, 0.12, 'sine', 0.1); playTone(880, 0.14, 'sine', 0.09, 0.07); }
  function sfxWrong() { playTone(220, 0.18, 'sawtooth', 0.08); playTone(180, 0.22, 'sawtooth', 0.07, 0.12); }
  function sfxFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.28, 'triangle', 0.14, i * 0.09));
  }

  // --- Strict Arabic Voice Detection ---
  function isArabicVoiceObj(v) {
    if (!v) return false;
    const lang = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    return lang === 'ar' || lang.startsWith('ar-') || lang.startsWith('ar_') ||
      /arabic|العرب|hoda|salma|shakir|naayf|maged|laila|tarik|zayd|hamza|mariam/.test(name);
  }

  function loadVoices() {
    if (!engine.supported) return;
    try {
      const list = window.speechSynthesis.getVoices() || [];
      const arabicList = list.filter(isArabicVoiceObj);
      arabicList.sort((a, b) => {
        const la = (a.lang || '').toLowerCase();
        const lb = (b.lang || '').toLowerCase();
        const score = (l) => l.startsWith('ar-eg') ? 0 : (l.startsWith('ar-sa') ? 1 : 2);
        return score(la) - score(lb);
      });
      engine.voices = arabicList;
      if (engine.selectedVoiceURI) {
        engine.arabicVoice = arabicList.find((v) => v.voiceURI === engine.selectedVoiceURI) || arabicList[0] || null;
      } else {
        engine.arabicVoice = arabicList[0] || null;
      }
    } catch (e) {}
  }

  if (engine.supported) {
    loadVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function formatTimeMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function buildSegments(sci, mode) {
    // Use the customized first-person interview script from PDJourney when available
    if (window.PDJourney && typeof window.PDJourney.buildInterviewScript === 'function') {
      const script = window.PDJourney.buildInterviewScript(sci);
      if (Array.isArray(script) && script.length) {
        return script.map((line, i) => ({
          section: 'interview_' + i,
          badge: `الفقرة ${i + 1}/${script.length} • ${line.label}`,
          label: line.label,
          text: line.text,
          dur: Math.max(5, Math.min(12, Math.ceil((line.text || '').length / 18)))
        }));
      }
    }
    const segs = [];
    if (mode === 'all' || mode === 'whoAmI' || mode === 'interview') {
      segs.push({ section: 'whoAmI', badge: 'الفقرة 1 • من أنا وبدايتي مع العلم', label: 'من أنا؟', text: `${sci.whoAmI || ''} ${sci.howStarted || ''}`.trim(), dur: 9 });
    }
    if (mode === 'all' || mode === 'achievements' || mode === 'interview') {
      segs.push({ section: 'achievements', badge: 'الفقرة 2 • أهم اكتشافاتي وإنجازاتي', label: 'اكتشافي الأبرز', text: `من أهم ما قدّمتُه للعلم: ${(sci.achievements || []).join('، وأيضاً ')}.`, dur: 9 });
    }
    if (mode === 'all' || mode === 'curriculum' || mode === 'interview') {
      segs.push({ section: 'curriculum', badge: 'الفقرة 3 • علاقتي بمنهجك الدراسي', label: 'علاقتي بالمنهج', text: `وعلاقتي بمنهجك الدراسي: ${sci.curriculum || ''}`, dur: 8 });
    }
    if (mode === 'all' || mode === 'realLife' || mode === 'interview') {
      segs.push({ section: 'realLife', badge: 'الفقرة 4 • تأثير اكتشافي على حياتنا', label: 'أثره في حياتك', text: `أما تأثير اكتشافي في حياتنا اليومية: ${sci.realLife || ''}`, dur: 8 });
    }
    if (mode === 'all' || mode === 'funFact' || mode === 'interview') {
      segs.push({ section: 'funFact', badge: 'الفقرة 5 • معلومة علمية ممتعة', label: 'سرّ صغير لك', text: `هل تعلم هذه المعلومة الموثقة؟ ${sci.funFact || ''}`, dur: 7 });
    }
    return segs;
  }

  function stop(notify = true) {
    isCancelled = true;
    clearTimeout(sceneTimer);
    clearInterval(tickInterval);
    if (customAudioEl) {
      try {
        customAudioEl.onended = null;
        customAudioEl.ontimeupdate = null;
        customAudioEl.pause();
        customAudioEl.currentTime = 0;
      } catch (e) {}
    }
    if (engine.supported) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    engine.status = 'idle';
    engine.activeSection = null;
    engine.sceneIndex = 0;
    engine.elapsedSec = 0;
    engine.usingRecordedAudio = false;
    if (notify && typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
  }

  function startTicker() {
    clearInterval(tickInterval);
    tickInterval = setInterval(() => {
      if (engine.status === 'speaking') {
        if (engine.usingRecordedAudio && customAudioEl && !isNaN(customAudioEl.duration) && customAudioEl.duration > 0) {
          engine.elapsedSec = customAudioEl.currentTime;
          engine.totalSec = customAudioEl.duration;
          // Synchronize displayed transcript segment proportionally with real recorded audio
          const ratio = Math.min(0.999, customAudioEl.currentTime / customAudioEl.duration);
          const idx = Math.floor(ratio * engine.scenes.length);
          if (idx !== engine.sceneIndex && idx < engine.scenes.length) {
            engine.sceneIndex = idx;
            engine.activeSection = engine.scenes[idx].section;
            if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
          }
        } else {
          engine.elapsedSec = Math.min(engine.totalSec, engine.elapsedSec + 0.25 * engine.rate);
        }
        const bar = document.getElementById('videoProgressFill');
        const tEl = document.getElementById('videoTimeLabel');
        if (bar && engine.totalSec > 0) bar.style.width = Math.min(100, (engine.elapsedSec / engine.totalSec) * 100) + '%';
        if (tEl) tEl.textContent = `${formatTimeMMSS(engine.elapsedSec)} / ${formatTimeMMSS(engine.totalSec)}`;
      }
    }, 250);
  }

  async function resolveRecordedAudio(sci) {
    if (!sci) return null;
    if (sci.hasLocalAudio && window.PDStorage) {
      const url = await window.PDStorage.getMediaUrl('audio_' + sci.id);
      if (url) return url;
    }
    if (sci.audioData) return sci.audioData;
    return null;
  }

  async function speakNext(sci) {
    clearTimeout(sceneTimer);
    if (isCancelled || engine.sceneIndex >= engine.scenes.length) {
      clearInterval(tickInterval);
      engine.status = 'idle';
      engine.activeSection = null;
      engine.elapsedSec = engine.totalSec;
      engine.usingRecordedAudio = false;
      if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
      return;
    }

    const item = engine.scenes[engine.sceneIndex];
    engine.activeSection = item.section;
    engine.status = 'speaking';
    if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();

    let advanced = false;
    const advanceScene = () => {
      if (advanced || isCancelled) return;
      advanced = true;
      clearTimeout(sceneTimer);
      engine.sceneIndex++;
      speakNext(sci);
    };

    const fallbackMs = Math.max(4200, Math.round((item.dur * 1000) / engine.rate));

    // Priority 1: Uploaded Recorded Arabic Audio (IndexedDB or data URI)
    const recordedAudioUrl = await resolveRecordedAudio(sci);
    if (recordedAudioUrl) {
      engine.usingRecordedAudio = true;
      try {
        if (!customAudioEl) customAudioEl = new Audio();
        customAudioEl.src = recordedAudioUrl;
        customAudioEl.playbackRate = engine.rate;
        customAudioEl.onended = () => {
          clearInterval(tickInterval);
          engine.status = 'idle';
          engine.activeSection = null;
          engine.elapsedSec = engine.totalSec;
          engine.usingRecordedAudio = false;
          if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
        };
        customAudioEl.onerror = () => {
          // Graceful fallback to timed transcript if file fails to decode
          engine.usingRecordedAudio = false;
          sceneTimer = setTimeout(advanceScene, fallbackMs);
        };
        await customAudioEl.play();
        return;
      } catch (e) {
        engine.usingRecordedAudio = false;
      }
    }

    // Priority 2: Strict Arabic-Only Web Speech API Fallback (NEVER English!)
    loadVoices();
    const containsArabic = /[\u0600-\u06FF]/.test(item.text);
    if (engine.supported && engine.arabicVoice && containsArabic) {
      const utter = new SpeechSynthesisUtterance(item.text);
      const vp = sci.voice || { rate: 0.96, pitch: 1.0, hint: 0 };
      const chosenVoice = engine.selectedVoiceURI
        ? engine.arabicVoice
        : (engine.voices[vp.hint % Math.max(1, engine.voices.length)] || engine.arabicVoice);
      utter.voice = chosenVoice;
      utter.lang = chosenVoice.lang || 'ar-EG';
      utter.rate = Math.min(1.4, Math.max(0.75, engine.rate * (vp.rate || 1)));
      utter.pitch = vp.pitch || 1.0;
      utter.onend = () => advanceScene();
      utter.onerror = () => { sceneTimer = setTimeout(advanceScene, fallbackMs); };
      try {
        window.speechSynthesis.speak(utter);
        sceneTimer = setTimeout(advanceScene, fallbackMs + 7000);
      } catch (e) {
        sceneTimer = setTimeout(advanceScene, fallbackMs);
      }
    } else {
      // Priority 3: Synchronized Arabic Transcript Story Mode
      sceneTimer = setTimeout(advanceScene, fallbackMs);
    }
  }

  function start(sci, modeOverride = null, startIndex = 0) {
    if (!sci) return;
    loadVoices();
    if (modeOverride) engine.mode = modeOverride;

    if (!modeOverride && startIndex === 0 && engine.status === 'paused') {
      engine.status = 'speaking';
      if (engine.usingRecordedAudio && customAudioEl && customAudioEl.src && customAudioEl.paused) {
        customAudioEl.play().catch(() => {});
      } else if (engine.supported && engine.arabicVoice) {
        try { window.speechSynthesis.resume(); } catch (e) {}
      } else {
        // Resume timed transcript progression from current scene
        const curItem = engine.scenes[engine.sceneIndex];
        const remMs = curItem ? Math.max(3000, Math.round((curItem.dur * 1000) / engine.rate)) : 4500;
        clearTimeout(sceneTimer);
        sceneTimer = setTimeout(() => {
          if (!isCancelled && engine.status === 'speaking') {
            engine.sceneIndex++;
            speakNext(sci);
          }
        }, remMs);
      }
      startTicker();
      if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
      return;
    }

    stop(false);
    isCancelled = false;
    engine.scenes = buildSegments(sci, engine.mode);
    engine.sceneIndex = Math.max(0, Math.min(engine.scenes.length - 1, startIndex));
    engine.elapsedSec = engine.scenes.slice(0, engine.sceneIndex).reduce((a, s) => a + s.dur, 0);
    engine.totalSec = engine.scenes.reduce((a, s) => a + s.dur, 0) || 10;
    startTicker();
    speakNext(sci);
  }

  function replay(sci) {
    stop(false);
    start(sci, 'interview', 0);
  }

  function togglePlayPause(sci) {
    if (engine.status === 'speaking') {
      if (customAudioEl && !customAudioEl.paused) {
        try { customAudioEl.pause(); } catch (e) {}
      }
      if (engine.supported) {
        try { window.speechSynthesis.pause(); } catch (e) {}
      }
      clearTimeout(sceneTimer);
      engine.status = 'paused';
      if (typeof engine.onUiUpdate === 'function') engine.onUiUpdate();
    } else {
      start(sci);
    }
  }

  function getEmbedVideoHtml(url, poster = '') {
    if (!url) return '';
    const ytMatch = url.match(/(?:youtube(?:-nocookie)?\.com\/watch\?v=|youtu\.be\/|youtube(?:-nocookie)?\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch) {
      return `<iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0&modestbranding=1" title="فيديو تعليمي" frameborder="0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }
    const gdMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
    if (gdMatch) {
      return `<iframe class="w-full h-full" src="https://drive.google.com/file/d/${gdMatch[1]}/preview" title="فيديو من Google Drive" frameborder="0" allow="fullscreen" allowfullscreen></iframe>`;
    }
    const ttFullMatch = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i) || url.match(/tiktok\.com\/embed\/v2\/(\d+)/i);
    if (ttFullMatch) {
      return `<iframe class="w-full h-full bg-black" src="https://www.tiktok.com/embed/v2/${ttFullMatch[1]}" title="فيديو تيك توك تعليمي" frameborder="0" allow="encrypted-media; fullscreen" allowfullscreen></iframe>`;
    }
    if (/(?:vt|vm|www)?\.?tiktok\.com/i.test(url)) {
      const safeUrl = url.replace(/"/g, '&quot;');
      return `
        <div class="w-full h-full bg-gradient-to-br from-[#0F294A] via-[#14375E] to-[#0A1C34] text-white flex flex-col items-center justify-center p-5 text-center gap-3">
          <div class="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-3xl shadow-lg">🎵</div>
          <div class="space-y-1 max-w-md">
            <h4 class="font-black text-base text-white">فيديو تيك توك تعليمي مرتبط بهذا العالم</h4>
            <p class="text-xs text-slate-300 leading-relaxed">الرابط المختصر (<span class="font-latin" dir="ltr">vt.tiktok.com</span>) يُفتح مباشرةً في تيك توك للمشاهدة بجودة كاملة.</p>
          </div>
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F294A] font-black text-xs sm:text-sm shadow-lg transition inline-flex items-center gap-2">
            <span>▶ مشاهدة الفيديو على تيك توك</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>`;
    }
    return `<video class="w-full h-full object-contain bg-black" controls playsinline ${poster ? `poster="${poster}"` : ''} src="${url}"></video>`;
  }

  function getVoiceStatusSummary(sci) {
    loadVoices();
    if (sci && (sci.hasLocalAudio || sci.audioData)) {
      return { type: 'recorded', label: '🎙️ صوت عربي مسجّل مرفوع لهذا العالم (أولوية أولى)' };
    }
    if (engine.voices.length > 0) {
      return { type: 'tts', label: `🗣️ صوت المتصفح العربي التلقائي (${engine.arabicVoice.name})` };
    }
    return { type: 'transcript_only', label: '📝 يعمل النص الحواري المتزامن (يمكن للمعلم رفع تسجيل صوتي MP3/M4A من لوحة المعلم).' };
  }

  window.PDAudioVideo = {
    engine,
    playTone,
    sfxClick,
    sfxClue,
    sfxWrong,
    sfxFanfare,
    loadVoices,
    formatTimeMMSS,
    buildSegments,
    start,
    replay,
    stop,
    togglePlayPause,
    getEmbedVideoHtml,
    getVoiceStatusSummary
  };
})();
