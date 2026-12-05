// Rejestr jest wspólny z wykładem. W rozwiązaniach pokazujemy tylko nową próbę;
// archiwum ma osobną sekcję, a schematy w HTML działają także z file:// i bez JS.
(() => {
  if (!['http:', 'https:'].includes(location.protocol)) return;
  const base = new URL('../../lectures/arc-k3s/', document.baseURI);

  async function loadRegister() {
    try {
      const response = await fetch(new URL('evidence.json', base), { cache: 'no-store' });
      if (!response.ok) return {};
      const data = await response.json();
      return data.version === 1 && data.frames ? data.frames : {};
    } catch { return {}; }
  }

  async function frame(id, entry) {
    if (!/^[a-z0-9-]+$/.test(id) || entry?.live !== true || !entry.caption) return null;
    const url = new URL(`screenshots/${id}.png`, base);
    const img = new Image();
    img.alt = entry.caption;
    img.src = url;
    // Missing files, HTML error pages and LFS pointers are not observations.
    try { await img.decode(); } catch { return null; }
    const a = document.createElement('a');
    a.href = url;
    a.className = 'screenshot-link';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', `Powiększ kadr: ${img.alt}`);
    a.append(img);
    const label = document.createElement('strong');
    label.textContent = (entry.label || 'Kadr z nowej próby') + ' · ';
    const caption = document.createElement('figcaption');
    caption.append(label, img.alt);
    const figure = document.createElement('figure');
    figure.className = 'case-figure live-frame';
    figure.dataset.screenshot = id;
    figure.append(a, caption);
    return figure;
  }

  let register;
  for (const slot of document.querySelectorAll('[data-kadry]')) {
    const details = slot.closest('details');
    async function show() {
      if (!details.open) return;
      details.removeEventListener('toggle', show);
      const entries = await (register ??= loadRegister());
      const ids = slot.dataset.kadry.split(/\s+/);
      const figures = await Promise.all(ids.map((id) => frame(id, entries[id])));
      const missing = ids.filter((_, i) => !figures[i]);
      const good = figures.filter(Boolean);
      if (!good.length && !missing.some((id) => entries[id]?.live)) return;
      // Keep the slot in the DOM, like the ZIP snapshot, even for IDs reused in several answers.
      const group = document.createElement('div');
      group.dataset.kadry = slot.dataset.kadry;
      group.append(...good);
      if (missing.length) {
        const note = document.createElement('p'); note.className = 'frame-slot';
        note.textContent = `Brak dostępnego kadru z nowej próby: ${missing.join(', ')}.`;
        group.append(note);
      }
      slot.replaceWith(group);
    }
    details.addEventListener('toggle', show);
    if (details.open) show();
  }
})();
