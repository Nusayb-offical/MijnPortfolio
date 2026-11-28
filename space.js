(() => {
  'use strict';
  const scene = document.querySelector('.space-scene');
  if (!scene) return;
  const canvas = scene.querySelector('.star-field');
  const context = canvas.getContext('2d');
  const star = scene.querySelector('.passing-star');
  const galaxy = scene.querySelector('.spiral-galaxy');
  const control = document.querySelector('.sky-control');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preferenceKey = 'nusayb-interior-motion';
  let paused = false;
  try { paused = localStorage.getItem(preferenceKey) === 'paused'; } catch {}
  let width, height, range, stars, starAnchor, galaxyApproach, frame = 0, heldProgress = null;

  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, amount) => a + (b - a) * amount;
  function smooth(start, end, value) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  function generateStars(count) {
    let seed = 160924;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    return Array.from({length: count}, () => ({
      x: random() * 2 - 1, y: random() * 2 - 1,
      z: .1 + random() * 1.8, radius: .3 + random() * .8,
      tone: random(), light: .35 + random() * .65
    }));
  }

  // Pick a quiet patch at two points on the route. Between them the camera moves
  // continuously, and retraces exactly the same path when scrolling backwards.
  function findOpening(blocks, progress, preferredX, preferredY, radius) {
    const offset = progress * range;
    let best = {x: preferredX, y: preferredY}, leastCost = Infinity;
    const candidatesX = [.07, .13, .24, .62, .74, .84, .9, .95];
    const candidatesY = [.13, .23, .39, .55, .7, .83];
    for (const x of candidatesX) {
      for (const y of candidatesY) {
        const cx = x * width, cy = y * height + offset;
        let cost = Math.abs(x - preferredX) * .32 + Math.abs(y - preferredY) * .20;
        for (const block of blocks) {
          const dx = Math.max(block.left - cx, 0, cx - block.right);
          const dy = Math.max(block.top - cy, 0, cy - block.bottom);
          cost += (1 - smooth(0, radius, Math.hypot(dx, dy))) * block.weight;
        }
        if (cost < leastCost) { best = {x, y}; leastCost = cost; }
      }
    }
    return best;
  }

  function measure() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    if (!width || !height) return;
    range = Math.max(1, document.documentElement.scrollHeight - document.documentElement.clientHeight);
    const small = width <= 760;
    const ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = generateStars(small ? 125 : 440);

    const blocks = [...document.querySelectorAll('main img, .cover-window, .thumb, .featured, .art, .form-card, h1, h2, h3, main p, .site-footer')].map(el => {
      const box = el.getBoundingClientRect();
      return {left: box.left, right: box.right, top: box.top + scrollY, bottom: box.bottom + scrollY,
        weight: el.matches('p,h1,h2,h3') ? .45 : 2};
    });
    const radius = Math.min(width * .13, 116);
    starAnchor = findOpening(blocks, .16, .85, .24, radius * .5);
    const near = findOpening(blocks, .83, .82, .34, radius);
    galaxyApproach = {far: findOpening(blocks, .48, near.x, .30, radius * .4), near};
    queuePaint();
  }

  function drawStars(progress) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    for (const s of stars) {
      const depth = .12 + ((s.z - progress * 1.48 + 3.6) % 1.8);
      const x = width * .5 + s.x * width * .95 / depth;
      const y = height * .76 + s.y * height * 1.13 / depth;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const light = s.light * (.35 + .5 * (1 - depth / 2)) * (1 - smooth(1.68, 1.92, depth));
      const color = s.tone > .90 ? '237,182,133' : s.tone > .55 ? '199,180,211' : '202,207,220';
      context.fillStyle = 'rgba(' + color + ',' + light + ')';
      context.beginPath();
      context.arc(x, y, Math.min(1.8, s.radius / depth), 0, 2 * Math.PI);
      context.fill();
    }
  }
  function place(element, x, y, scale, alpha) {
    element.style.opacity = alpha.toFixed(4);
    element.style.transform = 'translate(' + (x * width).toFixed(2) + 'px,' + (y * height).toFixed(2) +
      'px) translate(-50%,-50%) scale(' + scale.toFixed(4) + ')';
  }
  function paint() {
    frame = 0;
    if (!galaxyApproach) return;
    const progress = heldProgress ?? clamp(scrollY / range);
    const still = reduced.matches;
    drawStars(still ? 0 : progress);

    // The nearby star crosses the right edge before the distant spiral resolves.
    const pass = smooth(0, .34, progress);
    const direction = starAnchor.x > .5 ? 1 : -1;
    const starX = progress < .16
      ? starAnchor.x - direction * .13 * (1 - smooth(0, .16, progress))
      : mix(starAnchor.x, direction > 0 ? 1.08 : -.08, smooth(.16, .34, progress));
    place(star, still ? starAnchor.x : starX, starAnchor.y + (still ? 0 : .07 - pass * .155),
      still ? 1 : .50 + 2.1 * pass, (1 - smooth(.27, .345, progress)) * (.68 + .32 * pass));

    const approach = smooth(.355, 1, progress);
    const pos = galaxyApproach;
    place(galaxy, still ? pos.near.x : mix(pos.far.x, pos.near.x, approach),
      still ? pos.near.y : mix(pos.far.y, pos.near.y, approach),
      still ? .73 : .15 + .96 * approach, .96 * smooth(.355, .56, progress));
  }
  function queuePaint() { if (!frame) frame = requestAnimationFrame(paint); }
  function updateControl() {
    control.hidden = reduced.matches;
    control.toggleAttribute('data-still', paused);
    const label = paused ? 'Resume background motion' : 'Pause background motion';
    control.setAttribute('aria-label', label);
    control.title = label;
  }
  control.addEventListener('click', () => {
    paused = !paused;
    heldProgress = paused ? clamp(scrollY / range) : null;
    try { localStorage.setItem(preferenceKey, paused ? 'paused' : 'running'); } catch {}
    updateControl();
    queuePaint();
  });

  // Reuse each card's native button for pointer clicks and keep a single keyboard stop.
  document.querySelectorAll('.music-grid article,.video-grid article,.featured').forEach(card => {
    card.addEventListener('click', event => {
      if (!event.target.closest('button,a') && !window.getSelection()?.toString()) card.querySelector('button')?.click();
    });
  });
  window.addEventListener('scroll', queuePaint, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  document.fonts?.ready.then(measure);
  reduced.addEventListener('change', () => { updateControl(); queuePaint(); });
  measure();
  if (paused) heldProgress = clamp(scrollY / range);
  updateControl();
})();
