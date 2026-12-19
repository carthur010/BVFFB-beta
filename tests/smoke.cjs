// Execute the real data loader and route renderers without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const noop = () => {};
const el = {
  style: {}, dataset: {}, children: [{}, {}, {}], append: noop, setAttribute: noop,
  addEventListener: noop, classList: {toggle: noop, remove: noop, add: noop, contains: () => false},
  querySelectorAll: () => [], querySelector: () => el, focus: noop, getAttribute: () => null
};
const app = {...el}, fav = {...el}, map = {app, betaFav: fav, bnav: {...el}};
const ctx = {
  document: {...el, body: el, documentElement: el, getElementById: id => map[id] || el, createElement: () => el},
  innerWidth: 390, console, location: {hash:'#home'}, localStorage: {getItem: () => null, setItem: noop},
  matchMedia: () => el, scrollTo: noop, addEventListener: noop, setInterval: noop,
  setTimeout: noop, requestAnimationFrame: noop,
  fetch: async file => ({ok:true, json: () => JSON.parse(read(file))})
};
ctx.window = ctx;
const code = read('assets/site.js').replace('window.STALE=staleBanner;',
  'window.qa={swapModel,SEASONS,paths,curS,playerPage,setP:a=>picks=a};window.STALE=staleBanner;');
vm.createContext(ctx);
vm.runInContext(code,ctx);
async function check() {
  await vm.runInContext(read('assets/load.js'),ctx);
  assert(ctx.BOOTED);
  assert.match(app.innerHTML,/League Wire/);
  const q = ctx.qa;
  for (const x of q.swapModel(q.curS)) {
    assert.equal(x.actual.w,x.t.w);
    assert.equal(x.actual.l,x.t.l);
    fav.value = String(x.m);
    fav.onchange();
    assert.match(app.innerHTML,/Career &amp; Weekly Report/);
  }
  const paths = q.paths();
  assert.equal(paths.length,32);
  assert(Math.abs(paths.reduce((n,x)=>n+x.pr,0)-1)<0.00001);
  for (const p of paths) {
    q.setP(p.seq.map(t=>t.id));
    assert.equal(q.paths().length,1);
  }
  q.setP([]);
  for (const id of Object.keys(ctx.HIST.P)) assert(q.playerPage(+id).length);
  for (const name of ['swap','yearbook','trees','players','scout','picks','explore','now',
    'playoffs','standings','records','franchise','h2h','achievements','draft','trades','waivers']) {
    ctx.location.hash = '#' + name;
    ctx.ROUTE();
    assert(app.innerHTML.length > 700,name);
  }
  console.log('Passed beta snapshot, schedule, bracket, player and route checks.');
}
check().catch(e => { console.error(e); process.exitCode = 1; });
