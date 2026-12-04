(() => {
  const root = new URL('.', document.currentScript.src);
  const defaults = { mode: 0, pixelSize: 2, saturation: 1.5, redAccent: 2.4, motion: 1.35, showFace: true };
  function loadImage(name) {
    const image = new Image();
    image.src = new URL(name, root);
    return image.decode().then(() => image);
  }
  async function readSettings() {
    const response = await fetch(new URL('wallpaper-settings.json', root), { cache: 'no-cache' });
    if (!response.ok) throw new Error('Wallpaper settings unavailable');
    const json = await response.json();
    const number = (key, min, max) => Number.isFinite(json?.[key])
      ? Math.max(min, Math.min(max, json[key])) : defaults[key];
    return {
      mode: Math.round(number('mode', 0, 3)),
      pixelSize: number('pixelSize', 1.5, 4.5),
      saturation: number('saturation', .8, 2.2),
      redAccent: number('redAccent', 0, 3),
      motion: number('motion', 0, 2.2),
      showFace: json?.showFace !== false,
    };
  }

    const VERT_SRC = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        v_uv.y = 1.0 - v_uv.y;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const MAIN_FRAG = `
      precision highp float;
      varying vec2 v_uv;
      uniform sampler2D u_tex;
      uniform sampler2D u_dayTex;
      uniform sampler2D u_faceTex;
      uniform vec2 u_res;
      uniform vec2 u_texRes;
      uniform vec4 u_boyRect;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_mouseActive;
      uniform vec3 u_trailPos[10];
      uniform vec2 u_trailVel[10];
      uniform int u_mode;
      uniform float u_pixelSize;
      uniform float u_sat;
      uniform float u_red;
      uniform float u_motion;
      uniform float u_showFace;
      uniform float u_dayMix;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5; mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = rot * p * 2.03; a *= 0.5; }
        return v;
      }
      float bayer4(vec2 p) {
        vec2 m = mod(floor(p), 4.0);
        int idx = int(m.y) * 4 + int(m.x);
        if (idx == 0) return 0.0 / 16.0; if (idx == 1) return 8.0 / 16.0; if (idx == 2) return 2.0 / 16.0; if (idx == 3) return 10.0 / 16.0;
        if (idx == 4) return 12.0 / 16.0; if (idx == 5) return 4.0 / 16.0; if (idx == 6) return 14.0 / 16.0; if (idx == 7) return 6.0 / 16.0;
        if (idx == 8) return 3.0 / 16.0; if (idx == 9) return 11.0 / 16.0; if (idx == 10) return 1.0 / 16.0; if (idx == 11) return 9.0 / 16.0;
        if (idx == 12) return 15.0 / 16.0; if (idx == 13) return 7.0 / 16.0; if (idx == 14) return 13.0 / 16.0; return 5.0 / 16.0;
      }
      vec2 coverUV(vec2 uv) {
        float sa = u_res.x / max(1.0, u_res.y); float ta = u_texRes.x / max(1.0, u_texRes.y);
        vec2 scale = (sa > ta) ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
        vec2 p = (uv - 0.5) * scale * 0.94 + 0.5;
        p.y -= max(0.0, 0.5 - 0.47 * scale.y - 0.066);
        vec2 parallax = (u_mouse - 0.5) * vec2(0.015, 0.009) * u_motion;
        return clamp(p + parallax, 0.002, 0.998);
      }
      vec3 boostSat(vec3 c, float s) {
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        return mix(vec3(l), c, s);
      }

      vec3 gradeNight(vec3 col, vec2 imgUV, float t) {
        col = pow(max(col, 0.0), vec3(1.03));
        col = mix(vec3(0.006, 0.042, 0.088), col * vec3(0.97, 1.09, 1.16), smoothstep(0.02, 0.90, col));
        col = boostSat(col, u_sat);
        float redDom = clamp((col.r - max(col.g, col.b) * 0.70) * 2.5, 0.0, 1.0);
        col += vec3(0.98, 0.07, 0.20) * redDom * 0.45 * u_red;

        float belt = smoothstep(0.10, 0.22, imgUV.y) * smoothstep(0.96, 0.75, imgUV.y);
        vec2 winGrid = floor(imgUV * vec2(260.0, 150.0));
        float rnd = hash21(winGrid);
        float twinkle = sin(t * (1.8 + rnd * 4.4) + rnd * 62.8) * 0.5 + 0.5;
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col *= 1.0 + (twinkle - 0.40) * 0.45 * smoothstep(0.34, 0.76, lum) * step(0.66, rnd) * belt * u_motion;

        float mistMask = smoothstep(0.68, 0.20, imgUV.y) * smoothstep(0.02, 0.30, imgUV.y);
        float m1 = fbm(vec2(imgUV.x * 3.4 - t * 0.046 * u_motion, imgUV.y * 2.6 + t * 0.020 * u_motion));
        float m2 = fbm(vec2(imgUV.x * 6.0 + t * 0.032 * u_motion, imgUV.y * 4.2 - t * 0.024 * u_motion));
        float mist = pow(clamp(m1 * 0.65 + m2 * 0.55 - 0.20, 0.0, 1.0), 1.6) * mistMask;
        float skyGlow = exp(-length((imgUV - vec2(0.38, 0.36)) * vec2(2.5, 4.0))) * (0.55 + 0.45 * sin(t * 0.65 * u_motion));
        col += vec3(0.04, 0.62, 0.66) * mist * (0.30 + 0.18 * u_motion);
        col += vec3(0.14, 0.90, 0.86) * skyGlow * 0.16 * u_motion;

        float redTowerGlow = exp(-length((imgUV - vec2(0.835, 0.54)) * vec2(6.8, 4.0)));
        col += vec3(0.98, 0.09, 0.22) * redTowerGlow * (0.17 + 0.05 * sin(t * 1.4 * u_motion)) * u_red;

        float af = u_texRes.x / max(1.0, u_texRes.y);
        float beacons = 0.0;
        beacons += exp(-length((imgUV - vec2(0.200, 0.087)) * vec2(af, 1.0)) * 112.0) * (0.50 + 1.15 * pow(0.5 + 0.5 * sin(t * 2.5 * max(0.2, u_motion) + 0.2), 4.0));
        beacons += exp(-length((imgUV - vec2(0.303, 0.138)) * vec2(af, 1.0)) * 125.0) * (0.35 + 1.05 * pow(0.5 + 0.5 * sin(t * 2.1 * max(0.2, u_motion) + 1.9), 4.0));
        beacons += exp(-length((imgUV - vec2(0.431, 0.264)) * vec2(af, 1.0)) * 122.0) * (0.35 + 0.95 * pow(0.5 + 0.5 * sin(t * 2.9 * max(0.2, u_motion) + 3.4), 4.0));
        beacons += exp(-length((imgUV - vec2(0.742, 0.210)) * vec2(af, 1.0)) * 118.0) * (0.38 + 1.00 * pow(0.5 + 0.5 * sin(t * 2.3 * max(0.2, u_motion) + 4.8), 4.0));
        beacons += exp(-length((imgUV - vec2(0.865, 0.338)) * vec2(af, 1.0)) * 128.0) * (0.28 + 0.70 * pow(0.5 + 0.5 * sin(t * 1.9 * max(0.2, u_motion) + 0.8), 3.0));
        col += vec3(1.0, 0.14, 0.26) * beacons * 0.98 * max(0.25, u_red);
        col += vec3(1.0, 0.86, 0.88) * pow(min(beacons, 1.0), 3.0) * 0.55 * max(0.25, u_red);
        return col;
      }

      vec3 gradeDay(vec3 col, vec2 imgUV, float t) {
        col = boostSat(col, mix(1.0, u_sat, 0.72)) * vec3(1.04, 1.02, 0.98);
        float af = u_texRes.x / max(1.0, u_texRes.y);
        float spireCoral = exp(-length((imgUV - vec2(0.200, 0.085)) * vec2(af * 1.8, 0.9)) * 18.0);
        col += vec3(0.95, 0.30, 0.16) * (spireCoral * 0.24 + clamp((col.r - col.b * 1.08) * 1.8, 0.0, 1.0) * 0.10) * clamp(u_red * 0.55, 0.0, 1.2);
        return col;
      }

      vec3 compositeBoy(vec3 skyCol, vec2 screenUV, float caScale) {
        if (u_showFace < 0.01) return skyCol;
        vec2 fuv = (screenUV - u_boyRect.xy) / u_boyRect.zw;
        if (fuv.x < 0.0 || fuv.x > 1.0 || fuv.y < 0.0 || fuv.y > 0.96) return skyCol;

        float fca = 0.0018 * caScale * (1.0 - 0.55 * u_dayMix);
        vec3 faceRaw = vec3(
          texture2D(u_faceTex, clamp(fuv + vec2(fca, 0.0), 0.002, 0.998)).r,
          texture2D(u_faceTex, fuv).g,
          texture2D(u_faceTex, clamp(fuv - vec2(fca * 0.75, 0.0), 0.002, 0.998)).b
        );
        float shapeMask = smoothstep(0.0, 0.06, fuv.x) * smoothstep(1.0, 0.94, fuv.x) * smoothstep(0.0, 0.05, fuv.y) * smoothstep(0.96, 0.91, fuv.y);
        float maxCh = max(faceRaw.r, max(faceRaw.g, faceRaw.b));
        float spriteAlpha = smoothstep(0.032, 0.088, maxCh) * shapeMask;

        float fCyan = clamp((max(faceRaw.g, faceRaw.b) - faceRaw.r * 1.15) * 2.2, 0.0, 1.0);
        float fRed = clamp((faceRaw.r - max(faceRaw.g, faceRaw.b) * 1.05) * 2.4, 0.0, 1.0);

        vec3 nightBoy = boostSat(faceRaw, mix(1.0, u_sat, 0.48)) * vec3(0.95, 1.01, 1.06);
        nightBoy += vec3(0.08, 0.55, 0.55) * fCyan * 0.28 + vec3(0.95, 0.09, 0.22) * fRed * 0.34 * u_red;

        vec3 dayBoy = boostSat(faceRaw, 1.15) * vec3(1.12, 1.06, 0.98) + vec3(0.05, 0.04, 0.03);
        dayBoy = mix(dayBoy, vec3(1.0, 0.88, 0.56), fCyan * 0.78) + vec3(0.96, 0.32, 0.16) * fRed * 0.22;

        return mix(skyCol, mix(nightBoy, dayBoy, u_dayMix), spriteAlpha * u_showFace);
      }

      vec3 sampleScene(vec2 uv, float t, float ca) {
        vec2 imgUV = coverUV(uv);
        // Stretch the red mast upward around its base, in both city textures.
        float mastBase = 0.219;
        float mastBand = 1.0 - smoothstep(0.017, 0.039, abs(imgUV.x - 0.200));
        float skyBlend = smoothstep(0.044, 0.072, imgUV.y);
        vec2 towerUV = imgUV;
        towerUV.y += max(0.0, mastBase - imgUV.y) * (1.0 - 1.0 / 1.2) * mastBand * skyBlend;
        vec3 nCol = (u_dayMix < 0.995) ? gradeNight(vec3(
          texture2D(u_tex, clamp(towerUV + vec2(ca, 0.0), 0.002, 0.998)).r,
          texture2D(u_tex, towerUV).g,
          texture2D(u_tex, clamp(towerUV - vec2(ca * 0.8, 0.0), 0.002, 0.998)).b
        ), imgUV, t) : vec3(0.0);

        vec3 dCol = (u_dayMix > 0.005) ? gradeDay(vec3(
          texture2D(u_dayTex, clamp(towerUV + vec2(ca * 0.45, 0.0), 0.002, 0.998)).r,
          texture2D(u_dayTex, towerUV).g,
          texture2D(u_dayTex, clamp(towerUV - vec2(ca * 0.35, 0.0), 0.002, 0.998)).b
        ), imgUV, t) : vec3(0.0);

        return compositeBoy(mix(nCol, dCol, u_dayMix), uv, ca / 0.0018);
      }

      void main() {
        float t = u_time;
        float aspect = u_res.x / max(1.0, u_res.y);
        vec2 fragCoord = v_uv * u_res;

        // Jules-Marran inspired Mouse Interaction: tight local liquid warp + discrete pixel-noise scatter (ZERO bright halo!)
        vec2 flowOffset = vec2(0.0);
        float scatterField = 0.0;
        for (int i = 0; i < 10; i++) {
          vec2 tp = u_trailPos[i].xy;
          float te = u_trailPos[i].z;
          vec2 diff = (v_uv - tp) * vec2(aspect, 1.0);
          float d = length(diff);
          float fall = exp(-d * 17.5) * te;
          flowOffset -= u_trailVel[i] * fall * 0.30;
          scatterField += fall;
        }
        scatterField = clamp(scatterField * 0.65, 0.0, 1.0);

        vec2 cDiff = (v_uv - u_mouse) * vec2(aspect, 1.0);
        float cDist = length(cDiff);
        float cursorField = exp(-cDist * 19.0) * u_mouseActive;
        vec2 warpUV = clamp(v_uv + flowOffset - (v_uv - u_mouse) * cursorField * 0.055, 0.001, 0.999);

        float baseCell = max(1.5, u_pixelSize);
        vec2 warpedCoord = warpUV * u_res;
        vec2 cellCoord = floor(warpedCoord / baseCell);
        vec2 cellCenterUV = (cellCoord + 0.5) * baseCell / u_res;
        vec2 local = fract(warpedCoord / baseCell) - 0.5;

        // Discrete Jules-style pixel-cell scatter & RGB glitch on mouse wake
        float cellRnd = hash21(cellCoord + floor(t * 14.0));
        float isScattered = step(1.0 - scatterField * 0.34, cellRnd);
        vec2 scatterShift = vec2((hash21(cellCoord * 1.9 + floor(t * 10.0)) - 0.5) * 0.014 * isScattered, 0.0);

        float ca = (0.0014 + 0.0022 * isScattered + 0.0007 * u_red) * (baseCell / 3.5);
        vec3 col = sampleScene(clamp(cellCenterUV + scatterShift, 0.002, 0.998), t, ca);

        // Occasional discrete pixel void / accent flicker right along cursor wake (like frame_1.85.jpg!)
        if (isScattered > 0.5) {
          float modePick = hash21(cellCoord * 3.7 + floor(t * 12.0));
          if (modePick < 0.38) {
            col *= mix(0.28, 0.72, u_dayMix);
          } else if (modePick > 0.82) {
            col = mix(vec3(0.22, 0.95, 0.90), vec3(1.0, 0.22, 0.35), step(0.91, modePick));
          }
        }

        vec3 finalCol = col;
        if (u_mode == 0) {
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float dotR = mix(0.29, 0.54, clamp(lum * 1.25, 0.0, 1.0));
          float dotMask = smoothstep(dotR + 0.08, dotR - 0.12, length(local));
          vec3 nightDot = col * (0.28 + 0.98 * dotMask);
          float gridEdge = smoothstep(0.48, 0.42, max(abs(local.x), abs(local.y)));
          vec3 dayPixel = col * (0.91 + 0.11 * gridEdge);
          float scanline = mix(0.93 + 0.07 * sin(fragCoord.y * 1.35 + t * 2.0 * u_motion), 0.985 + 0.015 * sin(fragCoord.y * 1.2), u_dayMix);
          finalCol = mix(nightDot, dayPixel, u_dayMix) * scanline;
          finalCol += max(col - vec3(0.55), 0.0) * 0.38 * (1.0 - 0.78 * u_dayMix);
        } else if (u_mode == 1) {
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float th = bayer4(cellCoord);
          float d1 = step(th, clamp(lum * 1.25 - 0.05, 0.0, 1.0));
          float d2 = step(th, clamp(lum * 1.48 - 0.38, 0.0, 1.0));
          float dR = step(th, clamp((col.r - max(col.g, col.b) * 0.72) * 2.4 * u_red, 0.0, 1.0));
          vec3 c0 = mix(vec3(0.010, 0.050, 0.140), vec3(0.08, 0.24, 0.42), u_dayMix);
          vec3 c1 = mix(vec3(0.05, 0.80, 0.80), vec3(0.32, 0.76, 0.88), u_dayMix);
          vec3 c2 = mix(vec3(0.86, 1.0, 0.96), vec3(1.0, 0.95, 0.80), u_dayMix);
          vec3 cR = mix(vec3(1.0, 0.14, 0.28), vec3(0.95, 0.36, 0.18), u_dayMix);
          finalCol = mix(mix(mix(c0, c1, d1), c2, d2 * 0.9), cR, dR * 0.85);
        } else if (u_mode == 2) {
          float cw = max(2.5, baseCell * 1.35); float rh = max(2.0, baseCell * 0.8);
          vec2 loc = vec2(fract(warpedCoord.x / cw), fract(warpedCoord.y / rh));
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float gap = smoothstep(0.06, 0.16, loc.x) * smoothstep(0.94, 0.84, loc.x) * smoothstep(0.08, 0.22, loc.y) * smoothstep(0.92, 0.78, loc.y);
          vec3 nm = vec3(0.006, 0.022, 0.045) + (vec3(0.14, 0.95, 0.90) * lum * 1.3 + vec3(1.0, 0.12, 0.26) * max(0.0, col.r - col.g) * u_red) * gap;
          finalCol = mix(nm, mix(vec3(0.97, 0.95, 0.88), col, 0.85 * gap), u_dayMix);
        }

        float vig = smoothstep(1.22, 0.34, length((v_uv - 0.5) * vec2(1.12, 1.24)));
        finalCol *= mix(mix(0.70, 1.04, vig), 1.0, u_dayMix * 0.85);
        gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
      }
    `;

    function compile(glCtx, type, src) {
      const sh = glCtx.createShader(type);
      glCtx.shaderSource(sh, src);
      glCtx.compileShader(sh);
      if (!glCtx.getShaderParameter(sh, glCtx.COMPILE_STATUS)) {
        console.error('Shader error:', glCtx.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }

    function createTex(glCtx, unit, img) {
      const tex = glCtx.createTexture();
      glCtx.activeTexture(glCtx.TEXTURE0 + unit);
      glCtx.bindTexture(glCtx.TEXTURE_2D, tex);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.LINEAR);
      glCtx.texImage2D(glCtx.TEXTURE_2D, 0, glCtx.RGBA, glCtx.RGBA, glCtx.UNSIGNED_BYTE, img);
      return tex;
    }


    function createRenderer(canvas, nImg, dImg, fImg) {
      const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      if (!gl) return null;
      const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl, gl.FRAGMENT_SHADER, MAIN_FRAG);
      if (!vs || !fs) return;
      const mainProg = gl.createProgram();
      gl.attachShader(mainProg, vs); gl.attachShader(mainProg, fs); gl.linkProgram(mainProg);
      if (!gl.getProgramParameter(mainProg, gl.LINK_STATUS)) return null;
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(mainProg, 'a_pos');
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      createTex(gl, 0, nImg); createTex(gl, 1, dImg); createTex(gl, 2, fImg);
      const texW = nImg.naturalWidth;
      const texH = nImg.naturalHeight;
      const mainU = {};
      gl.useProgram(mainProg);
      ['u_tex','u_dayTex','u_faceTex','u_res','u_texRes','u_boyRect','u_time','u_mouse','u_mouseActive','u_trailPos','u_trailVel','u_mode','u_pixelSize','u_sat','u_red','u_motion','u_showFace','u_dayMix']
        .forEach(k => mainU[k] = gl.getUniformLocation(mainProg, k));
      gl.uniform1i(mainU.u_tex, 0); gl.uniform1i(mainU.u_dayTex, 1); gl.uniform1i(mainU.u_faceTex, 2);
      return (state, rect, trailPositions, trailVelocities) => {
        gl.useProgram(mainProg);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform4fv(mainU.u_boyRect, rect);
        gl.uniform2f(mainU.u_res, canvas.width, canvas.height);
        gl.uniform2f(mainU.u_texRes, texW, texH);
        gl.uniform1f(mainU.u_time, state.elapsed);
        gl.uniform2f(mainU.u_mouse, state.mouseX, state.mouseY);
        gl.uniform1f(mainU.u_mouseActive, state.mouseActive);
        gl.uniform3fv(mainU.u_trailPos, trailPositions);
        gl.uniform2fv(mainU.u_trailVel, trailVelocities);
        gl.uniform1i(mainU.u_mode, state.mode);
        gl.uniform1f(mainU.u_pixelSize, state.pixelSize * state.dpr);
        gl.uniform1f(mainU.u_sat, state.saturation);
        gl.uniform1f(mainU.u_red, state.redAccent);
        gl.uniform1f(mainU.u_motion, state.motion);
        gl.uniform1f(mainU.u_showFace, state.showFace);
        gl.uniform1f(mainU.u_dayMix, state.dayMix);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
    }

    window.MingSkyline = { defaults, loadImage, readSettings, createRenderer };
})();
