// =========================================================
// STORAGE, NORMALIZED DATABASE SCHEMA & INDEXEDDB MEDIA STORE
// Architecture ready for future Supabase / Firebase adapter
// (Currently Local-Only: localStorage + IndexedDB, no fake sync)
// =========================================================
(function () {
  const DB_KEY = 'pd_platform_db_v2';
  const PROG_KEY = 'pd_platform_progress_v2';
  const AUTH_KEY = 'pd_platform_auth_v2';
  const IDB_NAME = 'play_discover_media_v2';
  const IDB_STORE = 'media_blobs';

  const mediaUrlCache = {};

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'h_' + (h >>> 0).toString(16);
  }

  function buildNormalizedTables(stages) {
    const grades = [];
    const terms = [];
    const units = [];
    stages.forEach((st) => {
      (st.grades || []).forEach((gr) => {
        grades.push({ id: gr.id, stageId: st.id, name: gr.name, short: gr.short });
        [1, 2].forEach((tNum) => {
          terms.push({ id: `${gr.id}_t${tNum}`, gradeId: gr.id, stageId: st.id, number: tNum, name: tNum === 1 ? 'الفصل الدراسي الأول' : 'الفصل الدراسي الثاني' });
        });
        (gr.units || []).forEach((u) => {
          units.push({ id: u.id, stageId: st.id, gradeId: gr.id, term: u.term || 1, title: u.title, desc: u.desc || '' });
        });
      });
    });
    return { grades, terms, units };
  }

  function createDefaultDB() {
    const stages = clone(window.PD_CURRICULUM || []);
    const { grades, terms, units } = buildNormalizedTables(stages);
    const scientists = clone(window.PD_SCIENTISTS || []);
    const lessons = clone(window.PD_LESSONS || []);
    const experiments = clone(window.PD_EXPERIMENTS || {});
    const quizzes = clone(window.PD_QUIZZES || { byScientist: {}, byUnitExtra: {} });
    return {
      schemaVersion: '2.0.0',
      stages,
      grades,
      terms,
      units,
      lessons,
      scientists,
      experiments,
      experiment_videos: clone(window.PD_EXPERIMENT_VIDEOS || []),
      quizzes,
      media_assets: []
    };
  }

  function createDefaultProgress() {
    return {
      studentName: '',
      studentStageId: '', // '' | 'primary' | 'prep'
      studentGradeId: '', // '' | 'p4' | 'p5' | 'p6' | 'pr1' | 'pr2' | 'pr3'
      onboarded: false,
      points: 0,
      unlockedIds: [],
      completedLabs: [],
      labRecords: {}, // { [sciId]: { completed, accuracyPct, stepsAccuracy, observationOk, conclusionOk, quizScore, quizTotal, attempts, mistakes, flawless, masteryLevel, completedAt } }
      favorites: [],
      notes: {}, // { [sciId]: "personal note" }
      openedStoryCards: {}, // { [sciId]: [0, 1, 2, ...] }
      quizResults: {}, // { [quizKey]: { bestScore, total, attempts, passed, lastDate, title, level, domain } }
      masteryBadges: [], // scientist ids where student scored >= 75%
      detectiveWon: 0,
      randomWon: 0,
      lastVisited: null, // { type: 'scientist'|'lesson', id, label }
      history: []
    };
  }

  function createDefaultAuth() {
    return {
      teacherPinHash: simpleHash('2026'),
      adminPinHash: simpleHash('2027')
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.stages) && Array.isArray(parsed.scientists)) {
          if (!Array.isArray(parsed.lessons)) parsed.lessons = clone(window.PD_LESSONS || []);
          const defExps = clone(window.PD_EXPERIMENTS || {});
          if (!parsed.experiments || typeof parsed.experiments !== 'object') {
            parsed.experiments = defExps;
          } else {
            Object.keys(defExps).forEach((k) => {
              parsed.experiments[k] = Object.assign({}, parsed.experiments[k] || {}, defExps[k]);
            });
          }
          if (!Array.isArray(parsed.experiment_videos) || parsed.experiment_videos.length === 0) parsed.experiment_videos = clone(window.PD_EXPERIMENT_VIDEOS || []);
          if (!parsed.quizzes) parsed.quizzes = clone(window.PD_QUIZZES || { byScientist: {}, byUnitExtra: {} });
          if (!Array.isArray(parsed.media_assets)) parsed.media_assets = [];
          // Sync newly bundled default video URLs for existing cached scientists
          const defScis = window.PD_SCIENTISTS || [];
          parsed.scientists.forEach(ps => {
            const ds = defScis.find(x => x.id === ps.id);
            if (ds) {
              if ((!ps.videoUrl || /vt\.tiktok\.com/i.test(ps.videoUrl)) && ds.videoUrl) ps.videoUrl = ds.videoUrl;
              if (!ps.expVideoUrl && ds.expVideoUrl) ps.expVideoUrl = ds.expVideoUrl;
            }
          });
          parsed.media_assets = parsed.media_assets.filter(a => a && a.id !== 'att_default_edison_vid');
          const norm = buildNormalizedTables(parsed.stages);
          parsed.grades = norm.grades;
          parsed.terms = norm.terms;
          parsed.units = norm.units;
          return parsed;
        }
      }
    } catch (e) {}
    return createDefaultDB();
  }

  function saveDB(db) {
    const norm = buildNormalizedTables(db.stages);
    db.grades = norm.grades;
    db.terms = norm.terms;
    db.units = norm.units;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROG_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const def = createDefaultProgress();
        return Object.assign(def, p, {
          studentStageId: typeof p.studentStageId === 'string' ? p.studentStageId : '',
          studentGradeId: typeof p.studentGradeId === 'string' ? p.studentGradeId : '',
          onboarded: Boolean(p.onboarded),
          unlockedIds: Array.isArray(p.unlockedIds) ? p.unlockedIds : [],
          completedLabs: Array.isArray(p.completedLabs) ? p.completedLabs : [],
          labRecords: p.labRecords && typeof p.labRecords === 'object' ? p.labRecords : {},
          favorites: Array.isArray(p.favorites) ? p.favorites : [],
          notes: p.notes && typeof p.notes === 'object' ? p.notes : {},
          openedStoryCards: p.openedStoryCards && typeof p.openedStoryCards === 'object' ? p.openedStoryCards : {},
          quizResults: p.quizResults && typeof p.quizResults === 'object' ? p.quizResults : {},
          masteryBadges: Array.isArray(p.masteryBadges) ? p.masteryBadges : [],
          history: Array.isArray(p.history) ? p.history : []
        });
      }
    } catch (e) {}
    return createDefaultProgress();
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(PROG_KEY, JSON.stringify(progress));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (raw) {
        const a = JSON.parse(raw);
        if (a && a.teacherPinHash && a.adminPinHash) return a;
      }
    } catch (e) {}
    return createDefaultAuth();
  }

  function saveAuth(auth) {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    } catch (e) {}
  }

  function verifyPin(role, pin) {
    const auth = loadAuth();
    const h = simpleHash(String(pin || '').trim());
    if (role === 'admin') return h === auth.adminPinHash;
    return h === auth.teacherPinHash || h === auth.adminPinHash;
  }

  function updatePin(role, newPin) {
    const auth = loadAuth();
    if (role === 'admin') auth.adminPinHash = simpleHash(String(newPin).trim());
    else auth.teacherPinHash = simpleHash(String(newPin).trim());
    saveAuth(auth);
  }

  // IndexedDB Media Store
  function openMediaDB() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) {
            req.result.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async function saveMediaBlob(key, blobOrFile, meta = {}) {
    if (mediaUrlCache[key]) {
      try { URL.revokeObjectURL(mediaUrlCache[key]); } catch (e) {}
    }
    mediaUrlCache[key] = URL.createObjectURL(blobOrFile);
    try {
      const idb = await openMediaDB();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(blobOrFile, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {}
    return {
      key,
      url: mediaUrlCache[key],
      meta: {
        key,
        ownerId: meta.ownerId || '',
        kind: meta.kind || 'media',
        mime: blobOrFile.type || meta.mime || 'application/octet-stream',
        name: blobOrFile.name || meta.name || key,
        size: blobOrFile.size || 0,
        updatedAt: new Date().toISOString()
      }
    };
  }

  async function getMediaBlob(key) {
    try {
      const idb = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return null;
    }
  }

  async function getMediaUrl(key) {
    if (mediaUrlCache[key]) return mediaUrlCache[key];
    const blob = await getMediaBlob(key);
    if (blob) {
      mediaUrlCache[key] = URL.createObjectURL(blob);
      return mediaUrlCache[key];
    }
    return null;
  }

  async function deleteMediaBlob(key) {
    if (mediaUrlCache[key]) {
      try { URL.revokeObjectURL(mediaUrlCache[key]); } catch (e) {}
      delete mediaUrlCache[key];
    }
    try {
      const idb = await openMediaDB();
      await new Promise((resolve) => {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (e) {}
  }

  async function listAllMediaBlobs() {
    try {
      const idb = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const items = [];
        const req = store.openCursor();
        req.onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor) {
            items.push({ key: cursor.key, blob: cursor.value });
            cursor.continue();
          } else {
            resolve(items);
          }
        };
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return [];
    }
  }

  async function clearAllMediaBlobs() {
    Object.keys(mediaUrlCache).forEach((k) => {
      try { URL.revokeObjectURL(mediaUrlCache[k]); } catch (e) {}
      delete mediaUrlCache[k];
    });
    try {
      const idb = await openMediaDB();
      await new Promise((resolve) => {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (e) {}
  }

  // Future Cloud Adapter Interface (Local-Only by default; ready for Supabase/Firebase later)
  const StorageAdapter = {
    mode: 'local', // 'local' (IndexedDB + localStorage) — no fake cloud sync
    clone,
    createDefaultDB,
    createDefaultProgress,
    loadDB,
    saveDB,
    loadProgress,
    saveProgress,
    verifyPin,
    updatePin,
    saveMediaBlob,
    getMediaBlob,
    getMediaUrl,
    deleteMediaBlob,
    listAllMediaBlobs,
    clearAllMediaBlobs
  };

  window.PDStorage = StorageAdapter;
})();

