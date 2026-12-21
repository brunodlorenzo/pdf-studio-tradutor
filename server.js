const http = require('http');
const https = require('https');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { exec, execFile } = require('child_process');
const { PDFDocument, rgb, StandardFonts } = require('./vendor/pdf-lib.min.js');
const fontkit = require('./vendor/fontkit.umd.min.js');

const PORT = 3457;
const APP_DIR = __dirname;
const GNSS_DIR = path.resolve(__dirname, '..');
const VENDOR_DIR = path.join(APP_DIR, 'vendor');
const SAVE_DIR = path.join(APP_DIR, 'Salvos');
const TXT_FILE = path.join(APP_DIR, 't.txt');
const WIN_FONTS_DIR = process.env.WINDIR ? path.join(process.env.WINDIR, 'Fonts') : 'C:\\Windows\\Fonts';

if (!fs.existsSync(SAVE_DIR)) {
  try { fs.mkdirSync(SAVE_DIR, { recursive: true }); } catch (_) {}
}

// Cache LRU em memória para traduções instantâneas ao navegar páginas
const translationCache = new Map();
const MAX_CACHE_ENTRIES = 1500;

function cacheGet(key) {
  if (!translationCache.has(key)) return null;
  const val = translationCache.get(key);
  translationCache.delete(key);
  translationCache.set(key, val);
  return val;
}

function cacheSet(key, val) {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    translationCache.delete(oldestKey);
  }
  translationCache.set(key, val);
}

// Armazenamento temporário para downloads diretos (sem poluir Salvos) com TTL de 5 min
const tempExports = new Map();
const TEMP_EXPORT_TTL_MS = 5 * 60 * 1000;

function storeTempExport(buffer, filename) {
  const now = Date.now();
  for (const [k, v] of tempExports.entries()) {
    if (v.expiresAt <= now) tempExports.delete(k);
  }
  const token = crypto.randomBytes(16).toString('hex');
  tempExports.set(token, {
    buffer,
    filename,
    expiresAt: now + TEMP_EXPORT_TTL_MS
  });
  return token;
}

// Cache de bytes das fontes TrueType do sistema (carrega do disco apenas 1 vez)
const fontBytesCache = new Map();
const FONT_FILE_MAP = {
  palatino: {
    normal: 'pala.ttf',
    bold: 'palab.ttf',
    italic: 'palai.ttf',
    boldItalic: 'palabi.ttf',
    stdNormal: StandardFonts.TimesRoman,
    stdBold: StandardFonts.TimesRomanBold,
    stdItalic: StandardFonts.TimesRomanItalic,
    stdBoldItalic: StandardFonts.TimesRomanBoldItalic
  },
  times: {
    normal: 'times.ttf',
    bold: 'timesbd.ttf',
    italic: 'timesi.ttf',
    boldItalic: 'timesbi.ttf',
    stdNormal: StandardFonts.TimesRoman,
    stdBold: StandardFonts.TimesRomanBold,
    stdItalic: StandardFonts.TimesRomanItalic,
    stdBoldItalic: StandardFonts.TimesRomanBoldItalic
  },
  georgia: {
    normal: 'georgia.ttf',
    bold: 'georgiab.ttf',
    italic: 'georgiai.ttf',
    boldItalic: 'georgiaz.ttf',
    stdNormal: StandardFonts.TimesRoman,
    stdBold: StandardFonts.TimesRomanBold,
    stdItalic: StandardFonts.TimesRomanItalic,
    stdBoldItalic: StandardFonts.TimesRomanBoldItalic
  },
  calibri: {
    normal: 'calibri.ttf',
    bold: 'calibrib.ttf',
    italic: 'calibrii.ttf',
    boldItalic: 'calibriz.ttf',
    stdNormal: StandardFonts.Helvetica,
    stdBold: StandardFonts.HelveticaBold,
    stdItalic: StandardFonts.HelveticaOblique,
    stdBoldItalic: StandardFonts.HelveticaBoldOblique
  },
  sans: {
    normal: 'arial.ttf',
    bold: 'arialbd.ttf',
    italic: 'ariali.ttf',
    boldItalic: 'arialbi.ttf',
    stdNormal: StandardFonts.Helvetica,
    stdBold: StandardFonts.HelveticaBold,
    stdItalic: StandardFonts.HelveticaOblique,
    stdBoldItalic: StandardFonts.HelveticaBoldOblique
  }
};

