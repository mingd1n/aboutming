(() => {
    const { copy, thoughts, mindUrl } = JSON.parse(document.getElementById('home-data').textContent);
    const skyline = window.MingSkyline;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const configFile = 'wallpaper-settings.json';
    const localPreview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    let startDay = new URLSearchParams(location.search).get('theme') === 'day';
    if (!location.search.includes('theme=')) {
      try { startDay = localStorage.getItem('theme') === 'light'; } catch {}
    }
    const state = {
      mode: 0,
      pixelSize: 2.0,
      saturation: 1.50,
      redAccent: 2.40,
      motion: 1.35,
      showFace: 1.0,
      paused: false,
      dayMix: startDay ? 1.0 : 0.0,
      targetDayMix: startDay ? 1.0 : 0.0,
      mouseX: 0.5,
      mouseY: 0.5,
      targetMouseX: 0.5,
      targetMouseY: 0.5,
      mouseActive: 0.0,
      targetMouseActive: 0.0,
    };

    const TRAIL_LEN = 10;
    const trail = Array.from({ length: TRAIL_LEN }, () => ({ x: 0.5, y: 0.5, vx: 0, vy: 0, energy: 0 }));
    let trailTimer = 0;

    // Theme Switcher
    const btnTheme = document.getElementById('btn-theme');
    function applyThemeUI(isDay) {
      document.body.classList.toggle('day-mode', isDay);
      btnTheme.textContent = isDay ? copy.toNight : copy.toDay;
    }
    applyThemeUI(startDay);
    btnTheme.addEventListener('click', () => {
      const nextDay = state.targetDayMix < 0.5;
      state.targetDayMix = nextDay ? 1.0 : 0.0;
      applyThemeUI(nextDay);
      try { localStorage.setItem('theme', nextDay ? 'light' : 'dark'); } catch {}
    });

    // Controls
    const modeBtns = document.querySelectorAll('.mode-btn');
    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.mode = parseInt(btn.dataset.mode, 10);
      });
    });

    const slPixel = document.getElementById('sl-pixel');
    const slSat = document.getElementById('sl-sat');
    const slRed = document.getElementById('sl-red');
    const slMotion = document.getElementById('sl-motion');
    const valPixel = document.getElementById('val-pixel');
    const valSat = document.getElementById('val-sat');
    const valRed = document.getElementById('val-red');
    const valMotion = document.getElementById('val-motion');

    function syncReadouts() {
      valPixel.textContent = Number(state.pixelSize).toFixed(1) + 'px';
      valSat.textContent = Number(state.saturation).toFixed(2) + '×';
      valRed.textContent = Number(state.redAccent).toFixed(2) + '×';
      valMotion.textContent = Number(state.motion).toFixed(2) + '×';
    }
    slPixel.addEventListener('input', e => { state.pixelSize = parseFloat(e.target.value); syncReadouts(); });
    slSat.addEventListener('input', e => { state.saturation = parseFloat(e.target.value); syncReadouts(); });
    slRed.addEventListener('input', e => { state.redAccent = parseFloat(e.target.value); syncReadouts(); });
    slMotion.addEventListener('input', e => { state.motion = parseFloat(e.target.value); syncReadouts(); });

    const btnFace = document.getElementById('btn-face');
    btnFace.addEventListener('click', () => {
      state.showFace = state.showFace > 0.5 ? 0.0 : 1.0;
      btnFace.classList.toggle('on', state.showFace > 0.5);
      btnFace.textContent = state.showFace > 0.5 ? copy.spriteOn : copy.spriteOff;
    });

    const btnPause = document.getElementById('btn-pause');
    btnPause.addEventListener('click', () => {
      state.paused = !state.paused;
      btnPause.textContent = state.paused ? copy.resume : copy.pause;
    });

    const configDefaults = skyline.defaults;
    const configFields = { pixelSize: slPixel, saturation: slSat, redAccent: slRed, motion: slMotion };
    const configStatus = document.getElementById('config-status');
    let configHandle;
    let loadedDefaults = configDefaults;
    let controlsChanged = false;

    function setWallpaperConfig(config) {
      for (const [key, input] of Object.entries(configFields)) {
        const value = Number.isFinite(config?.[key]) ? config[key] : configDefaults[key];
        input.value = Math.max(Number(input.min), Math.min(Number(input.max), value));
        state[key] = input.valueAsNumber;
      }
      state.mode = Number.isInteger(config?.mode) && config.mode >= 0 && config.mode < modeBtns.length
        ? config.mode : configDefaults.mode;
      state.showFace = config?.showFace === false ? 0 : 1;
      btnFace.classList.toggle('on', state.showFace === 1);
      btnFace.textContent = state.showFace ? copy.spriteOn : copy.spriteOff;
      modeBtns.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.mode) === state.mode));
      syncReadouts();
    }

    function getWallpaperConfig() {
      return {
        mode: state.mode,
        pixelSize: state.pixelSize,
        saturation: state.saturation,
        redAccent: state.redAccent,
        motion: state.motion,
        showFace: state.showFace === 1,
      };
    }

    document.getElementById('control-dock').addEventListener('input', () => { controlsChanged = true; });
    document.getElementById('control-dock').addEventListener('click', () => { controlsChanged = true; });

    skyline.readSettings()
      .then(config => {
        loadedDefaults = config;
        if (!controlsChanged) setWallpaperConfig(config);
      })
      .catch(() => { configStatus.textContent = copy.configFailed; });

    document.getElementById('btn-reset').addEventListener('click', () => setWallpaperConfig(loadedDefaults));
    document.getElementById('save-config').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      const config = getWallpaperConfig();
      const contents = JSON.stringify(config, null, 2) + '\n';
      try {
        if (typeof window.showSaveFilePicker === 'function') {
          configHandle ??= await window.showSaveFilePicker({
            suggestedName: configFile,
            types: [{ description: copy.settings, accept: { 'application/json': ['.json'] } }],
          });
          const stream = await configHandle.createWritable();
          await stream.write(contents);
          await stream.close();
          loadedDefaults = config;
          configStatus.textContent = copy.configSaved;
        } else {
          const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = configFile;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          configStatus.textContent = copy.configExported;
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          configHandle = undefined;
          configStatus.textContent = copy.configSaveFailed;
        }
      } finally {
        button.disabled = false;
      }
    });

    const dock = document.getElementById('control-dock');
    const btnToggleDock = document.getElementById('btn-toggle-dock');
    if (localPreview) {
      btnToggleDock.hidden = false;
      dock.hidden = false;
      btnToggleDock.addEventListener('click', () => {
        const hidden = dock.classList.toggle('dock-hidden');
        btnToggleDock.classList.toggle('active', !hidden);
      });
    } else {
      btnToggleDock.hidden = true;
      dock.hidden = true;
    }

    // My Mind Bubbles & Drawer
    const stage = document.getElementById('mind-bubbles-stage');
    const mindCount = document.getElementById('mind-count');
    const mindBackdrop = document.getElementById('mind-backdrop');
    const mindDrawer = document.getElementById('mind-drawer');
    const drawerList = document.getElementById('drawer-list');
    let bubbleNodes = [];

    const mindTrigger = document.getElementById('mind-trigger');
    const closeMind = document.getElementById('btn-close-drawer');
    function openDrawer(event) {
      drawerTrigger = event.currentTarget;
      mindBackdrop.classList.add('open');
      mindDrawer.classList.add('open');
      mindDrawer.inert = false;
      mindTrigger.setAttribute('aria-expanded', 'true');
      closeMind.focus();
    }
    function closeDrawer() {
      if (mindDrawer.inert) return;
      mindBackdrop.classList.remove('open');
      mindDrawer.classList.remove('open');
      mindDrawer.inert = true;
      mindTrigger.setAttribute('aria-expanded', 'false');
      drawerTrigger?.focus();
    }
    let drawerTrigger;
    mindTrigger.addEventListener('click', openDrawer);
    closeMind.addEventListener('click', closeDrawer);
    mindBackdrop.addEventListener('click', closeDrawer);

    function renderDrawerList() {
      drawerList.innerHTML = '';
      thoughts.forEach((item, idx) => {
        const row = document.createElement('a');
        row.className = 'drawer-item';
        row.href = mindUrl;
        const title = document.createElement('span');
        title.textContent = item.text;
        const number = document.createElement('span');
        number.textContent = '#' + String(idx + 1).padStart(2, '0');
        row.append(title, number);
        drawerList.appendChild(row);
      });
    }

    function rebuildBubbles() {
      stage.innerHTML = '';
      mindCount.textContent = String(thoughts.length);
      const count = thoughts.length;
      bubbleNodes = thoughts.map((item, idx) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'mind-bubble' + (item.accent === 'red' ? ' accent-red' : '');
        el.textContent = item.text;
        el.addEventListener('click', openDrawer);
        let hovered = false;
        el.addEventListener('pointerenter', () => { hovered = true; });
        el.addEventListener('pointerleave', () => { hovered = false; });
        stage.appendChild(el);
        const progress = (0.26 + (idx / Math.max(1, count)) * 0.56) % 1.0;
        const laneX = count === 1 ? 0.35 : (0.06 + ((idx * 0.46) % 0.68));
        return {
          el, progress, laneX,
          speed: 0.042 + (idx % 3) * 0.008,
          phase: idx * 2.15,
          swayAmp: 16 + (idx % 3) * 6,
          isHovered: () => hovered,
        };
      });
      renderDrawerList();
    }
    rebuildBubbles();

    function updateBubbles(dt, elapsed) {
      const { width, height } = stage.getBoundingClientRect();
      const drawerOpen = mindDrawer.classList.contains('open');

      bubbleNodes.forEach(node => {
        if (!reduce.matches && !state.paused && !node.isHovered() && !drawerOpen) {
          node.progress += dt * node.speed * Math.max(0.25, state.motion);
          if (node.progress > 1.08) node.progress = -0.06;
        }
        const p = node.progress;
        const travelY = Math.max(0, height - node.el.offsetHeight);
        const y = Math.max(0, Math.min(1, 1 - p)) * travelY;
        const sway = Math.sin(elapsed * 0.85 + node.phase) * node.swayAmp;
        const travelX = Math.max(0, width - node.el.offsetWidth);
        const baseX = Math.max(0, Math.min(travelX, node.laneX * travelX + sway));

        let alpha = 1.0;
        if (p < 0.14) alpha = Math.max(0, p / 0.14);
        else if (p > 0.82) alpha = Math.max(0, (1.04 - p) / 0.22);
        if (node.isHovered()) alpha = 1.0;

        node.el.style.transform = `translate3d(${baseX.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${node.isHovered() ? 1.05 : 1})`;
        node.el.style.opacity = alpha.toFixed(3);
      });
    }

    // Subtle Trailing Pixel Dust Granules (zero bright halo)
    const pCanvas = document.getElementById('particle-canvas');
    const pCtx = pCanvas.getContext('2d');
    const flowParticles = [];
    function spawnFlowParticles(x, y, vx, vy) {
      const speed = Math.hypot(vx, vy);
      if (speed < 0.0012) return;
      const isDay = state.dayMix > 0.5;
      const count = Math.min(3, 1 + Math.floor(speed * 50));
      for (let i = 0; i < count; i++) {
        if (flowParticles.length >= 48) flowParticles.shift();
        const isAccent = Math.random() < 0.25;
        const color = isDay
          ? (isAccent ? [230, 74, 38] : [255, 198, 86])
          : (isAccent ? [255, 48, 86] : [54, 217, 198]);
        flowParticles.push({
          x: x * window.innerWidth + (Math.random() - 0.5) * 18,
          y: y * window.innerHeight + (Math.random() - 0.5) * 18,
          vx: vx * window.innerWidth * 0.22 + (Math.random() - 0.5) * 0.5,
          vy: vy * window.innerHeight * 0.22 + (Math.random() - 0.5) * 0.5,
          size: 2.0 + Math.random() * 2.0,
          life: 0, maxLife: 0.36 + Math.random() * 0.35, color
        });
      }
    }
    function updateFlowParticles(dt) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      for (let i = flowParticles.length - 1; i >= 0; i--) {
        const pt = flowParticles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) { flowParticles.splice(i, 1); continue; }
        pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.92; pt.vy *= 0.92;
        const alpha = Math.sin((pt.life / pt.maxLife) * Math.PI) * 0.34;
        const sz = pt.size * dpr;
        pCtx.fillStyle = `rgba(${pt.color[0]},${pt.color[1]},${pt.color[2]},${alpha.toFixed(3)})`;
        pCtx.fillRect(Math.round(pt.x * dpr / 2) * 2, Math.round(pt.y * dpr / 2) * 2, sz, sz);
      }
    }

    window.addEventListener('pointermove', e => {
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      const dx = nx - state.targetMouseX;
      const dy = ny - state.targetMouseY;
      state.targetMouseX = nx;
      state.targetMouseY = ny;
      state.targetMouseActive = 1.0;
      if (!reduce.matches && !state.paused && !avatarTransition.active && !stillActive) spawnFlowParticles(nx, ny, dx, dy);
    });
    window.addEventListener('pointerleave', () => {
      state.targetMouseActive = 0.0;
    });


    const canvas = document.getElementById('bg-canvas');
    let drawSkyline;
    const fpsBadge = document.getElementById('fps-badge');
    const contactModal = document.getElementById('contact-modal');
    const closeContact = document.getElementById('btn-crt-close');
    const contactLayers = ['crt-hud-top', 'crt-left-title', 'crt-right-info', 'crt-bottom-hint'].map(id => document.getElementById(id));
    let stillActive = false;
    let portraitTrigger;
    let palette = 0;
    const boyFrame = document.getElementById('boy-hotspot-frame');
    const boyHotspot = document.getElementById('boy-hotspot');
    const boyHeight = 0.52;
    let boyWidth = 0;

    const avatarTransition = window.createAvatarTransition({
      background: canvas,
      ui: contactModal,
      avatar: boyHotspot,
      input: () => ({
        day: state.dayMix,
        mouseX: state.mouseX,
        mouseY: state.mouseY,
        active: state.mouseActive,
        cursorX: state.targetMouseX,
        cursorY: state.targetMouseY,
        cursorActive: state.targetMouseActive,
        palette,
      }),
    });


    async function openContactModal(event) {
      if (avatarTransition.active || stillActive) return;
      const from = event?.currentTarget;
      if (await avatarTransition.open(from)) return;
      portraitTrigger = from || boyHotspot;
      stillActive = true;
      contactModal.classList.add('open', 'still-portrait');
      contactModal.inert = false;
      contactLayers.forEach(layer => layer.classList.add('show'));
      closeContact.focus({ preventScroll: true });
    }

    function closeContactModal() {
      if (avatarTransition.close()) return;
      if (!stillActive) return;
      stillActive = false;
      contactModal.inert = true;
      contactModal.classList.remove('open', 'still-portrait');
      contactLayers.forEach(layer => layer.classList.remove('show'));
      portraitTrigger?.focus({ preventScroll: true });
    }

    boyHotspot.addEventListener('click', openContactModal);
    document.getElementById('boy-contact-trigger').addEventListener('click', openContactModal);
    document.querySelector('#boy-name-trigger button').addEventListener('click', openContactModal);
    closeContact.addEventListener('click', closeContactModal);
    document.getElementById('btn-crt-replay').addEventListener('click', () => {
      closeContactModal();
      openContactModal({ currentTarget: document.activeElement });
    });
    document.getElementById('btn-crt-theme').addEventListener('click', () => btnTheme.click());
    document.getElementById('btn-crt-palette').addEventListener('click', event => {
      palette = 1 - palette;
      event.currentTarget.textContent = palette ? copy.paletteAlt : copy.paletteDefault;
    });

    document.querySelectorAll('[data-copy]').forEach(button => {
      const label = button.querySelector('span:last-child');
      const value = button.dataset.copy;
      let resetLabel;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(value);
          label.textContent = copy.copied;
        } catch {
          label.textContent = value;
        }
        clearTimeout(resetLabel);
        resetLabel = setTimeout(() => { label.textContent = value; }, 1200);
      });
    });

    window.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (avatarTransition.active || stillActive) closeContactModal();
      else closeDrawer();
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(innerWidth * dpr));
      const height = Math.max(1, Math.floor(innerHeight * dpr));
      canvas.width = pCanvas.width = width;
      canvas.height = pCanvas.height = height;
      boyWidth = boyHeight / Math.max(.45, width / height);
      boyFrame.style.width = boyWidth * 100 + 'vw';
      boyFrame.style.height = boyHeight * 100 + 'vh';
    }
    window.addEventListener('resize', resize);
    resize();

    const trailPosFlat = new Float32Array(TRAIL_LEN * 3);
    const trailVelFlat = new Float32Array(TRAIL_LEN * 2);
    const boyRect = new Float32Array(4);
    const frameState = {};
    let elapsed = 0;
    let last = performance.now();
    let frames = 0;
    let fpsTimer = last;

    Promise.all(['skyline-night.png', 'skyline-day.png', 'boy.png'].map(skyline.loadImage))
      .then(images => { drawSkyline = skyline.createRenderer(canvas, ...images); })
      .catch(() => { boyFrame.hidden = true; });

    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      if (!state.paused && !reduce.matches) elapsed += dt;
        state.dayMix += (state.targetDayMix - state.dayMix) * (reduce.matches ? 1 : Math.min(1, dt * 4.5));

        const prevX = state.mouseX, prevY = state.mouseY;
        state.mouseX += (state.targetMouseX - state.mouseX) * 0.16;
        state.mouseY += (state.targetMouseY - state.mouseY) * 0.16;
        state.mouseActive += (state.targetMouseActive - state.mouseActive) * 0.09;
        const stepVX = state.mouseX - prevX, stepVY = state.mouseY - prevY;
        const moveMag = Math.hypot(stepVX, stepVY);

        trailTimer += dt;
        if (trailTimer > 0.022) {
          trailTimer = 0;
          for (let i = TRAIL_LEN - 1; i > 0; i--) {
            trail[i].x = trail[i - 1].x; trail[i].y = trail[i - 1].y;
            trail[i].vx = trail[i - 1].vx * 0.84; trail[i].vy = trail[i - 1].vy * 0.84;
            trail[i].energy = trail[i - 1].energy * 0.82;
          }
          trail[0].x = state.mouseX; trail[0].y = state.mouseY;
          trail[0].vx = Math.max(-0.08, Math.min(0.08, stepVX * 2.5));
          trail[0].vy = Math.max(-0.08, Math.min(0.08, stepVY * 2.5));
          trail[0].energy = Math.min(1.0, state.mouseActive * (0.28 + moveMag * 36.0));
        } else {
          for (let i = 0; i < TRAIL_LEN; i++) {
            trail[i].energy *= 0.955; trail[i].vx *= 0.94; trail[i].vy *= 0.94;
          }
        }
        for (let i = 0; i < TRAIL_LEN; i++) {
          trailPosFlat[i * 3] = trail[i].x; trailPosFlat[i * 3 + 1] = trail[i].y; trailPosFlat[i * 3 + 2] = trail[i].energy;
          trailVelFlat[i * 2] = trail[i].vx; trailVelFlat[i * 2 + 1] = trail[i].vy;
        }


      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!stillActive && avatarTransition.needsBackdrop) {
        if (drawSkyline) {
          const idleBob = Math.sin(elapsed * 1.45 * state.motion) * .0036;
          const mouseMotion = reduce.matches ? 0 : state.motion;
          const left = 1 - boyWidth * .98 - (state.mouseX - .5) * .020 * mouseMotion;
          const top = 1 - boyHeight * .92 + idleBob - (state.mouseY - .5) * .010 * mouseMotion;
          boyFrame.hidden = !state.showFace;
          boyFrame.style.transform = `translate3d(${left * 100}vw, ${top * 100}vh, 0)`;
          boyRect.set([left, top, boyWidth, boyHeight]);
          Object.assign(frameState, state, {
            elapsed,
            dpr,
            showFace: state.showFace * avatarTransition.spriteAlpha,
            mouseActive: reduce.matches ? 0 : state.mouseActive,
            motion: reduce.matches ? 0 : state.motion,
          });
          drawSkyline(frameState, boyRect, trailPosFlat, trailVelFlat);
          avatarTransition.capture();
        }
        if (!reduce.matches) updateFlowParticles(dt);
        updateBubbles(dt, elapsed);
      }
      avatarTransition.tick(now);

      frames++;
      if (now - fpsTimer > 800) {
        fpsBadge.textContent = Math.round(frames * 1000 / (now - fpsTimer)) + ' FPS';
        frames = 0;
        fpsTimer = now;
      }
    }
    requestAnimationFrame(tick);
})();
