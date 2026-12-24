// One-way UI sync: copies shared MIT UI files from sibling ../chess into chess-master (GPL-3.0-or-later).
// Never copies back to ../chess and never overwrites ai.js, config.js, LICENSE, vendor/, or sw.js.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceApp = resolve(root, '../chess');

const SHARED_FILES = ['engine.js', 'classics.js', 'app.js', 'style.css', 'qr.js', 'pvp.js'];

const MASTER_LOCALE_OVERRIDES = {
  en: {
    appTitle: 'Chess Master',
    level6: 'Grandmaster',
    helpLevels: '<strong>6 Grandmaster WASM Levels:</strong> Same 5 familiar tiers from Beginner to Master, plus Level 6 full-strength Grandmaster benchmarked against the human ceiling (3400+ ELO), powered by Stockfish 19 Lite NNUE in WebAssembly with native MultiPV WDL evaluation.<br><strong>License note:</strong> Unlike other MIT-licensed TaiOne apps, this edition is licensed under <strong>GNU GPL-3.0-or-later</strong> due to bundled Stockfish 19 WASM. For an MIT-licensed edition, use lightweight Chess.',
    siriStep1: '<strong>1. Save:</strong> On iPhone/iPad, add Chess Master to the Home Screen first from Safari.',
    siriStep2: '<strong>2. Install:</strong> Import the signed <strong>Chess Master.shortcut</strong> once published, or create a shortcut opening the URL.',
    siriStep3: '<strong>3. Call:</strong> Say <strong>“Hey Siri, Chess Master”</strong> (or your custom shortcut name).'
  },
  'zh-TW': {
    appTitle: '西洋棋大師',
    level6: '特級大師',
    helpLevels: '<strong>六級特級大師 WASM 引擎：</strong>前五級沿用與輕量版一致的階梯名稱（初學入門～省市強豪），第 6 級解鎖全火力「特級大師」，<strong>對標人類天花板</strong>（3400+ ELO）。內建 Stockfish 19 Lite NNUE（單執行緒 WebAssembly），於背景 Web Worker 運算不卡畫面，評估採原生 MultiPV 與校準勝率。<br><strong>授權特別說明：</strong>與 TaiOne 其他 MIT 授權專案不同，本特級大師版因內建 Stockfish 19 WASM 引擎，整體採用 <strong>GNU GPL-3.0-or-later</strong> 授權。若需 MIT 授權版本，請改用輕量版「西洋棋」。',
    siriStep1: '<strong>1. 儲存：</strong>先在 Safari 將「西洋棋大師」加入主畫面。',
    siriStep2: '<strong>2. 安裝：</strong>正式發布後可匯入已簽署的 <strong>西洋棋大師.shortcut</strong>，或在「捷徑」中建立打開網址的動作。',
    siriStep3: '<strong>3. 呼叫：</strong>先手動執行一次，再說<strong>「嘿 Siri，西洋棋大師」</strong>（改名後請說實際名稱）。'
  },
  'zh-CN': {
    appTitle: '国际象棋大师',
    level6: '特级大师',
    helpLevels: '<strong>六级特级大师 WASM 引擎：</strong>前五级沿用与轻量版一致的阶梯名称（初学入门～省市强豪），第 6 级解锁全火力“特级大师”，<strong>对标人类天花板</strong>（3400+ ELO）。内置 Stockfish 19 Lite NNUE（单线程 WebAssembly），在后台 Web Worker 运算不卡画面。<br><strong>授权特别说明：</strong>与 TaiOne 其他 MIT 授权项目不同，本特级大师版因内置 Stockfish 19 WASM 引擎，整体采用 <strong>GNU GPL-3.0-or-later</strong> 授权。若需 MIT 授权版本，请改用轻量版“国际象棋”。',
    siriStep1: '<strong>1. 保存：</strong>先在 Safari 将“国际象棋大师”添加到主屏幕。',
    siriStep2: '<strong>2. 安装：</strong>正式发布后可导入已签名的 <strong>国际象棋大师.shortcut</strong>。',
    siriStep3: '<strong>3. 呼叫：</strong>先手动运行一次，再说<strong>“嘿 Siri，国际象棋大师”</strong>。'
  },
  ja: { appTitle: 'チェスマスター', level6: 'グランドマスター' },
  ko: { appTitle: '체스 마스터', level6: '그랜드마스터' },
  es: { appTitle: 'Maestro de ajedrez', level6: 'Gran Maestro' },
  pt: { appTitle: 'Mestre de xadrez', level6: 'Grande Mestre' },
  fr: { appTitle: 'Maître d’échecs', level6: 'Grand Maître' },
  de: { appTitle: 'Schachmeister', level6: 'Großmeister' },
  it: { appTitle: 'Maestro di scacchi', level6: 'Grande Maestro' },
  ru: { appTitle: 'Мастер шахмат', level6: 'Гроссмейстер' },
  tr: { appTitle: 'Satranç ustası', level6: 'Büyükusta' },
  ar: { appTitle: 'أستاذ الشطرنج', level6: 'أستاذ كبير' },
  hi: { appTitle: 'शतरंज मास्टर', level6: 'ग्रैंडमास्टर' },
  bn: { appTitle: 'দাবা মাস্টার', level6: 'গ্র্যান্ডমাস্টার' },
  id: { appTitle: 'Master catur', level6: 'Grandmaster' },
  vi: { appTitle: 'Đại kiện tướng cờ vua', level6: 'Đại kiện tướng' },
  th: { appTitle: 'เซียนหมากรุกสากล', level6: 'แกรนด์มาสเตอร์' }
};

