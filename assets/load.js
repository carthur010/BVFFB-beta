// The beta reads a local snapshot. Only an explicit score check uses the public feed.
async function loadBeta() {
  const files = ['league', 'history', 'lineups', 'weeks', 'status', 'live'];
  const data = await Promise.all(files.map(async name => {
    const response = await fetch('data/' + name + '.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error(name + ' returned HTTP ' + response.status);
    return response.json();
  }));
  const [league, HIST, LINEUPS, WEEKS, STATUS, ARCH] = data;
  Object.assign(window, {HIST, LINEUPS, WEEKS, STATUS, ARCH, LIVE: null, needHist() {}});
  window.BOOT(league);
  window.BOOTED = true;
}
loadBeta().catch(error => {
  console.error(error);
  document.getElementById('app').innerHTML =
    '<section class="card"><h2>Unable to load BVFFB Beta</h2><p>Open the site over HTTP and check that the data folder is available.</p><button onclick="location.reload()">Retry</button></section>';
});
