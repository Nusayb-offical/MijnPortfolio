(() => {
  'use strict';

  const root = document.documentElement;
  const isHome = document.body.dataset.page === 'home';
  const canvas = document.querySelector(isHome ? '.ash-field' : '.star-field');
  const context = canvas?.getContext('2d');
  const button = document.querySelector('[data-motion-control]');
  if (!context || !button) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const photo = document.querySelector('.hero-img');
  const journey = document.querySelector('.journey');
  const ambition = document.querySelector('#ambitions');
  const inspiration = document.querySelector('.inspiration');
  const arrival = document.querySelector('.arrival');
  const phases = [...document.querySelectorAll('.journey .phase')];
  const preferenceKey = 'nusayb-stage-motion';
  let savedChoice = null;
  try { savedChoice = localStorage.getItem(preferenceKey); } catch { /* Optional preference storage. */ }
  let paused = reduceMotion.matches || savedChoice === 'paused';
  let width, height, ratio, small, imageBounds, layout, stars, ash;
  let frame = 0, clock = 0, lastTime = null, inView = true, frozenScroll = window.scrollY;
  const clamp = value => Math.min(1, Math.max(0, value));
  function smooth(start, end, value) {
    const amount = clamp((value - start) / Math.max(1e-6, end - start));
    return amount * amount * (3 - 2 * amount);
  }
  // Fixed seeds keep positions identical when retracing a scroll or resizing.
  function seeded(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function measure() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    small = width <= 760;
    ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const random = seeded(160924);
    if (isHome) {
      const box = photo.getBoundingClientRect();
      const style = getComputedStyle(photo);
      const fit = style.objectFit === 'contain' ? Math.min : Math.max;
      const scale = fit(box.width / 1536, box.height / 1024);
      const actualWidth = 1536 * scale, actualHeight = 1024 * scale;
      const [alignX, alignY] = style.objectPosition.split(' ').map(v => parseFloat(v) / 100);
      imageBounds = {
        x: box.left - bounds.left + (box.width - actualWidth) * alignX,
        y: box.top - bounds.top + (box.height - actualHeight) * alignY,
        width: actualWidth, height: actualHeight
      };
      ash = Array.from({length: small ? 77 : Math.min(299, Math.round(width * height / 3900))}, () => ({
        x: random(), y: random(), radius: .42 + random() * 1.12,
        speed: 3.5 + random() * 8.5, drift: .7 + random() * 3,
        seed: random() * Math.PI * 2, glint: random() > .9
      }));
    } else {
      const top = element => element.getBoundingClientRect().top + window.scrollY;
      layout = {timeline: top(ambition), inspiration: top(inspiration), arrival: top(arrival),
        phases: phases.map(top)};
      stars = Array.from({length: small ? 125 : 440}, () => ({
        x: random() * 2 - 1, y: random() * 2 - 1,
        z: .1 + random() * 1.8, radius: .3 + random() * .8,
        tone: random(), light: .35 + random() * .65
      }));
    }
    requestPaint(true);
  }
  function drawAsh() {
    context.clearRect(0, 0, width, height);
    for (const flake of ash) {
      const x = ((flake.x * width + flake.drift * clock + 7 * Math.sin(clock * .18 + flake.seed)) % (width + 12)) - 6;
      const y = ((flake.y * height + flake.speed * clock) % (height + 8)) - 4;
      // Work in original-photo coordinates so the soft foreground mask follows every crop.
      const u = (x - imageBounds.x) / imageBounds.width;
      const v = (y - imageBounds.y) / imageBounds.height;
      const inForeground = smooth(.48,.555,v) * smooth(.30,.365,u) * (1 - smooth(.84,.97,u));
      const opacity = (1 - inForeground) * (.55 + .15 * Math.sin(flake.seed + clock * .16));
      if (opacity < .03) continue;
      const nearLight = flake.glint && Math.abs(u - .52) < .42 && v > .31;
      context.fillStyle = nearLight ? 'rgba(168,122,83,' + opacity * .8 + ')' : 'rgba(108,102,113,' + opacity + ')';
      context.beginPath();
      context.arc(x, y, flake.radius, 0, 2 * Math.PI);
      context.fill();
    }
  }
  function drawJourney() {
    const scroll = paused ? frozenScroll : window.scrollY;
    const progress = clamp(scroll / Math.max(1, layout.arrival));
    const outline = smooth(layout.timeline - .95 * height, layout.timeline - .18 * height, scroll);
    const arrivalBlend = smooth(layout.inspiration - .86 * height, layout.arrival - .08 * height, scroll);
    const stageOpacity = outline * (.52 + .48 * arrivalBlend);
    const starOpacity = 1 - arrivalBlend;
    const set = (key, value) => journey.style.setProperty(key, value.toFixed(4));
    set('--stars', starOpacity);
    set('--beacon', 1 - outline * .7 - arrivalBlend * .3);
    set('--beacon-size', .55 + 4.8 * progress ** 2);
    set('--stage-opacity', stageOpacity);
    set('--stage-light', .6 + .4 * arrivalBlend);
    set('--stage-scale', .08 + .38 * outline + .54 * arrivalBlend);
    set('--arrival', smooth(layout.arrival - .82 * height, layout.arrival - .08 * height, scroll));
    context.clearRect(0, 0, width, height);
    if (starOpacity > .002) {
      const originX = width * .5, originY = height * .76;
      const travel = progress * 1.48;
      for (const star of stars) {
        // Perspective puts near stars on longer, faster paths. Recycled stars enter faintly.
        const depth = .12 + ((star.z - travel + 3.6) % 1.8);
        const x = originX + star.x * width * .95 / depth;
        const y = originY + star.y * height * 1.13 / depth;
        if (x < 0 || x > width || y < 0 || y > height) continue;
        const radius = Math.min(1.8, star.radius / depth);
        const light = star.light * (.35 + .5 * (1 - depth / 2)) * (1 - smooth(1.68,1.92,depth));
        const color = star.tone > .90 ? '237,182,133' : star.tone > .55 ? '199,180,211' : '202,207,220';
        context.fillStyle = 'rgba(' + color + ',' + light + ')';
        context.beginPath();
        context.arc(x,y,radius,0,2 * Math.PI);
        context.fill();
      }
    }
    phases.forEach((phase,index) => {
      const rowDelay = small ? 0 : index * height * .115;
      const entry = smooth(layout.phases[index] - height * .91 + rowDelay,
                           layout.phases[index] - height * .64 + rowDelay, scroll);
      phase.style.opacity = paused ? '1' : String(.10 + .90 * entry);
      phase.style.transform = paused ? '' : 'translateY(' + (15 * (1 - entry)) + 'px)';
    });
  }
  function paint(timestamp) {
    frame = 0;
    if (isHome) {
      if (!paused && lastTime !== null) clock += Math.min(.08, (timestamp - lastTime) / 1000);
      drawAsh();
    } else {
      drawJourney();
    }
    lastTime = timestamp;
    if (isHome && !paused && inView && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function requestPaint(force = false) {
    if (!frame && (force || (!paused && inView && !document.hidden))) frame = requestAnimationFrame(paint);
  }
  function showState() {
    root.dataset.motion = paused ? 'paused' : 'running';
    button.querySelector('[data-motion-label]').textContent = paused ? 'Enable motion' : 'Pause motion';
    button.hidden = false;
    lastTime = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    requestPaint(true);
  }
  button.addEventListener('click', () => {
    paused = !paused;
    if (paused) frozenScroll = window.scrollY;
    try { localStorage.setItem(preferenceKey, paused ? 'paused' : 'running'); } catch { /* Private mode. */ }
    showState();
  });
  reduceMotion.addEventListener('change', event => {
    if (event.matches) {
      paused = true;
      frozenScroll = window.scrollY;
      showState();
    }
  });
  function refreshVisibility() {
    lastTime = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    requestPaint();
  }
  document.addEventListener('visibilitychange', refreshVisibility);
  if (isHome) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      refreshVisibility();
    }).observe(canvas);
  } else {
    window.addEventListener('scroll', () => requestPaint(), {passive: true});
  }
  window.addEventListener('resize', measure, {passive:true});
  if (!isHome && 'ResizeObserver' in window) new ResizeObserver(measure).observe(journey);
  document.fonts?.ready.then(measure);
  measure();
  showState();
})();
