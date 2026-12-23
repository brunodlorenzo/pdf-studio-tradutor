(() => {
  'use strict';

  if (window.pdfjsLib) {
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    if (isHttp && !window.__PDF_STUDIO_SINGLE_FILE__) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
    }
  }

  const $ = (id) => document.getElementById(id);

  const els = {
    pdfFileDisplay: $('pdfFileDisplay'),
    exportProgressBar: $('exportProgressBar'),
    exportProgressText: $('exportProgressText'),
    exportProgressFill: $('exportProgressFill'),
    exportProgressPct: $('exportProgressPct'),
    btnCancelExport: $('btnCancelExport'),
    btnPickFile: $('btnPickFile'),
    hiddenFileInput: $('hiddenFileInput'),
    modePdfBtn: $('modePdfBtn'),
    modeTextBtn: $('modeTextBtn'),

    btnPlay: $('btnPlay'),
    btnStop: $('btnStop'),
    btnPrevSent: $('btnPrevSent'),
    btnNextSent: $('btnNextSent'),
    voiceSelect: $('voiceSelect'),
    rateRange: $('rateRange'),
    rateValue: $('rateValue'),
    btnFontDec: $('btnFontDec'),
    btnFontInc: $('btnFontInc'),
    fontSizeVal: $('fontSizeVal'),
    themeSelect: $('themeSelect'),
    btnOptions: $('btnOptions'),
    optionsPopover: $('optionsPopover'),
    colorFg: $('colorFg'),
    colorBg: $('colorBg'),
    chkAutoSpeak: $('chkAutoSpeak'),
    chkAutoPage: $('chkAutoPage'),
    chkSkipHeaders: $('chkSkipHeaders'),
    chkShowOriginal: $('chkShowOriginal'),
    targetLangSelect: $('targetLangSelect'),
    btnResetColors: $('btnResetColors'),

    btnNotes: $('btnNotes'),
    notesCountBadge: $('notesCountBadge'),
    btnImages: $('btnImages'),
    btnDownload: $('btnDownload'),
    btnSave: $('btnSave'),
    btnSaved: $('btnSaved'),
    btnCopy: $('btnCopy'),
    statusPill: $('statusPill'),
    statusDot: $('statusDot'),
    statusText: $('statusText'),

    pdfWorkspace: $('pdfWorkspace'),
    pdfPane: $('pdfPane'),
    transPane: $('transPane'),
    paneResizer: $('paneResizer'),
    pdfDocTitle: $('pdfDocTitle'),
    btnViewTranslated: $('btnViewTranslated'),
    btnViewOriginal: $('btnViewOriginal'),
    btnPrevPage: $('btnPrevPage'),
    btnNextPage: $('btnNextPage'),
    pageInput: $('pageInput'),
    pageTotal: $('pageTotal'),
    btnZoomOut: $('btnZoomOut'),
    btnZoomFit: $('btnZoomFit'),
    btnZoomIn: $('btnZoomIn'),
    pdfScrollArea: $('pdfScrollArea'),
    pdfEmptyState: $('pdfEmptyState'),
    btnEmptyPick: $('btnEmptyPick'),
    dropOverlay: $('dropOverlay'),
    pdfStageWrap: $('pdfStageWrap'),
    pdfStage: $('pdfStage'),
    pdfCanvas: $('pdfCanvas'),
    pdfLensLayer: $('pdfLensLayer'),
    pdfOverlay: $('pdfOverlay'),

    langChip: $('langChip'),
    pageProgressMeta: $('pageProgressMeta'),
    btnRetranslate: $('btnRetranslate'),
    progressFill: $('progressFill'),
    transScrollArea: $('transScrollArea'),
    transContainer: $('transContainer'),

    textWorkspace: $('textWorkspace'),
    quickTextInput: $('quickTextInput'),
    quickTextOutput: $('quickTextOutput'),
    btnTranslateManual: $('btnTranslateManual'),
    btnPasteText: $('btnPasteText'),
    btnClearText: $('btnClearText'),

    savePdfDialog: $('savePdfDialog'),
    savePdfForm: $('savePdfForm'),
    saveDialogTitle: $('saveDialogTitle'),
    btnCloseSaveDialog: $('btnCloseSaveDialog'),
    btnCancelSave: $('btnCancelSave'),
    btnConfirmSave: $('btnConfirmSave'),
    saveFileNameInput: $('saveFileNameInput'),
    saveCurrentLabel: $('saveCurrentLabel'),
    saveAllLabel: $('saveAllLabel'),
    chkAlsoOtherDest: $('chkAlsoOtherDest'),
    alsoOtherDestLabel: $('alsoOtherDestLabel'),

    savedDrawer: $('savedDrawer'),
    btnCloseSaved: $('btnCloseSaved'),
    savedList: $('savedList'),
    imagesDrawer: $('imagesDrawer'),
    imagesDrawerTitle: $('imagesDrawerTitle'),
    imagesDrawerSub: $('imagesDrawerSub'),
    btnCloseImages: $('btnCloseImages'),
    btnDownloadAllImages: $('btnDownloadAllImages'),
    btnPageSnapshot: $('btnPageSnapshot'),
    imagesList: $('imagesList'),
    highlightBar: $('highlightBar'),
    hlQuickNote: $('hlQuickNote'),
    btnHlSave: $('btnHlSave'),
    btnHlClose: $('btnHlClose'),
    notesDrawer: $('notesDrawer'),
    notesDrawerTitle: $('notesDrawerTitle'),
    notesDrawerSub: $('notesDrawerSub'),
    btnCloseNotes: $('btnCloseNotes'),
    btnExportMd: $('btnExportMd'),
    btnExportTxt: $('btnExportTxt'),
    btnExportDoc: $('btnExportDoc'),
    btnCopyNotes: $('btnCopyNotes'),
    btnClearNotes: $('btnClearNotes'),
    notesFilterRow: $('notesFilterRow'),
    notesList: $('notesList'),
    toast: $('toast')
  };

  // ================= CONFIGURAÇÕES & ESTADO =================
  const CFG_KEY = 'pdf_studio_cfg_v3';
  const stored = (() => {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch (_) { return {}; }
  })();

  const THEME_PALETTES = {
    claro: { bg: '#ffffff', fg: '#0f172a' },
    escuro: { bg: '#111827', fg: '#f1f5f9' },
    sepia: { bg: '#faf3e3', fg: '#3a2d1d' },
    contraste: { bg: '#000000', fg: '#fde047' }
  };

  const cfg = {
    theme: stored.theme || 'claro',
    fontSize: stored.fontSize || 20,
    rate: stored.rate || 1.15,
    voice: stored.voice || '',
    customFg: stored.customFg || '',
    customBg: stored.customBg || '',
    autoSpeak: stored.autoSpeak !== undefined ? stored.autoSpeak : true,
    autoPage: stored.autoPage !== undefined ? stored.autoPage : true,
    skipHeaders: stored.skipHeaders !== undefined ? stored.skipHeaders : true,
    showOriginal: stored.showOriginal !== undefined ? stored.showOriginal : false,
    targetLang: stored.targetLang || 'pt',
    pdfViewMode: stored.pdfViewMode || 'translated' // 'translated' (Lens) | 'original'
  };

  const state = {
    mode: 'pdf', // 'pdf' | 'text'
    pdfDoc: null,
    pdfName: '',
    sourcePdfBytes: null, // Uint8Array mantido em memória (100% local)
    currentPage: 1,
    totalPages: 0,
    zoomMode: 'fit',
    scale: 1.0,
    stageWidth: 0,
    stageHeight: 0,
    renderTask: null,
    pageCache: new Map(), // pageNum -> { blocks, detectedLang, completed, colorsSampled }
    pageSessionId: 0,
    prefetchToken: 0,

    // Modo texto rápido
    quickBlocks: [],
    pasteAutoTimer: null,
    lastPasteAt: 0,

    // TTS contínuo
    voices: [],
    isSpeaking: false,
    isPaused: false,
    playSessionId: 0,
    activeBlockIdx: -1,
    activeSentIdx: -1,
    waitingForBlockIdx: -1,
    watchdogTimer: null,
    heartbeatInterval: null,
    activeUtterance: null,
    consecutiveSpeechErrors: 0,

    // Exportação vetorial em segundo plano (não-bloqueante!)
    exportMode: 'save', // 'save' | 'download'
    exportJobId: 0,
    exportActive: false,
    exportCancelled: false,

    // Extração rápida de imagens originais da página
    extractedImages: [],
    imagesExtractToken: 0,

    // Fichamento & marca-texto (IndexedDB)
    docHighlights: [],
    notesFilter: 'all',
    pendingSelection: null,
    selectedHlTag: 'citacao',
    hlScrollPulseId: ''
  };

  // ================= UTILITÁRIOS DE COR, FONTE & REDE =================
  function hexToRgb(hex) {
    const clean = String(hex || '#ffffff').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, 'f');
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function relativeLuminance(r, g, b) {
    const srgb = [r, g, b].map(v => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  }

  function rgbToCss(r, g, b) {
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  }

  function unquotePath(raw) {
    let cleaned = String(raw || '').trim();
    if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    return cleaned;
  }

  function getLensFontScale() {
    return Math.max(0.78, Math.min(1.38, cfg.fontSize / 20));
  }

  function getBlockFontFamily(blk) {
    switch (blk.fontFamilyHint) {
      case 'palatino':
        return '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
      case 'times':
        return '"Times New Roman", Times, Georgia, serif';
      case 'georgia':
        return 'Georgia, "Times New Roman", serif';
      case 'calibri':
        return 'Calibri, "Segoe UI", Arial, sans-serif';
      case 'sans':
        return 'Arial, "Segoe UI", Helvetica, sans-serif';
      default:
        return blk.isSerif
          ? 'Georgia, "Times New Roman", serif'
          : 'Arial, "Segoe UI", Helvetica, sans-serif';
    }
  }

  function saveCfg() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  function applyCfg(reflowLens = false) {
    document.body.dataset.theme = cfg.theme;
    els.themeSelect.value = cfg.theme;
    document.documentElement.style.setProperty('--reader-size', `${cfg.fontSize}px`);
    els.fontSizeVal.textContent = `${cfg.fontSize}px`;
    els.rateRange.value = cfg.rate;
    els.rateValue.textContent = `${Number(cfg.rate).toFixed(2)}x`;
    els.chkAutoSpeak.checked = cfg.autoSpeak;
    els.chkAutoPage.checked = cfg.autoPage;
    els.chkSkipHeaders.checked = cfg.skipHeaders;
    els.chkShowOriginal.checked = cfg.showOriginal;
    els.targetLangSelect.value = cfg.targetLang;

    const palette = THEME_PALETTES[cfg.theme] || THEME_PALETTES.claro;
    const effectiveBg = cfg.customBg || palette.bg;
    const effectiveFg = cfg.customFg || palette.fg;

    els.colorBg.value = effectiveBg;
    els.colorFg.value = effectiveFg;

    document.documentElement.style.setProperty('--reader-bg', effectiveBg);
    document.documentElement.style.setProperty('--reader-fg', effectiveFg);
    document.documentElement.style.setProperty('--pdf-paper-bg', effectiveBg);
    document.documentElement.style.setProperty('--pdf-ink-fg', effectiveFg);

    const { r, g, b } = hexToRgb(effectiveBg);
    const lum = relativeLuminance(r, g, b);
    if (lum < 0.35) {
      els.pdfStage.dataset.paperMode = 'dark';
    } else if (r > 250 && g > 250 && b > 250) {
      els.pdfStage.dataset.paperMode = 'white';
    } else {
      els.pdfStage.dataset.paperMode = 'tinted';
    }

    const isLens = cfg.pdfViewMode === 'translated';
    els.btnViewTranslated.classList.toggle('active', isLens);
    els.btnViewOriginal.classList.toggle('active', !isLens);
    els.pdfLensLayer.classList.toggle('hidden-lens', !isLens);
    els.pdfOverlay.classList.toggle('lens-active', isLens);

    saveCfg();

    if (reflowLens && state.pdfDoc) {
      const pd = state.pageCache.get(state.currentPage);
      if (pd) {
        renderLensLayer(pd.blocks);
        if (state.isSpeaking && state.activeBlockIdx >= 0) {
          highlightCurrent(state.activeBlockIdx, state.activeSentIdx, false);
        }
      }
    }
  }

  function setStatus(text, kind = 'ok') {
    els.statusText.textContent = text;
    els.statusPill.title = text;
    els.statusDot.className = 'status-dot' + (kind === 'busy' ? ' busy' : kind === 'error' ? ' error' : '');
  }

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(() => els.toast.classList.remove('show'), 2800);
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    const parts = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(parts.join(''));
  }

  // ================= TRADUÇÃO DIRETA NO NAVEGADOR (CACHE LRU + RETRY) =================
  const translationCache = new Map();
  const MAX_TRANSLATION_CACHE = 1500;

  function cacheGet(key) {
    if (!translationCache.has(key)) return null;
    const val = translationCache.get(key);
    translationCache.delete(key);
    translationCache.set(key, val);
    return val;
  }

  function cacheSet(key, val) {
    if (translationCache.size >= MAX_TRANSLATION_CACHE) {
      const oldest = translationCache.keys().next().value;
      translationCache.delete(oldest);
    }
    translationCache.set(key, val);
  }

  function cleanPdfText(text) {
    if (!text) return '';
    return String(text)
      .replace(/\r\n/g, '\n')
      .replace(/([\p{L}\d])-\s*\n\s*([\p{L}\d])/gu, '$1$2')
      .replace(/([^\n])\n(?!\n)/g, '$1 ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  async function translateSingleChunk(text, targetLang = 'pt', sourceLang = 'auto') {
    const cacheKey = `${sourceLang}|${targetLang}|${text}`;
    const cached = cacheGet(cacheKey);
    if (cached) return cached;

    const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
    let lastErr = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`Serviço de tradução retornou HTTP ${res.status}`);
        const parsed = await res.json();
        if (!parsed || !Array.isArray(parsed[0])) {
          throw new Error('Formato inesperado na resposta da tradução.');
        }
        const result = {
          translated: parsed[0].map(item => (item && item[0]) ? item[0] : '').join(''),
          detectedLang: parsed[2] || sourceLang
        };
        cacheSet(cacheKey, result);
        return result;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err.name === 'AbortError' ? new Error('Tempo limite esgotado ao traduzir.') : err;
        if (attempt === 0) {
          await new Promise(r => setTimeout(r, 350));
        }
      }
    }
    throw lastErr || new Error('Falha ao traduzir.');
  }

  async function translateDirect(rawText, targetLang = 'pt', sourceLang = 'auto') {
    const cleaned = cleanPdfText(rawText);
    if (!cleaned) return { translated: '', detectedLang: 'auto' };

    if (cleaned.length <= 1350) {
      return await translateSingleChunk(cleaned, targetLang, sourceLang);
    }

    const pieces = cleaned.split(/\n+/);
    const chunks = [];
    let current = '';

    for (const piece of pieces) {
      if (piece.length > 1300) {
        if (current) { chunks.push(current.trim()); current = ''; }
        const subSentences = piece.match(/[^.!?]+[.!?]*\s*/g) || [piece];
        let subBuf = '';
        for (const s of subSentences) {
          if ((subBuf.length + s.length) > 1300 && subBuf) {
            chunks.push(subBuf.trim());
            subBuf = s;
          } else {
            subBuf += s;
          }
        }
        if (subBuf.trim()) chunks.push(subBuf.trim());
      } else if ((current.length + piece.length) > 1300 && current) {
        chunks.push(current.trim());
        current = piece;
      } else {
        current = current ? `${current}\n${piece}` : piece;
      }
    }
    if (current.trim()) chunks.push(current.trim());

    let combined = '';
    let detectedLang = sourceLang;
    for (const chunk of chunks) {
      const res = await translateSingleChunk(chunk, targetLang, sourceLang);
      if (res.detectedLang && res.detectedLang !== 'auto') detectedLang = res.detectedLang;
      combined = combined ? `${combined}\n\n${res.translated}` : res.translated;
    }
    return { translated: combined, detectedLang };
  }

  // ================= ARMAZENAMENTO LOCAL NO NAVEGADOR (IndexedDB v2 + FALLBACK) =================
  const AppDB = (() => {
    const DB_NAME = 'PDFStudioDB';
    const SAVED_STORE = 'saved';
    const NOTES_STORE = 'highlights';
    let dbPromise = null;

    function openDb() {
      if (dbPromise) return dbPromise;
      if (typeof indexedDB === 'undefined') {
        dbPromise = Promise.resolve(null);
        return dbPromise;
      }
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, 2);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(SAVED_STORE)) {
              db.createObjectStore(SAVED_STORE, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(NOTES_STORE)) {
              const ns = db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
              ns.createIndex('byDoc', 'docKey', { unique: false });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return dbPromise;
    }

    return { openDb, SAVED_STORE, NOTES_STORE };
  })();

  const SavedStore = (() => {
    const STORE_NAME = AppDB.SAVED_STORE;
    const memoryFallback = new Map();

    async function put(record) {
      const db = await AppDB.openDb();
      if (!db) {
        memoryFallback.set(record.id, record);
        return record;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error || new Error('Erro ao gravar no IndexedDB.'));
      });
    }

    async function getAll() {
      const db = await AppDB.openDb();
      if (!db) {
        return Array.from(memoryFallback.values()).sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const arr = (req.result || []).sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
          resolve(arr);
        };
        req.onerror = () => reject(req.error || new Error('Erro ao ler salvos.'));
      });
    }

    async function get(id) {
      const db = await AppDB.openDb();
      if (!db) return memoryFallback.get(id) || null;
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error('Erro ao abrir salvo.'));
      });
    }

    async function remove(id) {
      const db = await AppDB.openDb();
      if (!db) {
        memoryFallback.delete(id);
        return;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Erro ao excluir salvo.'));
      });
    }

    return { put, getAll, get, remove };
  })();

  const NotesStore = (() => {
    const STORE_NAME = AppDB.NOTES_STORE;
    const memoryFallback = new Map();

    async function put(record) {
      const db = await AppDB.openDb();
      if (!db) {
        memoryFallback.set(record.id, record);
        return record;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error || new Error('Erro ao salvar nota.'));
      });
    }

    async function getByDoc(docKey) {
      const sortFn = (a, b) => (a.page || 0) - (b.page || 0) || (a.createdAt || 0) - (b.createdAt || 0);
      const db = await AppDB.openDb();
      if (!db) {
        return Array.from(memoryFallback.values()).filter(r => r.docKey === docKey).sort(sortFn);
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.indexNames.contains('byDoc')
          ? store.index('byDoc').getAll(docKey)
          : store.getAll();
        req.onsuccess = () => {
          const rows = (req.result || []).filter(r => r.docKey === docKey).sort(sortFn);
          resolve(rows);
        };
        req.onerror = () => reject(req.error || new Error('Erro ao carregar notas.'));
      });
    }

    async function remove(id) {
      const db = await AppDB.openDb();
      if (!db) {
        memoryFallback.delete(id);
        return;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Erro ao excluir nota.'));
      });
    }

    async function clearDoc(docKey) {
      const existing = await getByDoc(docKey);
      const db = await AppDB.openDb();
      if (!db) {
        for (const item of existing) memoryFallback.delete(item.id);
        return;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const item of existing) store.delete(item.id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Erro ao limpar notas.'));
      });
    }

    return { put, getByDoc, remove, clearDoc };
  })();

  // ================= DIVISÃO INTELIGENTE DE FRASES =================
  function splitSentences(text) {
    if (!text || !text.trim()) return [];
    let safe = text.replace(/(\d)\.(\d)/g, '$1__DOT__$2');
    safe = safe.replace(/\b(Fig|Figs|Eq|Eqs|Sec|Tab|Table|Ref|Refs|Vol|No|Dr|Prof|Sr|Sra|pág|pag|ex|etc|vs|al|i\.e|e\.g)\./gi, '$1__ABR__');

    const parts = safe.split(/([.!?]+(?:\s+|\n+|$))/g);
    const out = [];
    let buf = '';
    for (let i = 0; i < parts.length; i++) {
      buf += parts[i];
      if (i % 2 === 1 || i === parts.length - 1) {
        const clean = buf.replace(/__DOT__/g, '.').replace(/__ABR__/g, '.').trim();
        if (clean) out.push(clean);
        buf = '';
      }
    }
    return out;
  }

  // ================= FILTRO DE TEXTO OCULTO / RECORTADO (FormXObject + Clip + Tr=3) =================
  function mulMat(m1, m2) {
    return [
      m1[0] * m2[0] + m1[2] * m2[1],
      m1[1] * m2[0] + m1[3] * m2[1],
      m1[0] * m2[2] + m1[2] * m2[3],
      m1[1] * m2[2] + m1[3] * m2[3],
      m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
      m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
    ];
  }

  function applyPt(m, x, y) {
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  }

  function rectTransform(m, r) {
    const p1 = applyPt(m, r[0], r[1]);
    const p2 = applyPt(m, r[2], r[1]);
    const p3 = applyPt(m, r[2], r[3]);
    const p4 = applyPt(m, r[0], r[3]);
    const xs = [p1[0], p2[0], p3[0], p4[0]];
    const ys = [p1[1], p2[1], p3[1], p4[1]];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  function intersectRect(a, b) {
    return [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  }

  function normChars(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, '');
  }

  function computeVisibleTextRuns(opList, viewport) {
    const visibleRuns = [];
    const clippedRuns = [];
    if (!opList || !window.pdfjsLib || !window.pdfjsLib.OPS) {
      return { visibleRuns, clippedRuns };
    }

    const OPS = window.pdfjsLib.OPS;
    const stack = [];
    let ctm = viewport.transform.slice();
    let clip = [0, 0, viewport.width, viewport.height];
    let tm = [1, 0, 0, 1, 0, 0];
    let tlm = [1, 0, 0, 1, 0, 0];
    let leading = 0;
    let trMode = 0;
    let pendingRectClip = null;

    function recordRun(glyphs) {
      if (!Array.isArray(glyphs) || !glyphs.length) return;
      let raw = '';
      for (const g of glyphs) {
        if (g && typeof g === 'object' && g.unicode) raw += g.unicode;
      }
      const norm = normChars(raw);
      if (!norm) return;

      const full = mulMat(ctm, tm);
      const x = full[4];
      const y = full[5];
      const fontH = Math.max(4, Math.hypot(full[2], full[3]));
      const inside = (trMode !== 3) &&
        (x >= clip[0] - 4 && x <= clip[2] + 4 && y >= clip[1] - fontH * 0.8 && y <= clip[3] + fontH * 0.8);

      const entry = { x, y, norm };
      if (inside) {
        visibleRuns.push(entry);
      } else {
        clippedRuns.push(entry);
      }
    }

    const fnArr = opList.fnArray;
    const argsArr = opList.argsArray;

    for (let i = 0; i < fnArr.length; i++) {
      const fn = fnArr[i];
      const args = argsArr[i];

      if (fn === OPS.save) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), trMode, pendingRectClip: pendingRectClip ? pendingRectClip.slice() : null });
      } else if (fn === OPS.restore) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          trMode = s.trMode;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.transform && args) {
        ctm = mulMat(ctm, args);
      } else if (fn === OPS.beginGroup) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), trMode, pendingRectClip: pendingRectClip ? pendingRectClip.slice() : null });
        if (args && args[0] && Array.isArray(args[0].bbox) && args[0].bbox.length === 4) {
          clip = intersectRect(clip, rectTransform(ctm, args[0].bbox));
        }
        pendingRectClip = null;
      } else if (fn === OPS.endGroup) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          trMode = s.trMode;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.paintFormXObjectBegin) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), trMode, pendingRectClip: null });
        if (args && args[0]) ctm = mulMat(ctm, args[0]);
        if (args && args[1]) {
          const bbox = rectTransform(ctm, args[1]);
          clip = intersectRect(clip, bbox);
        }
        pendingRectClip = null;
      } else if (fn === OPS.paintFormXObjectEnd) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          trMode = s.trMode;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.constructPath && args && Array.isArray(args[0]) && Array.isArray(args[1])) {
        // Detecta clip retangular simples (um único OPS.rectangle)
        if (args[0].length === 1 && args[0][0] === OPS.rectangle && args[1].length >= 4) {
          const [rx, ry, rw, rh] = args[1];
          pendingRectClip = rectTransform(ctm, [rx, ry, rx + rw, ry + rh]);
        } else {
          pendingRectClip = null;
        }
      } else if (fn === OPS.clip || fn === OPS.eoClip) {
        if (pendingRectClip) {
          clip = intersectRect(clip, pendingRectClip);
        }
      } else if (
        fn === OPS.endPath || fn === OPS.stroke || fn === OPS.fill ||
        fn === OPS.eoFill || fn === OPS.fillStroke || fn === OPS.eoFillStroke ||
        fn === OPS.closeStroke || fn === OPS.closeFillStroke || fn === OPS.closeEOFillStroke
      ) {
        pendingRectClip = null;
      } else if (fn === OPS.beginText) {
        tm = [1, 0, 0, 1, 0, 0];
        tlm = [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.setTextMatrix && args) {
        tm = args.slice();
        tlm = args.slice();
      } else if (fn === OPS.moveText && args) {
        tlm = mulMat(tlm, [1, 0, 0, 1, args[0], args[1]]);
        tm = tlm.slice();
      } else if (fn === OPS.setLeading && args) {
        leading = args[0];
      } else if (fn === OPS.setLeadingMoveText && args) {
        leading = -args[1];
        tlm = mulMat(tlm, [1, 0, 0, 1, args[0], args[1]]);
        tm = tlm.slice();
      } else if (fn === OPS.nextLine) {
        tlm = mulMat(tlm, [1, 0, 0, 1, 0, -leading]);
        tm = tlm.slice();
      } else if (fn === OPS.setTextRenderingMode && args) {
        trMode = args[0];
      } else if ((fn === OPS.showText || fn === OPS.showSpacedText) && args) {
        recordRun(args[0]);
      } else if (fn === OPS.nextLineShowText && args) {
        tlm = mulMat(tlm, [1, 0, 0, 1, 0, -leading]);
        tm = tlm.slice();
        recordRun(args[0]);
      } else if (fn === OPS.nextLineSetSpacingShowText && args) {
        tlm = mulMat(tlm, [1, 0, 0, 1, 0, -leading]);
        tm = tlm.slice();
        recordRun(args[2]);
      }
    }

    return { visibleRuns, clippedRuns };
  }

  function isItemOccludedByClip(ix, iy, iw, str, visibleRuns, clippedRuns, scale) {
    if (!clippedRuns.length) return false;
    const itemNorm = normChars(str);
    if (!itemNorm) return false;

    const tolY = Math.max(6, 6 * scale);
    const tolX = Math.max(38, 38 * scale);
    const probe = itemNorm.slice(0, Math.min(8, itemNorm.length));

    let bestVisDist = Infinity;
    for (const vr of visibleRuns) {
      const dy = Math.abs(vr.y - iy);
      if (dy > tolY) continue;
      const dx = Math.abs(vr.x - ix);
      const nearX = dx <= tolX || (vr.x >= ix - 12 && vr.x <= ix + iw + 24);
      if (nearX) {
        const match = probe.length < 3 || vr.norm.includes(probe) || itemNorm.includes(vr.norm.slice(0, Math.min(8, vr.norm.length)));
        if (match) {
          const dist = Math.hypot(dx, dy);
          if (dist < bestVisDist) bestVisDist = dist;
        }
      }
    }

    let bestClipDist = Infinity;
    for (const cr of clippedRuns) {
      const dy = Math.abs(cr.y - iy);
      if (dy > tolY) continue;
      const dx = Math.abs(cr.x - ix);
      const nearX = dx <= tolX || (cr.x >= ix - 12 && cr.x <= ix + iw + 24);
      if (nearX) {
        const match = probe.length < 3 || cr.norm.includes(probe) || itemNorm.includes(cr.norm.slice(0, Math.min(8, cr.norm.length)));
        if (match) {
          const dist = Math.hypot(dx, dy);
          if (dist < bestClipDist) bestClipDist = dist;
        }
      }
    }

    if (bestClipDist === Infinity) return false;
    if (bestVisDist === Infinity) return true;
    // Se existe um run visível e um run recortado muito próximos (ex: legenda duplicada dentro do FormXObject),
    // descarta o item que casa exatamente mais perto do run recortado
    return bestClipDist + 1.5 < bestVisDist;
  }

  // ================= DETECÇÃO REAL DE FONTES EMBUTIDAS =================
  function inferFontInfo(fontKey, styleObj, page) {
    let realName = '';
    if (page && page.commonObjs && fontKey) {
      try {
        const fontObj = page.commonObjs.get(fontKey);
        if (fontObj && fontObj.name) realName = String(fontObj.name);
      } catch (_) {}
    }
    const meta = `${realName} ${fontKey || ''} ${(styleObj && styleObj.fontFamily) || ''}`;

    let fontFamilyHint = 'sans';
    if (/palladio|palatino|book\s*antiqua|pagella/i.test(meta)) {
      fontFamilyHint = 'palatino';
    } else if (/georgia/i.test(meta)) {
      fontFamilyHint = 'georgia';
    } else if (/times|nimbusrom|cmr|libertin|garamond|cambria|minion|serif|roman/i.test(meta)) {
      fontFamilyHint = 'times';
    } else if (/calibri|carlito/i.test(meta)) {
      fontFamilyHint = 'calibri';
    }

    const isBold = /bold|black|heavy|demi|semibold|\bbx\b|cmbx|700|800/i.test(meta);
    const isItalic = /ital|obliq|slant|cmti/i.test(meta);
    const isSerif = fontFamilyHint === 'palatino' || fontFamilyHint === 'times' || fontFamilyHint === 'georgia';

    return { fontFamilyHint, isBold, isItalic, isSerif };
  }

  // ================= AMOSTRAGEM DE COR REAL DO FUNDO NO CANVAS =================
  function sampleBlockColors(blocks, canvas, dpr) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const cw = canvas.width;
    const ch = canvas.height;
    if (!cw || !ch) return;

    for (const blk of blocks) {
      const b = blk.unionBox;
      if (!b) continue;

      const x0 = Math.max(0, Math.min(cw - 1, Math.floor(b.x * cw)));
      const y0 = Math.max(0, Math.min(ch - 1, Math.floor(b.y * ch)));
      const x1 = Math.max(x0, Math.min(cw - 1, Math.floor((b.x + b.w) * cw)));
      const y1 = Math.max(y0, Math.min(ch - 1, Math.floor((b.y + b.h) * ch)));
      const pad = Math.max(2, Math.round(3 * dpr));

      const pts = [
        [Math.max(0, x0 - pad), Math.max(0, y0 - pad)],
        [Math.min(cw - 1, x1 + pad), Math.max(0, y0 - pad)],
        [Math.max(0, x0 - pad), Math.min(ch - 1, y1 + pad)],
        [Math.min(cw - 1, x1 + pad), Math.min(ch - 1, y1 + pad)],
        [Math.floor((x0 + x1) / 2), Math.max(0, y0 - pad)],
        [Math.floor((x0 + x1) / 2), Math.min(ch - 1, y1 + pad)]
      ];

      const samples = [];
      for (const [px, py] of pts) {
        try {
          const d = ctx.getImageData(px, py, 1, 1).data;
          samples.push({ r: d[0], g: d[1], b: d[2], lum: relativeLuminance(d[0], d[1], d[2]) });
        } catch (_) {}
      }

      if (!samples.length) {
        blk.isPaper = true;
        blk.bgColor = '#ffffff';
        blk.inkColor = '#111111';
        continue;
      }

      samples.sort((a, b2) => a.lum - b2.lum);
      const chosen = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.72))];
      const nearWhite = chosen.r >= 236 && chosen.g >= 236 && chosen.b >= 236;
      blk.isPaper = nearWhite;
      blk.bgColor = nearWhite ? '#ffffff' : rgbToCss(chosen.r, chosen.g, chosen.b);
      blk.inkColor = chosen.lum < 0.42 ? '#ffffff' : '#111111';
    }
  }

  // ================= EXTRAÇÃO DE BLOCOS PDF (CLIP + FONTES REAIS + COLUNAS) =================
  function extractPageBlocks(textContent, viewport, skipHeaders, page, opList) {
    const W = viewport.width;
    const H = viewport.height;
    const styles = textContent.styles || {};
    const { visibleRuns, clippedRuns } = computeVisibleTextRuns(opList, viewport);
    const fontInfoCache = new Map();
    const rawItems = [];

    for (const item of textContent.items) {
      const str = (item.str || '').replace(/\u00a0/g, ' ');
      if (!str.trim()) continue;

      const m = window.pdfjsLib.Util.transform(viewport.transform, item.transform);
      if (Math.abs(m[1]) > Math.abs(m[0]) * 0.75) continue;

      const fontH = Math.max(6, Math.hypot(m[2], m[3]));
      const w = Math.max(2, (item.width || 0) * viewport.scale);
      const x = m[4];
      const baselineY = m[5];
      const y = baselineY - fontH * 0.85;

      if (x + w < 0 || x > W || y + fontH < 0 || y > H) continue;

      // Remove texto oculto/recortado dentro de FormXObject ou Tr=3 (resolve 01_Calabuig pág. 5!)
      if (clippedRuns.length && isItemOccludedByClip(x, baselineY, w, str, visibleRuns, clippedRuns, viewport.scale)) {
        continue;
      }

      const fontKey = item.fontName || '';
      let fInfo = fontInfoCache.get(fontKey);
      if (!fInfo) {
        fInfo = inferFontInfo(fontKey, styles[fontKey], page);
        fontInfoCache.set(fontKey, fInfo);
      }

      rawItems.push({
        str,
        x,
        y,
        w,
        h: fontH,
        right: x + w,
        bottom: y + fontH,
        cy: y + fontH * 0.5,
        fontFamilyHint: fInfo.fontFamilyHint,
        isBold: fInfo.isBold,
        isItalic: fInfo.isItalic,
        isSerif: fInfo.isSerif
      });
    }

    if (!rawItems.length) return [];

    const sortedH = rawItems.map(i => i.h).sort((a, b) => a - b);
    const medH = sortedH[Math.floor(sortedH.length / 2)] || 12;

    // 1. Bandas horizontais por Y
    rawItems.sort((a, b) => a.cy - b.cy || a.x - b.x);
    const yBands = [];
    for (const it of rawItems) {
      const last = yBands[yBands.length - 1];
      if (last && Math.abs(it.cy - last.cy) <= Math.max(4, Math.min(it.h, last.h) * 0.48)) {
        last.items.push(it);
        last.cy = (last.cy * (last.items.length - 1) + it.cy) / last.items.length;
      } else {
        yBands.push({ cy: it.cy, h: it.h, items: [it] });
      }
    }

    // 2. Separação inteligente de colunas e sidebar lateral
    const midX = W * 0.5;
    const gutterTol = Math.max(16, medH * 2.2);
    const lines = [];
    let pairedCenterBands = 0;

    for (const band of yBands) {
      band.items.sort((a, b) => a.x - b.x);
      const segments = [];
      let curSeg = [band.items[0]];

      for (let i = 1; i < band.items.length; i++) {
        const prev = band.items[i - 1];
        const curr = band.items[i];
        const gap = curr.x - prev.right;
        const crossesCenter = prev.right <= midX + W * 0.05 && curr.x >= midX - W * 0.05;
        const isSidebarGap = prev.right < W * 0.32 && gap > Math.max(10, Math.min(prev.h, curr.h) * 1.45);

        if ((gap > gutterTol && (crossesCenter || gap > W * 0.08)) || isSidebarGap) {
          segments.push(curSeg);
          curSeg = [curr];
        } else {
          curSeg.push(curr);
        }
      }
      segments.push(curSeg);

      const bandLines = [];
      for (const seg of segments) {
        let text = '';
        let minX = Infinity, minY = Infinity, maxR = -Infinity, maxB = -Infinity, hSum = 0;
        let boldChars = 0, italicChars = 0, serifChars = 0, totalChars = 0;
        const hintCounts = Object.create(null);

        for (let j = 0; j < seg.length; j++) {
          const it = seg[j];
          if (j > 0) {
            const gap = it.x - seg[j - 1].right;
            if (gap > it.h * 0.16 && !text.endsWith(' ') && !it.str.startsWith(' ')) {
              text += ' ';
            }
          }
          text += it.str;
          const len = it.str.trim().length;
          totalChars += len;
          if (it.isBold) boldChars += len;
          if (it.isItalic) italicChars += len;
          if (it.isSerif) serifChars += len;
          hintCounts[it.fontFamilyHint] = (hintCounts[it.fontFamilyHint] || 0) + len;

          if (it.x < minX) minX = it.x;
          if (it.y < minY) minY = it.y;
          if (it.right > maxR) maxR = it.right;
          if (it.bottom > maxB) maxB = it.bottom;
          hSum += it.h;
        }

        text = text.replace(/\s+/g, ' ').trim();
        if (!text) continue;

        const avgH = hSum / seg.length;

        if (skipHeaders) {
          const isExtremeTop = minY < H * 0.062;
          const isExtremeBottom = maxB > H * 0.935;
          const isShortMeta = text.length < 105 && !/[a-z]{4,}\.\s+[A-Z]/.test(text);
          const isPageNum = /^\d{1,4}(\s*(of|de|\/)\s*\d{1,4})?$/i.test(text);
          if (isPageNum || ((isExtremeTop || isExtremeBottom) && isShortMeta)) {
            continue;
          }
        }

        let dominantHint = 'sans';
        let bestCount = -1;
        for (const [hint, count] of Object.entries(hintCounts)) {
          if (count > bestCount) { bestCount = count; dominantHint = hint; }
        }

        bandLines.push({
          text,
          col: 'full',
          x: minX,
          y: minY,
          w: maxR - minX,
          h: avgH,
          right: maxR,
          bottom: maxB,
          fontFamilyHint: dominantHint,
          isBold: totalChars > 0 && boldChars / totalChars >= 0.55,
          isItalic: totalChars > 0 && italicChars / totalChars >= 0.55,
          isSerif: totalChars > 0 && serifChars / totalChars >= 0.5
        });
      }

      const bodyOnBand = bandLines.find(l => l.x >= W * 0.20 && l.right > W * 0.62);
      const hasCenterPair = bandLines.length === 2 &&
        bandLines[0].right <= midX + W * 0.03 && bandLines[0].w > W * 0.22 &&
        bandLines[1].x >= midX - W * 0.03 && bandLines[1].w > W * 0.22;

      if (hasCenterPair) pairedCenterBands++;

      for (const bl of bandLines) {
        if (bodyOnBand && bl !== bodyOnBand && bl.right <= bodyOnBand.x - 4 && bl.w < W * 0.26) {
          bl.col = 'sidebar';
        } else if (bl.right <= midX + W * 0.035 && bl.x < W * 0.25 && bl.w < W * 0.48) {
          bl.col = 'left';
        } else if (bl.x >= midX - W * 0.035 && bl.w < W * 0.48) {
          bl.col = 'right';
        }
        lines.push(bl);
      }
    }

    if (!lines.length) return [];

    const sidebarLines = lines.filter(l => l.col === 'sidebar');
    if (sidebarLines.length >= 2) {
      const sbMaxRight = Math.max(...sidebarLines.map(l => l.right)) + 10;
      for (const l of lines) {
        if (l.col !== 'sidebar' && l.right <= sbMaxRight && l.w < W * 0.26) {
          l.col = 'sidebar';
        }
      }
    }

    const hasTwoColumns = pairedCenterBands >= 6;
    const mainLines = lines.filter(l => l.col !== 'sidebar');
    const deferredSidebar = lines.filter(l => l.col === 'sidebar');

    let orderedLines = [];
    if (!hasTwoColumns) {
      orderedLines = mainLines.map(l => ({ ...l, col: 'full' }));
    } else {
      let leftZone = [];
      let rightZone = [];

      const flushZone = () => {
        if (leftZone.length) {
          leftZone.sort((a, b) => a.y - b.y);
          orderedLines.push(...leftZone);
          leftZone = [];
        }
        if (rightZone.length) {
          rightZone.sort((a, b) => a.y - b.y);
          orderedLines.push(...rightZone);
          rightZone = [];
        }
      };

      for (const line of mainLines) {
        if (line.col === 'full') {
          flushZone();
          orderedLines.push(line);
        } else if (line.col === 'left') {
          leftZone.push(line);
        } else {
          rightZone.push(line);
        }
      }
      flushZone();
    }

    if (deferredSidebar.length) {
      deferredSidebar.sort((a, b) => a.y - b.y);
      orderedLines.push(...deferredSidebar);
    }

    // 3. Agrupamento em blocos lógicos preservando métricas tipográficas
    const blocks = [];
    let cur = null;

    function pushBlock() {
      if (!cur) return;
      const joined = cur.text.replace(/\s+/g, ' ').trim();
      if (joined) {
        const bx0 = Math.min(...cur.lines.map(l => l.x));
        const by0 = Math.min(...cur.lines.map(l => l.y));
        const bx1 = Math.max(...cur.lines.map(l => l.right));
        const by1 = Math.max(...cur.lines.map(l => l.bottom));

        const hs = cur.lines.map(l => l.h).sort((a, b) => a - b);
        const blockFontH = hs[Math.floor(hs.length / 2)] || medH;

        let lineHeightRatio = 1.24;
        if (cur.lines.length >= 2) {
          const pitches = [];
          for (let i = 1; i < cur.lines.length; i++) {
            const p = cur.lines[i].y - cur.lines[i - 1].y;
            if (p > blockFontH * 0.8 && p < blockFontH * 2.1) pitches.push(p);
          }
          if (pitches.length) {
            const avgPitch = pitches.reduce((a, b) => a + b, 0) / pitches.length;
            lineHeightRatio = Math.max(1.08, Math.min(1.48, avgPitch / blockFontH));
          }
        }

        const boldLines = cur.lines.filter(l => l.isBold).length;
        const italicLines = cur.lines.filter(l => l.isItalic).length;
        const serifLines = cur.lines.filter(l => l.isSerif).length;
        const hintCounts = Object.create(null);
        for (const l of cur.lines) {
          hintCounts[l.fontFamilyHint] = (hintCounts[l.fontFamilyHint] || 0) + l.text.length;
        }
        let dominantHint = 'sans';
        let bestHintCount = -1;
        for (const [hint, count] of Object.entries(hintCounts)) {
          if (count > bestHintCount) { bestHintCount = count; dominantHint = hint; }
        }

        blocks.push({
          id: blocks.length,
          original: joined,
          translated: '',
          sentences: [],
          status: 'pending',
          isPaper: true,
          bgColor: '#ffffff',
          inkColor: '#111111',
          fontSizeRatio: blockFontH / H,
          lineHeightRatio,
          fontFamilyHint: dominantHint,
          isBold: boldLines / cur.lines.length >= 0.55,
          isItalic: italicLines / cur.lines.length >= 0.55,
          isSerif: serifLines / cur.lines.length >= 0.5,
          unionBox: {
            x: Math.max(0, (bx0 - 2) / W),
            y: Math.max(0, (by0 - 1) / H),
            w: Math.min(1, (bx1 - bx0 + 5) / W),
            h: Math.min(1, (by1 - by0 + 3) / H)
          },
          boxes: cur.lines.map(l => ({
            x: Math.max(0, (l.x - 2.5) / W),
            y: Math.max(0, (l.y - 2.5) / H),
            w: Math.min(1, (l.w + 5) / W),
            h: Math.min(1, (l.h + 5) / H)
          }))
        });
      }
      cur = null;
    }

    for (const line of orderedLines) {
      if (!cur) {
        cur = { col: line.col, minX: line.x, h: line.h, bottom: line.bottom, text: line.text, lines: [line] };
        continue;
      }

      const vGap = line.y - cur.bottom;
      const sameCol = line.col === cur.col;
      const similarFont = Math.abs(line.h - cur.h) <= Math.max(2.2, cur.h * 0.24);
      const closeVertically = vGap >= -cur.h * 0.5 && vGap <= Math.max(cur.h * 0.92, medH * 0.95);
      const isNewParagraphIndent = (line.x - cur.minX) > cur.h * 1.15 && /[.!?:;»”"]$/.test(cur.text);
      const looksLikeHeading = cur.lines.length <= 2 && cur.text.length < 90 && !/[.,;]$/.test(cur.text) && vGap > cur.h * 0.45;
      const tooLong = cur.text.length > 880 && /[.!?]$/.test(cur.text);

      if (sameCol && similarFont && closeVertically && !isNewParagraphIndent && !looksLikeHeading && !tooLong) {
        if (/[\p{L}\d][-‐‑]$/u.test(cur.text) && /^[\p{L}\d]/u.test(line.text)) {
          cur.text = cur.text.slice(0, -1) + line.text;
        } else {
          cur.text += ' ' + line.text;
        }
        cur.bottom = Math.max(cur.bottom, line.bottom);
        cur.minX = Math.min(cur.minX, line.x);
        cur.lines.push(line);
      } else {
        pushBlock();
        cur = { col: line.col, minX: line.x, h: line.h, bottom: line.bottom, text: line.text, lines: [line] };
      }
    }
    pushBlock();

    return blocks;
  }

  // ================= CAMADA GOOGLE LENS OTIMIZADA SOBRE O PDF =================
  function renderLensLayer(blocks) {
    els.pdfLensLayer.innerHTML = '';
    if (!blocks || !blocks.length || !state.stageHeight) return;

    const frag = document.createDocumentFragment();
    for (const blk of blocks) {
      const wrap = document.createElement('div');
      wrap.className = 'pdf-lens-block';
      wrap.dataset.blockIdx = String(blk.id);
      frag.appendChild(wrap);
    }
    els.pdfLensLayer.appendChild(frag);

    for (const blk of blocks) {
      if (blk.status === 'done') populateLensBlock(blk);
    }
  }

  function populateLensBlock(blk) {
    const wrap = els.pdfLensLayer.querySelector(`.pdf-lens-block[data-block-idx="${blk.id}"]`);
    if (!wrap || blk.status !== 'done' || !blk.unionBox || !state.stageHeight) return;

    wrap.innerHTML = '';

    for (const box of blk.boxes) {
      const mask = document.createElement('div');
      mask.className = 'pdf-lens-mask' + (blk.isPaper ? ' is-paper' : '');
      mask.style.left = `${(box.x * 100).toFixed(3)}%`;
      mask.style.top = `${(box.y * 100).toFixed(3)}%`;
      mask.style.width = `${(box.w * 100).toFixed(3)}%`;
      mask.style.height = `${(box.h * 100).toFixed(3)}%`;
      if (!blk.isPaper) mask.style.background = blk.bgColor;
      mask.dataset.blockIdx = String(blk.id);
      wrap.appendChild(mask);
    }

    const u = blk.unionBox;
    const textEl = document.createElement('div');
    textEl.className = 'pdf-lens-text' + (blk.isPaper ? ' is-paper' : '');
    textEl.dataset.blockIdx = String(blk.id);
    textEl.style.left = `${(u.x * 100).toFixed(3)}%`;
    textEl.style.top = `${(u.y * 100).toFixed(3)}%`;
    textEl.style.width = `${(u.w * 100).toFixed(3)}%`;

    const boxHeightPx = u.h * state.stageHeight;
    const maxHeightPx = Math.max(boxHeightPx + 1.5, boxHeightPx * 1.03);
    textEl.style.maxHeight = `${Math.ceil(maxHeightPx)}px`;

    const baseFontPx = Math.max(7.5, blk.fontSizeRatio * state.stageHeight * getLensFontScale());
    let fontPx = baseFontPx;
    let lineH = blk.lineHeightRatio || 1.2;

    textEl.style.fontFamily = getBlockFontFamily(blk);
    textEl.style.fontWeight = blk.isBold ? '700' : '400';
    textEl.style.fontStyle = blk.isItalic ? 'italic' : 'normal';
    textEl.style.fontSize = `${fontPx.toFixed(2)}px`;
    textEl.style.lineHeight = String(lineH.toFixed(2));
    if (!blk.isPaper) textEl.style.color = blk.inkColor;

    blk.sentences.forEach((sent, sIdx) => {
      const sp = document.createElement('span');
      sp.className = 'pdf-lens-sent';
      sp.dataset.blockIdx = String(blk.id);
      sp.dataset.sentIdx = String(sIdx);
      sp.textContent = sent + ' ';
      textEl.appendChild(sp);
    });

    wrap.appendChild(textEl);

    const minFontPx = Math.max(6.8, baseFontPx * 0.68);
    let guard = 0;
    while (textEl.scrollHeight > maxHeightPx + 1.5 && fontPx > minFontPx && guard < 10) {
      fontPx *= 0.93;
      lineH = Math.max(1.06, lineH - 0.03);
      textEl.style.fontSize = `${fontPx.toFixed(2)}px`;
      textEl.style.lineHeight = String(lineH.toFixed(2));
      guard++;
    }
  }

  // ================= RENDERIZAÇÃO DO PDF + EXTRAÇÃO =================
  async function renderPdfPage(pageNum, autoStartSpeech = false) {
    if (!state.pdfDoc) return;

    const targetPage = Math.max(1, Math.min(state.totalPages, pageNum));
    state.currentPage = targetPage;
    state.pageSessionId++;
    state.prefetchToken++;
    const session = state.pageSessionId;

    stopSpeech(false);
    state.activeBlockIdx = -1;
    state.activeSentIdx = -1;
    updatePageNavUI();
    setStatus(`Carregando pág. ${targetPage}/${state.totalPages}…`, 'busy');

    try {
      const page = await state.pdfDoc.getPage(targetPage);
      if (session !== state.pageSessionId) return;

      const baseViewport = page.getViewport({ scale: 1 });
      if (state.zoomMode === 'fit') {
        const availW = Math.max(260, els.pdfScrollArea.clientWidth - 40);
        state.scale = Math.max(0.55, Math.min(2.6, availW / baseViewport.width));
      }

      const viewport = page.getViewport({ scale: state.scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (state.renderTask) {
        try { state.renderTask.cancel(); } catch (_) {}
      }

      const canvas = els.pdfCanvas;
      const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
      const cssW = Math.floor(viewport.width);
      const cssH = Math.floor(viewport.height);
      state.stageWidth = cssW;
      state.stageHeight = cssH;

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      els.pdfStage.style.width = `${cssW}px`;
      els.pdfStage.style.height = `${cssH}px`;
      els.pdfEmptyState.hidden = true;
      els.pdfStageWrap.hidden = false;
      els.btnRetranslate.hidden = false;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.renderTask = page.render({ canvasContext: ctx, viewport });
      await state.renderTask.promise;
      state.renderTask = null;

      if (session !== state.pageSessionId) return;

      let pageData = state.pageCache.get(targetPage);
      if (!pageData) {
        const [opList, textContent] = await Promise.all([
          page.getOperatorList(),
          page.getTextContent()
        ]);
        if (session !== state.pageSessionId) return;
        const blocks = extractPageBlocks(textContent, viewport, cfg.skipHeaders, page, opList);
        sampleBlockColors(blocks, canvas, dpr);
        pageData = { blocks, detectedLang: 'auto', completed: blocks.length === 0, colorsSampled: true };
        state.pageCache.set(targetPage, pageData);
      } else if (!pageData.colorsSampled) {
        sampleBlockColors(pageData.blocks, canvas, dpr);
        pageData.colorsSampled = true;
      }

      renderPdfOverlay(pageData.blocks);
      renderLensLayer(pageData.blocks);
      renderTranslationBlocks(pageData.blocks, els.transContainer);
      updatePageProgress(pageData);
      els.pdfScrollArea.scrollTop = 0;
      els.transScrollArea.scrollTop = 0;

      if (!els.imagesDrawer.hidden) {
        loadImagesDrawer();
      }

      if (!pageData.blocks.length) {
        setStatus(`Pág. ${targetPage} sem texto selecionável`, 'ok');
        els.transContainer.innerHTML = '';
        const msg = document.createElement('div');
        msg.className = 'trans-placeholder';
        msg.textContent = `A página ${targetPage} não possui texto selecionável (pode ser capa, figura ou página escaneada).`;
        els.transContainer.appendChild(msg);

        if (autoStartSpeech && cfg.autoPage && targetPage < state.totalPages) {
          setTimeout(() => {
            if (session === state.pageSessionId) renderPdfPage(targetPage + 1, true);
          }, 900);
        }
        return;
      }

      if (!pageData.completed) {
        translatePageDynamically(targetPage, pageData, session, autoStartSpeech);
      } else {
        if (pageData.detectedLang && pageData.detectedLang !== 'auto') {
          els.langChip.textContent = `${pageData.detectedLang.toUpperCase()} → ${cfg.targetLang.toUpperCase()}`;
          els.langChip.hidden = false;
        }
        setStatus(`Página ${targetPage}/${state.totalPages} pronta`, 'ok');
        syncCurrentPageToTxt(pageData);
        if (autoStartSpeech) speakBlockSentence(0, 0);
        prefetchNextPage(targetPage + 1);
      }
    } catch (err) {
      if (err && err.name === 'RenderingCancelledException') return;
      console.error(err);
      setStatus(`Erro na página ${targetPage}`, 'error');
      toast('Erro ao renderizar página: ' + err.message);
    }
  }

  function renderPdfOverlay(blocks) {
    const frag = document.createDocumentFragment();
    for (const blk of blocks) {
      const grp = document.createElement('div');
      grp.className = 'pdf-block-group' + (blk.status === 'translating' ? ' translating' : '');
      grp.dataset.blockIdx = String(blk.id);

      for (const b of blk.boxes) {
        const box = document.createElement('div');
        box.className = 'pdf-line-box';
        box.style.left = `${(b.x * 100).toFixed(3)}%`;
        box.style.top = `${(b.y * 100).toFixed(3)}%`;
        box.style.width = `${(b.w * 100).toFixed(3)}%`;
        box.style.height = `${(b.h * 100).toFixed(3)}%`;
        box.title = 'Clique para ouvir a partir deste bloco';
        box.dataset.blockIdx = String(blk.id);
        grp.appendChild(box);
      }
      frag.appendChild(grp);
    }
    els.pdfOverlay.innerHTML = '';
    els.pdfOverlay.appendChild(frag);
  }

  function renderTranslationBlocks(blocks, container) {
    const frag = document.createDocumentFragment();
    for (const blk of blocks) {
      frag.appendChild(createBlockElement(blk));
    }
    container.innerHTML = '';
    container.appendChild(frag);
  }

  function createBlockElement(blk) {
    const el = document.createElement('article');
    el.className = 'trans-block' + (blk.status !== 'done' ? ' pending' : '');
    el.dataset.blockIdx = String(blk.id);
    populateBlockElement(el, blk);
    return el;
  }

  function populateBlockElement(el, blk) {
    el.innerHTML = '';
    el.classList.toggle('pending', blk.status !== 'done');

    if (blk.status === 'done') {
      const p = document.createElement('div');
      blk.sentences.forEach((sent, sIdx) => {
        const sp = document.createElement('span');
        sp.className = 'sentence';
        sp.dataset.blockIdx = String(blk.id);
        sp.dataset.sentIdx = String(sIdx);
        sp.textContent = sent + ' ';
        sp.title = 'Clique para ouvir a partir desta frase';
        p.appendChild(sp);
      });
      el.appendChild(p);

      if (cfg.showOriginal && blk.original) {
        const orig = document.createElement('div');
        orig.className = 'block-original';
        orig.textContent = blk.original;
        el.appendChild(orig);
      }

      applyHighlightsToBlockElement(el, blk);
    } else if (blk.status === 'error') {
      const errDiv = document.createElement('div');
      errDiv.style.color = 'var(--danger)';
      errDiv.style.fontSize = '0.8em';
      errDiv.textContent = 'Falha ao traduzir este bloco. Clique em ↻ para tentar novamente.';
      el.appendChild(errDiv);
    } else {
      const skel = document.createElement('div');
      skel.className = 'block-skeleton';
      skel.innerHTML = '<div class="skel-line"></div><div class="skel-line short"></div>';
      el.appendChild(skel);
    }
  }

  function updateSingleBlockUI(blk) {
    const container = state.mode === 'pdf' ? els.transContainer : els.quickTextOutput;
    const blockEl = container.querySelector(`.trans-block[data-block-idx="${blk.id}"]`);
    if (blockEl) populateBlockElement(blockEl, blk);

    if (state.mode === 'pdf') {
      if (blk.status === 'done') populateLensBlock(blk);
      const pdfGrp = els.pdfOverlay.querySelector(`.pdf-block-group[data-block-idx="${blk.id}"]`);
      if (pdfGrp) pdfGrp.classList.toggle('translating', blk.status === 'translating');
    }
  }

  function updatePageProgress(pageData) {
    const total = pageData.blocks.length;
    const done = pageData.blocks.filter(b => b.status === 'done').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    els.progressFill.style.width = `${pct}%`;
    els.pageProgressMeta.textContent = total ? `${done}/${total} blocos` : '';
  }

  // ================= TRADUÇÃO DINÂMICA EM TEMPO REAL + PREFETCH =================
  async function translatePageDynamically(pageNum, pageData, session, autoStartSpeech) {
    const blocks = pageData.blocks;
    for (const b of blocks) {
      if (b.status === 'translating') b.status = 'pending';
    }

    const CONCURRENCY = 2;
    let nextToFetch = 0;
    let speechStarted = false;

    if (autoStartSpeech && blocks[0] && blocks[0].status === 'done' && blocks[0].sentences.length) {
      speechStarted = true;
      speakBlockSentence(0, 0);
    }

    setStatus(`Traduzindo pág. ${pageNum} em tempo real…`, 'busy');

    async function worker() {
      while (nextToFetch < blocks.length) {
        if (session !== state.pageSessionId) return;
        const idx = nextToFetch++;
        const blk = blocks[idx];
        if (blk.status === 'done') continue;

        blk.status = 'translating';
        if (state.currentPage === pageNum) updateSingleBlockUI(blk);

        try {
          const res = await translateDirect(blk.original, cfg.targetLang, 'auto');

          if (session !== state.pageSessionId) return;

          blk.translated = (res.translated || '').trim();
          blk.sentences = splitSentences(blk.translated);
          blk.status = 'done';

          if (res.detectedLang && res.detectedLang !== 'auto') {
            if (blk.original.length >= 55 || pageData.detectedLang === 'auto') {
              pageData.detectedLang = res.detectedLang;
              if (state.currentPage === pageNum) {
                els.langChip.textContent = `${res.detectedLang.toUpperCase()} → ${cfg.targetLang.toUpperCase()}`;
                els.langChip.hidden = false;
              }
            }
          }
        } catch (_) {
          blk.status = 'error';
          blk.translated = blk.original;
          blk.sentences = splitSentences(blk.original);
        }

        if (state.currentPage === pageNum) {
          updateSingleBlockUI(blk);
          updatePageProgress(pageData);

          if (autoStartSpeech && !speechStarted && idx === 0 && blk.sentences.length) {
            speechStarted = true;
            speakBlockSentence(0, 0);
          } else if (state.isSpeaking && !state.isPaused && state.waitingForBlockIdx === idx) {
            state.waitingForBlockIdx = -1;
            playCurrentStep(state.playSessionId);
          }
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, blocks.length) }, () => worker()));

    if (session !== state.pageSessionId) return;
    pageData.completed = true;
    updatePageProgress(pageData);
    syncCurrentPageToTxt(pageData);

    if (!state.isSpeaking) {
      setStatus(`Pág. ${pageNum}/${state.totalPages} traduzida`, 'ok');
    }

    if (autoStartSpeech && !speechStarted) {
      const firstReady = blocks.findIndex(b => b.sentences.length > 0);
      if (firstReady >= 0) speakBlockSentence(firstReady, 0);
    }

    prefetchNextPage(pageNum + 1);
  }

  async function prefetchNextPage(nextPageNum) {
    if (!state.pdfDoc || nextPageNum > state.totalPages || state.exportActive) return;
    const existing = state.pageCache.get(nextPageNum);
    if (existing && existing.completed) return;

    const docRef = state.pdfDoc;
    const token = ++state.prefetchToken;

    try {
      let pageData = existing;
      if (!pageData) {
        const page = await docRef.getPage(nextPageNum);
        if (state.pdfDoc !== docRef || token !== state.prefetchToken) return;

        const viewport = page.getViewport({ scale: state.scale || 1.2 });
        const [opList, textContent] = await Promise.all([
          page.getOperatorList(),
          page.getTextContent()
        ]);
        if (state.pdfDoc !== docRef || token !== state.prefetchToken) return;

        const blocks = extractPageBlocks(textContent, viewport, cfg.skipHeaders, page, opList);
        pageData = { blocks, detectedLang: 'auto', completed: blocks.length === 0, colorsSampled: false };
        state.pageCache.set(nextPageNum, pageData);
      }

      for (const blk of pageData.blocks) {
        if (state.pdfDoc !== docRef || token !== state.prefetchToken) return;
        if (blk.status === 'done') continue;
        blk.status = 'translating';
        try {
          const res = await translateDirect(blk.original, cfg.targetLang, 'auto');
          if (state.pdfDoc !== docRef || token !== state.prefetchToken) {
            blk.status = 'pending';
            return;
          }
          blk.translated = (res.translated || '').trim();
          blk.sentences = splitSentences(blk.translated);
          blk.status = 'done';
          if (res.detectedLang && res.detectedLang !== 'auto' && (blk.original.length >= 55 || pageData.detectedLang === 'auto')) {
            pageData.detectedLang = res.detectedLang;
          }
        } catch (_) {
          blk.status = 'pending';
          return;
        }
      }
      pageData.completed = true;
    } catch (_) {}
  }

  function syncCurrentPageToTxt() {
    // Versão 100% HTML: dados permanecem apenas na memória/IndexedDB do navegador
  }

  // ================= EXPORTAÇÃO VETORIAL NÃO-BLOQUEANTE (BAIXAR / SALVAR) =================
  function updateExportProgress(text, pct) {
    const safePct = Math.max(0, Math.min(100, Math.round(pct)));
    els.exportProgressBar.hidden = false;
    els.exportProgressText.textContent = text;
    els.exportProgressFill.style.width = `${safePct}%`;
    els.exportProgressPct.textContent = `${safePct}%`;
  }

  function hideExportProgress() {
    els.exportProgressBar.hidden = true;
    els.exportProgressFill.style.width = '0%';
    els.exportProgressPct.textContent = '0%';
  }

  function triggerBrowserDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'traduzido.pdf';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  }

  function openExportDialog(exportMode) {
    if (state.exportActive) {
      toast('Já existe um PDF sendo preparado em segundo plano. Aguarde ou clique em ✕.');
      return;
    }

    if (state.mode === 'text') {
      const txt = getCurrentTranslatedText();
      if (!txt) return toast('Nenhuma tradução disponível.');
      if (exportMode === 'download') {
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        triggerBrowserDownload(url, 'traducao.txt');
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Arquivo traducao.txt baixado em Downloads!');
        return;
      }
      const def = txt.slice(0, 32).replace(/[\\/:*?"<>|\r\n]/g, ' ').trim();
      const name = prompt('Nome para salvar a tradução:', def);
      if (!name) return;
      const safeName = name.replace(/[\\/:*?"<>|\r\n]/g, ' ').trim() || 'traducao';
      SavedStore.put({
        id: safeName,
        name: safeName,
        mtime: Date.now(),
        hasPdf: false,
        pageCount: null,
        pdfSize: 0,
        pdfBlob: null,
        text: txt,
        original: els.quickTextInput.value,
        page: null
      })
        .then(() => {
          toast(`Salvo no navegador: ${safeName}`);
          openDrawer(els.savedDrawer);
          loadSavedDrawer();
        })
        .catch(err => toast('Erro ao salvar: ' + err.message));
      return;
    }

    if (!state.pdfDoc) {
      toast('Abra um PDF primeiro para exportar.');
      return;
    }

    state.exportMode = exportMode;
    const baseName = (state.pdfName || 'documento').replace(/\.pdf$/i, '');
    els.saveFileNameInput.value = `${baseName}_PT`;
    els.saveCurrentLabel.textContent = `Página atual traduzida (Pág. ${state.currentPage})`;
    els.saveAllLabel.textContent = `PDF inteiro traduzido (${state.totalPages} página${state.totalPages > 1 ? 's' : ''})`;

    if (exportMode === 'download') {
      els.saveDialogTitle.textContent = '⬇ Baixar PDF Traduzido (Downloads)';
      els.btnConfirmSave.textContent = 'Baixar PDF';
      els.alsoOtherDestLabel.textContent = 'Também guardar uma cópia em Salvos';
      els.chkAlsoOtherDest.checked = false;
    } else {
      els.saveDialogTitle.textContent = '💾 Salvar PDF Traduzido (Salvos)';
      els.btnConfirmSave.textContent = 'Salvar PDF';
      els.alsoOtherDestLabel.textContent = 'Também baixar uma cópia em Downloads';
      els.chkAlsoOtherDest.checked = false;
    }

    if (typeof els.savePdfDialog.showModal === 'function') {
      els.savePdfDialog.showModal();
    } else {
      els.savePdfDialog.setAttribute('open', '');
    }
    els.saveFileNameInput.select();
  }

  // ================= CONSTRUTOR VETORIAL DE PDF NO NAVEGADOR (pdf-lib StandardFonts) =================
  function parseCssToPdfRgb(colorStr, rgbFn, fallback) {
    if (!colorStr || typeof colorStr !== 'string') return rgbFn(fallback[0], fallback[1], fallback[2]);
    const s = colorStr.trim();
    const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    if (rgbMatch) {
      return rgbFn(
        Math.max(0, Math.min(255, Number(rgbMatch[1]))) / 255,
        Math.max(0, Math.min(255, Number(rgbMatch[2]))) / 255,
        Math.max(0, Math.min(255, Number(rgbMatch[3]))) / 255
      );
    }
    const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hexMatch) {
      const hex = hexMatch[1].length === 3 ? hexMatch[1].split('').map(c => c + c).join('') : hexMatch[1];
      const num = parseInt(hex, 16);
      return rgbFn(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
    }
    return rgbFn(fallback[0], fallback[1], fallback[2]);
  }

  function sanitizeWinAnsi(str) {
    return String(str || '')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/[\u2018\u2019\u2032]/g, "'")
      .replace(/[\u201C\u201D\u2033]/g, '"')
      .replace(/\u2026/g, '...')
      .replace(/\u2022/g, '-')
      .replace(/\u00A0/g, ' ')
      .replace(/≤/g, '<=')
      .replace(/≥/g, '>=')
      .replace(/≈/g, '~')
      .replace(/≠/g, '!=')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/α/g, 'alpha')
      .replace(/β/g, 'beta')
      .replace(/γ/g, 'gamma')
      .replace(/δ/g, 'delta')
      .replace(/Δ/g, 'Delta')
      .replace(/λ/g, 'lambda')
      .replace(/μ/g, 'u')
      .replace(/π/g, 'pi')
      .replace(/σ/g, 'sigma')
      .replace(/Σ/g, 'Sigma')
      .replace(/θ/g, 'theta')
      .replace(/φ/g, 'phi')
      .replace(/Ω/g, 'Ohm')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
  }

  function sanitizeCtrlChars(str) {
    return String(str || '').replace(/\u00A0/g, ' ').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  }

  function safePdfWidth(font, text, size) {
    try { return font.widthOfTextAtSize(text, size); } catch (_) {
      let total = 0;
      for (const ch of text) {
        try { total += font.widthOfTextAtSize(ch, size); } catch (_) { total += size * 0.5; }
      }
      return total;
    }
  }

  function wrapPdfTextLines(font, text, fontSize, maxWidth) {
    const cleaned = sanitizeCtrlChars(text).replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    const words = cleaned.split(' ');
    const lines = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (safePdfWidth(font, candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else if (!current) {
        let part = '';
        for (const ch of word) {
          const next = part + ch;
          if (part && safePdfWidth(font, next, fontSize) > maxWidth) {
            lines.push(part);
            part = ch;
          } else {
            part = next;
          }
        }
        current = part;
      } else {
        lines.push(current);
        if (safePdfWidth(font, word, fontSize) > maxWidth) {
          let part = '';
          for (const ch of word) {
            const next = part + ch;
            if (part && safePdfWidth(font, next, fontSize) > maxWidth) {
              lines.push(part);
              part = ch;
            } else {
              part = next;
            }
          }
          current = part;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  async function buildVectorPdfInBrowser({ origBytes, scope, pagesData }) {
    if (!window.PDFLib) throw new Error('Biblioteca pdf-lib não carregada.');
    const { PDFDocument, rgb, StandardFonts } = window.PDFLib;

    const srcDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
    const totalSrcPages = srcDoc.getPageCount();

    let outDoc;
    const targetPageMap = new Map();

    if (scope === 'current' && pagesData.length === 1) {
      const targetNum = Math.max(1, Math.min(totalSrcPages, Number(pagesData[0].pageNum || 1)));
      outDoc = await PDFDocument.create();
      const [copied] = await outDoc.copyPages(srcDoc, [targetNum - 1]);
      outDoc.addPage(copied);
      targetPageMap.set(targetNum, copied);
    } else {
      outDoc = srcDoc;
      for (const p of pagesData) {
        const pNum = Number(p.pageNum);
        if (pNum >= 1 && pNum <= totalSrcPages) {
          targetPageMap.set(pNum, outDoc.getPage(pNum - 1));
        }
      }
    }

    const embeddedCache = new Map();

    async function resolveFont(familyHint, isBold, isItalic, isSerif) {
      const hint = String(familyHint || '').toLowerCase();
      const useSerif = hint === 'palatino' || hint === 'times' || hint === 'georgia' || (!hint && isSerif) || (hint !== 'sans' && hint !== 'calibri' && isSerif);
      let stdKey;
      if (useSerif) {
        stdKey = isBold && isItalic
          ? 'TimesRomanBoldItalic'
          : isBold
            ? 'TimesRomanBold'
            : isItalic
              ? 'TimesRomanItalic'
              : 'TimesRoman';
      } else {
        stdKey = isBold && isItalic
          ? 'HelveticaBoldOblique'
          : isBold
            ? 'HelveticaBold'
            : isItalic
              ? 'HelveticaOblique'
              : 'Helvetica';
      }
      if (embeddedCache.has(stdKey)) return embeddedCache.get(stdKey);
      const font = await outDoc.embedFont(StandardFonts[stdKey]);
      embeddedCache.set(stdKey, font);
      return font;
    }

    for (const pData of pagesData) {
      const pdfPage = targetPageMap.get(Number(pData.pageNum));
      if (!pdfPage || !Array.isArray(pData.blocks)) continue;

      let box;
      try { box = pdfPage.getCropBox(); } catch (_) { box = pdfPage.getMediaBox(); }
      const cropX = box.x || 0;
      const cropY = box.y || 0;
      const cropW = box.width || 595.28;
      const cropH = box.height || 841.89;

      for (const blk of pData.blocks) {
        const text = String(blk.translated || '').trim();
        if (!text || !blk.unionBox || !Array.isArray(blk.boxes) || !blk.boxes.length) continue;

        const isPaper = blk.isPaper !== false;
        const bgRgb = isPaper ? rgb(1, 1, 1) : parseCssToPdfRgb(blk.bgColor, rgb, [1, 1, 1]);
        const inkRgb = (!isPaper && String(blk.inkColor || '').toLowerCase() === '#ffffff')
          ? rgb(1, 1, 1)
          : rgb(0.06, 0.06, 0.06);

        for (const lb of blk.boxes) {
          const pad = 1.5;
          const rx = Math.max(cropX, cropX + lb.x * cropW - pad);
          const ry = Math.max(cropY, cropY + (1 - (lb.y + lb.h)) * cropH - pad);
          const rw = Math.min(cropX + cropW - rx, lb.w * cropW + pad * 2);
          const rh = Math.min(cropY + cropH - ry, lb.h * cropH + pad * 2);
          if (rw > 0 && rh > 0) {
            pdfPage.drawRectangle({ x: rx, y: ry, width: rw, height: rh, color: bgRgb });
          }
        }

        const font = await resolveFont(blk.fontFamilyHint, blk.isBold, blk.isItalic, blk.isSerif);
        const safeText = sanitizeWinAnsi(text);
        if (!safeText.trim()) continue;

        const u = blk.unionBox;
        const boxW = Math.max(12, u.w * cropW);
        const boxH = Math.max(8, u.h * cropH);
        const maxH = Math.max(boxH + 2, boxH * 1.05);

        const basePt = Math.max(6.5, (Number(blk.fontSizeRatio) || 0.013) * cropH);
        const minPt = Math.max(5.8, basePt * 0.65);
        let fontSize = basePt;
        let lineRatio = Math.max(1.06, Math.min(1.45, Number(blk.lineHeightRatio) || 1.22));
        let lines = [];

        for (let attempt = 0; attempt < 12; attempt++) {
          lines = wrapPdfTextLines(font, safeText, fontSize, boxW);
          const neededH = lines.length * fontSize * lineRatio;
          if (neededH <= maxH || fontSize <= minPt) break;
          fontSize *= 0.93;
          lineRatio = Math.max(1.05, lineRatio - 0.025);
        }

        const textX = cropX + u.x * cropW;
        const topPdfY = cropY + (1 - u.y) * cropH;
        const stepY = fontSize * lineRatio;

        for (let i = 0; i < lines.length; i++) {
          const baselineY = topPdfY - fontSize * 0.84 - i * stepY;
          if (baselineY < cropY - fontSize) break;
          try {
            pdfPage.drawText(lines[i], { x: textX, y: baselineY, size: fontSize, font, color: inkRgb });
          } catch (_) {}
        }
      }
    }

    return await outDoc.save({ useObjectStreams: true });
  }

  async function runBackgroundVectorExport({ name, scope, mode, alsoOther }) {
    const docRef = state.pdfDoc;
    const localBytesRef = state.sourcePdfBytes;
    const totalSrcPages = state.totalPages;
    const targetPageNum = state.currentPage;
    const pageNums = scope === 'all'
      ? Array.from({ length: totalSrcPages }, (_, i) => i + 1)
      : [targetPageNum];

    const saveToSalvos = mode === 'save' || alsoOther;
    const download = mode === 'download' || alsoOther;
    const actionLabel = mode === 'download' ? 'Baixando' : 'Salvando';
    const cleanName = String(name || 'traduzido').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|\r\n]/g, ' ').trim() || 'traduzido';

    state.exportActive = true;
    state.exportCancelled = false;
    const jobId = ++state.exportJobId;

    updateExportProgress(`${actionLabel} 0/${pageNums.length}…`, 3);

    try {
      const pagesData = [];
      const textParts = [];
      const origParts = [];

      for (let i = 0; i < pageNums.length; i++) {
        if (state.exportCancelled || jobId !== state.exportJobId) {
          toast('Exportação cancelada.');
          return;
        }

        const pNum = pageNums[i];
        const basePct = (i / pageNums.length) * 80;
        updateExportProgress(`${actionLabel} pág. ${i + 1}/${pageNums.length}…`, Math.max(4, basePct));

        let pageData = state.pageCache.get(pNum);
        if (!pageData) {
          const page = await docRef.getPage(pNum);
          const viewport = page.getViewport({ scale: 1.5 });
          const [opList, textContent] = await Promise.all([
            page.getOperatorList(),
            page.getTextContent()
          ]);
          const blocks = extractPageBlocks(textContent, viewport, cfg.skipHeaders, page, opList);
          pageData = { blocks, detectedLang: 'auto', completed: blocks.length === 0, colorsSampled: false };
          state.pageCache.set(pNum, pageData);
        }

        const pendingBlocks = pageData.blocks.filter(b => b.status !== 'done' || !b.translated);
        if (pendingBlocks.length) {
          let cursor = 0;
          const workerCount = Math.min(3, pendingBlocks.length);
          const workers = Array.from({ length: workerCount }, async () => {
            while (cursor < pendingBlocks.length) {
              if (state.exportCancelled || jobId !== state.exportJobId) return;
              const blk = pendingBlocks[cursor++];
              blk.status = 'translating';
              try {
                const res = await translateDirect(blk.original, cfg.targetLang, 'auto');
                blk.translated = (res.translated || '').trim();
                blk.sentences = splitSentences(blk.translated);
                blk.status = 'done';
              } catch (_) {
                blk.translated = blk.original;
                blk.sentences = splitSentences(blk.original);
                blk.status = 'done';
              }
            }
          });
          await Promise.all(workers);
          if (state.exportCancelled || jobId !== state.exportJobId) {
            toast('Exportação cancelada.');
            return;
          }
          pageData.completed = true;
        }

        if (state.pdfDoc === docRef && state.currentPage === pNum && state.mode === 'pdf') {
          renderLensLayer(pageData.blocks);
          renderTranslationBlocks(pageData.blocks, els.transContainer);
          updatePageProgress(pageData);
        }

        pagesData.push({
          pageNum: pNum,
          blocks: pageData.blocks.map(b => ({
            translated: b.translated,
            isPaper: b.isPaper !== false,
            bgColor: b.bgColor || '#ffffff',
            inkColor: b.inkColor || '#111111',
            fontFamilyHint: b.fontFamilyHint || (b.isSerif ? 'times' : 'sans'),
            fontSizeRatio: b.fontSizeRatio || 0.013,
            lineHeightRatio: b.lineHeightRatio || 1.22,
            isBold: Boolean(b.isBold),
            isItalic: Boolean(b.isItalic),
            isSerif: Boolean(b.isSerif),
            unionBox: b.unionBox,
            boxes: b.boxes
          }))
        });

        const ptText = pageData.blocks.map(b => b.translated).filter(Boolean).join('\n\n');
        const ptOrig = pageData.blocks.map(b => b.original).filter(Boolean).join('\n\n');
        if (ptText) textParts.push(ptText);
        if (ptOrig) origParts.push(ptOrig);
      }

      if (state.exportCancelled || jobId !== state.exportJobId) {
        toast('Exportação cancelada.');
        return;
      }

      updateExportProgress('Montando PDF vetorial…', 86);

      if (!localBytesRef) {
        throw new Error('Bytes do PDF original indisponíveis em memória.');
      }

      const pdfBytes = await buildVectorPdfInBrowser({ origBytes: localBytesRef, scope, pagesData });

      if (state.exportCancelled || jobId !== state.exportJobId) {
        toast('Exportação cancelada.');
        return;
      }

      const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });

      // Download direto em Downloads via Blob (instantâneo!)
      if (download) {
        const url = URL.createObjectURL(pdfBlob);
        triggerBrowserDownload(url, `${cleanName}.pdf`);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }

      if (saveToSalvos) {
        updateExportProgress('Salvando no navegador…', 95);
        await SavedStore.put({
          id: cleanName,
          name: cleanName,
          mtime: Date.now(),
          hasPdf: true,
          pageCount: pageNums.length,
          pdfSize: pdfBytes.byteLength,
          pdfBlob,
          text: textParts.join('\n\n'),
          original: origParts.join('\n\n'),
          page: targetPageNum
        });

        if (!els.savedDrawer.hidden) loadSavedDrawer();
      }

      updateExportProgress('Concluído!', 100);
      const sizeStr = formatBytes(pdfBytes.byteLength);
      if (saveToSalvos && download) {
        toast(`PDF vetorial salvo em Salvos e baixado (${sizeStr})!`);
      } else if (download) {
        toast(`PDF vetorial baixado em Downloads (${sizeStr})!`);
      } else {
        toast(`PDF vetorial salvo no navegador: ${cleanName}.pdf (${sizeStr})!`);
      }
    } catch (err) {
      if (!state.exportCancelled) {
        toast('Erro ao exportar PDF: ' + err.message);
      }
    } finally {
      if (jobId === state.exportJobId) {
        state.exportActive = false;
        setTimeout(() => {
          if (!state.exportActive) hideExportProgress();
        }, 900);
      }
    }
  }

  // ================= MOTOR DE VOZ CONTÍNUO + DESTAQUE SINCRONIZADO =================
  function loadVoices() {
    const all = window.speechSynthesis.getVoices();
    if (!all.length) return;

    const targetPrefix = cfg.targetLang || 'pt';
    let list = all.filter(v => v.lang.toLowerCase().startsWith(targetPrefix));
    if (!list.length) list = all;

    list.sort((a, b) => {
      const score = (v) =>
        (v.name.includes('Natural') || v.name.includes('Neural') ? 4 : 0) +
        (v.name.includes('Francisca') || v.name.includes('Antonio') ? 2 : 0) +
        (v.lang.includes('BR') ? 1 : 0);
      return score(b) - score(a);
    });

    state.voices = list;
    els.voiceSelect.innerHTML = '';
    list.forEach((v, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = v.name
        .replace('Microsoft ', '')
        .replace(/ Online \(Natural\) - .*/, ' (Neural)')
        .replace(/ - Portuguese \(Brazil\)/, ' (BR)');
      if (cfg.voice === v.name || (!cfg.voice && i === 0)) opt.selected = true;
      els.voiceSelect.appendChild(opt);
    });
  }

  function getActiveBlocks() {
    if (state.mode === 'text') return state.quickBlocks;
    const pd = state.pageCache.get(state.currentPage);
    return pd ? pd.blocks : [];
  }

  function clearHighlights() {
    const container = state.mode === 'pdf' ? els.transContainer : els.quickTextOutput;
    container.querySelectorAll('.sentence.active').forEach(el => el.classList.remove('active'));
    container.querySelectorAll('.trans-block.active-block').forEach(el => el.classList.remove('active-block'));

    els.pdfLensLayer.querySelectorAll('.pdf-lens-block.active').forEach(el => el.classList.remove('active'));
    els.pdfLensLayer.querySelectorAll('.pdf-lens-sent.active').forEach(el => el.classList.remove('active'));
    els.pdfOverlay.querySelectorAll('.pdf-block-group.active').forEach(el => el.classList.remove('active'));
    const oldTag = els.pdfOverlay.querySelector('.pdf-reading-tag');
    if (oldTag) oldTag.remove();
  }

  function highlightCurrent(blockIdx, sentIdx, shouldScroll = true) {
    clearHighlights();
    if (blockIdx < 0) return;

    const container = state.mode === 'pdf' ? els.transContainer : els.quickTextOutput;
    const blockEl = container.querySelector(`.trans-block[data-block-idx="${blockIdx}"]`);
    if (blockEl) {
      blockEl.classList.add('active-block');
      const sentEl = blockEl.querySelector(`.sentence[data-sent-idx="${sentIdx}"]`);
      if (sentEl) {
        sentEl.classList.add('active');
        if (shouldScroll) sentEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else if (shouldScroll) {
        blockEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }

    if (state.mode === 'pdf') {
      const lensBlk = els.pdfLensLayer.querySelector(`.pdf-lens-block[data-block-idx="${blockIdx}"]`);
      if (lensBlk) {
        lensBlk.classList.add('active');
        const lensSent = lensBlk.querySelector(`.pdf-lens-sent[data-sent-idx="${sentIdx}"]`);
        if (lensSent) lensSent.classList.add('active');
      }

      const pdfGrp = els.pdfOverlay.querySelector(`.pdf-block-group[data-block-idx="${blockIdx}"]`);
      if (pdfGrp) {
        pdfGrp.classList.add('active');
        const firstBox = pdfGrp.querySelector('.pdf-line-box');
        if (firstBox) {
          const tag = document.createElement('div');
          tag.className = 'pdf-reading-tag';
          tag.textContent = state.isPaused ? '⏸ Pausado' : '🔊 Lendo';
          tag.style.left = firstBox.style.left;
          tag.style.top = firstBox.style.top;
          els.pdfOverlay.appendChild(tag);
          if (shouldScroll) firstBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }
    }
  }

  function stopSpeech(resetStatus = true) {
    state.playSessionId++;
    clearTimeout(state.watchdogTimer);
    clearInterval(state.heartbeatInterval);
    window.speechSynthesis.cancel();
    state.activeUtterance = null;
    state.isSpeaking = false;
    state.isPaused = false;
    state.waitingForBlockIdx = -1;
    els.btnPlay.textContent = '▶ Ouvir';
    clearHighlights();
    if (resetStatus) {
      state.activeBlockIdx = -1;
      state.activeSentIdx = -1;
      if (state.pdfDoc && state.mode === 'pdf') {
        setStatus(`Pág. ${state.currentPage}/${state.totalPages} pronta`, 'ok');
      }
    }
  }

  function speakBlockSentence(blockIdx = 0, sentIdx = 0) {
    stopSpeech(false);
    const blocks = getActiveBlocks();
    if (!blocks.length) return;

    window.getSelection()?.removeAllRanges();

    state.activeBlockIdx = Math.max(0, Math.min(blocks.length - 1, blockIdx));
    state.activeSentIdx = Math.max(0, sentIdx);
    state.isSpeaking = true;
    state.isPaused = false;
    state.consecutiveSpeechErrors = 0;
    els.btnPlay.textContent = '⏸ Pausar';

    const session = state.playSessionId;

    state.heartbeatInterval = setInterval(() => {
      if (state.isSpeaking && !state.isPaused && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 7000);

    setTimeout(() => {
      if (state.playSessionId === session && state.isSpeaking) {
        playCurrentStep(session);
      }
    }, 50);
  }

  function playCurrentStep(session) {
    if (state.playSessionId !== session || !state.isSpeaking) return;

    const blocks = getActiveBlocks();
    if (state.activeBlockIdx >= blocks.length) {
      if (state.mode === 'pdf' && cfg.autoPage && state.currentPage < state.totalPages) {
        toast(`Avançando para página ${state.currentPage + 1}…`);
        renderPdfPage(state.currentPage + 1, true);
        return;
      }
      stopSpeech(true);
      toast('Leitura concluída!');
      return;
    }

    const blk = blocks[state.activeBlockIdx];

    if (blk.status === 'pending' || blk.status === 'translating') {
      state.waitingForBlockIdx = state.activeBlockIdx;
      highlightCurrent(state.activeBlockIdx, 0);
      setStatus(`Aguardando bloco ${state.activeBlockIdx + 1}…`, 'busy');
      return;
    }

    if (!blk.sentences || state.activeSentIdx >= blk.sentences.length) {
      state.activeBlockIdx++;
      state.activeSentIdx = 0;
      playCurrentStep(session);
      return;
    }

    const sentenceText = blk.sentences[state.activeSentIdx].trim();
    if (!sentenceText) {
      state.activeSentIdx++;
      playCurrentStep(session);
      return;
    }

    highlightCurrent(state.activeBlockIdx, state.activeSentIdx);
    if (state.mode === 'pdf') {
      setStatus(`Lendo pág. ${state.currentPage}/${state.totalPages} • bloco ${state.activeBlockIdx + 1}/${blocks.length}`, 'busy');
    } else {
      setStatus('Lendo tradução…', 'busy');
    }

    const utter = new SpeechSynthesisUtterance(sentenceText);
    state.activeUtterance = utter;

    const chosenVoice = state.voices[Number(els.voiceSelect.value)];
    if (chosenVoice) utter.voice = chosenVoice;
    utter.lang = cfg.targetLang === 'pt' ? 'pt-BR' : cfg.targetLang;
    utter.rate = Number(cfg.rate) || 1.15;

    const startedAt = Date.now();
    let advanced = false;
    const advance = () => {
      if (advanced || state.playSessionId !== session) return;
      advanced = true;
      clearTimeout(state.watchdogTimer);
      if (state.isSpeaking && !state.isPaused) {
        state.activeSentIdx++;
        playCurrentStep(session);
      }
    };

    utter.onstart = () => {
      state.consecutiveSpeechErrors = 0;
    };

    utter.onend = () => {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 90 && sentenceText.length > 25) {
        state.consecutiveSpeechErrors++;
        if (state.consecutiveSpeechErrors >= 3) {
          stopSpeech(true);
          toast('A voz não respondeu. Abra ⚙ e escolha outra voz neural.');
          return;
        }
      } else {
        state.consecutiveSpeechErrors = 0;
      }
      advance();
    };

    utter.onerror = (ev) => {
      if (state.playSessionId !== session || !state.isSpeaking || state.isPaused) return;
      if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return;
      state.consecutiveSpeechErrors++;
      if (state.consecutiveSpeechErrors >= 3) {
        stopSpeech(true);
        toast('Erro na síntese de voz. Abra ⚙ e selecione outra voz.');
        return;
      }
      setTimeout(advance, 120);
    };

    clearTimeout(state.watchdogTimer);
    const safeTimeout = Math.max(3000, (sentenceText.length * 105) / utter.rate + 4000);
    state.watchdogTimer = setTimeout(advance, safeTimeout);

    window.speechSynthesis.speak(utter);
  }

  function stepSentence(delta) {
    const blocks = getActiveBlocks();
    if (!blocks.length) return;

    let b = state.activeBlockIdx < 0 ? 0 : state.activeBlockIdx;
    let s = state.activeSentIdx < 0 ? 0 : state.activeSentIdx + delta;

    while (s < 0 && b > 0) {
      b--;
      s = Math.max(0, (blocks[b].sentences?.length || 1) - 1);
    }
    while (b < blocks.length && s >= (blocks[b].sentences?.length || 0)) {
      b++;
      s = 0;
    }
    if (b >= blocks.length) {
      if (state.mode === 'pdf' && state.currentPage < state.totalPages) {
        renderPdfPage(state.currentPage + 1, state.isSpeaking);
      }
      return;
    }
    speakBlockSentence(Math.max(0, b), Math.max(0, s));
  }

  // ================= ABERTURA AUTOMÁTICA DE PDF =================
  function updatePageNavUI() {
    const hasDoc = Boolean(state.pdfDoc);
    els.pageInput.disabled = !hasDoc;
    els.pageInput.value = String(state.currentPage);
    els.pageInput.max = String(state.totalPages || 1);
    els.pageTotal.textContent = `/ ${state.totalPages}`;
    els.btnPrevPage.disabled = !hasDoc || state.currentPage <= 1;
    els.btnNextPage.disabled = !hasDoc || state.currentPage >= state.totalPages;
  }

  async function openPdfFileObject(file, targetPage = 1, autoStart = cfg.autoSpeak) {
    if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
      toast('Selecione um arquivo com extensão .pdf');
      return;
    }
    switchMode('pdf');
    setStatus('Carregando arquivo PDF…', 'busy');
    try {
      const buffer = await file.arrayBuffer();
      const rawBytes = new Uint8Array(buffer.slice(0));
      state.sourcePdfBytes = rawBytes;
      await loadPdfSource({ data: new Uint8Array(buffer) }, file.name, file.size, targetPage, autoStart);
    } catch (err) {
      setStatus('Erro ao ler PDF', 'error');
      toast('Não foi possível abrir o PDF: ' + err.message);
    }
  }

  async function loadPdfSource(source, displayName, fileSize, startPage = 1, autoStart = cfg.autoSpeak) {
    stopSpeech(false);
    clearExtractedImages();
    state.pageCache.clear();
    state.pdfName = displayName;
    state.zoomMode = 'fit';

    els.pdfDocTitle.textContent = displayName;
    els.pdfDocTitle.title = displayName;
    els.langChip.hidden = true;

    const loadingTask = window.pdfjsLib.getDocument({
      ...source,
      disableAutoFetch: false,
      disableStream: false
    });

    const pdf = await loadingTask.promise;
    state.pdfDoc = pdf;
    state.totalPages = pdf.numPages;
    state.currentPage = Math.max(1, Math.min(pdf.numPages, startPage || 1));
    els.pdfFileDisplay.value = `${displayName} (${pdf.numPages} págs • ${formatBytes(fileSize || 0)})`;
    els.pdfFileDisplay.title = `${displayName} — clique para trocar de arquivo`;
    updatePageNavUI();

    closeAllDrawers();
    await refreshDocHighlights();
    await renderPdfPage(state.currentPage, autoStart);
  }

  // ================= MODO TEXTO RÁPIDO =================
  function switchMode(mode) {
    if (state.mode === mode) return;
    stopSpeech(false);
    clearTimeout(state.pasteAutoTimer);
    state.mode = mode;

    const isPdf = mode === 'pdf';
    els.pdfWorkspace.hidden = !isPdf;
    els.textWorkspace.hidden = isPdf;
    els.modePdfBtn.classList.toggle('active', isPdf);
    els.modePdfBtn.setAttribute('aria-selected', String(isPdf));
    els.modeTextBtn.classList.toggle('active', !isPdf);
    els.modeTextBtn.setAttribute('aria-selected', String(!isPdf));
    hideHighlightBar();
    refreshDocHighlights();
  }

  async function translateQuickText(raw) {
    clearTimeout(state.pasteAutoTimer);
    const cleaned = String(raw || '').trim();
    if (!cleaned) {
      toast('Digite ou cole um texto para traduzir.');
      return;
    }
    stopSpeech(false);
    setStatus('Traduzindo texto…', 'busy');

    try {
      const res = await translateDirect(cleaned, cfg.targetLang, 'auto');
      const paragraphs = (res.translated || '').split(/\n{2,}/).filter(p => p.trim());
      state.quickBlocks = paragraphs.map((p, idx) => ({
        id: idx,
        original: '',
        translated: p.trim(),
        sentences: splitSentences(p.trim()),
        status: 'done',
        boxes: []
      }));
      renderTranslationBlocks(state.quickBlocks, els.quickTextOutput);
      setStatus(`Texto traduzido (${(res.detectedLang || 'auto').toUpperCase()} → ${cfg.targetLang.toUpperCase()})`, 'ok');
      if (cfg.autoSpeak && state.quickBlocks.length) speakBlockSentence(0, 0);
    } catch (err) {
      setStatus('Erro ao traduzir', 'error');
      toast(err.message);
    }
  }

  // ================= CÓPIA DA PÁGINA & SALVOS =================
  function getCurrentTranslatedText() {
    const blocks = getActiveBlocks();
    return blocks.map(b => b.translated).filter(Boolean).join('\n\n');
  }

  async function loadSavedDrawer() {
    try {
      const items = await SavedStore.getAll();
      els.savedList.innerHTML = '';

      if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'drawer-card-meta';
        empty.textContent = 'Nenhum PDF ou tradução salvo ainda.';
        els.savedList.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      for (const item of items) {
        const card = document.createElement('div');
        card.className = 'drawer-card';

        const title = document.createElement('div');
        title.className = 'drawer-card-title';
        title.textContent = item.name;
        if (item.hasPdf && item.pdfBlob) {
          const pill = document.createElement('span');
          pill.className = 'pdf-pill';
          pill.textContent = item.pageCount ? `PDF • ${item.pageCount} pág.` : 'PDF';
          title.appendChild(pill);
        }

        const meta = document.createElement('div');
        meta.className = 'drawer-card-meta';
        const sizeLabel = item.pdfSize ? ` • ${formatBytes(item.pdfSize)}` : '';
        meta.textContent = `${new Date(item.mtime).toLocaleString('pt-BR')}${sizeLabel}`;

        const actions = document.createElement('div');
        actions.className = 'drawer-card-actions';

        if (item.hasPdf && item.pdfBlob) {
          const btnViewPdf = document.createElement('button');
          btnViewPdf.type = 'button';
          btnViewPdf.className = 'btn btn-sm btn-primary';
          btnViewPdf.textContent = 'Abrir PDF';
          btnViewPdf.addEventListener('click', () => {
            const url = URL.createObjectURL(item.pdfBlob);
            window.open(url, '_blank', 'noopener');
            setTimeout(() => URL.revokeObjectURL(url), 60000);
          });
          actions.appendChild(btnViewPdf);

          const btnDl = document.createElement('button');
          btnDl.type = 'button';
          btnDl.className = 'btn btn-sm';
          btnDl.textContent = '⬇ Baixar';
          btnDl.addEventListener('click', () => {
            const url = URL.createObjectURL(item.pdfBlob);
            triggerBrowserDownload(url, `${item.name}.pdf`);
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            toast(`Baixando ${item.name}.pdf em Downloads!`);
          });
          actions.appendChild(btnDl);
        }

        const btnOpen = document.createElement('button');
        btnOpen.type = 'button';
        btnOpen.className = 'btn btn-sm' + (item.hasPdf && item.pdfBlob ? '' : ' btn-primary');
        btnOpen.textContent = 'Abrir no Studio';
        btnOpen.addEventListener('click', async () => {
          closeAllDrawers();
          if (item.hasPdf && item.pdfBlob) {
            const f = new File([item.pdfBlob], `${item.name}.pdf`, { type: 'application/pdf' });
            await openPdfFileObject(f, 1, false);
          } else {
            switchMode('text');
            els.quickTextInput.value = item.original || '';
            const paragraphs = (item.text || '').split(/\n{2,}/).filter(p => p.trim());
            state.quickBlocks = paragraphs.map((p, idx) => ({
              id: idx, original: '', translated: p.trim(), sentences: splitSentences(p.trim()), status: 'done', boxes: []
            }));
            renderTranslationBlocks(state.quickBlocks, els.quickTextOutput);
          }
          toast(`Aberto: ${item.name}`);
        });
        actions.appendChild(btnOpen);

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn btn-sm btn-danger';
        btnDel.textContent = 'Excluir';
        btnDel.addEventListener('click', async () => {
          if (!confirm(`Excluir "${item.name}"?`)) return;
          await SavedStore.remove(item.id);
          loadSavedDrawer();
          toast('Excluído!');
        });
        actions.appendChild(btnDel);

        card.append(title, meta, actions);
        frag.appendChild(card);
      }
      els.savedList.appendChild(frag);
    } catch (_) {
      els.savedList.textContent = 'Erro ao carregar salvos.';
    }
  }

  // ================= EXTRAÇÃO RÁPIDA DE IMAGENS ORIGINAIS DA PÁGINA =================
  function clearExtractedImages() {
    for (const img of state.extractedImages) {
      if (img && img.url) {
        try { URL.revokeObjectURL(img.url); } catch (_) {}
      }
    }
    state.extractedImages = [];
  }

  function resolvePdfObj(page, imgId, timeoutMs = 2000) {
    const store = String(imgId || '').startsWith('g_') ? page.commonObjs : page.objs;
    if (!store) return Promise.resolve(null);
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val || null);
      };
      const timer = setTimeout(() => done(null), timeoutMs);
      try {
        if (typeof store.has === 'function' && store.has(imgId)) {
          done(store.get(imgId));
          return;
        }
        store.get(imgId, (obj) => done(obj));
      } catch (_) {
        done(null);
      }
    });
  }

  function imgDataToPngBlob(imgData) {
    if (!imgData) return Promise.resolve(null);
    const width = Number(imgData.width || imgData.naturalWidth || 0);
    const height = Number(imgData.height || imgData.naturalHeight || 0);
    if (!width || !height) return Promise.resolve(null);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve(null);

    if (imgData.bitmap) {
      ctx.drawImage(imgData.bitmap, 0, 0, width, height);
    } else if (
      (typeof HTMLImageElement !== 'undefined' && imgData instanceof HTMLImageElement) ||
      (typeof HTMLCanvasElement !== 'undefined' && imgData instanceof HTMLCanvasElement) ||
      (typeof ImageBitmap !== 'undefined' && imgData instanceof ImageBitmap)
    ) {
      ctx.drawImage(imgData, 0, 0, width, height);
    } else if (imgData.data) {
      const src = imgData.data;
      const imageData = ctx.createImageData(width, height);
      const dst = imageData.data;
      const kind = imgData.kind;
      const IK = (window.pdfjsLib && window.pdfjsLib.ImageKind) || { GRAYSCALE_1BPP: 1, RGB_24BPP: 2, RGBA_32BPP: 3 };
      const pxCount = width * height;

      if (kind === IK.RGBA_32BPP || src.length === pxCount * 4) {
        dst.set(src.subarray ? src.subarray(0, dst.length) : src);
      } else if (kind === IK.RGB_24BPP || src.length === pxCount * 3) {
        for (let s = 0, d = 0; s < pxCount * 3; s += 3, d += 4) {
          dst[d] = src[s];
          dst[d + 1] = src[s + 1];
          dst[d + 2] = src[s + 2];
          dst[d + 3] = 255;
        }
      } else if (kind === IK.GRAYSCALE_1BPP) {
        const rowBytes = Math.ceil(width / 8);
        for (let y = 0; y < height; y++) {
          const rowStart = y * rowBytes;
          for (let x = 0; x < width; x++) {
            const byte = src[rowStart + (x >> 3)] || 0;
            const bit = (byte >> (7 - (x & 7))) & 1;
            const val = bit ? 255 : 0;
            const d = (y * width + x) * 4;
            dst[d] = val;
            dst[d + 1] = val;
            dst[d + 2] = val;
            dst[d + 3] = 255;
          }
        }
      } else if (src.length === pxCount) {
        for (let i = 0, d = 0; i < pxCount; i++, d += 4) {
          const v = src[i];
          dst[d] = v;
          dst[d + 1] = v;
          dst[d + 2] = v;
          dst[d + 3] = 255;
        }
      } else {
        return Promise.resolve(null);
      }
      ctx.putImageData(imageData, 0, 0);
    } else {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob ? { blob, width, height } : null), 'image/png');
    });
  }

  async function extractOriginalImagesFromPage(page, pageNum) {
    const OPS = window.pdfjsLib && window.pdfjsLib.OPS;
    if (!OPS || !page) return [];

    const viewport = page.getViewport({ scale: 1 });
    const opList = await page.getOperatorList();
    const fns = opList.fnArray || [];
    const args = opList.argsArray || [];

    // Rastreia CTM + recorte ativo (clip / FormXObject / beginGroup) para ignorar imagens ocultas fora da página
    const stack = [];
    let ctm = viewport.transform.slice();
    let clip = [0, 0, viewport.width, viewport.height];
    let pendingRectClip = null;

    const seenIds = new Set();
    const rawEntries = [];

    const isCurrentImageVisible = () => {
      const box = rectTransform(ctm, [0, 0, 1, 1]);
      const vis = intersectRect(box, clip);
      return (vis[2] - vis[0]) > 1 && (vis[3] - vis[1]) > 1;
    };

    for (let i = 0; i < fns.length; i++) {
      const fn = fns[i];
      const a = args[i];

      if (fn === OPS.save) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), pendingRectClip: pendingRectClip ? pendingRectClip.slice() : null });
      } else if (fn === OPS.restore) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.transform && a) {
        ctm = mulMat(ctm, a);
      } else if (fn === OPS.beginGroup) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), pendingRectClip: pendingRectClip ? pendingRectClip.slice() : null });
        if (a && a[0] && Array.isArray(a[0].bbox) && a[0].bbox.length === 4) {
          clip = intersectRect(clip, rectTransform(ctm, a[0].bbox));
        }
        pendingRectClip = null;
      } else if (fn === OPS.endGroup) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.paintFormXObjectBegin) {
        stack.push({ ctm: ctm.slice(), clip: clip.slice(), pendingRectClip: null });
        if (a && a[0]) ctm = mulMat(ctm, a[0]);
        if (a && a[1] && a[1].length === 4) {
          clip = intersectRect(clip, rectTransform(ctm, a[1]));
        }
        pendingRectClip = null;
      } else if (fn === OPS.paintFormXObjectEnd) {
        const s = stack.pop();
        if (s) {
          ctm = s.ctm;
          clip = s.clip;
          pendingRectClip = s.pendingRectClip;
        }
      } else if (fn === OPS.constructPath && a && Array.isArray(a[0]) && Array.isArray(a[1])) {
        const ops = a[0];
        const coords = a[1];
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        let ci = 0;
        const addPt = (x, y) => {
          const p = applyPt(ctm, x, y);
          if (p[0] < minX) minX = p[0];
          if (p[1] < minY) minY = p[1];
          if (p[0] > maxX) maxX = p[0];
          if (p[1] > maxY) maxY = p[1];
        };
        for (const op of ops) {
          if (op === OPS.moveTo || op === OPS.lineTo) {
            addPt(coords[ci], coords[ci + 1]);
            ci += 2;
          } else if (op === OPS.curveTo) {
            addPt(coords[ci + 4], coords[ci + 5]);
            ci += 6;
          } else if (op === OPS.curveTo2 || op === OPS.curveTo3) {
            addPt(coords[ci + 2], coords[ci + 3]);
            ci += 4;
          } else if (op === OPS.rectangle) {
            const x = coords[ci], y = coords[ci + 1], w = coords[ci + 2], h = coords[ci + 3];
            ci += 4;
            addPt(x, y);
            addPt(x + w, y);
            addPt(x + w, y + h);
            addPt(x, y + h);
          }
        }
        if (minX < Infinity) pendingRectClip = [minX, minY, maxX, maxY];
      } else if (fn === OPS.clip || fn === OPS.eoClip) {
        if (pendingRectClip) clip = intersectRect(clip, pendingRectClip);
      } else if (fn === OPS.endPath) {
        pendingRectClip = null;
      } else if (
        a && (
          fn === OPS.paintImageXObject ||
          fn === OPS.paintImageXObjectRepeat ||
          (OPS.paintJpegXObject && fn === OPS.paintJpegXObject)
        )
      ) {
        const imgId = a[0];
        if (typeof imgId === 'string' && !seenIds.has(imgId) && isCurrentImageVisible()) {
          seenIds.add(imgId);
          rawEntries.push({ type: 'xobj', id: imgId });
        }
      } else if (a && fn === OPS.paintInlineImageXObject) {
        const inlineObj = a[0];
        if (inlineObj && inlineObj.width && inlineObj.height && isCurrentImageVisible()) {
          rawEntries.push({ type: 'inline', data: inlineObj });
        }
      }
    }

    const baseName = (state.pdfName || 'documento')
      .replace(/\.pdf$/i, '')
      .replace(/[\\/:*?"<>|\r\n]/g, '_')
      .trim() || 'documento';

    const results = [];
    for (const entry of rawEntries) {
      let imgObj = entry.type === 'inline' ? entry.data : await resolvePdfObj(page, entry.id);
      if (!imgObj) continue;

      const w = Number(imgObj.width || imgObj.naturalWidth || 0);
      const h = Number(imgObj.height || imgObj.naturalHeight || 0);
      // Ignora pequenos artefatos/espaçadores/máscaras de 1px ou ícones minúsculos
      if (w < 24 || h < 24) continue;

      const converted = await imgDataToPngBlob(imgObj);
      if (!converted || !converted.blob) continue;

      const idx = results.length + 1;
      const url = URL.createObjectURL(converted.blob);
      results.push({
        index: idx,
        width: converted.width,
        height: converted.height,
        size: converted.blob.size,
        blob: converted.blob,
        url,
        filename: `${baseName}_pag${pageNum}_img${idx}.png`
      });
    }

    return results;
  }

  async function loadImagesDrawer() {
    if (!state.pdfDoc) {
      clearExtractedImages();
      els.imagesDrawerTitle.textContent = '🖼 Imagens da página';
      els.imagesDrawerSub.textContent = 'Abra um PDF primeiro';
      els.btnDownloadAllImages.disabled = true;
      els.btnPageSnapshot.disabled = true;
      els.imagesList.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'images-empty';
      empty.textContent = 'Abra um arquivo PDF para extrair as imagens originais de cada página.';
      els.imagesList.appendChild(empty);
      return;
    }

    const token = ++state.imagesExtractToken;
    const pageNum = state.currentPage;
    const docRef = state.pdfDoc;

    els.imagesDrawerTitle.textContent = `🖼 Imagens — Pág. ${pageNum}`;
    els.imagesDrawerSub.textContent = 'Extraindo imagens originais…';
    els.btnDownloadAllImages.disabled = true;
    els.btnPageSnapshot.disabled = false;
    els.imagesList.innerHTML = '';

    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'images-empty';
    loadingMsg.textContent = 'Analisando objetos de imagem desta página…';
    els.imagesList.appendChild(loadingMsg);

    try {
      const page = await docRef.getPage(pageNum);
      if (token !== state.imagesExtractToken || state.pdfDoc !== docRef) return;

      const t0 = performance.now();
      const extracted = await extractOriginalImagesFromPage(page, pageNum);

      if (token !== state.imagesExtractToken || state.pdfDoc !== docRef) {
        for (const it of extracted) {
          try { URL.revokeObjectURL(it.url); } catch (_) {}
        }
        return;
      }

      clearExtractedImages();
      state.extractedImages = extracted;
      const elapsedMs = Math.max(1, Math.round(performance.now() - t0));

      els.imagesList.innerHTML = '';

      if (!extracted.length) {
        els.imagesDrawerSub.textContent = `Nenhuma imagem raster embutida (${elapsedMs} ms)`;
        els.btnDownloadAllImages.disabled = true;
        const empty = document.createElement('div');
        empty.className = 'images-empty';
        empty.textContent = `Nenhuma imagem bitmap embutida foi encontrada na página ${pageNum}. Se houver gráficos ou figuras vetoriais desenhadas no PDF, clique em "📄 Página inteira" acima para salvar a página em PNG de alta resolução.`;
        els.imagesList.appendChild(empty);
        return;
      }

      els.imagesDrawerSub.textContent = `${extracted.length} ${extracted.length === 1 ? 'imagem original' : 'imagens originais'} (${elapsedMs} ms)`;
      els.btnDownloadAllImages.disabled = false;

      const frag = document.createDocumentFragment();
      for (const item of extracted) {
        const card = document.createElement('div');
        card.className = 'img-card';

        const thumb = document.createElement('img');
        thumb.className = 'img-thumb';
        thumb.src = item.url;
        thumb.alt = `Imagem ${item.index} da página ${pageNum} (${item.width}×${item.height})`;
        thumb.title = 'Clique para abrir em resolução original';
        thumb.loading = 'lazy';
        thumb.addEventListener('click', () => {
          window.open(item.url, '_blank', 'noopener');
        });

        const meta = document.createElement('div');
        meta.className = 'img-meta';
        meta.textContent = `#${item.index} • ${item.width} × ${item.height} px • ${formatBytes(item.size)}`;

        const actions = document.createElement('div');
        actions.className = 'img-actions';

        const btnDl = document.createElement('button');
        btnDl.type = 'button';
        btnDl.className = 'btn btn-sm btn-primary';
        btnDl.textContent = '⬇ Baixar';
        btnDl.title = `Baixar ${item.filename}`;
        btnDl.addEventListener('click', () => {
          triggerBrowserDownload(item.url, item.filename);
          toast(`Imagem #${item.index} baixada (${item.width}×${item.height})!`);
        });

        const btnCp = document.createElement('button');
        btnCp.type = 'button';
        btnCp.className = 'btn btn-sm';
        btnCp.textContent = '📋 Copiar';
        btnCp.title = 'Copiar imagem PNG para a área de transferência';
        btnCp.addEventListener('click', async () => {
          try {
            if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
              throw new Error('indisponível');
            }
            await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': item.blob })]);
            toast(`Imagem #${item.index} copiada! Cole com Ctrl+V.`);
          } catch (_) {
            toast('Seu navegador restringiu cópia de imagem aqui — use ⬇ Baixar.');
          }
        });

        actions.append(btnDl, btnCp);
        card.append(thumb, meta, actions);
        frag.appendChild(card);
      }

      els.imagesList.appendChild(frag);
    } catch (err) {
      if (token !== state.imagesExtractToken) return;
      els.imagesDrawerSub.textContent = 'Erro ao extrair imagens';
      els.imagesList.innerHTML = '';
      const errEl = document.createElement('div');
      errEl.className = 'images-empty';
      errEl.textContent = 'Não foi possível extrair imagens desta página: ' + err.message;
      els.imagesList.appendChild(errEl);
    }
  }

  async function downloadCurrentPageSnapshot() {
    if (!state.pdfDoc) return toast('Abra um PDF primeiro.');
    const pageNum = state.currentPage;
    els.btnPageSnapshot.disabled = true;
    const prevLabel = els.btnPageSnapshot.textContent;
    els.btnPageSnapshot.textContent = '⏳ Gerando…';
    try {
      const page = await state.pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Falha ao gerar PNG.');
      const baseName = (state.pdfName || 'documento')
        .replace(/\.pdf$/i, '')
        .replace(/[\\/:*?"<>|\r\n]/g, '_')
        .trim() || 'documento';
      const url = URL.createObjectURL(blob);
      triggerBrowserDownload(url, `${baseName}_pag${pageNum}.png`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast(`Página ${pageNum} salva em PNG (${canvas.width}×${canvas.height})!`);
    } catch (err) {
      toast('Erro ao salvar página como PNG: ' + err.message);
    } finally {
      els.btnPageSnapshot.textContent = prevLabel;
      els.btnPageSnapshot.disabled = !state.pdfDoc;
    }
  }

  // ================= FICHAMENTO & MARCA-TEXTO (.md / .txt / Word) =================
  const HIGHLIGHT_TAGS = {
    objetivo: { label: 'Objetivo', icon: '🎯', color: '#2563eb', bg: '#eff6ff' },
    metodologia: { label: 'Metodologia', icon: '⚙', color: '#7c3aed', bg: '#f5f3ff' },
    resultado: { label: 'Resultado', icon: '📊', color: '#16a34a', bg: '#f0fdf4' },
    citacao: { label: 'Citação', icon: '💬', color: '#d97706', bg: '#fffbeb' },
    importante: { label: 'Importante', icon: '⭐', color: '#dc2626', bg: '#fef2f2' }
  };

  function getCurrentDocKey() {
    if (state.mode === 'text') return 'text:modo-texto';
    if (!state.pdfDoc || !state.pdfName) return 'text:sem-pdf';
    return `pdf:${state.pdfName}::${state.totalPages || 0}`;
  }

  function getCurrentDocDisplayName() {
    if (state.mode === 'text') return 'Texto Rápido';
    return state.pdfName || 'Documento sem título';
  }

  function updateNotesBadge() {
    const count = state.docHighlights.length;
    els.notesCountBadge.textContent = String(count);
    els.notesCountBadge.hidden = count === 0;
  }

  function setSelectedHlTag(tag) {
    if (!HIGHLIGHT_TAGS[tag]) return;
    state.selectedHlTag = tag;
    els.highlightBar.querySelectorAll('.hl-tag-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tag === tag);
    });
  }

  function hideHighlightBar() {
    els.highlightBar.hidden = true;
    state.pendingSelection = null;
  }

  function escapeHtmlText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function applyHighlightsToBlockElement(el, blk) {
    if (!state.docHighlights.length || !el) return;
    const isPdf = state.mode === 'pdf';
    const matching = state.docHighlights.filter((h) => {
      if (!h.text || h.text.length < 3) return false;
      if (isPdf && h.page && h.page !== state.currentPage) return false;
      return h.blockIdx === undefined || h.blockIdx === null || h.blockIdx === blk.id;
    });
    if (!matching.length) return;

    const targetRoot = el.firstElementChild;
    if (!targetRoot || targetRoot.classList.contains('block-original')) return;

    for (const hl of matching) {
      const needle = hl.text.replace(/\s+/g, ' ').trim();
      if (!needle) continue;
      const needleLower = needle.toLowerCase();

      const walker = document.createTreeWalker(targetRoot, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement && node.parentElement.closest('mark.hl-mark')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const textNodes = [];
      let cur;
      while ((cur = walker.nextNode())) textNodes.push(cur);

      // Tenta casar dentro de um único text node (rápido e seguro)
      let matched = false;
      for (const node of textNodes) {
        const val = node.nodeValue;
        const idx = val.toLowerCase().indexOf(needleLower);
        if (idx >= 0) {
          const before = val.slice(0, idx);
          const mid = val.slice(idx, idx + needle.length);
          const after = val.slice(idx + needle.length);
          const frag = document.createDocumentFragment();
          if (before) frag.appendChild(document.createTextNode(before));
          const mark = document.createElement('mark');
          mark.className = 'hl-mark';
          mark.dataset.tag = hl.tag || 'citacao';
          mark.dataset.hlId = hl.id;
          mark.title = `${(HIGHLIGHT_TAGS[hl.tag] || HIGHLIGHT_TAGS.citacao).label}${hl.note ? ': ' + hl.note : ''} — clique para abrir nota`;
          mark.textContent = mid;
          frag.appendChild(mark);
          if (after) frag.appendChild(document.createTextNode(after));
          node.parentNode.replaceChild(frag, node);
          matched = true;
          break;
        }
      }

      // Fallback para seleções que cruzam múltiplas frases (<span class="sentence">) no mesmo bloco
      if (!matched && textNodes.length > 1) {
        const spans = [];
        let full = '';
        for (const node of textNodes) {
          const start = full.length;
          full += node.nodeValue;
          spans.push({ node, start, end: full.length });
        }
        const matchStart = full.toLowerCase().indexOf(needleLower);
        if (matchStart >= 0) {
          const matchEnd = matchStart + needle.length;
          // Substitui de trás para frente para não invalidar posições
          for (let i = spans.length - 1; i >= 0; i--) {
            const sp = spans[i];
            if (sp.end <= matchStart || sp.start >= matchEnd) continue;
            const localStart = Math.max(0, matchStart - sp.start);
            const localEnd = Math.min(sp.node.nodeValue.length, matchEnd - sp.start);
            if (localEnd <= localStart) continue;
            const val = sp.node.nodeValue;
            const frag = document.createDocumentFragment();
            if (localStart > 0) frag.appendChild(document.createTextNode(val.slice(0, localStart)));
            const mark = document.createElement('mark');
            mark.className = 'hl-mark';
            mark.dataset.tag = hl.tag || 'citacao';
            mark.dataset.hlId = hl.id;
            mark.title = `${(HIGHLIGHT_TAGS[hl.tag] || HIGHLIGHT_TAGS.citacao).label}${hl.note ? ': ' + hl.note : ''} — clique para abrir nota`;
            mark.textContent = val.slice(localStart, localEnd);
            frag.appendChild(mark);
            if (localEnd < val.length) frag.appendChild(document.createTextNode(val.slice(localEnd)));
            sp.node.parentNode.replaceChild(frag, sp.node);
          }
        }
      }
    }
  }

  function rerenderActiveTranslationBlocks() {
    if (state.mode === 'pdf') {
      const pd = state.pageCache.get(state.currentPage);
      if (pd && pd.blocks) renderTranslationBlocks(pd.blocks, els.transContainer);
    } else if (state.quickBlocks.length) {
      renderTranslationBlocks(state.quickBlocks, els.quickTextOutput);
    }
    if (state.isSpeaking && state.activeBlockIdx >= 0) {
      highlightCurrent(state.activeBlockIdx, state.activeSentIdx, false);
    }
  }

  async function refreshDocHighlights() {
    try {
      state.docHighlights = await NotesStore.getByDoc(getCurrentDocKey());
    } catch (_) {
      state.docHighlights = [];
    }
    updateNotesBadge();
    rerenderActiveTranslationBlocks();
    if (!els.notesDrawer.hidden) loadNotesDrawer();
  }

  function maybeShowHighlightBar() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      hideHighlightBar();
      return;
    }
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 3) {
      hideHighlightBar();
      return;
    }
    const container = state.mode === 'pdf' ? els.transContainer : els.quickTextOutput;
    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      hideHighlightBar();
      return;
    }
    const anchorEl = sel.anchorNode && sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
    const blkEl = anchorEl && anchorEl.closest ? anchorEl.closest('.trans-block') : null;
    const blockIdx = blkEl ? Number(blkEl.dataset.blockIdx) : null;

    state.pendingSelection = {
      text: text.slice(0, 1200),
      blockIdx: Number.isFinite(blockIdx) ? blockIdx : null,
      page: state.mode === 'pdf' ? state.currentPage : null
    };

    const rect = range.getBoundingClientRect();
    els.hlQuickNote.value = '';
    els.highlightBar.hidden = false;

    const barW = els.highlightBar.offsetWidth || 360;
    const barH = els.highlightBar.offsetHeight || 74;
    let left = rect.left + (rect.width / 2) - (barW / 2);
    left = Math.max(8, Math.min(window.innerWidth - barW - 8, left));
    let top = rect.top - barH - 8;
    if (top < 8) top = Math.min(window.innerHeight - barH - 8, rect.bottom + 8);
    els.highlightBar.style.left = `${Math.round(left)}px`;
    els.highlightBar.style.top = `${Math.round(top)}px`;
  }

  async function savePendingHighlight(tag) {
    const pending = state.pendingSelection;
    if (!pending || !pending.text) {
      hideHighlightBar();
      return;
    }
    const chosenTag = HIGHLIGHT_TAGS[tag] ? tag : state.selectedHlTag;
    const note = els.hlQuickNote.value.trim();
    const record = {
      id: `hl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      docKey: getCurrentDocKey(),
      docName: getCurrentDocDisplayName(),
      page: pending.page,
      blockIdx: pending.blockIdx,
      tag: chosenTag,
      text: pending.text,
      note,
      createdAt: Date.now()
    };

    try {
      await NotesStore.put(record);
      hideHighlightBar();
      window.getSelection()?.removeAllRanges();
      await refreshDocHighlights();
      const meta = HIGHLIGHT_TAGS[chosenTag];
      toast(`${meta.icon} Marcado como ${meta.label}${record.page ? ` (p. ${record.page})` : ''}!`);
    } catch (err) {
      toast('Erro ao salvar marcação: ' + err.message);
    }
  }

  function getFilteredHighlights() {
    if (state.notesFilter === 'all') return state.docHighlights;
    return state.docHighlights.filter(h => h.tag === state.notesFilter);
  }

  function formatFichamentoMarkdown(items, docName) {
    const lines = [
      `# Fichamento — ${docName}`,
      '',
      `> Gerado pelo **PDF Studio v1.0.1** em ${new Date().toLocaleString('pt-BR')} • ${items.length} marcação(ões)`,
      ''
    ];
    for (const item of items) {
      const meta = HIGHLIGHT_TAGS[item.tag] || HIGHLIGHT_TAGS.citacao;
      const pg = item.page ? ` (p. ${item.page})` : '';
      lines.push(`## ${meta.icon} ${meta.label}${pg}`);
      lines.push('');
      lines.push(`> "${item.text}"${pg}`);
      if (item.note) {
        lines.push('');
        lines.push(`**Nota:** ${item.note}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }

  function formatFichamentoText(items, docName) {
    const lines = [
      `FICHAMENTO - ${docName}`,
      `Gerado pelo PDF Studio v1.0.1 em ${new Date().toLocaleString('pt-BR')} (${items.length} marcacoes)`,
      '='.repeat(64),
      ''
    ];
    for (const item of items) {
      const meta = HIGHLIGHT_TAGS[item.tag] || HIGHLIGHT_TAGS.citacao;
      const pg = item.page ? ` (p. ${item.page})` : '';
      lines.push(`[${meta.label.toUpperCase()}]${pg}`);
      lines.push(`"${item.text}"${pg}`);
      if (item.note) lines.push(`Nota: ${item.note}`);
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }

  function formatFichamentoWordHtml(items, docName) {
    const cards = items.map((item) => {
      const meta = HIGHLIGHT_TAGS[item.tag] || HIGHLIGHT_TAGS.citacao;
      const pg = item.page ? ` (p. ${item.page})` : '';
      const noteHtml = item.note
        ? `<p style="margin:6pt 0 0 0;font-size:10.5pt;color:#334155;"><strong>Nota:</strong> ${escapeHtmlText(item.note)}</p>`
        : '';
      return `
        <div style="margin:0 0 12pt 0;padding:8pt 12pt;border-left:4pt solid ${meta.color};background:${meta.bg};page-break-inside:avoid;">
          <p style="margin:0 0 4pt 0;font-size:10pt;font-weight:bold;color:${meta.color};">${escapeHtmlText(meta.label.toUpperCase())}${escapeHtmlText(pg)}</p>
          <p style="margin:0;font-size:12pt;line-height:1.5;color:#0f172a;">&ldquo;${escapeHtmlText(item.text)}&rdquo;${escapeHtmlText(pg)}</p>
          ${noteHtml}
        </div>`;
    }).join('\n');

    return `\ufeff<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Fichamento - ${escapeHtmlText(docName)}</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.5; color: #0f172a; margin: 3cm 2cm 2cm 3cm; }
  h1 { font-size: 15pt; margin: 0 0 4pt 0; color: #0f172a; }
  .meta { font-size: 10pt; color: #475569; margin: 0 0 16pt 0; border-bottom: 1pt solid #cbd5e1; padding-bottom: 8pt; }
</style>
</head>
<body>
  <h1>Fichamento — ${escapeHtmlText(docName)}</h1>
  <p class="meta">Gerado pelo PDF Studio v1.0.1 em ${escapeHtmlText(new Date().toLocaleString('pt-BR'))} • ${items.length} marcação(ões)</p>
  ${cards}
</body>
</html>`;
  }

  function exportFichamento(kind) {
    const items = state.docHighlights;
    if (!items.length) return toast('Nenhuma marcação para exportar.');
    const docName = getCurrentDocDisplayName();
    const baseName = docName.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|\r\n]/g, '_').trim() || 'fichamento';

    if (kind === 'copy') {
      const txt = formatFichamentoText(items, docName);
      navigator.clipboard.writeText(txt).then(
        () => toast(`Fichamento copiado (${items.length} marcações)!`),
        () => toast('Não foi possível copiar automaticamente.')
      );
      return;
    }

    let content = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'txt';
    if (kind === 'md') {
      content = formatFichamentoMarkdown(items, docName);
      mime = 'text/markdown;charset=utf-8';
      ext = 'md';
    } else if (kind === 'txt') {
      content = formatFichamentoText(items, docName);
      mime = 'text/plain;charset=utf-8';
      ext = 'txt';
    } else if (kind === 'doc') {
      content = formatFichamentoWordHtml(items, docName);
      mime = 'application/msword;charset=utf-8';
      ext = 'doc';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    triggerBrowserDownload(url, `${baseName}_fichamento.${ext}`);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast(`Fichamento exportado: ${baseName}_fichamento.${ext}`);
  }

  function loadNotesDrawer() {
    const docName = getCurrentDocDisplayName();
    const total = state.docHighlights.length;
    const items = getFilteredHighlights();

    els.notesDrawerTitle.textContent = `🖍 Fichamento (${total})`;
    els.notesDrawerSub.textContent = docName;

    const hasAny = total > 0;
    els.btnExportMd.disabled = !hasAny;
    els.btnExportTxt.disabled = !hasAny;
    els.btnExportDoc.disabled = !hasAny;
    els.btnCopyNotes.disabled = !hasAny;
    els.btnClearNotes.disabled = !hasAny;

    els.notesFilterRow.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.filter === state.notesFilter);
    });

    els.notesList.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'drawer-card-meta';
      empty.textContent = total === 0
        ? 'Selecione qualquer trecho na tradução (à direita ou no modo Texto) para grifar com etiqueta de cor e salvar aqui.'
        : 'Nenhuma marcação corresponde a este filtro.';
      els.notesList.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of items) {
      const meta = HIGHLIGHT_TAGS[item.tag] || HIGHLIGHT_TAGS.citacao;
      const card = document.createElement('div');
      card.className = 'note-card' + (state.hlScrollPulseId === item.id ? ' pulse' : '');
      card.dataset.tag = item.tag || 'citacao';
      card.dataset.hlId = item.id;

      const head = document.createElement('div');
      head.className = 'note-card-head';

      const pill = document.createElement('span');
      pill.className = 'note-tag-pill';
      pill.textContent = `${meta.icon} ${meta.label}`;
      head.appendChild(pill);

      if (item.page) {
        const pgBtn = document.createElement('button');
        pgBtn.type = 'button';
        pgBtn.className = 'note-page-btn';
        pgBtn.textContent = `p. ${item.page}`;
        pgBtn.title = `Ir para a página ${item.page}`;
        pgBtn.addEventListener('click', () => {
          if (state.mode === 'pdf' && state.pdfDoc) {
            renderPdfPage(item.page, false);
          }
        });
        head.appendChild(pgBtn);
      }

      const excerpt = document.createElement('div');
      excerpt.className = 'note-excerpt';
      excerpt.textContent = `"${item.text}"`;

      card.append(head, excerpt);

      if (item.note) {
        const comment = document.createElement('div');
        comment.className = 'note-comment';
        comment.textContent = item.note;
        card.appendChild(comment);
      }

      const actions = document.createElement('div');
      actions.className = 'drawer-card-actions';

      const btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'btn btn-sm';
      btnEdit.textContent = '✏ Nota';
      btnEdit.addEventListener('click', async () => {
        const nextNote = prompt('Editar nota desta marcação:', item.note || '');
        if (nextNote === null) return;
        item.note = nextNote.trim();
        await NotesStore.put(item);
        await refreshDocHighlights();
        toast('Nota atualizada!');
      });

      const btnCopy = document.createElement('button');
      btnCopy.type = 'button';
      btnCopy.className = 'btn btn-sm';
      btnCopy.textContent = '📋 Copiar';
      btnCopy.addEventListener('click', () => {
        const pg = item.page ? ` (p. ${item.page})` : '';
        const out = `"${item.text}"${pg}${item.note ? '\nNota: ' + item.note : ''}`;
        navigator.clipboard.writeText(out);
        toast('Trecho copiado!');
      });

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn btn-sm btn-danger';
      btnDel.textContent = '🗑';
      btnDel.title = 'Excluir marcação';
      btnDel.addEventListener('click', async () => {
        await NotesStore.remove(item.id);
        await refreshDocHighlights();
        toast('Marcação removida.');
      });

      actions.append(btnEdit, btnCopy, btnDel);
      card.appendChild(actions);
      frag.appendChild(card);
    }
    els.notesList.appendChild(frag);

    if (state.hlScrollPulseId) {
      const target = els.notesList.querySelector(`.note-card[data-hl-id="${state.hlScrollPulseId}"]`);
      if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const clearId = state.hlScrollPulseId;
      setTimeout(() => {
        if (state.hlScrollPulseId === clearId) state.hlScrollPulseId = '';
        const el = els.notesList.querySelector(`.note-card[data-hl-id="${clearId}"]`);
        if (el) el.classList.remove('pulse');
      }, 1500);
    }
  }

  function openDrawer(drawerEl) {
    closeAllDrawers();
    drawerEl.hidden = false;
  }

  function closeAllDrawers() {
    els.savedDrawer.hidden = true;
    els.imagesDrawer.hidden = true;
    els.notesDrawer.hidden = true;
    hideHighlightBar();
  }

  // ================= DIVISOR REDIMENSIONÁVEL =================
  function setupResizer() {
    let dragging = false;
    els.paneResizer.addEventListener('pointerdown', (e) => {
      dragging = true;
      els.paneResizer.classList.add('dragging');
      els.paneResizer.setPointerCapture(e.pointerId);
    });

    els.paneResizer.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = els.pdfWorkspace.getBoundingClientRect();
      const pct = Math.max(25, Math.min(75, ((e.clientX - rect.left) / rect.width) * 100));
      els.pdfPane.style.flex = `0 0 ${pct}%`;
      els.transPane.style.flex = `1 1 ${100 - pct}%`;
    });

    els.paneResizer.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      els.paneResizer.classList.remove('dragging');
      if (state.pdfDoc && state.zoomMode === 'fit') {
        renderPdfPage(state.currentPage, false);
      }
    });
  }

  // ================= EVENTOS E INTERAÇÕES =================
  function triggerFilePicker() {
    els.hiddenFileInput.click();
  }

  els.pdfFileDisplay.addEventListener('click', triggerFilePicker);
  els.btnPickFile.addEventListener('click', triggerFilePicker);
  els.btnEmptyPick.addEventListener('click', triggerFilePicker);
  els.hiddenFileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) openPdfFileObject(e.target.files[0]);
    e.target.value = '';
  });

  // Cancelar exportação em segundo plano
  els.btnCancelExport.addEventListener('click', () => {
    if (state.exportActive) {
      state.exportCancelled = true;
      els.exportProgressText.textContent = 'Cancelando…';
    }
  });

  // Drag & Drop global em qualquer área da janela
  let dragCounter = 0;
  document.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    dragCounter++;
    els.dropOverlay.hidden = false;
  });
  document.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
  });
  document.addEventListener('dragleave', () => {
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0) els.dropOverlay.hidden = true;
  });
  document.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    dragCounter = 0;
    els.dropOverlay.hidden = true;
    openPdfFileObject(e.dataTransfer.files[0]);
  });

  // Alternar visualização do PDF: Traduzido (Lens) vs Original
  els.btnViewTranslated.addEventListener('click', () => {
    cfg.pdfViewMode = 'translated';
    applyCfg(true);
  });
  els.btnViewOriginal.addEventListener('click', () => {
    cfg.pdfViewMode = 'original';
    applyCfg(false);
  });

  els.pdfLensLayer.addEventListener('click', (e) => {
    const sent = e.target.closest('.pdf-lens-sent');
    if (sent) {
      speakBlockSentence(Number(sent.dataset.blockIdx), Number(sent.dataset.sentIdx));
      return;
    }
    const blkEl = e.target.closest('[data-block-idx]');
    if (blkEl) speakBlockSentence(Number(blkEl.dataset.blockIdx), 0);
  });

  els.pdfOverlay.addEventListener('click', (e) => {
    const box = e.target.closest('.pdf-line-box');
    if (!box) return;
    const idx = Number(box.dataset.blockIdx);
    if (!Number.isNaN(idx)) speakBlockSentence(idx, 0);
  });

  function handleSentenceClick(e) {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim().length > 1) {
      const anchorEl = sel.anchorNode?.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      const startSent = anchorEl?.closest?.('.sentence');
      if (startSent) {
        state.activeBlockIdx = Number(startSent.dataset.blockIdx);
        state.activeSentIdx = Number(startSent.dataset.sentIdx);
      }
      return;
    }
    const markEl = e.target.closest('mark.hl-mark');
    if (markEl && markEl.dataset.hlId) {
      state.hlScrollPulseId = markEl.dataset.hlId;
      openDrawer(els.notesDrawer);
      loadNotesDrawer();
      return;
    }
    const sp = e.target.closest('.sentence');
    if (!sp) return;
    const bIdx = Number(sp.dataset.blockIdx);
    const sIdx = Number(sp.dataset.sentIdx);
    if (!Number.isNaN(bIdx) && !Number.isNaN(sIdx)) speakBlockSentence(bIdx, sIdx);
  }
  els.transContainer.addEventListener('click', handleSentenceClick);
  els.quickTextOutput.addEventListener('click', handleSentenceClick);

  // Playback
  els.btnPlay.addEventListener('click', () => {
    if (!state.isSpeaking) {
      speakBlockSentence(Math.max(0, state.activeBlockIdx), Math.max(0, state.activeSentIdx));
    } else if (!state.isPaused) {
      window.speechSynthesis.pause();
      state.isPaused = true;
      els.btnPlay.textContent = '▶ Continuar';
      setStatus('Leitura pausada', 'ok');
      const tag = els.pdfOverlay.querySelector('.pdf-reading-tag');
      if (tag) tag.textContent = '⏸ Pausado';
    } else {
      window.speechSynthesis.resume();
      state.isPaused = false;
      els.btnPlay.textContent = '⏸ Pausar';
      const tag = els.pdfOverlay.querySelector('.pdf-reading-tag');
      if (tag) tag.textContent = '🔊 Lendo';
    }
  });
  els.btnStop.addEventListener('click', () => stopSpeech(true));
  els.btnPrevSent.addEventListener('click', () => stepSentence(-1));
  els.btnNextSent.addEventListener('click', () => stepSentence(1));

  // Navegação e Zoom PDF
  els.btnPrevPage.addEventListener('click', () => renderPdfPage(state.currentPage - 1, false));
  els.btnNextPage.addEventListener('click', () => renderPdfPage(state.currentPage + 1, false));
  els.pageInput.addEventListener('change', () => {
    const p = parseInt(els.pageInput.value, 10);
    if (!Number.isNaN(p)) renderPdfPage(p, false);
  });
  els.btnZoomIn.addEventListener('click', () => {
    if (!state.pdfDoc) return;
    state.zoomMode = 'manual';
    state.scale = Math.min(3.0, state.scale + 0.18);
    renderPdfPage(state.currentPage, false);
  });
  els.btnZoomOut.addEventListener('click', () => {
    if (!state.pdfDoc) return;
    state.zoomMode = 'manual';
    state.scale = Math.max(0.5, state.scale - 0.18);
    renderPdfPage(state.currentPage, false);
  });
  els.btnZoomFit.addEventListener('click', () => {
    if (!state.pdfDoc) return;
    state.zoomMode = 'fit';
    renderPdfPage(state.currentPage, false);
  });
  els.btnRetranslate.addEventListener('click', () => {
    if (!state.pdfDoc) return;
    state.pageCache.delete(state.currentPage);
    renderPdfPage(state.currentPage, cfg.autoSpeak);
  });

  // Aparência, Fonte e Preferências
  els.btnFontInc.addEventListener('click', () => { cfg.fontSize = Math.min(44, cfg.fontSize + 2); applyCfg(true); });
  els.btnFontDec.addEventListener('click', () => { cfg.fontSize = Math.max(13, cfg.fontSize - 2); applyCfg(true); });
  els.rateRange.addEventListener('input', () => { cfg.rate = Number(els.rateRange.value); applyCfg(false); });
  els.themeSelect.addEventListener('change', () => {
    cfg.theme = els.themeSelect.value;
    cfg.customBg = '';
    cfg.customFg = '';
    applyCfg(false);
  });
  els.colorFg.addEventListener('input', () => { cfg.customFg = els.colorFg.value; applyCfg(false); });
  els.colorBg.addEventListener('input', () => { cfg.customBg = els.colorBg.value; applyCfg(false); });
  els.btnResetColors.addEventListener('click', () => { cfg.customBg = ''; cfg.customFg = ''; applyCfg(false); });

  els.chkAutoSpeak.addEventListener('change', () => { cfg.autoSpeak = els.chkAutoSpeak.checked; saveCfg(); });
  els.chkAutoPage.addEventListener('change', () => { cfg.autoPage = els.chkAutoPage.checked; saveCfg(); });
  els.chkSkipHeaders.addEventListener('change', () => {
    cfg.skipHeaders = els.chkSkipHeaders.checked;
    saveCfg();
    if (state.pdfDoc) {
      state.pageCache.clear();
      renderPdfPage(state.currentPage, false);
    }
  });
  els.chkShowOriginal.addEventListener('change', () => {
    cfg.showOriginal = els.chkShowOriginal.checked;
    saveCfg();
    const pd = state.pageCache.get(state.currentPage);
    if (pd) renderTranslationBlocks(pd.blocks, els.transContainer);
  });
  els.targetLangSelect.addEventListener('change', () => {
    cfg.targetLang = els.targetLangSelect.value;
    saveCfg();
    loadVoices();
    if (state.pdfDoc) {
      state.pageCache.clear();
      renderPdfPage(state.currentPage, false);
    }
  });
  els.voiceSelect.addEventListener('change', () => {
    const v = state.voices[Number(els.voiceSelect.value)];
    if (v) { cfg.voice = v.name; saveCfg(); }
  });

  // Popover ⚙
  els.btnOptions.addEventListener('click', (e) => {
    e.stopPropagation();
    els.optionsPopover.hidden = !els.optionsPopover.hidden;
  });
  document.addEventListener('click', (e) => {
    if (!els.optionsPopover.hidden && !els.optionsPopover.contains(e.target) && e.target !== els.btnOptions) {
      els.optionsPopover.hidden = true;
    }
  });

  // Modos e Ações do canto direito
  els.modePdfBtn.addEventListener('click', () => switchMode('pdf'));
  els.modeTextBtn.addEventListener('click', () => switchMode('text'));

  els.btnNotes.addEventListener('click', () => {
    if (els.notesDrawer.hidden) {
      openDrawer(els.notesDrawer);
      loadNotesDrawer();
    } else {
      closeAllDrawers();
    }
  });
  els.btnCloseNotes.addEventListener('click', closeAllDrawers);

  els.btnExportMd.addEventListener('click', () => exportFichamento('md'));
  els.btnExportTxt.addEventListener('click', () => exportFichamento('txt'));
  els.btnExportDoc.addEventListener('click', () => exportFichamento('doc'));
  els.btnCopyNotes.addEventListener('click', () => exportFichamento('copy'));
  els.btnClearNotes.addEventListener('click', async () => {
    if (!state.docHighlights.length) return;
    if (!confirm(`Limpar todas as ${state.docHighlights.length} marcações deste documento?`)) return;
    await NotesStore.clearDoc(getCurrentDocKey());
    await refreshDocHighlights();
    toast('Fichamento limpo!');
  });

  els.notesFilterRow.addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    state.notesFilter = chip.dataset.filter || 'all';
    loadNotesDrawer();
  });

  els.highlightBar.addEventListener('click', (e) => {
    const tagBtn = e.target.closest('.hl-tag-btn');
    if (tagBtn) {
      setSelectedHlTag(tagBtn.dataset.tag);
      savePendingHighlight(tagBtn.dataset.tag);
    }
  });
  els.btnHlSave.addEventListener('click', () => savePendingHighlight(state.selectedHlTag));
  els.btnHlClose.addEventListener('click', hideHighlightBar);
  els.hlQuickNote.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      savePendingHighlight(state.selectedHlTag);
    } else if (e.key === 'Escape') {
      hideHighlightBar();
    }
  });

  const scheduleSelectionCheck = () => setTimeout(maybeShowHighlightBar, 20);
  els.transContainer.addEventListener('mouseup', scheduleSelectionCheck);
  els.transContainer.addEventListener('keyup', scheduleSelectionCheck);
  els.quickTextOutput.addEventListener('mouseup', scheduleSelectionCheck);
  els.quickTextOutput.addEventListener('keyup', scheduleSelectionCheck);

  document.addEventListener('mousedown', (e) => {
    if (!els.highlightBar.hidden && !els.highlightBar.contains(e.target)) {
      if (!els.transContainer.contains(e.target) && !els.quickTextOutput.contains(e.target)) {
        hideHighlightBar();
      }
    }
  });
  els.transScrollArea.addEventListener('scroll', () => {
    if (!els.highlightBar.hidden) hideHighlightBar();
  }, { passive: true });

  els.btnImages.addEventListener('click', () => {
    if (!state.pdfDoc) {
      toast('Abra um PDF primeiro para extrair imagens.');
      return;
    }
    if (els.imagesDrawer.hidden) {
      openDrawer(els.imagesDrawer);
      loadImagesDrawer();
    } else {
      closeAllDrawers();
    }
  });
  els.btnCloseImages.addEventListener('click', closeAllDrawers);

  els.btnDownloadAllImages.addEventListener('click', () => {
    const imgs = state.extractedImages;
    if (!imgs.length) return;
    imgs.forEach((item, i) => {
      setTimeout(() => triggerBrowserDownload(item.url, item.filename), i * 160);
    });
    toast(`Baixando ${imgs.length} ${imgs.length === 1 ? 'imagem original' : 'imagens originais'}…`);
  });

  els.btnPageSnapshot.addEventListener('click', downloadCurrentPageSnapshot);

  els.btnSaved.addEventListener('click', () => {
    if (els.savedDrawer.hidden) {
      openDrawer(els.savedDrawer);
      loadSavedDrawer();
    } else {
      closeAllDrawers();
    }
  });
  els.btnCloseSaved.addEventListener('click', closeAllDrawers);

  els.btnCopy.addEventListener('click', () => {
    const txt = getCurrentTranslatedText();
    if (!txt) return toast('Nada traduzido nesta página para copiar.');
    navigator.clipboard.writeText(txt);
    if (state.mode === 'pdf') {
      const pd = state.pageCache.get(state.currentPage);
      const total = pd ? pd.blocks.length : 0;
      const done = pd ? pd.blocks.filter(b => b.status === 'done').length : 0;
      toast(done < total
        ? `Copiados ${done}/${total} blocos já traduzidos da página ${state.currentPage}.`
        : `Página ${state.currentPage} inteira copiada (${total} blocos)!`);
    } else {
      toast('Tradução copiada!');
    }
  });

  // Baixar (Downloads) e Salvar (Salvos) — ambos abrem modal rápido e executam EM SEGUNDO PLANO!
  els.btnDownload.addEventListener('click', () => openExportDialog('download'));
  els.btnSave.addEventListener('click', () => openExportDialog('save'));

  els.savePdfForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.saveFileNameInput.value.trim();
    if (!name) return;
    const scope = els.savePdfForm.querySelector('input[name="saveScope"]:checked')?.value || 'current';
    const mode = state.exportMode;
    const alsoOther = els.chkAlsoOtherDest.checked;
    // Fecha IMEDIATAMENTE o modal para o usuário continuar usando o app normalmente!
    els.savePdfDialog.close();
    runBackgroundVectorExport({ name, scope, mode, alsoOther });
  });
  els.btnCloseSaveDialog.addEventListener('click', () => els.savePdfDialog.close());
  els.btnCancelSave.addEventListener('click', () => els.savePdfDialog.close());

  // Modo Texto: manual ao digitar / automático no Ctrl+V (1100 ms)
  els.quickTextInput.addEventListener('input', (e) => {
    if (e.inputType === 'insertFromPaste' || (Date.now() - state.lastPasteAt) < 120) {
      return;
    }
    if (state.pasteAutoTimer) {
      clearTimeout(state.pasteAutoTimer);
      state.pasteAutoTimer = null;
      setStatus('Editando manualmente — clique em Traduzir (Ctrl+Enter)', 'ok');
    }
  });

  els.quickTextInput.addEventListener('paste', () => {
    state.lastPasteAt = Date.now();
    clearTimeout(state.pasteAutoTimer);
    setStatus('Texto colado — traduzindo em instantes…', 'busy');
    state.pasteAutoTimer = setTimeout(() => {
      state.pasteAutoTimer = null;
      translateQuickText(els.quickTextInput.value);
    }, 1100);
  });

  els.quickTextInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      translateQuickText(els.quickTextInput.value);
    }
  });

  window.addEventListener('paste', (e) => {
    if (state.mode !== 'text' || document.activeElement === els.quickTextInput) return;
    const pasted = (e.clipboardData || window.clipboardData)?.getData('text');
    if (pasted) {
      e.preventDefault();
      state.lastPasteAt = Date.now();
      els.quickTextInput.value = pasted;
      clearTimeout(state.pasteAutoTimer);
      setStatus('Texto colado — traduzindo em instantes…', 'busy');
      state.pasteAutoTimer = setTimeout(() => {
        state.pasteAutoTimer = null;
        translateQuickText(els.quickTextInput.value);
      }, 1100);
    }
  });

  els.btnTranslateManual.addEventListener('click', () => translateQuickText(els.quickTextInput.value));

  els.btnPasteText.addEventListener('click', async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        state.lastPasteAt = Date.now();
        els.quickTextInput.value = clip;
        clearTimeout(state.pasteAutoTimer);
        setStatus('Texto colado — traduzindo em instantes…', 'busy');
        state.pasteAutoTimer = setTimeout(() => {
          state.pasteAutoTimer = null;
          translateQuickText(els.quickTextInput.value);
        }, 1100);
      }
    } catch (_) {
      els.quickTextInput.focus();
      toast('Use Ctrl+V na caixa de texto.');
    }
  });

  els.btnClearText.addEventListener('click', () => {
    clearTimeout(state.pasteAutoTimer);
    stopSpeech(false);
    els.quickTextInput.value = '';
    state.quickBlocks = [];
    els.quickTextOutput.innerHTML = '<div class="trans-placeholder">A tradução aparecerá aqui.</div>';
    setStatus('Limpo', 'ok');
  });

  // Atalhos globais
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      els.btnPlay.click();
    } else if (e.code === 'Escape') {
      if (!els.savedDrawer.hidden || !els.imagesDrawer.hidden || !els.notesDrawer.hidden || !els.highlightBar.hidden || !els.optionsPopover.hidden) {
        closeAllDrawers();
        els.optionsPopover.hidden = true;
      } else {
        stopSpeech(true);
      }
    } else if (e.code === 'ArrowRight' && state.mode === 'pdf' && state.pdfDoc && state.currentPage < state.totalPages) {
      e.preventDefault();
      renderPdfPage(state.currentPage + 1, false);
    } else if (e.code === 'ArrowLeft' && state.mode === 'pdf' && state.pdfDoc && state.currentPage > 1) {
      e.preventDefault();
      renderPdfPage(state.currentPage - 1, false);
    }
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!state.pdfDoc || state.zoomMode !== 'fit') return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderPdfPage(state.currentPage, false), 200);
  });

  // ================= INICIALIZAÇÃO =================
  applyCfg(false);
  setupResizer();
  refreshDocHighlights();
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();

  // Registra Service Worker (PWA instalável) apenas em HTTPS ou localhost (nunca em file://)
  if (
    !window.__PDF_STUDIO_SINGLE_FILE__ &&
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
