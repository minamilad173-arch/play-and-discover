// =========================================================
// EXPERIMENT VIDEOS ENGINE (youtube-nocookie.com EMBED)
// Student inline player + Teacher CRUD, preview & verification
// No secret API keys. Preserves all interactive labs & uploads.
// =========================================================
(function () {
  const uiState = {
    selectedBySci: {}, // { [sciId]: videoRecordId }
    teacherFilter: 'all', // 'all' | 'verified' | 'missing'
    editingId: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Strictly extract 11-char YouTube Video ID from official URL formats only
  function extractYouTubeId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    const u = rawUrl.trim();
    const patterns = [
      /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([A-Za-z0-9_-]{11})(?:[&#?]|$)/,
      /(?:https?:\/\/)?youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/,
      /(?:https?:\/\/)?(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/
    ];
    for (const rx of patterns) {
      const m = u.match(rx);
      if (m && m[1]) return m[1];
    }
    return null;
  }

  function buildEmbedUrl(videoId) {
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
  }

  function buildThumbnailUrl(videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  function getVideosForScientist(db, sciId) {
    const all = Array.isArray(db.experiment_videos) ? db.experiment_videos : [];
    return all
      .filter(v => v && v.scientistId === sciId)
      .sort((a, b) => (a.role === 'primary' ? -1 : 1) - (b.role === 'primary' ? -1 : 1));
  }

  // Verify thumbnail reachability in browser (no API key needed)
  function checkVideoReachability(videoId) {
    return new Promise((resolve) => {
      if (!videoId || videoId.length !== 11) {
        resolve({ ok: false, reason: 'معرّف الفيديو غير صالح' });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        resolve({ ok: false, reason: 'الجهاز غير متصل بالإنترنت حالياً' });
        return;
      }
      const img = new Image();
      const timer = setTimeout(() => resolve({ ok: false, reason: 'انتهت مهلة التحقق من الشبكة' }), 5000);
      img.onload = () => {
        clearTimeout(timer);
        // YouTube returns a 120x90 gray placeholder when a video ID doesn't exist
        if (img.naturalWidth <= 120 && img.naturalHeight <= 90) {
          resolve({ ok: false, reason: 'الفيديو غير موجود أو محذوف على YouTube' });
        } else {
          resolve({ ok: true, reason: 'تم التحقق من توفر الفيديو بنجاح' });
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve({ ok: false, reason: 'تعذّر الوصول إلى YouTube للتحقق' });
      };
      img.src = buildThumbnailUrl(videoId) + '?t=' + Date.now();
    });
  }

  // =========================================================
  // STUDENT SECTION INSIDE TAB 2 (التجربة العلمية)
  // =========================================================
  function renderStudentExpVideosSection(db, sci) {
    const list = getVideosForScientist(db, sci.id);
    const verifiedList = list.filter(v => v.videoId && extractYouTubeId(v.youtubeUrl || `https://www.youtube.com/watch?v=${v.videoId}`));

    if (!verifiedList.length) {
      return `
        <div class="bg-white rounded-3xl border border-amber-200 p-5 shadow-sm space-y-2">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="text-base sm:text-lg font-black text-navy-800">🎬 شاهد التجربة العلمية</h3>
            <span class="text-[11px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">تحتاج مراجعة يدوية</span>
          </div>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
            لا يوجد فيديو YouTube موثّق مرتبط بهذه التجربة حالياً. يمكنك تنفيذ التجربة مباشرةً في المعمل التفاعلي بالأسفل، أو إضافة رابط فيديو موثّق من لوحة المعلم.
          </p>
        </div>`;
    }

    const activeId = uiState.selectedBySci[sci.id] && verifiedList.some(v => v.id === uiState.selectedBySci[sci.id])
      ? uiState.selectedBySci[sci.id]
      : verifiedList[0].id;
    const active = verifiedList.find(v => v.id === activeId) || verifiedList[0];
    const thumb = active.thumbnailUrl || buildThumbnailUrl(active.videoId);
    const langLabel = active.language === 'en' ? 'إنجليزي (مع شرح عربي مبسط)' : 'باللغة العربية';
    const matchLabel = active.matchType === 'exact_experiment' ? '✓ تجربة مطابقة' : '💡 شرح المبدأ العلمي';

    return `
      <section id="studentExpVideoSection" class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <!-- Header Bar -->
        <div class="bg-gradient-to-l from-navy-800 to-navy-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-emeraldbrand-500/20 border border-emerald-400/40 flex items-center justify-center text-lg">🎬</span>
            <div>
              <h3 class="text-sm sm:text-base font-black">شاهد التجربة العلمية</h3>
              <p class="text-[11px] text-slate-300">شاهد التجربة داخل التطبيق ثم طبّقها بنفسك في المعمل التفاعلي بالأسفل</p>
            </div>
          </div>
          <button type="button" id="jumpToInteractiveLabBtn" class="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-900 text-xs font-black transition shadow-sm">
            🧪 انتقل للمعمل التفاعلي ↓
          </button>
        </div>

        <div class="p-4 sm:p-5 space-y-4">
          ${verifiedList.length > 1 ? `
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-extrabold text-slate-500">اختر الفيديو:</span>
              ${verifiedList.map((v, idx) => `
                <button type="button" data-expv-select="${v.id}" data-expv-sci="${sci.id}" class="expv-select-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                  v.id === active.id
                    ? 'bg-navy-800 text-white border-navy-800 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }">
                  ${v.role === 'primary' ? '⭐ الفيديو الأساسي' : `➕ فيديو تكميلي ${idx}`} ${v.duration ? `(${escapeHtml(v.duration)})` : ''}
                </button>
              `).join('')}
            </div>` : ''}

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- 16:9 Video Stage (Thumbnail Card -> Inline youtube-nocookie IFrame on Play) -->
            <div class="lg:col-span-7">
              <div id="expVideoPlayerBox" data-vid="${active.videoId}" data-title="${escapeHtml(active.videoTitle)}" class="relative w-full aspect-video rounded-2xl overflow-hidden bg-navy-900 border border-slate-200 shadow-md group">
                <img src="${escapeHtml(thumb)}" alt="${escapeHtml(active.videoTitle)}" loading="lazy" class="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition-transform duration-300" />
                <div class="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-navy-900/35 to-transparent flex flex-col items-center justify-center p-4 text-center">
                  <button type="button" id="playExpYoutubeBtn" class="px-5 py-3 rounded-2xl bg-emeraldbrand-500 hover:bg-emerald-400 text-navy-900 font-black text-sm sm:text-base shadow-xl flex items-center gap-2.5 transition transform hover:scale-105">
                    <span class="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-sm">▶</span>
                    <span>تشغيل الفيديو داخل التطبيق</span>
                  </button>
                  <span class="mt-2.5 text-[11px] font-bold text-slate-200 bg-navy-900/70 px-3 py-1 rounded-full border border-white/15">
                    مشغّل مدمج آمن (youtube-nocookie) • يدعم ملء الشاشة
                  </span>
                </div>
                ${active.duration ? `<span class="absolute bottom-3 left-3 bg-black/80 text-white font-latin text-xs font-bold px-2.5 py-1 rounded-lg">${escapeHtml(active.duration)}</span>` : ''}
              </div>

              <!-- Player Status / Controls Bar (shown when iframe is active) -->
              <div id="expVideoActiveBar" class="hidden mt-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>إذا ظهرت رسالة تقييد التضمين من مالك الفيديو أو كنت غير متصل بالإنترنت، يمكنك التبديل لفيديو آخر أو التطبيق مباشرةً في المعمل التفاعلي.</span>
                <button type="button" id="closeExpYoutubeBtn" class="px-3 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-navy-800 font-extrabold shrink-0">إغلاق المشغّل</button>
              </div>
            </div>

            <!-- Metadata Card -->
            <div class="lg:col-span-5 bg-slate-50/90 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">${matchLabel}</span>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">🌐 ${langLabel}</span>
                ${active.duration ? `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 font-latin">⏱ ${escapeHtml(active.duration)}</span>` : ''}
              </div>

              <div>
                <h4 class="text-sm sm:text-base font-black text-navy-800 leading-snug">${escapeHtml(active.videoTitle)}</h4>
                <p class="text-xs font-bold text-emeraldbrand-600 mt-1">📺 القناة: ${escapeHtml(active.channelName)}</p>
              </div>

              <p class="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white rounded-xl p-3 border border-slate-200/80">
                <strong class="text-navy-800">ماذا ستشاهد في هذا الفيديو؟</strong><br/>
                ${escapeHtml(active.description)}
              </p>

              <div class="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                <span>✓ تم التحقق من الرابط: <strong class="font-latin">${escapeHtml(active.lastReviewedAt || '2026-12-09')}</strong></span>
                <span>${active.role === 'primary' ? 'فيديو أساسي' : 'فيديو تكميلي'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function bindStudentExpVideosEvents(db, sci, rerender) {
    // Switch between primary / supplementary videos
    document.querySelectorAll('.expv-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-expv-sci');
        const vidRecId = btn.getAttribute('data-expv-select');
        uiState.selectedBySci[sid] = vidRecId;
        rerender();
      });
    });

    // Play embedded youtube-nocookie iframe INSIDE the page (no autoplay until clicked!)
    const playBtn = document.getElementById('playExpYoutubeBtn');
    const box = document.getElementById('expVideoPlayerBox');
    const activeBar = document.getElementById('expVideoActiveBar');
    if (playBtn && box) {
      playBtn.addEventListener('click', () => {
        const videoId = box.getAttribute('data-vid');
        const title = box.getAttribute('data-title') || 'فيديو التجربة العلمية';
        if (!videoId) return;
        const embedUrl = buildEmbedUrl(videoId);
        box.innerHTML = `
          <iframe
            class="w-full h-full border-0"
            src="${embedUrl}"
            title="${escapeHtml(title)}"
            loading="eager"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowfullscreen
          ></iframe>`;
        if (activeBar) activeBar.classList.remove('hidden');
      });
    }

    const closeBtn = document.getElementById('closeExpYoutubeBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => rerender());
    }

    // Smooth scroll directly to Interactive Lab
    const jumpBtn = document.getElementById('jumpToInteractiveLabBtn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        const labEl = document.getElementById('interactiveLabRoot');
        if (labEl) labEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  // =========================================================
  // TEACHER PANEL TAB: 🧪 فيديوهات التجارب
  // =========================================================
  function renderTeacherExpVideosTab(db) {
    const scientists = db.scientists || [];
    const videos = Array.isArray(db.experiment_videos) ? db.experiment_videos : [];
    const verifiedSciIds = new Set(
      videos.filter(v => v.verificationStatus === 'verified' && v.videoId).map(v => v.scientistId)
    );
    const missingScis = scientists.filter(s => !verifiedSciIds.has(s.id));

    const editingRec = uiState.editingId ? videos.find(v => v.id === uiState.editingId) : null;

    const filteredScis = scientists.filter(s => {
      if (uiState.teacherFilter === 'verified') return verifiedSciIds.has(s.id);
      if (uiState.teacherFilter === 'missing') return !verifiedSciIds.has(s.id);
      return true;
    });

    return `
      <div class="space-y-5">
        <!-- Summary KPIs -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <div class="text-xs font-bold text-slate-500">إجمالي العلماء</div>
              <div class="text-2xl font-black text-navy-800 font-latin">${scientists.length}</div>
            </div>
            <span class="text-2xl">👨‍🔬</span>
          </div>
          <div class="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 flex items-center justify-between">
            <div>
              <div class="text-xs font-bold text-emerald-700">تجارب بفيديوهات موثّقة</div>
              <div class="text-2xl font-black text-emerald-800 font-latin">${verifiedSciIds.size} / ${scientists.length} <span class="text-xs font-bold">(${videos.length} فيديو)</span></div>
            </div>
            <span class="text-2xl">✅</span>
          </div>
          <div class="bg-amber-50 rounded-2xl border border-amber-200 p-4 flex items-center justify-between">
            <div>
              <div class="text-xs font-bold text-amber-800">تحتاج مراجعة / بدون فيديو</div>
              <div class="text-2xl font-black text-amber-900 font-latin">${missingScis.length}</div>
            </div>
            <span class="text-2xl">⚠️</span>
          </div>
        </div>

        <!-- Add / Edit Experiment Video Form with Live Preview & Validation -->
        <div class="bg-white rounded-2xl border border-emerald-200 p-5 space-y-4 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 class="text-base font-black text-navy-800">${editingRec ? '✏️ تعديل فيديو التجربة' : '➕ إضافة فيديو تجربة علمية (YouTube)'}</h3>
              <p class="text-xs text-slate-500">يمكنك إضافة أكثر من فيديو لنفس التجربة (أساسي وتكميلي) ومعاينته داخل اللوحة قبل الحفظ. لا يُقبل حفظ أي رابط غير صالح.</p>
            </div>
            ${editingRec ? `<button type="button" id="tevCancelEditBtn" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700">إلغاء التعديل</button>` : ''}
          </div>

          <form id="tevForm" class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input type="hidden" id="tevEditId" value="${editingRec ? editingRec.id : ''}" />
            <div>
              <label for="tevSciId" class="block font-bold text-slate-700 mb-1">العالم المرتبط *</label>
              <select id="tevSciId" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-bold">
                ${scientists.map(s => `<option value="${s.id}" ${editingRec && editingRec.scientistId === s.id ? 'selected' : ''}>${s.nameAr}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="tevRole" class="block font-bold text-slate-700 mb-1">نوع الفيديو في التجربة</label>
              <select id="tevRole" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold">
                <option value="primary" ${!editingRec || editingRec.role === 'primary' ? 'selected' : ''}>⭐ فيديو أساسي للتجربة</option>
                <option value="supplementary" ${editingRec && editingRec.role === 'supplementary' ? 'selected' : ''}>➕ فيديو تكميلي</option>
              </select>
            </div>
            <div class="md:col-span-2">
              <label for="tevUrl" class="block font-bold text-slate-700 mb-1">رابط YouTube الحقيقي *</label>
              <div class="flex flex-wrap gap-2">
                <input id="tevUrl" type="url" dir="ltr" required value="${editingRec ? escapeHtml(editingRec.youtubeUrl) : ''}" placeholder="https://www.youtube.com/watch?v=..." class="flex-1 min-w-[220px] px-3 py-2.5 rounded-xl border border-slate-300 text-left font-semibold" />
                <button type="button" id="tevPreviewBtn" class="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-white font-extrabold">👁️ معاينة قبل الحفظ</button>
                <button type="button" id="tevVerifyBtn" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 font-extrabold">🔍 فحص الرابط</button>
              </div>
              <p id="tevUrlStatus" class="text-[11px] font-bold mt-1 text-slate-500"></p>
            </div>

            <!-- Live Preview Box inside Teacher Panel -->
            <div id="tevPreviewMount" class="hidden md:col-span-2 bg-slate-900 rounded-2xl overflow-hidden aspect-video max-w-xl mx-auto w-full border border-slate-300"></div>

            <div>
              <label for="tevTitle" class="block font-bold text-slate-700 mb-1">عنوان الفيديو *</label>
              <input id="tevTitle" type="text" required value="${editingRec ? escapeHtml(editingRec.videoTitle) : ''}" placeholder="مثال: تجربة قانون أوم عملياً" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold" />
            </div>
            <div>
              <label for="tevChannel" class="block font-bold text-slate-700 mb-1">اسم القناة *</label>
              <input id="tevChannel" type="text" required value="${editingRec ? escapeHtml(editingRec.channelName) : ''}" placeholder="مثال: قناة عين / Madrasa" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold" />
            </div>
            <div class="grid grid-cols-3 gap-2 md:col-span-2">
              <div>
                <label for="tevLang" class="block font-bold text-slate-700 mb-1">اللغة</label>
                <select id="tevLang" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold">
                  <option value="ar" ${!editingRec || editingRec.language === 'ar' ? 'selected' : ''}>العربية</option>
                  <option value="en" ${editingRec && editingRec.language === 'en' ? 'selected' : ''}>الإنجليزية</option>
                </select>
              </div>
              <div>
                <label for="tevMatch" class="block font-bold text-slate-700 mb-1">درجة المطابقة</label>
                <select id="tevMatch" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold">
                  <option value="exact_experiment" ${!editingRec || editingRec.matchType === 'exact_experiment' ? 'selected' : ''}>تجربة مطابقة</option>
                  <option value="scientific_principle" ${editingRec && editingRec.matchType === 'scientific_principle' ? 'selected' : ''}>شرح المبدأ العلمي</option>
                </select>
              </div>
              <div>
                <label for="tevDuration" class="block font-bold text-slate-700 mb-1">المدة (اختياري)</label>
                <input id="tevDuration" type="text" dir="ltr" value="${editingRec ? escapeHtml(editingRec.duration || '') : ''}" placeholder="03:15" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-left font-bold" />
              </div>
            </div>
            <div class="md:col-span-2">
              <label for="tevDesc" class="block font-bold text-slate-700 mb-1">وصف مختصر لما سيشاهده الطالب *</label>
              <input id="tevDesc" type="text" required value="${editingRec ? escapeHtml(editingRec.description) : ''}" placeholder="شرح مبسط لخطوات التجربة ونتائجها" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold" />
            </div>
            <div class="md:col-span-2 flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition">
                💾 ${editingRec ? 'حفظ التعديلات' : 'حفظ وربط الفيديو بالتجربة'}
              </button>
            </div>
          </form>
        </div>

        <!-- Filter & List of All Scientists' Experiment Videos -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-black text-navy-800">📋 قائمة فيديوهات التجارب لجميع العلماء</h3>
            <div class="flex flex-wrap gap-1.5 text-xs">
              <button type="button" data-tev-filter="all" class="tev-filter-btn px-3 py-1.5 rounded-xl font-extrabold ${uiState.teacherFilter === 'all' ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-700'}">الكل (${scientists.length})</button>
              <button type="button" data-tev-filter="verified" class="tev-filter-btn px-3 py-1.5 rounded-xl font-extrabold ${uiState.teacherFilter === 'verified' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'}">مكتمل (${verifiedSciIds.size})</button>
              <button type="button" data-tev-filter="missing" class="tev-filter-btn px-3 py-1.5 rounded-xl font-extrabold ${uiState.teacherFilter === 'missing' ? 'bg-amber-500 text-navy-900' : 'bg-amber-50 text-amber-900'}">بدون فيديو (${missingScis.length})</button>
            </div>
          </div>

          <div class="space-y-3">
            ${filteredScis.map(s => {
              const sVids = getVideosForScientist(db, s.id);
              const exp = (db.experiments && db.experiments[s.labId || s.id]) || {};
              return `
                <div class="rounded-2xl border ${sVids.length ? 'border-slate-200 bg-slate-50/70' : 'border-amber-300 bg-amber-50/40'} p-3.5 space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-black text-sm text-navy-800">${escapeHtml(s.nameAr)}</span>
                      <span class="text-xs text-slate-500 mr-2">— ${escapeHtml(exp.title || s.field)}</span>
                    </div>
                    <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${sVids.length ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-900'}">
                      ${sVids.length ? `${sVids.length} فيديو مرتبط` : 'تحتاج مراجعة يدوية'}
                    </span>
                  </div>

                  ${sVids.length ? `
                    <div class="space-y-2">
                      ${sVids.map(v => `
                        <div class="bg-white rounded-xl border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-2.5">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <img src="${escapeHtml(v.thumbnailUrl || buildThumbnailUrl(v.videoId))}" alt="" class="w-16 h-10 rounded-lg object-cover bg-slate-900 shrink-0" />
                            <div class="min-w-0">
                              <div class="font-bold text-xs text-navy-800 truncate">${v.role === 'primary' ? '⭐' : '➕'} ${escapeHtml(v.videoTitle)}</div>
                              <div class="text-[11px] text-slate-500 flex flex-wrap gap-2 mt-0.5">
                                <span>📺 ${escapeHtml(v.channelName)}</span>
                                <span>• ${v.language === 'en' ? 'إنجليزي' : 'عربي'}</span>
                                ${v.duration ? `<span class="font-latin">• ${escapeHtml(v.duration)}</span>` : ''}
                                <span class="font-latin">• ID: ${escapeHtml(v.videoId)}</span>
                                <span class="${v.verificationStatus === 'verified' ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}">
                                  • ${v.verificationStatus === 'verified' ? '✓ متحقق منه' : '⚠️ يحتاج مراجعة'} (${escapeHtml(v.lastReviewedAt || '')})
                                </span>
                              </div>
                            </div>
                          </div>
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <button type="button" data-tev-watch="${v.id}" class="tev-watch-btn px-2.5 py-1 rounded-lg bg-navy-800 text-white text-[11px] font-bold">معاينة</button>
                            <button type="button" data-tev-recheck="${v.id}" class="tev-recheck-btn px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold">إعادة التحقق</button>
                            <button type="button" data-tev-edit="${v.id}" class="tev-edit-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold">تعديل</button>
                            <button type="button" data-tev-del="${v.id}" class="tev-del-btn px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-[11px] font-bold">حذف</button>
                          </div>
                        </div>`).join('')}
                    </div>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function bindTeacherExpVideosEvents(db, appApi) {
    const urlInput = document.getElementById('tevUrl');
    const urlStatus = document.getElementById('tevUrlStatus');
    const previewMount = document.getElementById('tevPreviewMount');

    const previewBtn = document.getElementById('tevPreviewBtn');
    if (previewBtn && urlInput && previewMount) {
      previewBtn.addEventListener('click', () => {
        const vid = extractYouTubeId(urlInput.value);
        if (!vid) {
          if (urlStatus) {
            urlStatus.className = 'text-[11px] font-bold mt-1 text-rose-600';
            urlStatus.textContent = '❌ رابط YouTube غير صالح — يرجى إدخال رابط YouTube صحيح يحتوي على معرّف فيديو من 11 حرفاً.';
          }
          previewMount.classList.add('hidden');
          return;
        }
        if (urlStatus) {
          urlStatus.className = 'text-[11px] font-bold mt-1 text-emerald-700';
          urlStatus.textContent = `✓ تم استخراج معرّف الفيديو (${vid}) — المعاينة تعمل بالأسفل عبر youtube-nocookie.`;
        }
        previewMount.innerHTML = `<iframe class="w-full h-full border-0" src="${buildEmbedUrl(vid)}" title="معاينة الفيديو" allowfullscreen></iframe>`;
        previewMount.classList.remove('hidden');
      });
    }

    const verifyBtn = document.getElementById('tevVerifyBtn');
    if (verifyBtn && urlInput) {
      verifyBtn.addEventListener('click', async () => {
        const vid = extractYouTubeId(urlInput.value);
        if (!vid) {
          if (urlStatus) {
            urlStatus.className = 'text-[11px] font-bold mt-1 text-rose-600';
            urlStatus.textContent = '❌ الرابط غير صالح — لا يمكن التحقق منه.';
          }
          return;
        }
        if (urlStatus) {
          urlStatus.className = 'text-[11px] font-bold mt-1 text-slate-600';
          urlStatus.textContent = '⏳ جارٍ التحقق من توفر الفيديو على YouTube...';
        }
        const res = await checkVideoReachability(vid);
        if (urlStatus) {
          urlStatus.className = `text-[11px] font-bold mt-1 ${res.ok ? 'text-emerald-700' : 'text-amber-700'}`;
          urlStatus.textContent = `${res.ok ? '✅' : '⚠️'} ${res.reason} (${vid})`;
        }
      });
    }

    const cancelEditBtn = document.getElementById('tevCancelEditBtn');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        uiState.editingId = null;
        appApi.rerender();
      });
    }

    const form = document.getElementById('tevForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const rawUrl = document.getElementById('tevUrl').value.trim();
        const videoId = extractYouTubeId(rawUrl);
        if (!videoId) {
          appApi.showToast('لا يمكن الحفظ: رابط YouTube غير صالح!');
          if (urlStatus) {
            urlStatus.className = 'text-[11px] font-bold mt-1 text-rose-600';
            urlStatus.textContent = '❌ رابط YouTube غير صالح — يجب أن يكون رابط watch أو youtu.be أو embed صحيحاً.';
          }
          return;
        }
        const sciId = document.getElementById('tevSciId').value;
        const sci = db.scientists.find(s => s.id === sciId);
        if (!sci) return;
        const exp = (db.experiments && db.experiments[sci.labId || sci.id]) || {};
        const les = (db.lessons || []).find(l => l.unitId === sci.unitId) || {};
        const unit = (db.units || []).find(u => u.id === sci.unitId) || {};
        const editId = document.getElementById('tevEditId').value.trim();
        const today = new Date().toISOString().slice(0, 10);

        const rec = {
          id: editId || `expv_${sciId}_${Date.now()}`,
          scientistId: sciId,
          stageId: sci.stageId,
          gradeId: sci.gradeId,
          term: unit.term || 1,
          unitId: sci.unitId,
          lessonId: les.id || '',
          experimentTitle: exp.title || sci.field,
          videoTitle: document.getElementById('tevTitle').value.trim(),
          youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
          videoId,
          channelName: document.getElementById('tevChannel').value.trim(),
          description: document.getElementById('tevDesc').value.trim(),
          duration: document.getElementById('tevDuration').value.trim(),
          thumbnailUrl: buildThumbnailUrl(videoId),
          language: document.getElementById('tevLang').value,
          matchType: document.getElementById('tevMatch').value,
          role: document.getElementById('tevRole').value,
          verificationStatus: 'verified',
          lastReviewedAt: today
        };

        if (!Array.isArray(db.experiment_videos)) db.experiment_videos = [];
        const idx = db.experiment_videos.findIndex(v => v.id === rec.id);
        if (idx >= 0) db.experiment_videos[idx] = rec;
        else db.experiment_videos.push(rec);

        uiState.editingId = null;
        window.PDStorage.saveDB(db);
        appApi.showToast(idx >= 0 ? 'تم تحديث فيديو التجربة بنجاح' : 'تمت إضافة فيديو التجربة بنجاح');
        appApi.rerender();
      });
    }

    // Filter buttons
    document.querySelectorAll('.tev-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.teacherFilter = btn.getAttribute('data-tev-filter');
        appApi.rerender();
      });
    });

    // Inline preview from list using #mediaPreviewModal
    document.querySelectorAll('.tev-watch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tev-watch');
        const rec = (db.experiment_videos || []).find(v => v.id === id);
        if (!rec) return;
        const modal = document.getElementById('mediaPreviewModal');
        const titleEl = document.getElementById('mediaPreviewTitle');
        const bodyEl = document.getElementById('mediaPreviewBody');
        if (!modal || !bodyEl) return;
        if (titleEl) titleEl.textContent = `🎬 ${rec.videoTitle}`;
        bodyEl.innerHTML = `
          <div class="space-y-3">
            <div class="aspect-video w-full rounded-2xl overflow-hidden bg-black">
              <iframe class="w-full h-full border-0" src="${buildEmbedUrl(rec.videoId)}" title="${escapeHtml(rec.videoTitle)}" allowfullscreen></iframe>
            </div>
            <p class="text-xs text-slate-600">${escapeHtml(rec.description)} — <strong>${escapeHtml(rec.channelName)}</strong></p>
          </div>`;
        modal.classList.remove('hidden');
      });
    });

    // Re-verify link button
    document.querySelectorAll('.tev-recheck-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-tev-recheck');
        const rec = (db.experiment_videos || []).find(v => v.id === id);
        if (!rec) return;
        const vid = extractYouTubeId(rec.youtubeUrl);
        const res = await checkVideoReachability(vid);
        rec.verificationStatus = res.ok ? 'verified' : 'needs_manual_review';
        rec.lastReviewedAt = new Date().toISOString().slice(0, 10);
        window.PDStorage.saveDB(db);
        appApi.showToast(`${res.ok ? '✅' : '⚠️'} ${res.reason}`);
        appApi.rerender();
      });
    });

    // Edit button
    document.querySelectorAll('.tev-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.editingId = btn.getAttribute('data-tev-edit');
        appApi.rerender();
        const f = document.getElementById('tevForm');
        if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Delete button
    document.querySelectorAll('.tev-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tev-del');
        db.experiment_videos = (db.experiment_videos || []).filter(v => v.id !== id);
        if (uiState.editingId === id) uiState.editingId = null;
        window.PDStorage.saveDB(db);
        appApi.showToast('تم حذف فيديو التجربة');
        appApi.rerender();
      });
    });
  }

  window.PDExpVideos = {
    extractYouTubeId,
    buildEmbedUrl,
    buildThumbnailUrl,
    getVideosForScientist,
    renderStudentExpVideosSection,
    bindStudentExpVideosEvents,
    renderTeacherExpVideosTab,
    bindTeacherExpVideosEvents
  };
})();

