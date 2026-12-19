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
  'window.qa={cpDrawMany,cpDist,cpClean,cpReadResults,bracketState,cupGames,cpGameUrl,swapModel,SEASONS,paths,curS,playerPage,setP:a=>picks=a};window.STALE=staleBanner;');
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
  const b = q.bracketState();
  const draws = q.cpDrawMany([],10000);
  assert.equal(Object.values(draws.counts).reduce((a,b)=>a+b,0),10000);
  assert.equal(q.cpDist(draws.ids).length,1);
  for (const p of paths) {
    const ids=p.seq.map(t=>t.id);
    const input=[[b.sd(4),b.sd(5)],[b.sd(3),b.sd(6)],[b.sd(1),p.seq[0]],[b.sd(2),p.seq[1]],[p.seq[2],p.seq[3]]].map(([a,d],i)=>[b.wks[Math.floor(i/2)],a.id,a.id===ids[i]?140:90,d.id,100,'P'].join(',')).join(';');
    assert.deepEqual(q.cpReadResults(b,input),ids);
  }
  for (const id of Object.keys(ctx.HIST.P)) assert(q.playerPage(+id).length);
  for (const name of ['swap','yearbook','trees','players','scout','picks','explore','now',
    ...q.cupGames.map(g=>q.cpGameUrl(g).slice(1)),'playoffs','playoffs-predict','playoffs-simulate','playoffs-matchups','playoffs-odds','playoffs-teams','playoffs-history','playoffs-championship',...Array.from({length:15},(_,i)=>'playoffs-year/'+(2011+i)),'standings','records','franchise','h2h','achievements','draft','trades','waivers']) {
    ctx.location.hash = '#' + name;
    ctx.ROUTE();
    if(name.startsWith('playoffs')){
      assert.doesNotMatch(app.innerHTML,/NaN|undefined|Infinity/,name);
      if(name.startsWith('playoffs-game'))assert(app.innerHTML.includes('Recorded total')||app.innerHTML.includes('No starter data'),name);
      if(name.startsWith('playoffs-year'))assert(app.innerHTML.includes('Season Archive'),name);
    }
    assert(app.innerHTML.length > 700,name);
  }
  for (const tag of ['matchup-4-2','matchup-14-20','matchup-2-4']) {
    ctx.location.hash='#'+tag;
    ctx.ROUTE();
    for(const section of ['Overview','Lineups','Analytics','History','Recap']) assert(app.innerHTML.includes('mc-panel-'+section),tag+': '+section);
    for(const label of ['Archived Scores','Position Battles','What-If Simulator','Win Probability Tracker','Rivalry Timeline','Road to the Championship','Positional Scoring Ranks','Check Scores']) assert(app.innerHTML.includes(label),tag+': '+label);
    assert.doesNotMatch(app.innerHTML,/NaN|undefined|Infinity/,tag);
    assert.match(app.innerHTML,/Odds Do Not Use Archived Scores/);
  }
  ctx.location.hash='#matchup-4-2';
  const snapshot=JSON.parse(JSON.stringify(ctx.ARCH));
  snapshot.U=new Date().toISOString();
  ctx.LIVE=snapshot; ctx.RESETNOW(); ctx.ROUTE();
  assert.match(app.innerHTML,/Live Scores/);
  assert.match(app.innerHTML,/Live Model/);
  assert.doesNotMatch(app.innerHTML,/NaN|undefined|Infinity/);
  snapshot.games[0].final=true;
  snapshot.games[0].h.pts=140; snapshot.games[0].a.pts=125;
  snapshot.games[0].h.pl.forEach(p=>p.st=2); snapshot.games[0].a.pl.forEach(p=>p.st=2);
  ctx.RESETNOW(); ctx.ROUTE();
  assert.match(app.innerHTML,/Final Game Story/);
  assert.match(app.innerHTML,/140.00/);
  assert.match(app.innerHTML,/data-mc-tab="Recap" class="on"/);
  assert.doesNotMatch(app.innerHTML,/NaN|undefined|Infinity/);
  ctx.LIVE=null;ctx.RESETNOW();ctx.ARCH=null;ctx.ROUTE();
  assert.match(app.innerHTML,/Pregame/);
  assert.doesNotMatch(app.innerHTML,/NaN|undefined|Infinity/);
  console.log('Passed beta snapshot, schedule, bracket, player, matchup and route checks.');
}
check().catch(e => { console.error(e); process.exitCode = 1; });