async function getSystemFontBytes(filename) {
  if (!filename) return null;
  if (fontBytesCache.has(filename)) return fontBytesCache.get(filename);
  const fullPath = path.join(WIN_FONTS_DIR, filename);
  try {
    const bytes = await fsp.readFile(fullPath);
    fontBytesCache.set(filename, bytes);
    return bytes;
  } catch (_) {
    fontBytesCache.set(filename, null);
    return null;
  }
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

function httpsRequestWithTimeout(url, options = {}, timeoutMs = 9000) {
  return new Promise((resolve, reject) => {
    const isPost = options.method === 'POST';
    const body = options.body || '';

    const req = https.request(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: timeoutMs
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode, data }));
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Tempo limite esgotado ao traduzir.'));
    });

    req.on('error', reject);
    if (isPost && body) req.write(body);
    req.end();
  });
}

function parseGooglePayload(raw) {
  const parsed = JSON.parse(raw);
  if (parsed && Array.isArray(parsed[0])) {
    const translated = parsed[0].map(item => (item && item[0]) ? item[0] : '').join('');
    const detectedLang = parsed[2] || 'auto';
    return { translated, detectedLang };
  }
  throw new Error('Formato inesperado do serviço de tradução.');
}

async function translateSingleChunk(text, targetLang = 'pt', sourceLang = 'auto') {
  const cacheKey = `${sourceLang}|${targetLang}|${text}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  if (text.length <= 1600) {
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await httpsRequestWithTimeout(url, { headers: { 'User-Agent': userAgent } }, 7000);
      if (res.statusCode === 200) {
        const result = parseGooglePayload(res.data);
        cacheSet(cacheKey, result);
        return result;
      }
    } catch (_) {}
  }

  const postData = new URLSearchParams({
    client: 'gtx',
    sl: sourceLang,
    tl: targetLang,
    dt: 't',
    q: text
  }).toString();

  const res = await httpsRequestWithTimeout('https://translate.googleapis.com/translate_a/single', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'Content-Length': Buffer.byteLength(postData),
      'User-Agent': userAgent
    },
    body: postData
  }, 10000);

  if (res.statusCode !== 200) {
    throw new Error(`Serviço de tradução retornou HTTP ${res.statusCode}`);
  }

  const result = parseGooglePayload(res.data);
  cacheSet(cacheKey, result);
  return result;
}

async function translateFullText(rawText, targetLang = 'pt', sourceLang = 'auto') {
  const cleaned = cleanPdfText(rawText);
  if (!cleaned) return { translated: '', detectedLang: 'auto' };

  if (cleaned.length <= 1500) {
    return await translateSingleChunk(cleaned, targetLang, sourceLang);
  }

  const pieces = cleaned.split(/\n+/);
  const chunks = [];
  let current = '';

  for (const piece of pieces) {
    if (piece.length > 1400) {
      if (current) { chunks.push(current.trim()); current = ''; }
      const subSentences = piece.match(/[^.!?]+[.!?]*\s*/g) || [piece];
      let subBuf = '';
      for (const s of subSentences) {
        if ((subBuf.length + s.length) > 1400 && subBuf) {
          chunks.push(subBuf.trim());
          subBuf = s;
        } else {
          subBuf += s;
        }
      }
      if (subBuf.trim()) chunks.push(subBuf.trim());
    } else if ((current.length + piece.length) > 1400 && current) {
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

// ================= EDITOR VETORIAL NATIVO DE PDF (pdf-lib + fontkit) =================
function parseCssColorToRgb(colorStr, fallback = { r: 1, g: 1, b: 1 }) {
  if (!colorStr || typeof colorStr !== 'string') return rgb(fallback.r, fallback.g, fallback.b);
  const s = colorStr.trim();
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  if (rgbMatch) {
    return rgb(
      Math.max(0, Math.min(255, Number(rgbMatch[1]))) / 255,
      Math.max(0, Math.min(255, Number(rgbMatch[2]))) / 255,
      Math.max(0, Math.min(255, Number(rgbMatch[3]))) / 255
    );
  }
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (hexMatch) {
    const hex = hexMatch[1].length === 3
      ? hexMatch[1].split('').map(c => c + c).join('')
      : hexMatch[1];
    const num = parseInt(hex, 16);
    return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
  }
  return rgb(fallback.r, fallback.g, fallback.b);
}

function sanitizeTextForStandardFont(str) {
  return String(str || '')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function sanitizeControlChars(str) {
  return String(str || '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function safeMeasureWidth(font, text, size) {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch (_) {
    let total = 0;
    for (const ch of text) {
      try { total += font.widthOfTextAtSize(ch, size); } catch (_) { total += size * 0.5; }
    }
    return total;
  }
}

function filterEncodableChars(font, text) {
  try {
    font.widthOfTextAtSize(text, 10);
    return text;
  } catch (_) {
    let out = '';
    for (const ch of text) {
      try {
        font.widthOfTextAtSize(ch, 10);
        out += ch;
      } catch (_) {
        // Ignora glifo exótico ausente na fonte TTF
      }
    }
    return out;
  }
}

function wrapVectorLines(font, text, fontSize, maxWidth) {
  const cleaned = sanitizeControlChars(text).replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (safeMeasureWidth(font, candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else if (!current) {
      // Palavra individual mais larga que a caixa: quebra por caractere com segurança
      let part = '';
      for (const ch of word) {
        const nextPart = part + ch;
        if (part && safeMeasureWidth(font, nextPart, fontSize) > maxWidth) {
          lines.push(part);
          part = ch;
        } else {
          part = nextPart;
        }
      }
      current = part;
    } else {
      lines.push(current);
      if (safeMeasureWidth(font, word, fontSize) > maxWidth) {
        let part = '';
        for (const ch of word) {
          const nextPart = part + ch;
          if (part && safeMeasureWidth(font, nextPart, fontSize) > maxWidth) {
            lines.push(part);
            part = ch;
          } else {
            part = nextPart;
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

async function buildTranslatedVectorPdf({ sourcePdfPath, sourcePdfBase64, scope, pagesData }) {
  let origBytes;
  if (sourcePdfBase64) {
    const cleanB64 = String(sourcePdfBase64).replace(/^data:application\/pdf;base64,/i, '');
    origBytes = Buffer.from(cleanB64, 'base64');
  } else if (sourcePdfPath) {
    const normalized = normalizeUserPath(sourcePdfPath);
    if (!normalized || !fs.existsSync(normalized)) {
      throw new Error('Arquivo PDF original não encontrado no disco para gerar o PDF vetorial.');
    }
    origBytes = await fsp.readFile(normalized);
  } else {
    throw new Error('Origem do PDF não informada.');
  }

  if (!Array.isArray(pagesData) || !pagesData.length) {
    throw new Error('Nenhuma página traduzida enviada para exportação.');
  }

  const srcDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
  const totalSrcPages = srcDoc.getPageCount();

  let outDoc;
  const targetPageMap = new Map(); // pageNum (1-based) -> pdfPage

  if (scope === 'current' && pagesData.length === 1) {
    const targetPageNum = Math.max(1, Math.min(totalSrcPages, Number(pagesData[0].pageNum || 1)));
    outDoc = await PDFDocument.create();
    outDoc.registerFontkit(fontkit);
    const [copiedPage] = await outDoc.copyPages(srcDoc, [targetPageNum - 1]);
    outDoc.addPage(copiedPage);
    targetPageMap.set(targetPageNum, copiedPage);
  } else {
    outDoc = srcDoc;
    outDoc.registerFontkit(fontkit);
    for (const p of pagesData) {
      const pNum = Number(p.pageNum);
      if (pNum >= 1 && pNum <= totalSrcPages) {
        targetPageMap.set(pNum, outDoc.getPage(pNum - 1));
      }
    }
  }

  // Embed de fontes TrueType do sistema sob demanda com subsetting (arquivo leve + acentuação PT-BR perfeita!)
  const embeddedFontCache = new Map();

  async function resolvePdfFont(familyHint, isBold, isItalic, isSerif) {
    let hint = String(familyHint || '').toLowerCase();
    if (!FONT_FILE_MAP[hint]) {
      hint = isSerif ? 'times' : 'sans';
    }
    const variant = isBold && isItalic
      ? 'boldItalic'
      : isBold
        ? 'bold'
        : isItalic
          ? 'italic'
          : 'normal';
    const key = `${hint}:${variant}`;
    if (embeddedFontCache.has(key)) return embeddedFontCache.get(key);

    const spec = FONT_FILE_MAP[hint];
    const ttfFile = spec[variant] || spec.normal;
    const ttfBytes = await getSystemFontBytes(ttfFile);

    let entry;
    if (ttfBytes) {
      try {
        const font = await outDoc.embedFont(ttfBytes, { subset: true });
        entry = { font, isStandard: false };
      } catch (_) {
        const stdKey = variant === 'boldItalic' ? 'stdBoldItalic' : variant === 'bold' ? 'stdBold' : variant === 'italic' ? 'stdItalic' : 'stdNormal';
        const font = await outDoc.embedFont(spec[stdKey]);
        entry = { font, isStandard: true };
      }
    } else {
      const stdKey = variant === 'boldItalic' ? 'stdBoldItalic' : variant === 'bold' ? 'stdBold' : variant === 'italic' ? 'stdItalic' : 'stdNormal';
      const font = await outDoc.embedFont(spec[stdKey]);
      entry = { font, isStandard: true };
    }

    embeddedFontCache.set(key, entry);
    return entry;
  }

  for (const pData of pagesData) {
    const pNum = Number(pData.pageNum);
    const pdfPage = targetPageMap.get(pNum);
    if (!pdfPage || !Array.isArray(pData.blocks)) continue;

    let box;
    try {
      box = pdfPage.getCropBox();
    } catch (_) {
      box = pdfPage.getMediaBox();
    }
    const cropX = box.x || 0;
    const cropY = box.y || 0;
    const cropW = box.width || 595.28;
    const cropH = box.height || 841.89;

    for (const blk of pData.blocks) {
      const text = String(blk.translated || '').trim();
      if (!text || !blk.unionBox || !Array.isArray(blk.boxes) || !blk.boxes.length) continue;

      const isPaper = blk.isPaper !== false;
      // Regra obrigatória: páginas de papel sempre saem com fundo BRANCO PADRÃO no PDF exportado
      const bgRgb = isPaper
        ? rgb(1, 1, 1)
        : parseCssColorToRgb(blk.bgColor, { r: 1, g: 1, b: 1 });
      const inkRgb = (!isPaper && String(blk.inkColor || '').toLowerCase() === '#ffffff')
        ? rgb(1, 1, 1)
        : rgb(0.06, 0.06, 0.06);

      // 1. Retângulos vetoriais cobrindo exclusivamente as linhas originais de texto
      for (const lb of blk.boxes) {
        const padX = 1.5;
        const padY = 1.5;
        const rx = Math.max(cropX, cropX + lb.x * cropW - padX);
        const ry = Math.max(cropY, cropY + (1 - (lb.y + lb.h)) * cropH - padY);
        const rw = Math.min(cropX + cropW - rx, lb.w * cropW + padX * 2);
        const rh = Math.min(cropY + cropH - ry, lb.h * cropH + padY * 2);
        if (rw > 0 && rh > 0) {
          pdfPage.drawRectangle({ x: rx, y: ry, width: rw, height: rh, color: bgRgb });
        }
      }

      // 2. Seleciona fonte correspondente e ajusta tamanho dentro da caixa original
      const { font, isStandard } = await resolvePdfFont(
        blk.fontFamilyHint,
        Boolean(blk.isBold),
        Boolean(blk.isItalic),
        Boolean(blk.isSerif)
      );

      const safeText = isStandard
        ? sanitizeTextForStandardFont(text)
        : filterEncodableChars(font, sanitizeControlChars(text));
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
        lines = wrapVectorLines(font, safeText, fontSize, boxW);
        const neededH = lines.length * fontSize * lineRatio;
        if (neededH <= maxH || fontSize <= minPt) break;
        fontSize *= 0.93;
        lineRatio = Math.max(1.05, lineRatio - 0.025);
      }

      // 3. Escreve texto vetorial real e selecionável com a fonte correspondente
      const textX = cropX + u.x * cropW;
      const topPdfY = cropY + (1 - u.y) * cropH;
      const stepY = fontSize * lineRatio;

      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const baselineY = topPdfY - fontSize * 0.84 - i * stepY;
        if (baselineY < cropY - fontSize) break;
        try {
          pdfPage.drawText(lineText, {
            x: textX,
            y: baselineY,
            size: fontSize,
            font,
            color: inkRgb
          });
        } catch (_) {
          // Fallback seguro por caractere se algum glifo raro falhar
          const cleanedLine = sanitizeTextForStandardFont(lineText);
          if (cleanedLine) {
            try {
              pdfPage.drawText(cleanedLine, {
                x: textX,
                y: baselineY,
                size: fontSize,
                font,
                color: inkRgb
              });
            } catch (_) {}
          }
        }
      }
    }
  }

  const savedBytes = await outDoc.save({ useObjectStreams: true });
  return Buffer.from(savedBytes);
}

const ALLOWED_FONT_FILES = new Set(
  Object.values(FONT_FILE_MAP).reduce((acc, spec) => {
    [spec.normal, spec.bold, spec.italic, spec.boldItalic].forEach(f => {
      if (f) acc.push(f.toLowerCase());
    });
    return acc;
  }, [])
);

function readRawBody(req, maxBytes = 80 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Conteúdo excedeu o limite máximo permitido.'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function normalizeUserPath(inputPath) {
  let cleaned = String(inputPath || '').trim();
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (!cleaned) return '';
  if (!path.isAbsolute(cleaned)) {
    return path.resolve(GNSS_DIR, cleaned);
  }
  return path.normalize(cleaned);
}

function openNativePdfPicker(initialDir) {
  return new Promise((resolve) => {
    const startDir = (initialDir && fs.existsSync(initialDir)) ? initialDir : GNSS_DIR;
    const escapedDir = startDir.replace(/'/g, "''");
    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$owner.StartPosition = 'CenterScreen'
$owner.ShowInTaskbar = $false
$owner.Opacity = 0
$dlg = New-Object System.Windows.Forms.OpenFileDialog
$dlg.Title = 'Selecione um arquivo PDF para traduzir e ouvir'
$dlg.InitialDirectory = '${escapedDir}'
$dlg.Filter = 'Arquivos PDF (*.pdf)|*.pdf|Todos os arquivos (*.*)|*.*'
$dlg.Multiselect = $false
$res = $dlg.ShowDialog($owner)
$owner.Dispose()
if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
  Write-Output $dlg.FileName
}
`;
    execFile('powershell.exe', ['-NoProfile', '-STA', '-Command', psScript], { encoding: 'utf8', maxBuffer: 1024 * 1024 }, (err, stdout) => {
      if (err) return resolve({ cancelled: true, error: err.message });
      const chosen = String(stdout || '').trim();
      if (!chosen) return resolve({ cancelled: true });
      resolve({ cancelled: false, fullPath: chosen });
    });
  });
}

