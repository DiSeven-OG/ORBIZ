const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
test('página e PWA carregam todos os arquivos locais da compilação', () => {
  for (const folder of ['public', 'public-facility']) {
    const html = fs.readFileSync(folder + '/index.html', 'utf8');
    for (const match of html.matchAll(/(?:src|href)="\.\/([^"#]+)"/g)) assert(fs.existsSync(folder + '/' + match[1]), 'Arquivo ausente: ' + match[1]);
    for (const icon of JSON.parse(fs.readFileSync(folder + '/manifest.webmanifest')).icons) assert(fs.existsSync(folder + icon.src), 'Ícone PWA ausente: ' + icon.src);
    assert(!/<style\b/.test(html));
    assert(!/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(html));
    for (const tag of html.matchAll(/<script\b[^>]*src="(?!\.\/runtime\.js)[^"]+"[^>]*>/g)) assert(/\bdefer(?:\s|=|>)/.test(tag[0]), 'Script precisa aguardar o DOM: ' + tag[0]);
    assert(/<body class="locked">/.test(html), 'Interface deve iniciar bloqueada');
    assert(/<div id="app"><\/div>/.test(html), 'Não embutir telas ou dados de uma sessão no HTML');
    new vm.Script(fs.readFileSync(folder + '/app.js', 'utf8'));
  }
});
test('CSS mantém a ordem de precedência e permite personalização por Style.css', () => {
  const css = fs.readFileSync('public/Style.css', 'utf8');
  let last = -1;
  for (const name of ['pwa', 'base', 'layout', 'quotes', 'stock', 'login', 'workspace', 'navigation']) {
    const position = css.indexOf('src/styles/' + name + '.css');
    assert(position > last, 'Precedência alterada: ' + name); last = position;
  }
});