export function syncUi() {
  for (const rel of SHARED_FILES) {
    copyFileSync(resolve(sourceApp, rel), resolve(root, rel));
  }

  // Sync calibrated lightweight AI from ../chess/ai.js as ai-lite.js for L1-L5
  // (L6 Grandmaster and Evaluate remain 100% Stockfish 19 Lite NNUE WASM in ai.js).
  let liteAi = readFileSync(resolve(sourceApp, 'ai.js'), 'utf8').replaceAll('\r\n', '\n');
  liteAi = '// Synced from ../chess/ai.js for calibrated L1-L5 (L6 & Evaluate use Stockfish 19 WASM in ai.js).\n' +
    liteAi
      .replace('const ChessAI = (() => {', 'const ChessAILite = (() => {')
      .replace('module.exports = ChessAI;', 'module.exports = ChessAILite;');
  writeFileSync(resolve(root, 'ai-lite.js'), liteAi);

  // Sync index.html with Chess Master metadata, URLs, and GPL-3.0 license link
  let html = readFileSync(resolve(sourceApp, 'index.html'), 'utf8').replaceAll('\r\n', '\n');
  html = html
    .replace('<title>Chess</title>', '<title>Chess Master</title>')
    .replace(
      'content="Chess — a calm, minimal offline Chess game against a 6-level AI with move evaluation, 100 classic studies, endgame setup, and PGN/FEN support."',
      'content="Chess Master — offline Chess powered by Stockfish 19 Lite NNUE WASM (Grandmaster 3400+ ELO) with MultiPV evaluation, 100 classic studies, endgame setup, and PGN/FEN."'
    )
    .replaceAll('https://peterkuo.github.io/chess/', 'https://peterkuo.github.io/chess-master/')
    .replace('download="chess.html"', 'download="chess-master.html"')
    .replace('data-text="appTitle">Chess</strong>', 'data-text="appTitle">Chess Master</strong>')
    .replace('<script defer src="./ai.js"></script>', '<script defer src="./ai-lite.js"></script>\n  <script defer src="./ai.js"></script>')
    .replace('© 2026 TaiOne · MIT License', '© 2026 TaiOne · GNU GPL-3.0-or-later (Stockfish 19 WASM)');
  writeFileSync(resolve(root, 'index.html'), html);

  // Sync locales.js from ../chess and apply Chess Master overrides
  const req = createRequire(import.meta.url);
  const srcLocalesPath = resolve(sourceApp, 'locales.js');
  delete req.cache[srcLocalesPath];
  const { messages } = req(srcLocalesPath);
  const merged = {};
  for (const [code, base] of Object.entries(messages)) {
    const ov = MASTER_LOCALE_OVERRIDES[code] || {};
    merged[code] = { ...base, ...ov };
    if (!ov.helpLevels && merged[code].helpLevels) {
      merged[code].helpLevels += '<br><strong>License:</strong> GNU GPL-3.0-or-later (Stockfish 19 Lite WASM — unlike other MIT-licensed TaiOne apps).';
    }
  }
  const tail = readFileSync(srcLocalesPath, 'utf8')
    .replaceAll('\r\n', '\n')
    .split('\nfunction matchLanguage')[1];
  writeFileSync(resolve(root, 'locales.js'), `'use strict';\n\nconst messages = ${JSON.stringify(merged, null, 2)};\n\nfunction matchLanguage${tail}`);

  console.log('Synced UI from ../chess -> chess-master (engine.js, classics.js, app.js, style.css, qr.js, index.html, locales.js).');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) syncUi();