function safeFilename(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|\r\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90) || 'traducao';
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 40 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Conteúdo excedeu o limite máximo permitido.'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw || '{}'));
      } catch (_) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

async function serveStaticFile(res, filePath, cacheControl = 'no-cache') {
  try {
    const data = await fsp.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl
    });
    res.end(data);
  } catch (_) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Arquivo não encontrado');
  }
}

function makeContentDisposition(dispositionType, filename) {
  const asciiFallback = String(filename || 'documento.pdf').replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');
  return `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

async function servePdfStream(req, res, rawPath, downloadName = '', asAttachment = false) {
  const fullPath = normalizeUserPath(rawPath);
  if (!fullPath || !fullPath.toLowerCase().endsWith('.pdf')) {
    return sendJson(res, 400, { error: 'Informe um arquivo com extensão .pdf válido.' });
  }

  let stat;
  try {
    stat = await fsp.stat(fullPath);
  } catch (_) {
    return sendJson(res, 404, { error: 'Arquivo PDF não encontrado no caminho informado.' });
  }

  if (!stat.isFile()) {
    return sendJson(res, 400, { error: 'O caminho informado não é um arquivo PDF.' });
  }

  const totalSize = stat.size;
  const range = req.headers.range;
  const dispType = asAttachment ? 'attachment' : 'inline';
  const extraHeaders = downloadName
    ? { 'Content-Disposition': makeContentDisposition(dispType, downloadName) }
    : {};

  if (range && !asAttachment) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;

    if (start >= totalSize || end >= totalSize || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
      return res.end();
    }

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': (end - start) + 1,
      'Content-Type': 'application/pdf',
      'Cache-Control': 'no-store',
      ...extraHeaders
    });
    fs.createReadStream(fullPath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': totalSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': 'application/pdf',
      'Cache-Control': 'no-store',
      ...extraHeaders
    });
    fs.createReadStream(fullPath).pipe(res);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const pathname = decodeURIComponent(parsed.pathname);

    if (req.method === 'GET' && pathname === '/') {
      return await serveStaticFile(res, path.join(APP_DIR, 'index.html'));
    }
    if (req.method === 'GET' && pathname === '/style.css') {
      return await serveStaticFile(res, path.join(APP_DIR, 'style.css'));
    }
    if (req.method === 'GET' && pathname === '/app.js') {
      return await serveStaticFile(res, path.join(APP_DIR, 'app.js'));
    }
    if (req.method === 'GET' && pathname === '/vendor/pdf.min.js') {
      return await serveStaticFile(res, path.join(VENDOR_DIR, 'pdf.min.js'), 'public, max-age=86400');
    }
    if (req.method === 'GET' && pathname === '/vendor/pdf.worker.min.js') {
      return await serveStaticFile(res, path.join(VENDOR_DIR, 'pdf.worker.min.js'), 'public, max-age=86400');
    }
    if (req.method === 'GET' && pathname === '/vendor/pdf-lib.min.js') {
      return await serveStaticFile(res, path.join(VENDOR_DIR, 'pdf-lib.min.js'), 'public, max-age=86400');
    }
    if (req.method === 'GET' && pathname === '/vendor/fontkit.umd.min.js') {
      return await serveStaticFile(res, path.join(VENDOR_DIR, 'fontkit.umd.min.js'), 'public, max-age=86400');
    }

    // Serve fontes TrueType do Windows sob whitelist estrita (sem path traversal)
    if (req.method === 'GET' && pathname.startsWith('/api/font/')) {
      const requested = pathname.slice('/api/font/'.length).trim();
      const baseFont = path.basename(requested).toLowerCase();
      if (!requested || requested !== path.basename(requested) || !ALLOWED_FONT_FILES.has(baseFont)) {
        return sendJson(res, 403, { error: 'Fonte não permitida.' });
      }
      const bytes = await getSystemFontBytes(baseFont);
      if (!bytes) return sendJson(res, 404, { error: 'Fonte não encontrada.' });
      res.writeHead(200, {
        'Content-Type': 'font/ttf',
        'Content-Length': bytes.length,
        'Cache-Control': 'public, max-age=86400'
      });
      return res.end(bytes);
    }

    // Salva PDF binário gerado diretamente no navegador (sem re-processamento pesado no servidor)
    if (req.method === 'POST' && pathname === '/api/save-pdf-bin') {
      const rawName = parsed.searchParams.get('name') || 'traducao';
      const base = safeFilename(String(rawName).replace(/\.pdf$/i, ''));
      const pdfBytes = await readRawBody(req, 80 * 1024 * 1024);
      if (!pdfBytes || pdfBytes.length < 16) {
        return sendJson(res, 400, { error: 'Arquivo PDF vazio ou inválido.' });
      }
      await fsp.mkdir(SAVE_DIR, { recursive: true });
      const outPdfPath = path.join(SAVE_DIR, `${base}.pdf`);
      await fsp.writeFile(outPdfPath, pdfBytes);
      return sendJson(res, 200, { name: base, size: pdfBytes.length, pdfPath: outPdfPath });
    }

    // Salva metadados (.txt + .json) de um PDF traduzido salvo via /api/save-pdf-bin
    if (req.method === 'POST' && pathname === '/api/save-meta') {
      const payload = await readJsonBody(req, 20 * 1024 * 1024);
      const base = safeFilename(String(payload.name || '').replace(/\.pdf$/i, ''));
      await fsp.mkdir(SAVE_DIR, { recursive: true });
      const outPdfPath = path.join(SAVE_DIR, `${base}.pdf`);
      await fsp.writeFile(path.join(SAVE_DIR, `${base}.txt`), payload.text || '', 'utf8');
      await fsp.writeFile(path.join(SAVE_DIR, `${base}.json`), JSON.stringify({
        name: base,
        hasPdf: fs.existsSync(outPdfPath),
        vectorPdf: true,
        pageCount: Number(payload.pageCount || 1),
        pdfPath: payload.sourcePdfPath || '',
        savedPdfPath: outPdfPath,
        page: Number(payload.page || 1),
        text: payload.text || '',
        original: payload.original || '',
        savedAt: new Date().toISOString()
      }, null, 2), 'utf8');
      return sendJson(res, 200, { name: base, ok: true });
    }

    // Encerramento limpo solicitado pelo botão "Encerrar PDF Studio" na interface
    if (req.method === 'POST' && pathname === '/api/shutdown') {
      sendJson(res, 200, { ok: true });
      setTimeout(() => process.exit(0), 200);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/pdf-check') {
      const body = await readJsonBody(req);
      const normalized = normalizeUserPath(body.path);
      if (!normalized) {
        return sendJson(res, 400, { error: 'Digite ou cole o caminho de um arquivo PDF.' });
      }
      if (!fs.existsSync(normalized)) {
        return sendJson(res, 404, { error: `Caminho não encontrado: ${normalized}` });
      }
      const stat = await fsp.stat(normalized);
      if (stat.isDirectory()) {
        return sendJson(res, 400, { error: 'O caminho informado é uma pasta. Cole o caminho completo de um arquivo .pdf.' });
      }
      if (!normalized.toLowerCase().endsWith('.pdf')) {
        return sendJson(res, 400, { error: 'O arquivo informado não é um PDF (.pdf).' });
      }
      return sendJson(res, 200, {
        isDirectory: false,
        fullPath: normalized,
        name: path.basename(normalized),
        size: stat.size
      });
    }

    if (req.method === 'GET' && pathname === '/api/pdf') {
      const targetPath = parsed.searchParams.get('path') || '';
      return await servePdfStream(req, res, targetPath);
    }

    if (req.method === 'POST' && pathname === '/api/pick-pdf') {
      const body = await readJsonBody(req);
      const initialDir = body.currentPath ? path.dirname(normalizeUserPath(body.currentPath)) : GNSS_DIR;
      const result = await openNativePdfPicker(initialDir);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/translate') {
      const { text, targetLang = 'pt', sourceLang = 'auto', syncTxt = false } = await readJsonBody(req);
      const result = await translateFullText(text || '', targetLang, sourceLang);
      if (syncTxt) {
        await fsp.writeFile(TXT_FILE, result.translated, 'utf8').catch(() => {});
      }
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/settext') {
      const { text } = await readJsonBody(req);
      await fsp.writeFile(TXT_FILE, text || '', 'utf8').catch(() => {});
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/current') {
      let text = '';
      if (fs.existsSync(TXT_FILE)) {
        text = await fsp.readFile(TXT_FILE, 'utf8').catch(() => '');
      }
      return sendJson(res, 200, { text });
    }

    if (req.method === 'POST' && pathname === '/api/clear') {
      await fsp.writeFile(TXT_FILE, '', 'utf8').catch(() => {});
      return sendJson(res, 200, { ok: true });
    }

    // Exporta PDF VETORIAL REAL (texto selecionável, mesma fonte, fundo branco padrão!)
    if (req.method === 'POST' && pathname === '/api/export-vector-pdf') {
      const payload = await readJsonBody(req, 45 * 1024 * 1024);
      const base = safeFilename(String(payload.name || '').replace(/\.pdf$/i, ''));
      const saveToSalvos = payload.saveToSalvos !== false;
      const wantDownload = Boolean(payload.download);
      const scope = payload.scope === 'all' ? 'all' : 'current';
      const pagesData = Array.isArray(payload.pagesData) ? payload.pagesData : [];

      const pdfBuffer = await buildTranslatedVectorPdf({
        sourcePdfPath: payload.sourcePdfPath || '',
        sourcePdfBase64: payload.sourcePdfBase64 || '',
        scope,
        pagesData
      });

      const response = {
        name: base,
        size: pdfBuffer.length,
        pageCount: scope === 'all' ? pagesData.length : 1,
        savedToSalvos: false,
        downloadUrl: ''
      };

      if (saveToSalvos) {
        await fsp.mkdir(SAVE_DIR, { recursive: true });
        const outPdfPath = path.join(SAVE_DIR, `${base}.pdf`);
        await fsp.writeFile(outPdfPath, pdfBuffer);
        await fsp.writeFile(path.join(SAVE_DIR, `${base}.txt`), payload.text || '', 'utf8');
        await fsp.writeFile(path.join(SAVE_DIR, `${base}.json`), JSON.stringify({
          name: base,
          hasPdf: true,
          vectorPdf: true,
          pageCount: response.pageCount,
          pdfPath: payload.sourcePdfPath || '',
          savedPdfPath: outPdfPath,
          page: payload.page || 1,
          text: payload.text || '',
          original: payload.original || '',
          savedAt: new Date().toISOString()
        }, null, 2), 'utf8');

        response.savedToSalvos = true;
        response.pdfPath = outPdfPath;
        if (wantDownload) {
          response.downloadUrl = `/api/saved-pdf/${encodeURIComponent(base)}.pdf?download=1`;
        }
      } else if (wantDownload) {
        const token = storeTempExport(pdfBuffer, `${base}.pdf`);
        response.downloadUrl = `/api/export-download/${token}`;
      }

      return sendJson(res, 200, response);
    }

    // Download direto de PDF recém-gerado para a pasta Downloads do navegador
    if (req.method === 'GET' && pathname.startsWith('/api/export-download/')) {
      const token = pathname.slice('/api/export-download/'.length).trim();
      const entry = tempExports.get(token);
      if (!entry || entry.expiresAt <= Date.now()) {
        tempExports.delete(token);
        return sendJson(res, 404, { error: 'Download expirado ou não encontrado.' });
      }
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': entry.buffer.length,
        'Content-Disposition': makeContentDisposition('attachment', entry.filename),
        'Cache-Control': 'no-store'
      });
      res.end(entry.buffer);
      // Remove da memória após breve janela para permitir retries imediatos do navegador
      setTimeout(() => tempExports.delete(token), 15000);
      return;
    }

    // Lista arquivos salvos
    if (req.method === 'GET' && pathname === '/api/saved') {
      if (!fs.existsSync(SAVE_DIR)) return sendJson(res, 200, []);
      const entries = await fsp.readdir(SAVE_DIR);
      const jsonFiles = entries.filter(f => f.endsWith('.json'));
      const list = await Promise.all(jsonFiles.map(async f => {
        const base = f.slice(0, -5);
        const jsonPath = path.join(SAVE_DIR, f);
        const pdfPath = path.join(SAVE_DIR, `${base}.pdf`);
        const st = await fsp.stat(jsonPath);
        const hasPdf = fs.existsSync(pdfPath);
        let pageCount = null;
        let pdfSize = null;
        try {
          const meta = JSON.parse(await fsp.readFile(jsonPath, 'utf8'));
          pageCount = meta.pageCount || (meta.page ? 1 : null);
          if (hasPdf) pdfSize = (await fsp.stat(pdfPath)).size;
        } catch (_) {}
        return {
          name: base,
          mtime: st.mtimeMs,
          hasPdf,
          pageCount,
          pdfSize,
          pdfFullPath: hasPdf ? pdfPath : ''
        };
      }));
      list.sort((a, b) => b.mtime - a.mtime);
      return sendJson(res, 200, list);
    }

    // Salva tradução de texto simples (.json + .txt)
    if (req.method === 'POST' && pathname === '/api/save') {
      const { name, text, original, pdfPath, page } = await readJsonBody(req);
      await fsp.mkdir(SAVE_DIR, { recursive: true });
      const base = safeFilename(name);
      const payload = {
        name: base,
        text: text || '',
        original: original || '',
        pdfPath: pdfPath || '',
        page: page || null,
        savedAt: new Date().toISOString()
      };
      await fsp.writeFile(path.join(SAVE_DIR, `${base}.json`), JSON.stringify(payload, null, 2), 'utf8');
      await fsp.writeFile(path.join(SAVE_DIR, `${base}.txt`), text || '', 'utf8');
      return sendJson(res, 200, { name: base });
    }

    // Abre ou baixa PDF salvo (?download=1 salva direto em Downloads)
    if (req.method === 'GET' && pathname.startsWith('/api/saved-pdf/')) {
      const base = safeFilename(pathname.slice('/api/saved-pdf/'.length).replace(/\.pdf$/i, ''));
      const pdfFile = path.join(SAVE_DIR, `${base}.pdf`);
      const asAttachment = parsed.searchParams.get('download') === '1';
      return await servePdfStream(req, res, pdfFile, `${base}.pdf`, asAttachment);
    }

    if (pathname.startsWith('/api/saved/')) {
      const base = safeFilename(pathname.slice('/api/saved/'.length));
      const jsonFile = path.join(SAVE_DIR, `${base}.json`);
      const txtFile = path.join(SAVE_DIR, `${base}.txt`);
      const pdfFile = path.join(SAVE_DIR, `${base}.pdf`);

      if (req.method === 'GET') {
        if (!fs.existsSync(jsonFile)) return sendJson(res, 404, { error: 'Tradução não encontrada.' });
        const content = await fsp.readFile(jsonFile, 'utf8');
        return sendJson(res, 200, JSON.parse(content));
      }

      if (req.method === 'DELETE') {
        await Promise.all([
          fs.existsSync(jsonFile) ? fsp.unlink(jsonFile) : Promise.resolve(),
          fs.existsSync(txtFile) ? fsp.unlink(txtFile) : Promise.resolve(),
          fs.existsSync(pdfFile) ? fsp.unlink(pdfFile) : Promise.resolve()
        ]);
        return sendJson(res, 200, { ok: true });
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Rota não encontrada');
  } catch (err) {
    console.error('[ERRO]', err.message);
    sendJson(res, 500, { error: err.message });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const url = `http://localhost:${PORT}`;
    console.log(`[INFO] PDF Studio ja esta ativo na porta ${PORT}. Abrindo Edge...`);
    if (process.argv.includes('--open')) {
      exec(`start msedge "${url}"`);
    }
    setTimeout(() => process.exit(0), 1000);
  } else {
    console.error('Erro ao iniciar servidor:', err);
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log('==========================================================');
  console.log(` PDF Studio — Tradutor & Leitor PDF Vetorial`);
  console.log(` Endereco: ${url}`);
  console.log(` Pasta base: ${GNSS_DIR}`);
  console.log(' Mantenha esta janela aberta enquanto estiver usando.');
  console.log('==========================================================');

  if (process.argv.includes('--open')) {
    exec(`start msedge "${url}"`);
  }
});
