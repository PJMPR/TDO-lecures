// Only reviewed, local files from the evidence register can appear on a slide.
// Load off-DOM first: a missing file, LFS pointer or invalid PNG never becomes a broken <img>.
(() => {
  const slots = document.querySelectorAll('figure[data-screenshot]');

  function link(text, href) {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  async function render(figure, entry) {
    const id = figure.dataset.screenshot;
    const note = figure.querySelector('[data-frame-note]');
    const label = figure.querySelector('[data-frame-label]');
    const choices = [];
    if (entry?.live === true && /^[a-z0-9-]+$/.test(id)) {
      choices.push({ state: 'live', src: `screenshots/${id}.png`, caption: entry.caption || note.textContent });
    }
    if (/^\.\.\/(?:ansible|k3s)\/screenshots\/[a-z0-9-]+\.(?:png|webp)$/.test(entry?.history?.src)) {
      choices.push({ ...entry.history, state: 'historical' });
    }
    for (const { state, src, caption } of choices) {
      const img = new Image();
      img.alt = caption;
      img.src = src;
      try { await img.decode(); } catch { continue; }
      const a = link('', src);
      a.className = 'screenshot-link';
      a.setAttribute('aria-label', `Powiększ kadr: ${caption}`);
      a.append(img);
      figure.querySelector('.frame-body').replaceWith(a);
      figure.dataset.state = state;
      label.textContent = state === 'live' ? entry.label || 'Kadr z nowej próby' : 'Kadr historyczny';
      note.textContent = caption;
      figure.querySelector('figcaption').append(link('Pełny rozmiar ↗', src));
      return;
    }
    if (choices.length) label.textContent = 'Kadr niedostępny · do sprawdzenia';
  }

  function releaseLinks(release) {
    // Both refs come from the build outputs. Never turn a guessed package/tag into evidence.
    if (!release || !/^[\w.-]+\/[\w.-]+$/.test(release.repo) || !/^\d+$/.test(release.run)) return;
    const parts = ['backend', 'frontend'];
    if (!parts.every((part) => /^ghcr\.io\/[a-z0-9._/-]+@sha256:[a-f0-9]{64}$/.test(release[part]?.image)
      && /^[a-f0-9]{40}$/.test(release[part]?.sha))) return;
    for (const slot of document.querySelectorAll('[data-release]')) {
      const base = `https://github.com/${release.repo}`;
      const list = document.createElement('dl');
      list.className = 'release-list';
      for (const part of parts) {
        const dt = document.createElement('dt');
        dt.append(part, ' · ', link(release[part].sha.slice(0, 12), `${base}/commit/${release[part].sha}`));
        const dd = document.createElement('dd');
        const image = document.createElement('code');
        image.textContent = release[part].image;
        dd.append(image);
        list.append(dt, dd);
      }
      slot.replaceChildren(link(`Przebieg publikacji #${release.run}`, `${base}/actions/runs/${release.run}`), list);
    }
  }

  async function load() {
    try {
      const response = await fetch('evidence.json', { cache: 'no-store' });
      if (!response.ok) return;
      const register = await response.json();
      if (register.version !== 1 || !register.frames) return;
      releaseLinks(register.release);
      await Promise.all([...slots].map((figure) => render(figure, register.frames[figure.dataset.screenshot])));
    } catch { /* Offline/file://: the slides retain their instructions and working links. */ }
  }
  if (location.protocol !== 'file:') load();
})();
