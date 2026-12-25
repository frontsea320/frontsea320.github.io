// Draw in whole pixels, then let CSS scale the scene to the viewport.
(() => {
  'use strict';

  const view = document.getElementById('sea-view');
  const viewButton = document.querySelector('.sea-view-button');
  if (viewButton && view?.showModal) {
    let returnTimer;
    viewButton.hidden = false;
    viewButton.addEventListener('click', () => {
      // Keep the page centered in its original area when its scrollbar disappears.
      document.body.style.setProperty('--scroll-gap', (innerWidth - document.documentElement.clientWidth) + 'px');
      view.showModal();
      // Count three full seconds after the fade. Reduced motion has no transition.
      const fade = document.querySelector('.page-content').getAnimations()
        .find(animation => animation.transitionProperty === 'opacity');
      returnTimer = setTimeout(() => view.close(), 3000 + (fade?.effect.getTiming().duration || 0));
    });
    view.addEventListener('click', () => view.close());
    view.addEventListener('close', () => clearTimeout(returnTimer));
  }

  const canvas = document.querySelector('#coast-scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const toggle = document.querySelector('#coast-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sheet = new Image();
  const { sin, cos, round, PI } = Math;
  let width, height, horizon, small, shore, ripples;
  let elapsed = 0;
  let lastFrame = 0;
  let timer;
  let paused = reduced.matches;

  function block(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(w), round(h));
  }

  function sprite(sx, sy, w, h, x, y, scale = 1) {
    ctx.drawImage(sheet, sx, sy, w, h, round(x), round(y), round(w * scale), round(h * scale));
  }

  function layout() {
    const aspect = innerWidth / innerHeight;
    small = aspect <= 0.7;
    [width, height, horizon] = small ? [222, 400, 77] :
      aspect <= 1.2 ? [360, 385, 74] : [540, 320, 70];
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = false;

    shore = Array.from({ length: width }, (_, x) =>
      height * 0.68 + 8 * sin(x / 53) + 2 * cos(x / 14) - 0.036 * x
    );
    // Stable positions keep the water quiet between moving wave crests.
    ripples = Array.from({ length: Math.floor(width / 5) }, (_, i) => ({
      x: (i * 137.5) % width,
      y: horizon + 4 + (i * 47) % Math.floor(height * 0.34),
      phase: i * 2.4
    }));
    draw();
  }

  function sky(t) {
    block(0, 0, width, horizon, '#77cbf5');
    block(0, horizon * 0.56, width, horizon * 0.45, '#94dcf9');
    block(0, horizon - 10, width, 10, '#b6ebff');
    sprite(181, 41, 35, 35, width * 0.348 - 17, horizon * 0.43 - 17);
    const span = width + 126;
    function cloud(start, speed, y, sy, w, h) {
      const x = ((start * width + 124 + t * speed) % span) - 124;
      sprite(0, sy, w, h, x, y);
    }
    cloud(-0.09, 1.05, 9, 84, 122, 45);
    cloud(0.24, 0.52, horizon - 23, 161, 48, 21);
    cloud(0.60, 0.87, 6, 84, 122, 45);
    if (!small) cloud(0.76, 0.52, 34, 130, 76, 30);
    sprite(8, 182, 32, 14, width * 0.5 - 12, 13);
  }

  function sea(t) {
    const bands = ['#2084c2', '#239bd1', '#29b3d6', '#36c4d7', '#54d6da', '#7ce6dc'];
    block(0, horizon, width, height - horizon, bands[0]);
    bands.forEach((color, i) => {
      if (i) block(0, horizon + (i / bands.length) * (height * 0.64 - horizon),
        width, height * 0.11, color);
    });

    for (const { x, y, phase } of ripples) {
      const drift = sin(t * 0.65 + phase);
      const length = 5 + 4 * sin(t * 0.84 + phase);
      block(x + 4 * drift, y + drift, length, 1, 'rgba(225,255,255,.42)');
    }
    for (let i = 0; i < 12; i++) {
      const dx = sin(i * 7.4 + t * 0.5) * (7 + i * 1.2);
      block(width * 0.348 + dx - 6, horizon + 2 + i * 3,
        10 + 5 * cos(t + i), 1, '#cef6f3');
    }
  }

  function beach(t) {
    block(0, height * 0.60, width, height * 0.40 + 1, '#ffe3a5');
    const time = t * 2 * PI / 7;
    const top = round(height * 0.54);
    for (let x = 0; x < width; x++) {
      // Swells travel along the coast. The wet sand stays visible on the ebb.
      const phase = time - x * 0.024 + 0.25 * sin(time * 0.5 + x / 50);
      const tide = sin(phase);
      const edge = round(shore[x] + 7 * tide + 1.5 * sin(x / 8 + time));
      const foam = round(3 + 1.3 * cos(phase) + sin(x / 5 - time));
      block(x, top, 1, edge - top, '#7ce6dc');
      block(x, edge, 1, shore[x] + 12 - edge, '#f8c885');
      block(x, edge - 6, 1, 6, '#aff2e0');
      block(x, edge - 2, 1, foam, '#fffef4');

      // The next breaker approaches while the previous one recedes.
      const cycle = phase / (2 * PI) - 0.25;
      const travel = cycle - Math.floor(cycle);
      const crest = round(shore[x] - 35 + 43 * travel + 1.5 * sin(x / 10 + time));
      if (crest < edge - 2 && cos(x / 16 - time) + travel > 0.4) {
        block(x, crest, 1, travel < 0.4 ? 1 : 2, travel < 0.4 ? '#9cece2' : '#d2fff0');
      }
    }
  }

  function boat(t) {
    const scale = small ? 0.84 : 1;
    const x = (width * 0.52 + 24 + t * width / 135) % (width + 48) - 24;
    const y = horizon + 18 + 1.25 * sin(t * 1.6);
    block(x - 23, y + 2, 12 + 3 * sin(t * 2), 1, '#9ce4ee');
    block(x - 15, y + 4, 9, 1, '#78d2ea');
    sprite(181, 0, 33, 32, x - 16 * scale, y - 29 * scale, scale);
  }

  function draw() {
    sky(elapsed);
    sea(elapsed);
    beach(elapsed);
    sprite(0, 0, 170, 78, width - (small ? 109 : 136), horizon - 67);
    boat(elapsed);
    const scale = small ? 0.61 : width === 360 ? 0.83 : 1;
    sprite(226, 0, 174, 252, -36 * scale, small ? 12 : 0, scale);
  }

  // A low frame rate suits the pixel grid. Don't advance time in a hidden tab.
  function animate() {
    clearInterval(timer);
    if (paused || document.hidden) return;
    lastFrame = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      elapsed += Math.min(0.25, (now - lastFrame) / 1000);
      lastFrame = now;
      draw();
    }, 1000 / 12);
  }

  function setPaused(value) {
    paused = value;
    const label = paused ? 'Play background animation' : 'Pause background animation';
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
    toggle.classList.toggle('is-paused', paused);
    animate();
  }

  sheet.onload = () => {
    layout();
    canvas.hidden = false;
    toggle.hidden = false;
    setPaused(paused);
    toggle.addEventListener('click', () => setPaused(!paused));
    reduced.addEventListener('change', event => setPaused(event.matches));
    window.addEventListener('resize', layout);
    document.addEventListener('visibilitychange', animate);
  };
  sheet.src = 'img/coast-sprites.png';
})();
