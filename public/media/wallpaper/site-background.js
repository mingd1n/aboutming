(() => {
  const canvas = document.getElementById('site-skyline');
  if (!canvas) return;
  const { createRenderer, loadImage, readSettings, defaults } = window.MingSkyline;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const spriteRect = new Float32Array(4);
  const trailPositions = new Float32Array(30);
  const trailVelocities = new Float32Array(20);
  const state = {
    ...defaults, dpr: 1, elapsed: 0, showFace: 0, mouseX: .5, mouseY: .5, mouseActive: 0,
    dayMix: document.documentElement.classList.contains('dark') ? 0 : 1,
  };
  let targetX = .5;
  let targetY = .5;
  let pointerActive = 0;
  let renderer;

  function resize() {
    canvas.width = Math.max(1, innerWidth);
    canvas.height = Math.max(1, innerHeight);
    renderer?.(state, spriteRect, trailPositions, trailVelocities);
  }

  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    const theme = document.documentElement.classList.contains('dark') ? 0 : 1;
    const target = reduce.matches ? 0 : pointerActive;
    state.dayMix += (theme - state.dayMix) * (reduce.matches ? 1 : Math.min(1, dt * 4.5));
    state.mouseActive += (target - state.mouseActive) * .12;
    state.mouseX += (targetX - state.mouseX) * .16;
    state.mouseY += (targetY - state.mouseY) * .16;
    if (!reduce.matches) state.elapsed += dt;
    renderer?.(state, spriteRect, trailPositions, trailVelocities);
    requestAnimationFrame(tick);
  }

  let last = performance.now();
  const blankSprite = document.createElement('canvas');
  blankSprite.width = blankSprite.height = 1;
  readSettings().then(settings => {
    const { showFace, ...parameters } = settings;
    Object.assign(state, parameters);
  }).catch(() => {});
  Promise.all(['skyline-night.png', 'skyline-day.png'].map(loadImage))
    .then(([night, day]) => {
      renderer = createRenderer(canvas, night, day, blankSprite);
      if (!renderer) return;
      resize();
      requestAnimationFrame(tick);
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', (event) => {
        targetX = event.clientX / Math.max(1, innerWidth);
        targetY = event.clientY / Math.max(1, innerHeight);
        pointerActive = 1;
      });
      window.addEventListener('pointerleave', () => { pointerActive = 0; });
    }).catch(() => {});
})();
