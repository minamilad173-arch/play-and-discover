// =========================================================
// DEDICATED TEACHER & ADMIN CONTROL PANEL
// Role-based local PIN access (Teacher: 2026 | Admin: 2027)
// Full CRUD: Scientists, Units, Lessons, Media, Labs, Quizzes, ZIP Backup
// =========================================================
(function () {
  const teacherState = {
    role: null, // null | 'teacher' | 'admin'
    activeTab: 'scientists', // 'scientists' | 'curriculum' | 'quizzes' | 'backup'
    editingSciId: null,
    editingLessonId: null,
    selectedQuizSciId: '',
    pendingBackupInspected: null
  };

  function isAuthenticated() {
    return teacherState.role === 'teacher' || teacherState.role === 'admin';
  }

  function logout() {
    teacherState.role = null;
  }

  function renderLoginView() {
    return `
      <section class="fade-in max-w-md mx-auto py-6 space-y-5">
        <button id="backBtn" type="button" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-800">→ العودة لواجهة الطالب</button>
        <div class="bg-white rounded-3xl border-2 border-slate-200 shadow-2xl overflow-hidden pop-in">
          <div class="hero-arena text-white p-6 text-center space-y-2.5">
            <div class="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] border-2 border-[#F59E0B] flex items-center justify-center text-3xl shadow-lg">🛡️</div>
            <h2 class="text-xl sm:text-2xl font-black">لوحة تحكم المعلم والمدير</h2>
            <p class="text-xs sm:text-sm text-emerald-100/90 font-semibold">منطقة إدارة متكاملة للتحكم في العلماء والمنهج والصوتيات والفيديوهات والنسخ الاحتياطي ZIP.</p>
          </div>
          <form id="teacherLoginForm" class="p-6 space-y-4">
            <div>
              <label for="tLoginRole" class="block text-xs font-black text-navy-800 mb-1.5">اختر الصلاحية</label>
              <select id="tLoginRole" class="w-full rounded-2xl border-2 border-slate-200 focus:border-[#0D9488] px-3.5 py-2.5 text-sm font-bold bg-[#F6FAFD] text-navy-800">
                <option value="teacher">معلم (إدارة الدروس والعلماء والوسائط والاختبارات)</option>
                <option value="admin">مدير النظام (صلاحيات كاملة + الحذف + تغيير الرموز)</option>
              </select>
            </div>
            <div>
              <label for="tLoginPin" class="block text-xs font-black text-navy-800 mb-1.5">رمز الدخول السري (PIN)</label>
              <input id="tLoginPin" type="password" inputmode="numeric" required placeholder="أدخل رمز الدخول..."
                class="w-full rounded-2xl border-2 border-slate-200 focus:border-[#0D9488] px-4 py-3 text-base font-black tracking-widest bg-white" />
              <p class="text-[11px] text-slate-500 font-semibold mt-1.5">الرمز الافتراضي المحلي: المعلم <span class="font-latin font-black text-navy-800 bg-slate-100 px-1.5 py-0.5 rounded">2026</span> • المدير <span class="font-latin font-black text-navy-800 bg-slate-100 px-1.5 py-0.5 rounded">2027</span></p>
            </div>
            <div id="tLoginErr" class="hidden text-xs font-bold text-rose-700 bg-rose-50 border-2 border-rose-200 rounded-2xl p-3"></div>
            <button type="submit" class="btn-3d btn-3d-emerald w-full py-3.5 rounded-2xl text-sm font-black">🔓 دخول إلى لوحة التحكم</button>
          </form>
        </div>
      </section>`;
  }

  function renderDashboardView(db, progress, appApi) {
    if (!isAuthenticated()) return renderLoginView();
    const isAdmin = teacherState.role === 'admin';
    const tabs = [
      { id: 'scientists', label: '👨‍🔬 العلماء والوسائط' },
      { id: 'exp_videos', label: '🧪 فيديوهات التجارب (45)' },
      { id: 'media', label: '🎬 الصوت والفيديو والملفات' },
      { id: 'curriculum', label: '📚 المنهج والدروس' },
      { id: 'quizzes', label: '📝 الأسئلة والاختبارات' },
      { id: 'backup', label: '💾 التقدم والنسخ الاحتياطي ZIP' }
    ];

    return `
      <section class="fade-in space-y-5">
        <div class="hero-arena text-white rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl border-2 border-[#10B981]/35">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] border-2 border-[#F59E0B] flex items-center justify-center text-2xl shadow-md shrink-0">🛡️</div>
            <div>
              <span class="inline-block text-[10px] font-black bg-[#F59E0B] text-navy-900 px-2.5 py-0.5 rounded-full mb-1">${isAdmin ? 'صلاحيات مدير النظام' : 'صلاحيات المعلم'}</span>
              <h2 class="text-lg sm:text-xl font-black">لوحة إدارة «العب واكتشف»</h2>
              <p class="text-xs text-emerald-100/90 font-semibold">${db.scientists.length} عالمًا • ${(db.units || []).length} وحدة • ${(db.lessons || []).length} درسًا • تخزين محلي آمن (IndexedDB)</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">
              <input id="tBypassChk" type="checkbox" ${appApi.getTeacherBypass() ? 'checked' : ''} class="accent-emerald-400" />
              <span>معاينة العلماء بدون قفل</span>
            </label>
            <button id="backBtn" type="button" class="btn-3d btn-3d-white px-3.5 py-2 rounded-xl text-xs font-black">واجهة الطالب</button>
            <button id="tLogoutBtn" type="button" class="px-3.5 py-2 rounded-xl bg-rose-500/85 hover:bg-rose-600 text-white text-xs font-black transition">تسجيل الخروج</button>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border-2 border-slate-200 shadow-sm">
          ${tabs.map(t => `
            <button type="button" data-ttab="${t.id}" class="ttab-btn px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition ${
              teacherState.activeTab === t.id ? 'btn-3d btn-3d-navy' : 'text-slate-600 hover:bg-slate-100'
            }">${t.label}</button>
          `).join('')}
        </div>

        <div id="teacherTabContent" class="space-y-4">
          ${teacherState.activeTab === 'scientists' ? renderScientistsTab(db, isAdmin)
            : teacherState.activeTab === 'exp_videos' ? (window.PDExpVideos ? window.PDExpVideos.renderTeacherExpVideosTab(db) : '')
            : teacherState.activeTab === 'media' ? (window.PDMediaLib ? window.PDMediaLib.renderTeacherMediaTab(db) : '')
            : teacherState.activeTab === 'curriculum' ? renderCurriculumTab(db, isAdmin)
            : teacherState.activeTab === 'quizzes' ? renderQuizzesTab(db, isAdmin)
            : renderBackupAndProgressTab(db, progress, isAdmin)}
        </div>
      </section>`;
  }

  function renderScientistsTab(db, isAdmin) {
    return `
      <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base sm:text-lg font-black text-navy-800">إدارة العلماء والمعامل والتسجيلات الصوتية (${db.scientists.length})</h3>
            <p class="text-xs text-slate-500 font-semibold">أضف أو عدّل أي عالم، وارفع له ملف صوتي مسجل (MP3/M4A) ليعمل بأولوية أولى في «العالم يتحدث».</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input id="tSciSearchInput" type="search" placeholder="🔍 ابحث باسم العالم أو التخصص..."
              class="flex-1 sm:w-56 rounded-xl border-2 border-slate-200 focus:border-[#0D9488] px-3 py-2 text-xs font-bold bg-[#F6FAFD] outline-none" />
            <button id="tAddSciBtn" type="button" class="btn-3d btn-3d-emerald px-4 py-2 rounded-xl text-xs sm:text-sm font-black shrink-0">+ إضافة عالم جديد</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead>
              <tr class="border-b-2 border-slate-200 text-slate-500">
                <th class="py-2.5 px-2">العالم</th>
                <th class="py-2.5 px-2">التخصص</th>
                <th class="py-2.5 px-2">الصف / الوحدة</th>
                <th class="py-2.5 px-2">المعمل</th>
                <th class="py-2.5 px-2">الوسائط (IndexedDB)</th>
                <th class="py-2.5 px-2">إجراءات</th>
              </tr>
            </thead>
            <tbody id="tSciTableBody">
              ${db.scientists.map(s => {
                const gr = (db.grades || []).find(g => g.id === s.gradeId);
                const exp = (db.experiments || {})[s.labId || s.id];
                const hasIntro = Boolean((s.videoUrl && s.videoUrl.trim()) || s.hasLocalIntroVideo);
                const hasExp = Boolean((s.expVideoUrl && s.expVideoUrl.trim()) || s.hasLocalExpVideo);
                const hasAud = Boolean(s.hasLocalAudio || s.audioData);
                const searchKey = `${s.nameAr} ${s.nameEn || ''} ${s.field} ${gr ? gr.short : ''}`.toLowerCase();
                return `
                  <tr data-tsci-search="${searchKey.replace(/"/g, '&quot;')}" class="tsci-row border-b border-slate-100 hover:bg-[#F6FAFD]">
                    <td class="py-2.5 px-2 font-extrabold text-navy-800">${s.nameAr}<div class="text-[10px] text-slate-400 font-latin">${s.nameEn || ''}</div></td>
                    <td class="py-2.5 px-2 font-semibold">${s.field}</td>
                    <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded-lg bg-[#F6FAFD] border border-slate-200 font-bold text-navy-800">${gr ? gr.short : s.gradeId}</span></td>
                    <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded-lg bg-slate-100 text-[11px] font-bold">${exp ? exp.title.slice(0, 26) : 'غير محدد'}</span></td>
                    <td class="py-2.5 px-2 space-x-1 space-x-reverse whitespace-nowrap">
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${hasIntro ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}">🎬 تعريف</span>
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${hasExp ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-400'}">🧪 تجربة</span>
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${hasAud ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-400'}">🎙️ صوت</span>
                    </td>
                    <td class="py-2.5 px-2 whitespace-nowrap">
                      <button type="button" data-tedit-sci="${s.id}" class="tedit-sci-btn px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold ml-1">تعديل</button>
                      ${isAdmin ? `<button type="button" data-tdel-sci="${s.id}" class="tdel-sci-btn px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">حذف</button>` : ''}
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderCurriculumTab(db, isAdmin) {
    const unitOptions = (db.units || []).map(u => {
      const gr = (db.grades || []).find(g => g.id === u.gradeId);
      return `<option value="${u.id}">${gr ? gr.short : ''} (ت${u.term}) — ${u.title}</option>`;
    }).join('');

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <!-- Add Unit Form -->
        <div class="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-black text-navy-800">➕ إضافة وحدة دراسية جديدة</h3>
          <form id="tAddUnitForm" class="space-y-3 text-xs">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-bold text-slate-600 mb-1">الصف الدراسي</label>
                <select id="tuGrade" class="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white font-bold">
                  ${(db.grades || []).map(g => `<option value="${g.id}" data-stage="${g.stageId}">${g.name}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-1">الفصل الدراسي</label>
                <select id="tuTerm" class="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white font-bold">
                  <option value="1">الترم الأول</option>
                  <option value="2">الترم الثاني</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">عنوان الوحدة *</label>
              <input id="tuTitle" type="text" required placeholder="مثال: الوحدة الخامسة: الطاقة المتجددة" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">وصف مختصر</label>
              <input id="tuDesc" type="text" placeholder="أهم مفاهيم الوحدة..." class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white font-black">حفظ الوحدة الجديدة</button>
          </form>

          <div class="pt-4 border-t border-slate-200">
            <h3 class="text-base font-black text-navy-800 mb-2">📖 إضافة درس مستقل داخل وحدة</h3>
            <form id="tAddLessonForm" class="space-y-2.5 text-xs">
              <div>
                <label class="block font-bold text-slate-600 mb-1">الوحدة الدراسية</label>
                <select id="tlUnit" class="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white font-bold">${unitOptions}</select>
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-1">اسم الدرس *</label>
                <input id="tlTitle" type="text" required placeholder="مثال: انعكاس الضوء وتكوين الصور" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-1">الأهداف التعليمية (هدف في كل سطر)</label>
                <textarea id="tlObjectives" rows="2" placeholder="أن يفسّر الطالب..." class="w-full rounded-xl border border-slate-300 px-3 py-2"></textarea>
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-1">المفاهيم الأساسية (مفصولة بفاصلة)</label>
                <input id="tlConcepts" type="text" placeholder="الانعكاس، الضوء، المرآة" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-1">الأنشطة والتجارب (نشاط في كل سطر)</label>
                <textarea id="tlActivities" rows="2" placeholder="نشاط عملي بالمرآة..." class="w-full rounded-xl border border-slate-300 px-3 py-2"></textarea>
              </div>
              <button type="submit" class="w-full py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white font-black">حفظ الدرس</button>
            </form>
          </div>
        </div>

        <!-- Lessons List -->
        <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-black text-navy-800">الدروس المسجّلة في المنهج (${(db.lessons || []).length})</h3>
          <div class="space-y-2.5 max-h-[540px] overflow-y-auto pl-1">
            ${(db.lessons || []).map(l => {
              const gr = (db.grades || []).find(g => g.id === l.gradeId);
              return `
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                  <div class="space-y-1">
                    <div class="text-xs font-black text-navy-800">${l.title}</div>
                    <div class="text-[11px] text-slate-500 font-bold">${gr ? gr.name : ''} • الترم ${l.term || 1} • العلماء المرتبطون: ${(l.scientistIds || []).length}</div>
                    <div class="flex flex-wrap gap-1 pt-1">
                      ${(l.concepts || []).slice(0, 4).map(c => `<span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">${c}</span>`).join('')}
                    </div>
                  </div>
                  ${isAdmin ? `<button type="button" data-tdel-lesson="${l.id}" class="tdel-lesson-btn px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold shrink-0">حذف</button>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderQuizzesTab(db, isAdmin) {
    const selSciId = teacherState.selectedQuizSciId || (db.scientists[0] ? db.scientists[0].id : '');
    const qs = (db.quizzes && db.quizzes.byScientist && db.quizzes.byScientist[selSciId]) || [];

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-black text-navy-800">➕ إضافة سؤال تقييم جديد</h3>
          <form id="tAddQuestionForm" class="space-y-3 text-xs">
            <div>
              <label class="block font-bold text-slate-600 mb-1">العالم المرتبط بالسؤال</label>
              <select id="tqSciSelect" class="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold">
                ${db.scientists.map(s => `<option value="${s.id}" ${s.id === selSciId ? 'selected' : ''}>${s.nameAr}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">نوع السؤال</label>
              <select id="tqType" class="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold">
                <option value="mcq">اختيار من متعدد</option>
                <option value="app">سؤال تطبيقي على الحياة اليومية</option>
                <option value="tf">صح أو خطأ</option>
                <option value="fill">أكمل الفراغ</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">نص السؤال *</label>
              <textarea id="tqText" rows="2" required placeholder="اكتب سؤالاً يقيس الفهم وليس الحفظ فقط..." class="w-full rounded-xl border border-slate-300 px-3 py-2"></textarea>
            </div>
            <div id="tqOptionsWrap">
              <label class="block font-bold text-slate-600 mb-1">الاختيارات (اختيار في كل سطر — الأول هو الصحيح)</label>
              <textarea id="tqOptions" rows="3" placeholder="الإجابة الصحيحة&#10;اختيار 2&#10;اختيار 3" class="w-full rounded-xl border border-slate-300 px-3 py-2"></textarea>
            </div>
            <div id="tqTfWrap" class="hidden">
              <label class="block font-bold text-slate-600 mb-1">الإجابة الصحيحة</label>
              <select id="tqTfAns" class="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold">
                <option value="true">صح</option>
                <option value="false">خطأ</option>
              </select>
            </div>
            <div id="tqFillWrap" class="hidden">
              <label class="block font-bold text-slate-600 mb-1">الكلمة الصحيحة للفراغ</label>
              <input id="tqFillAns" type="text" placeholder="مثال: الضوء" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">التفسير العلمي للإجابة *</label>
              <textarea id="tqExp" rows="2" required placeholder="تفسير مبسط يظهر للطالب بعد الإجابة..." class="w-full rounded-xl border border-slate-300 px-3 py-2"></textarea>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-emeraldbrand-500 hover:bg-emeraldbrand-600 text-white font-black">حفظ السؤال</button>
          </form>
        </div>

        <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-black text-navy-800">أسئلة العالم المختار (${qs.length})</h3>
          <div class="space-y-2.5 max-h-[500px] overflow-y-auto">
            ${qs.map((q, i) => `
              <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs">
                <div class="space-y-1">
                  <span class="px-2 py-0.5 rounded bg-navy-800 text-white text-[10px] font-bold">${q.type}</span>
                  <div class="font-extrabold text-navy-800">${q.q}</div>
                  <div class="text-slate-600">التفسير: ${q.exp}</div>
                </div>
                ${isAdmin ? `<button type="button" data-tdel-q="${i}" class="tdel-q-btn px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold shrink-0">حذف</button>` : ''}
              </div>
            `).join('') || '<p class="text-xs text-slate-400">لا توجد أسئلة لهذا العالم بعد.</p>'}
          </div>
        </div>
      </div>`;
  }

  function renderBackupAndProgressTab(db, progress, isAdmin) {
    const qRes = Object.values(progress.quizResults || {});
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <!-- Full ZIP Backup & Restore -->
        <div class="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <div>
            <h3 class="text-base font-black text-navy-800">💾 النسخ الاحتياطي الكامل (ZIP + Manifest + الوسائط)</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              تُصدّر النسخة الكاملة ملف <strong>ZIP</strong> يضم <code>manifest.json</code> وجميع بيانات المنهج والدروس والعلماء وتقدم الطالب والاختبارات <strong>وكل ملفات الفيديو والصوت المحفوظة في IndexedDB</strong>.
            </p>
          </div>

          <button id="tExportZipBtn" type="button" class="w-full py-3 px-4 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs sm:text-sm font-black shadow-md">
            📦 تصدير نسخة احتياطية كاملة (ZIP)
          </button>

          <label class="w-full py-3 px-4 rounded-xl bg-emeraldbrand-50 hover:bg-emerald-100 text-emeraldbrand-600 border-2 border-dashed border-emerald-300 text-xs sm:text-sm font-black flex items-center justify-center cursor-pointer">
            <span>📥 استيراد نسخة احتياطية كاملة (ZIP أو JSON)</span>
            <input id="tImportBackupInput" type="file" accept=".zip,.json,application/zip,application/json" class="hidden" />
          </label>

          <div id="tBackupConfirmBox" class="${teacherState.pendingBackupInspected ? '' : 'hidden'} p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-3 text-xs">
            ${teacherState.pendingBackupInspected ? `
              <div class="font-black text-amber-900">⚠️ تأكيد استبدال البيانات بالنسخة المستوردة:</div>
              <div class="text-navy-800 space-y-0.5 font-bold">
                <div>• الإصدار: ${teacherState.pendingBackupInspected.manifest.backupVersion} (${teacherState.pendingBackupInspected.kind.toUpperCase()})</div>
                <div>• العلماء: ${teacherState.pendingBackupInspected.manifest.counts.scientists} | الدروس: ${teacherState.pendingBackupInspected.manifest.counts.lessons || 0} | ملفات الوسائط: ${teacherState.pendingBackupInspected.manifest.counts.mediaFiles || 0}</div>
                <div class="text-emerald-800">• سيتم حفظ نسخة أمان تلقائية والاستعادة الفورية عند حدوث أي خطأ.</div>
              </div>
              <div class="flex gap-2">
                <button id="tConfirmRestoreBtn" type="button" class="flex-1 py-2 rounded-xl bg-emeraldbrand-500 text-white font-black">✅ تأكيد الاستعادة</button>
                <button id="tCancelRestoreBtn" type="button" class="px-4 py-2 rounded-xl bg-white border border-slate-300 font-bold">إلغاء</button>
              </div>
            ` : ''}
          </div>

          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            <strong>ملاحظة تقنية:</strong> تعمل المنصة حالياً بالتخزين المحلي الكامل دون إنترنت (IndexedDB + localStorage)، مع طبقة تخزين معيارية (<code>PDStorage</code>) جاهزة للربط المستقبلي بـ Supabase أو Firebase دون أي مزامنة وهمية.
          </div>
        </div>

        <!-- Local Student Progress + Admin Security -->
        <div class="lg:col-span-6 space-y-4">
          <div class="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            <h3 class="text-base font-black text-navy-800">📊 تقرير تقدم الطالب على هذا الجهاز</h3>
            <div class="grid grid-cols-3 gap-2 text-center">
              <div class="bg-slate-50 rounded-xl p-3">
                <div class="text-lg font-black text-navy-800 font-latin">${progress.unlockedIds.length}/${db.scientists.length}</div>
                <div class="text-[11px] font-bold text-slate-500">علماء مكتشفون</div>
              </div>
              <div class="bg-slate-50 rounded-xl p-3">
                <div class="text-lg font-black text-emeraldbrand-600 font-latin">${progress.points}</div>
                <div class="text-[11px] font-bold text-slate-500">إجمالي النقاط</div>
              </div>
              <div class="bg-slate-50 rounded-xl p-3">
                <div class="text-lg font-black text-amber-600 font-latin">${qRes.length}</div>
                <div class="text-[11px] font-bold text-slate-500">اختبارات مكتملة</div>
              </div>
            </div>
            <p class="text-xs text-slate-600 font-semibold leading-relaxed">الطالب الحالي: <strong class="text-navy-800">${progress.studentName || 'طالب زائر'}</strong>${progress.studentStageId ? ` • المرحلة: <strong class="text-[#0D9488]">${(db.stages.find(s => s.id === progress.studentStageId) || {}).name || ''}${progress.studentGradeId ? ' / ' + ((db.grades.find(g => g.id === progress.studentGradeId) || {}).short || '') : ''}</strong>` : ''} • المعامل المكتملة: <strong>${(progress.completedLabs || []).length}</strong> • المفضلة: <strong>${(progress.favorites || []).length}</strong></p>
          </div>

          ${isAdmin ? `
            <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 space-y-3 text-xs">
              <h3 class="text-base font-black text-navy-800">🔐 إعدادات صلاحيات المدير</h3>
              <form id="tChangePinForm" class="flex flex-wrap gap-2">
                <select id="tPinRole" class="rounded-xl border border-slate-300 px-2.5 py-2 bg-white font-bold">
                  <option value="teacher">رمز المعلم</option>
                  <option value="admin">رمز المدير</option>
                </select>
                <input id="tNewPin" type="password" inputmode="numeric" minlength="4" required placeholder="رمز جديد (4+ أرقام)" class="flex-1 rounded-xl border border-slate-300 px-3 py-2" />
                <button type="submit" class="btn-3d btn-3d-navy px-4 py-2 rounded-xl font-black">تحديث</button>
              </form>
              <div class="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                <button id="tResetProgBtn" type="button" class="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold">تصفير تقدم الطالب</button>
                <button id="tFactoryResetBtn" type="button" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">استعادة بيانات المنهج الافتراضية</button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>`;
  }

  function bindTeacherEvents(db, progress, appApi) {
    const back = document.getElementById('backBtn');
    if (back) back.addEventListener('click', appApi.goHome);

    // Login Form
    const loginForm = document.getElementById('teacherLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const role = document.getElementById('tLoginRole').value;
        const pin = document.getElementById('tLoginPin').value;
        if (window.PDStorage.verifyPin(role, pin)) {
          teacherState.role = role;
          window.PDAudioVideo.sfxClue();
          appApi.showToast(`مرحباً بك في لوحة تحكم ${role === 'admin' ? 'المدير' : 'المعلم'}`);
          appApi.render();
        } else {
          window.PDAudioVideo.sfxWrong();
          const err = document.getElementById('tLoginErr');
          err.textContent = 'رمز الدخول غير صحيح. الافتراضي: 2026 للمعلم، 2027 للمدير.';
          err.classList.remove('hidden');
        }
      });
      return;
    }

    const logoutBtn = document.getElementById('tLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => { logout(); appApi.goHome(); });

    const bypassChk = document.getElementById('tBypassChk');
    if (bypassChk) bypassChk.addEventListener('change', (e) => appApi.setTeacherBypass(e.target.checked));

    if (teacherState.activeTab === 'exp_videos' && window.PDExpVideos) {
      window.PDExpVideos.bindTeacherExpVideosEvents(db, appApi);
    }
    if (teacherState.activeTab === 'media' && window.PDMediaLib) { window.PDMediaLib.bindTeacherMediaEvents(db, appApi); }
    document.querySelectorAll('.ttab-btn').forEach((b) => b.addEventListener('click', () => {
      window.PDAudioVideo.sfxClick();
      teacherState.activeTab = b.dataset.ttab;
      appApi.render();
    }));

    // Scientists Tab (CRUD + Live Search)
    const sciSearch = document.getElementById('tSciSearchInput');
    if (sciSearch) {
      sciSearch.addEventListener('input', () => {
        const q = sciSearch.value.trim().toLowerCase();
        document.querySelectorAll('.tsci-row').forEach(tr => {
          const key = tr.getAttribute('data-tsci-search') || '';
          tr.classList.toggle('hidden', Boolean(q && !key.includes(q)));
        });
      });
    }
    const addSci = document.getElementById('tAddSciBtn');
    if (addSci) addSci.addEventListener('click', () => appApi.openScientistModal(null));
    document.querySelectorAll('.tedit-sci-btn').forEach((b) => b.addEventListener('click', () => appApi.openScientistModal(b.dataset.teditSci)));
    document.querySelectorAll('.tdel-sci-btn').forEach((b) => b.addEventListener('click', () => appApi.openDeleteConfirm(b.dataset.tdelSci)));

    // Curriculum Tab
    const addUnitForm = document.getElementById('tAddUnitForm');
    if (addUnitForm) {
      addUnitForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const grSel = document.getElementById('tuGrade');
        const grId = grSel.value;
        const stId = grSel.options[grSel.selectedIndex].dataset.stage;
        const term = parseInt(document.getElementById('tuTerm').value, 10) || 1;
        const title = document.getElementById('tuTitle').value.trim();
        const desc = document.getElementById('tuDesc').value.trim();
        const st = db.stages.find((s) => s.id === stId);
        const gr = st && st.grades.find((g) => g.id === grId);
        if (!gr || !title) return;
        gr.units.push({ id: 'u_' + Date.now(), term, title, desc });
        appApi.saveDB();
        appApi.showToast('تمت إضافة الوحدة الدراسية بنجاح');
        appApi.render();
      });
    }

    const addLessonForm = document.getElementById('tAddLessonForm');
    if (addLessonForm) {
      addLessonForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uId = document.getElementById('tlUnit').value;
        const u = (db.units || []).find((x) => x.id === uId);
        if (!u) return;
        const title = document.getElementById('tlTitle').value.trim();
        const objectives = document.getElementById('tlObjectives').value.split('\n').map((x) => x.trim()).filter(Boolean);
        const concepts = document.getElementById('tlConcepts').value.split(/[،,]/).map((x) => x.trim()).filter(Boolean);
        const activities = document.getElementById('tlActivities').value.split('\n').map((x) => x.trim()).filter(Boolean);
        db.lessons.push({
          id: 'les_' + Date.now(),
          stageId: u.stageId,
          gradeId: u.gradeId,
          term: u.term || 1,
          unitId: u.id,
          title,
          objectives: objectives.length ? objectives : ['فهم المفاهيم الأساسية للدرس وتطبيقها عملياً.'],
          concepts,
          activities,
          experimentNote: '',
          scientistIds: [],
          videos: [],
          references: [{ title: 'درس مضاف بواسطة المعلم', url: '' }]
        });
        appApi.saveDB();
        appApi.showToast(`تمت إضافة الدرس "${title}" بنجاح`);
        appApi.render();
      });
    }

    document.querySelectorAll('.tdel-lesson-btn').forEach((b) => b.addEventListener('click', () => {
      db.lessons = db.lessons.filter((l) => l.id !== b.dataset.tdelLesson);
      appApi.saveDB();
      appApi.showToast('تم حذف الدرس');
      appApi.render();
    }));

    // Quizzes Tab
    const qSciSel = document.getElementById('tqSciSelect');
    if (qSciSel) {
      qSciSel.addEventListener('change', (e) => {
        teacherState.selectedQuizSciId = e.target.value;
        appApi.render();
      });
    }
    const qTypeSel = document.getElementById('tqType');
    if (qTypeSel) {
      qTypeSel.addEventListener('change', (e) => {
        const v = e.target.value;
        document.getElementById('tqOptionsWrap').classList.toggle('hidden', v === 'tf' || v === 'fill');
        document.getElementById('tqTfWrap').classList.toggle('hidden', v !== 'tf');
        document.getElementById('tqFillWrap').classList.toggle('hidden', v !== 'fill');
      });
    }
    const addQForm = document.getElementById('tAddQuestionForm');
    if (addQForm) {
      addQForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const sciId = document.getElementById('tqSciSelect').value;
        const type = document.getElementById('tqType').value;
        const q = document.getElementById('tqText').value.trim();
        const exp = document.getElementById('tqExp').value.trim();
        if (!db.quizzes) db.quizzes = { byScientist: {}, byUnitExtra: {} };
        if (!db.quizzes.byScientist[sciId]) db.quizzes.byScientist[sciId] = [];

        let obj = { type, q, exp };
        if (type === 'tf') {
          obj.answer = document.getElementById('tqTfAns').value === 'true';
        } else if (type === 'fill') {
          const ans = document.getElementById('tqFillAns').value.trim();
          if (!ans) { appApi.showToast('أدخل الإجابة الصحيحة للفراغ'); return; }
          obj.answer = ans;
          obj.choices = [ans];
        } else {
          const opts = document.getElementById('tqOptions').value.split('\n').map((x) => x.trim()).filter(Boolean);
          if (opts.length < 2) { appApi.showToast('أدخل اختيارين على الأقل'); return; }
          obj.options = opts;
          obj.answer = 0;
        }
        db.quizzes.byScientist[sciId].push(obj);
        teacherState.selectedQuizSciId = sciId;
        appApi.saveDB();
        appApi.showToast('تمت إضافة السؤال بنجاح');
        appApi.render();
      });
    }
    document.querySelectorAll('.tdel-q-btn').forEach((b) => b.addEventListener('click', () => {
      const sciId = teacherState.selectedQuizSciId || (db.scientists[0] ? db.scientists[0].id : '');
      const idx = parseInt(b.dataset.tdelQ, 10);
      if (db.quizzes.byScientist[sciId]) {
        db.quizzes.byScientist[sciId].splice(idx, 1);
        appApi.saveDB();
        appApi.showToast('تم حذف السؤال');
        appApi.render();
      }
    }));

    // Backup & Progress Tab
    const expZip = document.getElementById('tExportZipBtn');
    if (expZip) {
      expZip.addEventListener('click', async () => {
        try {
          const res = await window.PDZipBackup.exportFullZipBackup(db, progress);
          const url = URL.createObjectURL(res.blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = res.filename;
          a.click();
          URL.revokeObjectURL(url);
          appApi.showToast(`تم تصدير النسخة الكاملة (${res.manifest.counts.mediaFiles} ملف وسائط)`);
        } catch (err) {
          appApi.showToast('تعذر تصدير النسخة الاحتياطية: ' + err.message);
        }
      });
    }

    const impInput = document.getElementById('tImportBackupInput');
    if (impInput) {
      impInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          teacherState.pendingBackupInspected = await window.PDZipBackup.inspectBackupFile(file);
          appApi.render();
        } catch (err) {
          window.PDAudioVideo.sfxWrong();
          appApi.showToast('ملف غير صالح: ' + err.message);
        }
        e.target.value = '';
      });
    }

    const confRestore = document.getElementById('tConfirmRestoreBtn');
    if (confRestore) {
      confRestore.addEventListener('click', async () => {
        if (!teacherState.pendingBackupInspected) return;
        try {
          const restored = await window.PDZipBackup.restoreBackup(teacherState.pendingBackupInspected, db, progress);
          teacherState.pendingBackupInspected = null;
          appApi.replaceState(restored.db, restored.progress);
          appApi.showToast('✅ تمت استعادة النسخة الاحتياطية الكاملة بنجاح!');
          appApi.render();
        } catch (err) {
          teacherState.pendingBackupInspected = null;
          appApi.showToast(err.message);
          appApi.render();
        }
      });
    }
    const cancelRestore = document.getElementById('tCancelRestoreBtn');
    if (cancelRestore) cancelRestore.addEventListener('click', () => { teacherState.pendingBackupInspected = null; appApi.render(); });

    const pinForm = document.getElementById('tChangePinForm');
    if (pinForm) {
      pinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const r = document.getElementById('tPinRole').value;
        const np = document.getElementById('tNewPin').value.trim();
        if (np.length < 4) return;
        window.PDStorage.updatePin(r, np);
        document.getElementById('tNewPin').value = '';
        appApi.showToast('تم تحديث رمز الدخول بنجاح');
      });
    }

    const resetP = document.getElementById('tResetProgBtn');
    if (resetP) resetP.addEventListener('click', () => appApi.resetProgress());
    const resetF = document.getElementById('tFactoryResetBtn');
    if (resetF) resetF.addEventListener('click', () => appApi.resetDatabase());
  }

  window.PDTeacher = {
    teacherState,
    isAuthenticated,
    logout,
    renderDashboardView,
    bindTeacherEvents
  };
})();

