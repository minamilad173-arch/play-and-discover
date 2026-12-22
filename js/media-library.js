// =========================================================
// MEDIA & FILES LIBRARY (VIDEOS, AUDIO, PDF, IMAGES, DOCS)
// Stored in db.media_assets + IndexedDB blobs (auto-included in ZIP backup)
// =========================================================
(function () {
  let activePreviewBlobUrl = null;

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function classifyFile(mime = '', fileName = '', url = '') {
    const m = (mime || '').toLowerCase();
    const n = (fileName || url || '').toLowerCase();
    if (url && /(youtube\.com|youtu\.be)/i.test(url)) return { kind: 'youtube', icon: '▶️', label: 'فيديو يوتيوب', badge: 'bg-rose-100 text-rose-800 border-rose-200' };
    if (url && /tiktok\.com/i.test(url)) return { kind: 'tiktok', icon: '🎵', label: 'فيديو تيك توك', badge: 'bg-slate-900 text-white border-slate-700' };
    if (m.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/.test(n)) return { kind: 'video', icon: '🎬', label: 'فيديو', badge: 'bg-purple-100 text-purple-800 border-purple-200' };
    if (m.startsWith('audio/') || /\.(mp3|wav|m4a|aac|oga)$/.test(n)) return { kind: 'audio', icon: '🔊', label: 'ملف صوتي', badge: 'bg-sky-100 text-sky-800 border-sky-200' };
    if (m === 'application/pdf' || /\.pdf$/.test(n)) return { kind: 'pdf', icon: '📄', label: 'ملف PDF', badge: 'bg-red-100 text-red-800 border-red-200' };
    if (m.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(n)) return { kind: 'image', icon: '🖼️', label: 'صورة', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    if (/\.(pptx?|odp)$/.test(n) || m.includes('presentation')) return { kind: 'ppt', icon: '📊', label: 'عرض تقديمي', badge: 'bg-amber-100 text-amber-800 border-amber-200' };
    if (/\.(docx?|odt|rtf)$/.test(n) || m.includes('word')) return { kind: 'doc', icon: '📝', label: 'مستند Word', badge: 'bg-blue-100 text-blue-800 border-blue-200' };
    if (/\.(xlsx?|csv|ods)$/.test(n) || m.includes('sheet') || m.includes('excel')) return { kind: 'sheet', icon: '📗', label: 'جدول بيانات', badge: 'bg-teal-100 text-teal-800 border-teal-200' };
    if (url) return { kind: 'link', icon: '🔗', label: 'رابط خارجي', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
    return { kind: 'file', icon: '📎', label: 'ملف تعليمي', badge: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

  function toYouTubeEmbed(url) {
    if (!url) return null;
    const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1` : null;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getAssetsFor(db, targetType, targetId = '') {
    const all = Array.isArray(db.media_assets) ? db.media_assets : [];
    return all.filter(a => a && a.targetType === targetType && (targetType === 'general' || a.targetId === targetId));
  }

  function renderAttachmentCards(items, heading = '🎬 فيديوهات وملفات تعليمية إضافية') {
    if (!items || !items.length) return '';
    return `
      <div class="bg-white rounded-2xl border border-emerald-200/80 p-4 sm:p-5 space-y-3 shadow-sm">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h3 class="text-sm sm:text-base font-black text-navy-800">${heading}</h3>
          <span class="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">${items.length} ملف / فيديو</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${items.map(att => {
            const meta = classifyFile(att.mimeType, att.fileName, att.url);
            const sizeTxt = att.size ? ` • ${formatBytes(att.size)}` : '';
            const isLocal = att.sourceType === 'local';
            return `
              <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-3 hover:border-emerald-300 transition">
                <div class="flex items-start gap-3">
                  <div class="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0 shadow-xs">${meta.icon}</div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[10px] font-black px-2 py-0.5 rounded-full border ${meta.badge}">${meta.label}</span>
                      <span class="text-[10px] font-bold text-slate-400">${isLocal ? 'محفوظ محلياً' : 'رابط خارجي'}${sizeTxt}</span>
                    </div>
                    <h4 class="font-black text-sm text-navy-800 mt-1 break-words">${escapeHtml(att.title)}</h4>
                    ${att.desc ? `<p class="text-xs text-slate-600 mt-0.5 leading-relaxed">${escapeHtml(att.desc)}</p>` : ''}
                    ${att.fileName ? `<p class="text-[11px] text-slate-400 font-latin truncate mt-0.5" dir="ltr">${escapeHtml(att.fileName)}</p>` : ''}
                  </div>
                </div>
                <div class="flex items-center gap-2 flex-wrap pt-1 border-t border-slate-200/70">
                  <button type="button" data-att-open="${att.id}" class="pd-open-att-btn px-3.5 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-extrabold transition">
                    ${(meta.kind === 'video' || meta.kind === 'youtube' || meta.kind === 'tiktok' || meta.kind === 'audio') ? '▶ تشغيل' : '👁️ عرض / فتح'}
                  </button>
                  ${isLocal ? `
                    <button type="button" data-att-dl="${att.id}" class="pd-dl-att-btn px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition">
                      ⬇️ تحميل
                    </button>` : `
                    <a href="${escapeHtml(att.url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-navy-800 text-xs font-extrabold transition">
                      فتح في تبويب جديد ↗
                    </a>`}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function closePreviewModal() {
    const modal = document.getElementById('mediaPreviewModal');
    const body = document.getElementById('mediaPreviewBody');
    if (body) body.innerHTML = '';
    if (modal) modal.classList.add('hidden');
    if (activePreviewBlobUrl) {
      URL.revokeObjectURL(activePreviewBlobUrl);
      activePreviewBlobUrl = null;
    }
  }

  async function openAttachmentPreview(attId, db, showToast) {
    const att = (db.media_assets || []).find(a => a.id === attId);
    if (!att) return;
    const modal = document.getElementById('mediaPreviewModal');
    const titleEl = document.getElementById('mediaPreviewTitle');
    const bodyEl = document.getElementById('mediaPreviewBody');
    if (!modal || !bodyEl) return;

    closePreviewModal();
    const meta = classifyFile(att.mimeType, att.fileName, att.url);
    if (titleEl) titleEl.textContent = `${meta.icon} ${att.title}`;

    if (att.sourceType === 'local') {
      const blob = await window.PDStorage.getMediaBlob(att.blobKey);
      if (!blob) {
        if (showToast) showToast('لم يتم العثور على الملف في التخزين المحلي');
        return;
      }
      activePreviewBlobUrl = URL.createObjectURL(blob);
      if (meta.kind === 'video') {
        bodyEl.innerHTML = `<video controls autoplay class="w-full max-h-[70vh] rounded-2xl bg-black" src="${activePreviewBlobUrl}"></video>`;
      } else if (meta.kind === 'audio') {
        bodyEl.innerHTML = `
          <div class="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-4">
            <div class="text-4xl">🔊</div>
            <p class="font-bold text-navy-800">${escapeHtml(att.fileName || att.title)}</p>
            <audio controls autoplay class="w-full" src="${activePreviewBlobUrl}"></audio>
          </div>`;
      } else if (meta.kind === 'image') {
        bodyEl.innerHTML = `<img src="${activePreviewBlobUrl}" alt="${escapeHtml(att.title)}" class="max-w-full max-h-[72vh] mx-auto rounded-2xl shadow" />`;
      } else if (meta.kind === 'pdf') {
        bodyEl.innerHTML = `
          <div class="space-y-3">
            <iframe src="${activePreviewBlobUrl}" class="w-full h-[68vh] rounded-2xl border border-slate-200 bg-white" title="${escapeHtml(att.title)}"></iframe>
            <div class="flex justify-end gap-2">
              <a href="${activePreviewBlobUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-800 text-xs font-extrabold">فتح بملء الشاشة ↗</a>
              <a href="${activePreviewBlobUrl}" download="${escapeHtml(att.fileName || 'file.pdf')}" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">⬇️ تحميل PDF</a>
            </div>
          </div>`;
      } else {
        bodyEl.innerHTML = `
          <div class="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
            <div class="text-5xl">${meta.icon}</div>
            <p class="font-black text-navy-800">${escapeHtml(att.fileName || att.title)}</p>
            <p class="text-xs text-slate-500">هذا النوع من الملفات (${meta.label}) يُفتح على جهازك بعد التحميل.</p>
            <a href="${activePreviewBlobUrl}" download="${escapeHtml(att.fileName || 'attachment')}" class="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm">⬇️ تحميل الملف الآن</a>
          </div>`;
      }
    } else {
      const yt = toYouTubeEmbed(att.url);
      if (yt) {
        bodyEl.innerHTML = `<iframe src="${yt}" class="w-full aspect-video rounded-2xl bg-black" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      } else if (meta.kind === 'tiktok') {
        bodyEl.innerHTML = `<div class="w-full aspect-video rounded-2xl overflow-hidden bg-black">${window.PDAudioVideo ? window.PDAudioVideo.getEmbedVideoHtml(att.url) : ''}</div>`;
      } else if (meta.kind === 'video') {
        bodyEl.innerHTML = `<video controls autoplay class="w-full max-h-[70vh] rounded-2xl bg-black" src="${escapeHtml(att.url)}"></video>`;
      } else if (meta.kind === 'image') {
        bodyEl.innerHTML = `<img src="${escapeHtml(att.url)}" alt="${escapeHtml(att.title)}" class="max-w-full max-h-[72vh] mx-auto rounded-2xl shadow" />`;
      } else {
        bodyEl.innerHTML = `
          <div class="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
            <div class="text-4xl">🔗</div>
            <p class="font-black text-navy-800">${escapeHtml(att.title)}</p>
            <p class="text-xs text-slate-500 font-latin break-all" dir="ltr">${escapeHtml(att.url)}</p>
            <a href="${escapeHtml(att.url)}" target="_blank" rel="noopener noreferrer" class="inline-block px-5 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-sm font-extrabold">فتح الرابط الخارجي ↗</a>
          </div>`;
      }
    }
    modal.classList.remove('hidden');
  }

  async function downloadAttachment(attId, db, showToast) {
    const att = (db.media_assets || []).find(a => a.id === attId);
    if (!att || att.sourceType !== 'local') return;
    const blob = await window.PDStorage.getMediaBlob(att.blobKey);
    if (!blob) {
      if (showToast) showToast('تعذّر العثور على الملف المحلي');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.fileName || `${att.title}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function bindAttachmentButtons(db, showToast) {
    document.querySelectorAll('.pd-open-att-btn').forEach(btn => {
      btn.addEventListener('click', () => openAttachmentPreview(btn.getAttribute('data-att-open'), db, showToast));
    });
    document.querySelectorAll('.pd-dl-att-btn').forEach(btn => {
      btn.addEventListener('click', () => downloadAttachment(btn.getAttribute('data-att-dl'), db, showToast));
    });
    const closeBtn = document.getElementById('closeMediaPreviewBtn');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', closePreviewModal);
    }
    const modal = document.getElementById('mediaPreviewModal');
    if (modal && !modal.dataset.bound) {
      modal.dataset.bound = '1';
      modal.addEventListener('click', (e) => { if (e.target === modal) closePreviewModal(); });
    }
  }

  // =========================================================
  // TEACHER PANEL TAB: 🎬 الفيديوهات والملفات
  // =========================================================
  function renderTeacherMediaTab(db) {
    const assets = Array.isArray(db.media_assets) ? db.media_assets : [];
    const scientists = db.scientists || [];
    const lessons = db.lessons || [];

    const targetLabel = (att) => {
      if (att.targetType === 'general') return '🏠 المكتبة العامة (الصفحة الرئيسية)';
      if (att.targetType === 'scientist') {
        const s = scientists.find(x => x.id === att.targetId);
        return `👨‍🔬 عالم: ${s ? s.nameAr : att.targetId}`;
      }
      const l = lessons.find(x => x.id === att.targetId);
      return `📖 درس: ${l ? l.title : att.targetId}`;
    };

    return `
      <div class="space-y-5">
        <!-- Quick Upload for Scientist Story / Experiment Video & Audio -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div>
            <h3 class="text-base font-black text-navy-800">🎬 1) رفع سريع لفيديو أو صوت لأي عالم</h3>
            <p class="text-xs text-slate-500 mt-0.5">اختر العالم ثم ارفع فيديو القصة أو فيديو التجربة أو التسجيل الصوتي العربي مباشرةً (يُحفظ في IndexedDB ويعمل دون إنترنت ويدخل تلقائياً في النسخة الاحتياطية ZIP).</p>
          </div>

          <form id="tmQuickSciMediaForm" class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div class="md:col-span-2">
              <label for="tmSciSelect" class="block font-bold text-slate-700 mb-1">اختر العالم</label>
              <select id="tmSciSelect" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-bold text-sm">
                ${scientists.map(s => `<option value="${s.id}">${s.nameAr} (${s.field})</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="tmSciSlot" class="block font-bold text-slate-700 mb-1">نوع الوسيط</label>
              <select id="tmSciSlot" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold">
                <option value="audio">🎙️ تسجيل صوتي عربي (MP3/M4A — أولوية أولى في لقاء العالم)</option>
                <option value="intro_video">🎬 فيديو قصة العالم (المشهد 3: لقاء العالم)</option>
                <option value="exp_video">🧪 فيديو التجربة العلمية (المشهد 5: المختبر الذكي)</option>
              </select>
            </div>
            <div>
              <label for="tmSciUrl" class="block font-bold text-slate-700 mb-1">رابط خارجي (YouTube أو MP4 — اختياري)</label>
              <input id="tmSciUrl" type="url" dir="ltr" placeholder="https://youtube.com/... أو https://.../video.mp4" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-left font-semibold" />
            </div>
            <div class="md:col-span-2">
              <label for="tmSciFile" class="block font-bold text-slate-700 mb-1">أو اختر ملف فيديو / صوت (MP3 / M4A / MP4) من جهازك مباشرةً</label>
              <input id="tmSciFile" type="file" accept="video/*,audio/*,.mp3,.m4a,.mp4,.wav" class="w-full text-xs file:ml-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-navy-800 file:text-white file:font-bold" />
            </div>
            <div class="md:col-span-2 flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition">💾 حفظ وربط بالعالم فوراً</button>
            </div>
          </form>
        </div>

        <!-- Universal File & Video Attachment Uploader -->
        <div class="bg-white rounded-2xl border border-emerald-200 p-5 space-y-4 shadow-sm">
          <div>
            <h3 class="text-base font-black text-navy-800">📎 2) إضافة ملفات وفيديوهات تعليمية (PDF، عروض تقديمية، صور، أوراق عمل، فيديوهات إضافية)</h3>
            <p class="text-xs text-slate-500 mt-0.5">ارفع أي ملف من جهازك أو أضف رابطاً خارجياً واربطه بعالم محدد أو درس محدد أو بالمكتبة العامة للطلاب.</p>
          </div>

          <form id="tmAddAssetForm" class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label for="tmAssetTitle" class="block font-bold text-slate-700 mb-1">عنوان الملف أو الفيديو *</label>
              <input id="tmAssetTitle" type="text" required placeholder="مثال: ملخص الوحدة PDF أو فيديو شرح إضافي" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold" />
            </div>
            <div>
              <label for="tmAssetTargetType" class="block font-bold text-slate-700 mb-1">أين يظهر للطلاب؟</label>
              <select id="tmAssetTargetType" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold">
                <option value="general">🏠 المكتبة العامة (في الصفحة الرئيسية)</option>
                <option value="scientist">👨‍🔬 داخل صفحة عالم محدد</option>
                <option value="lesson">📖 داخل صفحة درس محدد</option>
              </select>
            </div>
            <div id="tmTargetSciWrap" class="hidden md:col-span-2">
              <label for="tmTargetSciId" class="block font-bold text-slate-700 mb-1">اختر العالم</label>
              <select id="tmTargetSciId" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-bold">
                ${scientists.map(s => `<option value="${s.id}">${s.nameAr}</option>`).join('')}
              </select>
            </div>
            <div id="tmTargetLessonWrap" class="hidden md:col-span-2">
              <label for="tmTargetLessonId" class="block font-bold text-slate-700 mb-1">اختر الدرس</label>
              <select id="tmTargetLessonId" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-bold">
                ${lessons.map(l => `<option value="${l.id}">${l.title}</option>`).join('')}
              </select>
            </div>
            <div class="md:col-span-2">
              <label for="tmAssetDesc" class="block font-bold text-slate-700 mb-1">وصف مختصر (اختياري)</label>
              <input id="tmAssetDesc" type="text" placeholder="مثال: ورقة عمل للمراجعة قبل اختبار الوحدة" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold" />
            </div>
            <div>
              <label for="tmAssetFile" class="block font-bold text-slate-700 mb-1">رفع ملف من جهازك (فيديو، PDF، صورة، Word، PowerPoint، صوت...)</label>
              <input id="tmAssetFile" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.mp3,.wav,.m4a,.txt,.zip,video/*,audio/*,image/*,application/pdf" class="w-full text-xs file:ml-2 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-emerald-600 file:text-white file:font-bold" />
            </div>
            <div>
              <label for="tmAssetUrl" class="block font-bold text-slate-700 mb-1">أو لصق رابط خارجي (YouTube / Google Drive / موقع)</label>
              <input id="tmAssetUrl" type="url" dir="ltr" placeholder="https://..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-left font-semibold" />
            </div>
            <div class="md:col-span-2 flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white font-black text-xs shadow-sm transition">+ إضافة الملف / الفيديو إلى المنصة</button>
            </div>
          </form>
        </div>

        <!-- Existing Added Files & Videos List -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-black text-navy-800">📂 الملفات والفيديوهات المضافة (${assets.length})</h3>
          </div>
          ${assets.length === 0 ? `
            <p class="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
              لم تضف أي ملفات أو فيديوهات إضافية بعد. استخدم النموذج أعلاه لإضافة ملفاتك وستظهر فورًا للطلاب.
            </p>` : `
            <div class="space-y-2.5">
              ${assets.map(att => {
                const meta = classifyFile(att.mimeType, att.fileName, att.url);
                return `
                  <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="text-2xl">${meta.icon}</span>
                      <div class="min-w-0">
                        <div class="font-black text-sm text-navy-800 truncate">${escapeHtml(att.title)}</div>
                        <div class="text-[11px] text-slate-500 flex flex-wrap gap-2 mt-0.5">
                          <span>${targetLabel(att)}</span>
                          <span>• ${meta.label}</span>
                          ${att.size ? `<span>• ${formatBytes(att.size)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <button type="button" data-att-open="${att.id}" class="pd-open-att-btn px-3 py-1.5 rounded-lg bg-navy-800 text-white text-xs font-bold">معاينة</button>
                      ${att.sourceType === 'local' ? `<button type="button" data-att-dl="${att.id}" class="pd-dl-att-btn px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">تحميل</button>` : ''}
                      <button type="button" data-att-del="${att.id}" class="tm-del-att-btn px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold">حذف</button>
                    </div>
                  </div>`;
              }).join('')}
            </div>`}
        </div>
      </div>`;
  }

  function bindTeacherMediaEvents(db, appApi) {
    bindAttachmentButtons(db, appApi.showToast);

    // Quick scientist video/audio form
    const qForm = document.getElementById('tmQuickSciMediaForm');
    if (qForm) {
      qForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const sciId = document.getElementById('tmSciSelect').value;
        const slot = document.getElementById('tmSciSlot').value;
        const url = document.getElementById('tmSciUrl').value.trim();
        const file = document.getElementById('tmSciFile').files[0];
        const sci = db.scientists.find(s => s.id === sciId);
        if (!sci) return;
        if (!file && !url) {
          appApi.showToast('يرجى اختيار ملف من جهازك أو إدخال رابط فيديو أولاً');
          return;
        }
        if (slot === 'intro_video') {
          if (file) {
            await window.PDStorage.saveMediaBlob(`intro_vid_${sciId}`, file);
            sci.hasLocalIntroVideo = true;
          }
          if (url) sci.videoUrl = url;
        } else if (slot === 'exp_video') {
          if (file) {
            await window.PDStorage.saveMediaBlob(`exp_vid_${sciId}`, file);
            sci.hasLocalExpVideo = true;
          }
          if (url) sci.expVideoUrl = url;
        } else if (slot === 'audio') {
          if (!file) {
            appApi.showToast('يرجى اختيار ملف صوتي (MP3/WAV/M4A) من جهازك');
            return;
          }
          await window.PDStorage.saveMediaBlob(`audio_${sciId}`, file);
          sci.hasLocalAudio = true;
        }
        window.PDStorage.saveDB(db);
        appApi.showToast(`تم ربط الوسيط بنجاح بالعالم "${sci.nameAr}"`);
        appApi.rerender();
      });
    }

    // Target switcher for universal file form
    const targetSel = document.getElementById('tmAssetTargetType');
    const sciWrap = document.getElementById('tmTargetSciWrap');
    const lesWrap = document.getElementById('tmTargetLessonWrap');
    if (targetSel) {
      const syncTarget = () => {
        if (sciWrap) sciWrap.classList.toggle('hidden', targetSel.value !== 'scientist');
        if (lesWrap) lesWrap.classList.toggle('hidden', targetSel.value !== 'lesson');
      };
      targetSel.addEventListener('change', syncTarget);
      syncTarget();
    }

    // Universal attachment add form
    const aForm = document.getElementById('tmAddAssetForm');
    if (aForm) {
      aForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('tmAssetTitle').value.trim();
        const targetType = document.getElementById('tmAssetTargetType').value;
        const targetId = targetType === 'scientist'
          ? document.getElementById('tmTargetSciId').value
          : targetType === 'lesson'
            ? document.getElementById('tmTargetLessonId').value
            : '';
        const desc = document.getElementById('tmAssetDesc').value.trim();
        const file = document.getElementById('tmAssetFile').files[0];
        const url = document.getElementById('tmAssetUrl').value.trim();

        if (!title) return;
        if (!file && !url) {
          appApi.showToast('اختر ملفاً من جهازك أو الصق رابطاً خارجياً');
          return;
        }

        const id = 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const rec = {
          id,
          title,
          desc,
          targetType,
          targetId,
          sourceType: file ? 'local' : 'link',
          blobKey: file ? `asset_${id}` : '',
          url: file ? '' : url,
          fileName: file ? file.name : '',
          mimeType: file ? (file.type || 'application/octet-stream') : '',
          size: file ? file.size : 0,
          createdAt: new Date().toISOString()
        };

        if (file) {
          await window.PDStorage.saveMediaBlob(rec.blobKey, file);
        }
        if (!Array.isArray(db.media_assets)) db.media_assets = [];
        db.media_assets.unshift(rec);
        window.PDStorage.saveDB(db);
        appApi.showToast(`تمت إضافة "${title}" بنجاح`);
        appApi.rerender();
      });
    }

    // Delete attachment
    document.querySelectorAll('.tm-del-att-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-att-del');
        const att = (db.media_assets || []).find(a => a.id === id);
        if (!att) return;
        if (att.sourceType === 'local' && att.blobKey) {
          await window.PDStorage.deleteMediaBlob(att.blobKey).catch(() => {});
        }
        db.media_assets = (db.media_assets || []).filter(a => a.id !== id);
        window.PDStorage.saveDB(db);
        appApi.showToast('تم حذف الملف بنجاح');
        appApi.rerender();
      });
    });
  }

  window.PDMediaLib = {
    getAssetsFor,
    renderAttachmentCards,
    bindAttachmentButtons,
    renderTeacherMediaTab,
    bindTeacherMediaEvents,
    openAttachmentPreview,
    closePreviewModal
  };
})();

