// =========================================================
// FULL ZIP BACKUP & RESTORE ENGINE (ZERO-DEPENDENCY PURE JS)
// Exports: manifest.json + data.json + all IndexedDB media/*
// Validates, confirms, and rolls back automatically on failure.
// =========================================================
(function () {
  // CRC32 Table
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function strToBytes(str) {
    return new TextEncoder().encode(str);
  }

  function bytesToStr(bytes) {
    return new TextDecoder('utf-8').decode(bytes);
  }

  // Create standard PKZIP archive (Store method 0, UTF-8 flag)
  function createZipBlob(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach((entry) => {
      const nameBytes = strToBytes(entry.name);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + name)
      const lh = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true); // signature
      lv.setUint16(4, 20, true);         // version needed
      lv.setUint16(6, 0x0800, true);     // UTF-8 flag
      lv.setUint16(8, 0, true);          // method: store
      lv.setUint16(10, 0, true);         // mod time
      lv.setUint16(12, 0, true);         // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      new Uint8Array(lh, 30).set(nameBytes);

      localParts.push(new Uint8Array(lh), dataBytes);

      // Central directory header (46 bytes + name)
      const ch = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(ch, 46).set(nameBytes);

      centralParts.push(new Uint8Array(ch));
      offset += 30 + nameBytes.length + size;
    });

    let centralSize = 0;
    centralParts.forEach((p) => { centralSize += p.length; });

    // End of central directory (22 bytes)
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
  }

  // Parse PKZIP archive (supports Store method 0)
  function parseZipBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    // Find EOCD signature 0x06054b50 from end
    let eocdPos = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) throw new Error('ملف ZIP غير صالح (لا يحتوي على ترويسة نهاية).');

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const centralOffset = view.getUint32(eocdPos + 16, true);
    const files = {};
    let pos = centralOffset;

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(pos, true) !== 0x02014b50) {
        throw new Error('بنية دليل ZIP تالفة.');
      }
      const method = view.getUint16(pos + 10, true);
      if (method !== 0) {
        throw new Error('يُرجى استخدام نسخة احتياطية مُصدَّرة من منصة «العب واكتشف» (ضغط Store).');
      }
      const expectedCrc = view.getUint32(pos + 16, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localHeaderOffset = view.getUint32(pos + 42, true);
      const name = bytesToStr(bytes.slice(pos + 46, pos + 46 + nameLen));

      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const data = bytes.slice(dataStart, dataStart + compSize);

      if (crc32(data) !== expectedCrc) {
        throw new Error(`فشل التحقق من سلامة الملف داخل النسخة الاحتياطية: ${name}`);
      }
      files[name] = data;
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return files;
  }

  async function exportFullZipBackup(db, progress) {
    const mediaItems = await window.PDStorage.listAllMediaBlobs();
    const mediaManifest = [];
    const entries = [];

    for (let i = 0; i < mediaItems.length; i++) {
      const item = mediaItems[i];
      const buf = await item.blob.arrayBuffer();
      const safeName = `media/${encodeURIComponent(item.key)}.bin`;
      entries.push({ name: safeName, data: new Uint8Array(buf) });
      mediaManifest.push({
        key: item.key,
        path: safeName,
        type: item.blob.type || 'application/octet-stream',
        size: buf.byteLength
      });
    }

    const payload = {
      db,
      progress
    };
    const dataBytes = strToBytes(JSON.stringify(payload, null, 2));
    entries.unshift({ name: 'data.json', data: dataBytes });

    const manifest = {
      app: 'Play & Discover — العب واكتشف',
      backupVersion: '2.0.0',
      schemaVersion: db.schemaVersion || '2.0.0',
      exportedAt: new Date().toISOString(),
      counts: {
        stages: (db.stages || []).length,
        units: (db.units || []).length,
        lessons: (db.lessons || []).length,
        scientists: (db.scientists || []).length,
        experiments: Object.keys(db.experiments || {}).length,
        mediaFiles: mediaManifest.length,
        unlockedScientists: (progress.unlockedIds || []).length,
        points: progress.points || 0
      },
      dataChecksum: crc32(dataBytes).toString(16),
      media: mediaManifest
    };
    entries.unshift({ name: 'manifest.json', data: strToBytes(JSON.stringify(manifest, null, 2)) });

    const zipBlob = createZipBlob(entries);
    const stamp = new Date().toISOString().slice(0, 10);
    return { blob: zipBlob, filename: `play_and_discover_backup_${stamp}.zip`, manifest };
  }

  async function inspectBackupFile(file) {
    const isZip = file.name.toLowerCase().endsWith('.zip') || file.type === 'application/zip';
    if (isZip) {
      const buf = await file.arrayBuffer();
      const files = parseZipBuffer(buf);
      if (!files['manifest.json'] || !files['data.json']) {
        throw new Error('ملف ZIP ناقص: يجب أن يحتوي على manifest.json و data.json.');
      }
      const manifest = JSON.parse(bytesToStr(files['manifest.json']));
      const dataText = bytesToStr(files['data.json']);
      if (manifest.dataChecksum && crc32(files['data.json']).toString(16) !== manifest.dataChecksum) {
        throw new Error('فشل التحقق من سلامة data.json (checksum غير متطابق).');
      }
      const payload = JSON.parse(dataText);
      validatePayload(payload);
      return { kind: 'zip', manifest, payload, files };
    } else {
      const text = await file.text();
      const raw = JSON.parse(text);
      // Support both v2 { db, progress } and legacy v1 { stages, scientists }
      const payload = raw.db ? raw : { db: raw, progress: null };
      validatePayload(payload);
      const manifest = {
        app: 'نسخة JSON',
        backupVersion: raw.db ? '2.0.0' : '1.0-legacy',
        exportedAt: 'غير محدد',
        counts: {
          scientists: (payload.db.scientists || []).length,
          lessons: (payload.db.lessons || []).length,
          mediaFiles: 0,
          points: payload.progress ? (payload.progress.points || 0) : 0
        },
        media: []
      };
      return { kind: 'json', manifest, payload, files: null };
    }
  }

  function validatePayload(payload) {
    if (!payload || !payload.db || !Array.isArray(payload.db.stages) || !Array.isArray(payload.db.scientists)) {
      throw new Error('بنية بيانات النسخة الاحتياطية غير صالحة.');
    }
  }

  // Restore with automatic snapshot & rollback if anything fails
  async function restoreBackup(inspected, currentDb, currentProgress) {
    const prevDb = window.PDStorage.clone(currentDb);
    const prevProgress = window.PDStorage.clone(currentProgress);
    const prevMedia = await window.PDStorage.listAllMediaBlobs();

    try {
      const nextDb = Object.assign(window.PDStorage.createDefaultDB(), inspected.payload.db);
      const nextProgress = inspected.payload.progress
        ? Object.assign(window.PDStorage.createDefaultProgress(), inspected.payload.progress)
        : prevProgress;

      // Restore IndexedDB media if ZIP contains media
      if (inspected.kind === 'zip' && Array.isArray(inspected.manifest.media)) {
        await window.PDStorage.clearAllMediaBlobs();
        for (const m of inspected.manifest.media) {
          const bytes = inspected.files[m.path];
          if (!bytes) throw new Error(`ملف الوسائط مفقود داخل النسخة: ${m.path}`);
          const blob = new Blob([bytes], { type: m.type || 'application/octet-stream' });
          await window.PDStorage.saveMediaBlob(m.key, blob, { mime: m.type, name: m.key });
        }
      }

      if (!window.PDStorage.saveDB(nextDb)) {
        throw new Error('تعذر حفظ قاعدة البيانات في المتصفح.');
      }
      window.PDStorage.saveProgress(nextProgress);
      return { db: nextDb, progress: nextProgress };
    } catch (err) {
      // Automatic Rollback!
      window.PDStorage.saveDB(prevDb);
      window.PDStorage.saveProgress(prevProgress);
      await window.PDStorage.clearAllMediaBlobs();
      for (const pm of prevMedia) {
        await window.PDStorage.saveMediaBlob(pm.key, pm.blob);
      }
      throw new Error(`فشل الاستيراد وتمت استعادة النسخة السابقة تلقائياً: ${err.message}`);
    }
  }

  window.PDZipBackup = {
    exportFullZipBackup,
    inspectBackupFile,
    restoreBackup
  };
})();

