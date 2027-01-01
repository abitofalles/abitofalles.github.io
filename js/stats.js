// Shows YouTube channel stats from /data/youtube.json.
// That file is refreshed every few minutes by a GitHub Action, so visitors never connect to YouTube.
(async () => {
  const box = document.getElementById('stats');
  if (!box) return;
  try {
    const res = await fetch('/data/youtube.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const s = await res.json();
    const fmt = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
    const set = (key, value) => {
      const el = box.querySelector(`[data-stat="${key}"]`);
      if (el && Number.isFinite(value)) el.textContent = fmt.format(value);
      return Number.isFinite(value);
    };
    const ok = [set('subscribers', s.subscribers), set('views', s.views), set('videos', s.videos)];
    if (!ok.some(Boolean)) return;
    if (!ok[0]) box.querySelector('[data-stat="subscribers"]').closest('.stat').remove();
    box.hidden = false;
  } catch {
    // No stats yet: the strip stays hidden.
  }
})();
