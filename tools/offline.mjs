import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync as compress } from 'node:zlib';

// The published HTML embeds gzip streams created on Windows (RFC 1952 OS = 10).
// Pin this metadata byte so the same payload rebuilds byte-for-byte on Linux.
function gzipSync(data, options) {
  const stream = compress(data, options);
  stream[9] = 10;
  return stream;
}
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

// Package a single self-contained offline HTML with Stockfish 19 Lite Single WASM (gzipped) embedded as Base64.
export function offlineHTML() {
  const source = read('index.html');
  const scripts = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file))
    .map(file => {
      const code = read(file);
      if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
      return '<script>\n' + code + '</script>';
    });

  // Embed Stockfish 19 Lite Single JS + gzipped WASM (contains embedded NNUE weights) for zero-fetch file:// offline play
  const sfJs = read('vendor/stockfish/stockfish-19-lite-single.js');
  if (/<\/script/i.test(sfJs)) throw Error('Unsafe inline script in stockfish-19-lite-single.js');
  const wasmGzB64 = gzipSync(readFileSync('vendor/stockfish/stockfish-19-lite-single.wasm'), { level: 9 }).toString('base64');
  const embedScript = '<script>\nwindow.__CHESS_MASTER_EMBED__ = ' +
    JSON.stringify({ js: sfJs, wasmGzB64 }) + ';\n</script>';

  const notice = read('LICENSE').trimEnd().replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return source
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>\n' + read('style.css') + '</style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      '<details dir="ltr" lang="en"><summary>' + label + '</summary><pre>' + notice + '</pre></details>')
    .replace('</body>', () => embedScript + '\n' + scripts.join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildOffline();
