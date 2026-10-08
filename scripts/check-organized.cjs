const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname, '..'));
const context = { window: {} };
vm.runInNewContext(fs.readFileSync('public-facility/runtime.js', 'utf8'), context);
assert.equal(context.window.ORBIZ_RUNTIME.local, false);
assert.equal(context.window.ORBIZ_RUNTIME.firebase.projectId, 'orbiz-facility');
for (const file of ['firebase.facility.json', 'firebase.local.json']) {
  const config = JSON.parse(fs.readFileSync(file)); assert.equal(config.functions, undefined);
  assert.equal(config.emulators?.functions, undefined); assert.equal(config.firestore.rules, 'firestore.rules');
  assert.equal(config.firestore.indexes, 'firestore.indexes.json');
}
assert(fs.readFileSync('src/index.html').equals(fs.readFileSync('public-facility/index.html')));
const order = JSON.parse(fs.readFileSync('src/js/order.json'));
assert.equal(order.map(file => fs.readFileSync(file, 'utf8')).join('\n'), fs.readFileSync('public-facility/app.js', 'utf8'));
assert(fs.readFileSync('firestore.rules', 'utf8').includes('function now() { return request.time; }'));
assert(!/httpsCallable|cloudfunctions\.net|firebase\/functions/.test(fs.readFileSync('src/js/modules/timeclock.js', 'utf8') + fs.readFileSync('src/js/services/timeclock-api.js', 'utf8')));
for (const collection of ['pontoV3Dias', 'pontoV3Marcacoes', 'pontoV3Ocorrencias', 'pontoV3Auditoria']) assert(JSON.parse(fs.readFileSync('firestore.indexes.json')).indexes.some(index => index.collectionGroup === collection));
for (const icon of fs.readdirSync('src/icons')) assert(fs.readFileSync('src/icons/' + icon).equals(fs.readFileSync('public-facility/icons/' + icon)));
new vm.Script(fs.readFileSync('public-facility/sw.js', 'utf8'));
assert(!fs.readFileSync('public-facility/sw.js', 'utf8').includes('__ORBIZ_VERSION__'));
console.log('PASS: produção Spark consistente; fontes organizadas, regras, índices, PWA e configuração preservados; sem deploy.');
