(() => {
  const artRoot = new URL('avatar-v7/', document.currentScript.src);
  const timing = {
    form: [0.23, 0.65],
    turn: [0.08, 0.96],
    shatter: [0.78, 1.20],
    gather: [1.28, 1.68],
    flip: [1.70, 2.05],
    ui: [2.15, 2.30, 2.46, 2.80],
  };
  const clamp = x => Math.max(0, Math.min(1, x));
  const span = (t, [start, end]) => clamp((t - start) / (end - start));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = x => x * x * (3 - 2 * x);
  const outCubic = x => 1 - (1 - x) ** 3;
  const outExpo = x => x === 0 || x === 1 ? x : 1 - 2 ** (-10 * x);
  const inCubic = x => x ** 3;
  const noise = i => ((Math.sin(i * 78.233 + 12.9898) * 43758.5453) % 1 + 1) % 1;
  const wakeLifetime = .92;
  const wakeInterval = 22;

  function paintLabels(context, selectors) {
    for (const root of document.querySelectorAll(selectors)) {
      const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode;
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        const style = getComputedStyle(node.parentElement);
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        context.textBaseline = 'middle';
        context.fillStyle = style.color;
        context.shadowColor = document.body.classList.contains('day-mode') ? '#fff9' : '#000';
        context.shadowOffsetX = 1;
        context.shadowOffsetY = 1;
        context.fillText(node.textContent.trim(), box.x, box.y + box.height * .51);
      }
      context.shadowColor = 'transparent';
      for (const image of root.querySelectorAll('img')) {
        if (!image.complete || !image.naturalWidth) continue;
        const rect = image.getBoundingClientRect();
        const crop = Math.min(image.naturalWidth / rect.width, image.naturalHeight / rect.height);
        const w = rect.width * crop;
        const h = rect.height * crop;
        context.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h,
          rect.x, rect.y, rect.width, rect.height);
      }
    }
  }

  function makeTiles(w, h) {
    const cols = Math.ceil(w / 24);
    const rows = Math.ceil(h / 24);
    const width = w / cols;
    const height = h / rows;
    return Array.from({ length: cols * rows }, (_, i) => {
      const x = i % cols * width;
      const y = Math.floor(i / cols) * height;
      const delay = (x / w * .36 + y / h * .26 + noise(i) * .38) * .32;
      return { x, y, width, height, delay, dx: (noise(i + 6) - .5) * w * .39, dy: (noise(i + 13) - .5) * h * .40 };
    });
  }

  window.createAvatarTransition = ({ background, ui, avatar, input }) => {
    const stage = document.querySelector('.avatar-scene');
    const backdrop = stage.querySelector('.avatar-scene__backdrop');
    const shards = stage.querySelector('.avatar-scene__shards');
    const face = stage.querySelector('.avatar-scene__face');
    const ctx = shards.getContext('2d', { alpha: true });
    const plate = document.createElement('canvas');
    const plateCtx = plate.getContext('2d');
    async function loadTexture(file) {
      const image = new Image();
      image.src = new URL(file, artRoot);
      await image.decode();
      return image;
    }
    const artReady = Promise.all([
      fetch(new URL('mesh.json', artRoot)).then(response => {
        if (!response.ok) throw new Error('Avatar mesh unavailable');
        return response.json();
      }),
      loadTexture('albedo.jpg'),
      loadTexture('face_features.png'),
    ]).then(([mesh, portrait, oblique]) => ({ mesh, portrait, oblique }), () => null);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const wake = new Float32Array(32);
    const directions = new Float32Array(16);
    const uiLayers = ['#crt-hud-top', '#crt-left-title', '#crt-right-info', '#crt-bottom-hint'].map(q => document.querySelector(q));
    const homeLayers = [...document.querySelectorAll('#pixel-hud, #boy-identity-cluster, #photo-strip, #mind-stream-zone, #boy-hotspot, #btn-theme, #btn-toggle-dock, .top-bar-left, #control-dock')];
    let renderFace;
    let start = null;
    let opening = false;
    let seed = null;
    let tiles = null;
    let captured = false;
    let w = 0;
    let h = 0;
    let yaw = 0;
    let pitch = 0;
    let trigger;
    let lastPointer = null;
    let focusSent = false;
    let uiOpened = false;
    let t = 0;
    let lastTick = null;
    const previewTime = new URLSearchParams(location.search).get('avatarTime');
    let fixedTime = previewTime !== null && Number.isFinite(Number(previewTime))
      ? Math.max(0, Math.min(Number(previewTime), 4)) : null;
    function resize() {
      w = innerWidth;
      h = innerHeight;
      const faceScale = Math.min(1, 238 / Math.max(w, h));
      face.width = Math.round(w * faceScale);
      face.height = Math.round(h * faceScale);
      wake.fill(0);
      lastPointer = null;
      const plateScale = Math.min(.8, 900 / Math.max(w, h));
      shards.width = plate.width = Math.round(w * plateScale);
      shards.height = plate.height = Math.round(h * plateScale);
      if (start !== null && t < timing.flip[1]) {
        captured = false;
        tiles = null;
      }
    }
    resize();
    window.addEventListener('resize', resize);

    function capture() {
      if (captured || start === null || t < timing.shatter[0]) return;
      plateCtx.setTransform(plate.width / w, 0, 0, plate.height / h, 0, 0);
      plateCtx.drawImage(background, 0, 0, w, h);
      paintLabels(plateCtx, '#pixel-hud, #photo-strip, #boy-identity-cluster, .top-bar-left, #mind-stream-zone');
      tiles = makeTiles(plate.width, plate.height);
      captured = true;
    }

    function drawShards(time) {
      const width = shards.width;
      const height = shards.height;
      if (!tiles || time < timing.shatter[0] || time >= timing.flip[1]) return;
      ctx.clearRect(0, 0, width, height);
      const gather = smooth(span(time, timing.gather));
      const flip = inCubic(span(time, timing.flip));
      const yaw = 1.42 * flip;
      for (const tile of tiles) {
        const scatter = outCubic(span(time - tile.delay, timing.shatter));
        const fx = (tile.x - width * .5) / width;
        const fy = (tile.y - height * .5) / height;
        const fold = Math.cos(yaw);
        const distance = 1 + fx * Math.sin(yaw) * .8;
        const x = mix(tile.x + tile.dx * scatter, width * (.41 + fx * .61 * fold / distance - flip * 1.08), gather);
        const y = mix(tile.y + tile.dy * scatter, height * (.48 + fy * .65 / distance - flip * .23), gather);
        const shrink = mix(1 - .20 * scatter, .60 * (1 - .15 * flip), gather);
        const dw = tile.width * shrink * mix(1, fold / distance, gather);
        const dh = tile.height * shrink / mix(1, distance, gather);
        ctx.globalAlpha = (1 - .16 * scatter * (1 - gather)) * (1 - flip * .85);
        ctx.drawImage(plate, tile.x, tile.y, tile.width, tile.height, x, y, dw + .2, dh + .2);
      }
      ctx.globalAlpha = 1;
    }

    function putFocus() {
      if (focusSent) return;
      focusSent = true;
      document.getElementById('btn-crt-close').focus({ preventScroll: true });
    }
    function close() {
      if (start === null) return false;
      start = null;
      lastTick = null;
      ui.classList.remove('open');
      ui.inert = true;
      uiLayers.forEach(el => el.classList.remove('show'));
      for (const el of homeLayers) el.inert = false;
      document.body.classList.remove('avatar-transition');
      stage.classList.remove('is-active');
      stage.style.removeProperty('opacity');
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
      return true;
    }
    async function open(from) {
      if (start !== null || opening) return true;
      opening = true;
      const art = await artReady;
      opening = false;
      if (!art) return false;
      if (!renderFace) {
        try { renderFace = window.createPixelAvatarRenderer(face, art); }
        catch (error) { console.error(error); return false; }
      }
      if (!renderFace) return false;
      trigger = from instanceof HTMLElement ? from : avatar;
      seed = { x: 1 - h / w * .248, y: .656 };
      captured = false;
      tiles = null;
      yaw = .82;
      pitch = 0;
      wake.fill(0);
      directions.fill(0);
      lastPointer = null;
      t = 0;
      lastTick = null;
      focusSent = false;
      uiOpened = false;
      start = performance.now();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      homeLayers.forEach(el => { el.inert = true; });
      document.body.classList.add('avatar-transition');
      stage.classList.add('is-active');
      backdrop.style.opacity = '0';
      ctx.clearRect(0, 0, shards.width, shards.height);
      ui.classList.remove('closing', 'open');
      ui.inert = true;
      uiLayers.forEach(el => el.classList.remove('show'));
      return true;
    }

    function tick(now) {
      if (start === null) return;
      const elapsed = lastTick === null ? 0 : (now - lastTick) / 1000;
      lastTick = now;
      t = fixedTime ?? (reduce.matches ? 3 : (now - start) / 1000);
      const { day, mouseX, mouseY, active, cursorX, cursorY, cursorActive, palette } = input();
      if (t <= timing.flip[1] || backdrop.style.opacity !== '1') {
        backdrop.style.opacity = String(smooth(span(t, [timing.shatter[0], 1.04])));
      }
      const turn = smooth(span(t, timing.turn));
      const enlarge = smooth(span(t, [0.18, 1.08]));
      const center = smooth(span(t, [0.12, 0.92]));
      const faceX = mix(seed.x, .5, center);
      const faceY = mix(seed.y + .036, h > w ? .46 : .535, center);
      const responsiveSize = Math.min(h > w ? 1.16 : 1.94, w / h * 2.28);
      const follow = reduce.matches ? 0 : smooth(span(t, [.88, 1.27])) * active;
      const idleTime = Math.max(0, t - .94);
      const idleGain = reduce.matches ? 0 : smooth(span(t, [.94, 1.53]));
      const hover = follow * (1 - smooth(Math.min(1, Math.hypot((mouseX - faceX) * 2.1, mouseY - faceY) * 1.8)));
      const idleYaw = Math.sin(idleTime * 1.43) * .77 * idleGain * (1 - hover * .68);
      const targetYaw = mix(.82, 0, turn) + idleYaw + (mouseX - .5) * 1.06 * hover;
      const targetPitch = Math.cos(idleTime * 1.43) * .063 * idleGain + (mouseY - .5) * -.34 * hover;
      const snap = reduce.matches || fixedTime !== null;
      yaw = mix(yaw, targetYaw, snap ? 1 : 1 - Math.exp(-elapsed * 11));
      pitch = mix(pitch, targetPitch, snap ? 1 : 1 - Math.exp(-elapsed * 9));
      for (let i = 0; i < wake.length; i += 4) {
        wake[i + 2] += elapsed;
        if (reduce.matches || wake[i + 2] >= wakeLifetime) wake[i + 3] = 0;
      }
      if (!cursorActive || follow <= .06) lastPointer = null;
      else {
        const x = cursorX * face.width;
        const y = (1 - cursorY) * face.height;
        if (!lastPointer) lastPointer = { x, y, time: now };
        const interval = now - lastPointer.time;
        if (interval >= wakeInterval) {
          const dx = x - lastPointer.x;
          const dy = y - lastPointer.y;
          const travel = Math.hypot(dx, dy);
          if (travel >= .6) {
            const speed = travel * wakeInterval / Math.min(interval, wakeInterval * 2);
            const strength = Math.min(1, .23 + speed / 7) * follow;
            wake.copyWithin(4, 0, -4);
            directions.copyWithin(2, 0, -2);
            wake.set([x, y + face.height * .021, 0, strength]);
            directions.set([dx / travel, dy / travel]);
            lastPointer = { x, y, time: now };
          }
        }
      }
      const trailActive = wake.some((entry, index) => index % 4 === 3 && entry > 0);
      const reveal = .13 + .87 * outExpo(span(t, timing.form));
      renderFace({
        x: faceX, y: faceY, size: mix(.33, responsiveSize, enlarge), yaw, pitch, reveal,
        daylight: day, palette, grain: mix(1, 1.45, span(t, [1.15, 1.73])) * mix(1, .77, span(t, [1.9, 2.2])),
        breakup: smooth(span(t, [.81, 1.18])) * (1 - smooth(span(t, [1.75, 2.16]))),
        seconds: t, visible: smooth(span(t, [.02, .14])),
      }, wake, directions, trailActive);
      if (t < timing.flip[1]) drawShards(t);
      else if (tiles) {
        ctx.clearRect(0, 0, shards.width, shards.height);
        if (fixedTime === null) tiles = null;
      }

      if (t < timing.ui[0] && uiOpened) {
        uiOpened = false;
        ui.classList.remove('open');
        ui.inert = true;
        uiLayers.forEach(el => el.classList.remove('show'));
      }
      if (t >= timing.ui[0]) {
        if (!uiOpened) {
          uiOpened = true;
          ui.classList.add('open');
          ui.inert = false;
        }
        uiLayers.forEach((el, index) => el.classList.toggle('show', t >= timing.ui[index]));
        putFocus();
      }
    }
    return {
      open, close, capture, tick,
      seek(time) {
        if (fixedTime !== null && Number.isFinite(time)) {
          fixedTime = Math.max(0, Math.min(time, 4));
          tick(performance.now());
        }
      },
      get active() { return start !== null; },
      get needsBackdrop() { return start === null || (!captured && t < timing.flip[1]) || t < timing.shatter[0]; },
      get spriteAlpha() { return start === null || reduce.matches ? 1 : 1 - smooth(span(t, [0, .18])); },
    };
  };
})();
