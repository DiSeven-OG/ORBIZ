const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');
const crypto = require('node:crypto');

async function build() {
  process.chdir(path.resolve(__dirname, '..'));
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--facility')) throw Error('Use build ou build:production.');
  const production = args.includes('--facility');
  const out = production ? 'public-facility' : 'public';
  const source = fs.readFileSync('src/index.html', 'utf8');
  if (/<style\b|<script(?![^>]*\bsrc=)[^>]*>\s*\S/i.test(source)) throw Error('HTML deve carregar CSS e JS externos.');
  const order = JSON.parse(fs.readFileSync('src/js/order.json'));
  const app = order.map(file => fs.readFileSync(file, 'utf8')).join('\n');
  new vm.Script(app);
  fs.mkdirSync(out + '/vendor', { recursive: true });
  await esbuild.build({ absWorkingDir: process.cwd(), entryPoints: ['src/js/services/firebase-sdk.js'], bundle: true, minify: production, format: 'esm', outfile: out + '/vendor/firebase.js' });
  await esbuild.build({ absWorkingDir: process.cwd(), entryPoints: ['Style.css'], bundle: true, outfile: out + '/Style.css', minify: false });
  // Scripts clássicos: preservam o estado compartilhado e a ordem da versão validada.
  fs.writeFileSync(out + '/app.js', app);
  fs.writeFileSync(out + '/index.html', source);
  const scripts = {
    'estoque-api.js': 'src/js/services/stock-api.js', 'estoque.js': 'src/js/modules/stock.js',
    'ponto-spark-core.js': 'src/js/core/timeclock.js', 'ponto-spark.js': 'src/js/services/timeclock-api.js',
    'ponto.js': 'src/js/modules/timeclock.js', 'breadcrumb.js': 'src/js/ui/breadcrumb.js',
    'navigation.js': 'src/js/ui/navigation.js', 'pwa.js': 'src/js/modules/pwa.js'
  };
  for (const [name, file] of Object.entries(scripts)) {
    const code = fs.readFileSync(file, 'utf8'); new vm.Script(code); fs.writeFileSync(out + '/' + name, code);
  }
  function copyTree(from, to) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      const sourcePath = from + '/' + entry.name, destination = to + '/' + entry.name;
      if (entry.isDirectory()) copyTree(sourcePath, destination); else fs.copyFileSync(sourcePath, destination);
    }
  }
  for (const dir of ['icons', 'assets']) copyTree('src/' + dir, out + '/' + dir);
  for (const name of ['manifest.webmanifest', 'offline.html', 'catalogo_studio_zhen.csv', 'fornecedores-inicial.json']) fs.copyFileSync('src/' + name, out + '/' + name);
  fs.copyFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'), out + '/vendor/xlsx.full.min.js');
  const config = production ? JSON.parse(fs.readFileSync('configuracao-facility.json')) : { firebase: { apiKey: 'local-only', authDomain: '127.0.0.1', projectId: 'orbiz-seven', appId: 'orbiz-local' } };
  if (production && (config.projectId !== 'orbiz-facility' || config.firebase.projectId !== 'orbiz-facility')) throw Error('Projeto de produção inválido.');
  fs.writeFileSync(out + '/runtime.js', 'window.ORBIZ_RUNTIME=' + JSON.stringify({ local: !production, ...config }) + ';');
  const hash = crypto.createHash('sha256');
  function digest(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name === 'sw.js') continue;
      const file = dir + '/' + entry.name;
      if (entry.isDirectory()) digest(file); else { hash.update(file.slice(out.length)); hash.update(fs.readFileSync(file)); }
    }
  }
  digest(out);
  fs.writeFileSync(out + '/sw.js', fs.readFileSync('src/js/services/sw-template.js', 'utf8').replace('__ORBIZ_VERSION__', hash.digest('hex').slice(0, 16)));
  console.log('PASS: ' + out + ' compilado sem publicar.');
}
build().catch(error => { console.error(error); process.exitCode = 1; });
