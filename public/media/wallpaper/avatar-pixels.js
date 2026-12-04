(() => {
  const vertex = `
    attribute vec3 point, normal;
    attribute vec2 surfaceUV;
    varying vec3 local, view, litNormal;
    varying vec2 patchUV;
    varying float driftPower;

    uniform vec2 center, aspect, resolution;
    uniform float size, yaw, pitch, seconds, reveal, grain, pointPass, breakup, wakeEnabled;
    uniform vec4 wake[8];
    uniform vec2 direction[8];

    vec3 rotate(vec3 p) {
      p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;
      p.yz = mat2(cos(pitch), -sin(pitch), sin(pitch), cos(pitch)) * p.yz;
      return p;
    }

    void main() {
      vec3 p = rotate(point);
      vec2 pos = p.xy * size * aspect + center;
      vec2 px = (pos * .5 + .5) * resolution;
      vec2 drift = vec2(0.);
      float energy = 0.;
      if (wakeEnabled > .5) {
        for (int i = 0; i < 8; i++) {
          if (wake[i].w <= 0.) continue;
          vec2 delta = px - wake[i].xy;
          float distance = length(delta);
          float age = wake[i].z;
          float radius = resolution.y * (.14 + age * .063);
          float falloff = 1. - smoothstep(2., radius, distance);
          vec2 outward = delta / max(3., distance);
          vec2 tangent = vec2(-outward.y, outward.x);
          float wave = sin(age * 13. + distance * .054);
          float spring = (1. - exp(-age * 27.)) * exp(-age * 4.9);
          spring *= 1. - smoothstep(.68, .92, age);
          float impact = falloff * wake[i].w * spring;
          vec2 push = outward * 13. + direction[i] * 40. + tangent * wave * 16.;
          drift += push * impact;
          energy += impact;
        }
      }

      float seed = fract(sin(dot(floor(surfaceUV * 184.), vec2(12.98, 78.23))) * 43758.5453);
      energy = min(energy, 1.);
      drift += vec2(sin(seconds * 36. + seed * 29.), cos(seconds * 29. + seed * 15.)) * energy * 3.8;
      float driftLimit = resolution.y * .23;
      drift *= min(1., driftLimit / max(1., length(drift)));
      // Let the individual squares travel farther while the portrait surface flexes.
      pos += mix(.105, 1., pointPass) * drift * 2. / resolution;
      if (pointPass > .5 && breakup > .01) {
        pos += vec2(cos(seed * 6.283), sin(seed * 6.283)) * breakup * (.008 + .029 * seed);
      }
      gl_Position = vec4(pos, -.92 * p.z - .026 * pointPass, 1.);
      gl_PointSize = max(1., size * resolution.y / mix(95., 230., reveal) * (.70 + seed * .72) * grain * (1. + energy * .55));
      local = point;
      view = p;
      litNormal = rotate(normal);
      patchUV = surfaceUV;
      driftPower = energy;
    }
  `;

  const fragment = `
    precision highp float;
    varying vec3 local, view, litNormal;
    varying vec2 patchUV;
    varying float driftPower;
    uniform sampler2D portrait, oblique;
    uniform float reveal, visible, daylight, palette, grain, pointPass, breakup, seconds;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec3 n = normalize(litNormal);
      float blocks = floor(mix(25., 145., reveal) / grain);

      vec2 cellId = floor(gl_FragCoord.xy / max(1., grain));
      float staticHash = hash(cellId);
      float fluidZone = smoothstep(.055, .64, driftPower);

      // Sample exact clean fixed UV
      vec3 texCol = texture2D(portrait, clamp(patchUV, 0.001, 0.999)).rgb;

      // Brighten & lighten skin tone cleanly (fairer East Asian anime skin)
      float skinMask = smoothstep(.38, .50, texCol.r)
                     * smoothstep(1.08, 1.24, texCol.r / max(.01, texCol.g))
                     * smoothstep(1.04, 1.22, texCol.g / max(.01, texCol.b));
      vec3 fairSkin = mix(texCol * vec3(1.07, 1.12, 1.18), vec3(.95, .86, .80), .24);
      texCol = mix(texCol, fairSkin, skinMask);

      // Lock crisp artist-drawn A2 nose (bridge/wings/nostrils) & calm smile mouth rigidly onto 3D mesh coordinates!
      vec2 featUV = vec2(.5 + local.x / .225, .5 + (-.074 - local.y) / .225);
      if (local.z > .24 && featUV.x > .02 && featUV.x < .98 && featUV.y > .02 && featUV.y < .98) {
        vec4 feat = texture2D(oblique, featUV);
        float frontWeight = smoothstep(.24, .30, local.z);
        texCol = mix(texCol, feat.rgb, feat.a * frontWeight * .92);
      }

      // Clean soft directional anime shading with subtle pixel-art color stepping (zero flashing!)
      float keyLight = max(0., dot(n, normalize(vec3(-.48, .42, .77))));
      float fillLight = max(0., dot(n, normalize(vec3(.52, .16, .48))));
      float shade = .88 + .16 * keyLight + .05 * fillLight;
      vec3 paint = texCol * shade;
      float dither = (staticHash - .5) * .045;
      vec3 stepped = floor(paint * 18. + .5 + dither) / 18.;
      paint = mix(paint, stepped, .42);
      paint += (staticHash - .5) * .028;

      vec3 surface = mix(paint * vec3(.95, .98, 1.03), paint, daylight);

      vec3 cool = mix(vec3(.13, .86, .82), vec3(.66, .38, .92), palette);
      vec3 rim = mix(cool, vec3(.88, .24, .36), smoothstep(-.11, .12, view.x));
      float contour = pow(1. - max(n.z, 0.), 2.6);
      // Very calm, steady rim glow (no strobing)
      float rimCalm = .92 + .08 * sin(cellId.y * .14 + seconds * 1.1);
      surface += rim * contour * (.19 - daylight * .09) * rimCalm;

      // Subtle localized chromatic pixel accent right in the mouse fluid zone
      float fluidTint = fluidZone * (.06 + .14 * step(.66, staticHash));
      surface = mix(surface, mix(surface, rim * 1.08, .55), fluidTint * (1. - daylight * .35));

      // Keep core eyes, nose, and mouth clearly legible while subtly fragmenting the whole face & edges
      float eyeProtect = smoothstep(.24, .31, local.z)
                       * (1. - smoothstep(.115, .165, abs(local.x)))
                       * smoothstep(.00, .035, local.y)
                       * (1. - smoothstep(.075, .115, local.y));
      float noseMouthProtect = smoothstep(.25, .32, local.z)
                             * (1. - smoothstep(.065, .105, abs(local.x)))
                             * smoothstep(-.165, -.13, local.y)
                             * (1. - smoothstep(-.005, .025, local.y));
      float featureProtect = clamp(max(eyeProtect, noseMouthProtect), 0., 1.);

      float shoulder = smoothstep(-.82, -.72, local.y);
      float particle = hash(floor(patchUV * vec2(213., 161.)));
      if (pointPass > .5) {
        float density = max(smoothstep(.025, .64, driftPower) * .68, breakup * .87);
        if (particle > density || n.z < -.32) discard;
        float alpha = max(smoothstep(.015, .31, driftPower), breakup);
        vec3 dust = mix(surface, rim * .89, .22 + breakup * .23 + fluidZone * .15);
        gl_FragColor = vec4(dust, visible * shoulder * alpha);
        return;
      }

      // Let a few cells separate along the silhouette during the wake.
      float cut = max(fluidZone * mix(.035, .24, contour), breakup * .52);
      if (staticHash < cut * (1. - featureProtect * .85)) discard;

      float form = hash(floor(patchUV * blocks));
      if (form > reveal * .98 + .02) {
        if (form > reveal * .70 + .23) discard;
        surface = mix(surface, rim, .65);
      }
      // Subtle static CRT line texture (very mild, no flicker)
      float scan = mix(.95, 1., step(.15, fract(gl_FragCoord.y * .5)));
      gl_FragColor = vec4(surface * scan, shoulder * visible);
    }
  `;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  window.createPixelAvatarRenderer = (canvas, { mesh: prebuiltMesh, contours, portrait, oblique }) => {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return null;
    const mesh = prebuiltMesh || window.createStylizedSculpt(contours);
    const strideBytes = mesh.stride * Float32Array.BYTES_PER_ELEMENT;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = compile(gl, type, source);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const bufferData = values => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      return buffer;
    };
    const surface = bufferData(mesh.vertices);
    const points = bufferData(mesh.particles);
    const fields = [['point', 3, 0], ['normal', 3, 12], ['surfaceUV', 2, 24]]
      .map(([key, size, offset]) => [gl.getAttribLocation(program, key), size, offset]);
    for (const [location] of fields) gl.enableVertexAttribArray(location);
    const bind = buffer => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [location, size, offset] of fields) gl.vertexAttribPointer(location, size, gl.FLOAT, false, strideBytes, offset);
    };
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.indices), gl.STATIC_DRAW);

    const uniforms = Object.fromEntries(
      ['center', 'aspect', 'resolution', 'size', 'yaw', 'pitch', 'seconds', 'reveal', 'grain',
        'pointPass', 'breakup', 'visible', 'daylight', 'palette', 'wakeEnabled',
        'portrait', 'oblique', 'wake[0]', 'direction[0]']
        .map(key => [key, gl.getUniformLocation(program, key)]),
    );
    const textures = { portrait, oblique };
    Object.entries(textures).forEach(([name, image], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform1i(uniforms[name], unit);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    return (props, trail, directions, trailActive) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.aspect, canvas.height / canvas.width, 1);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform2f(uniforms.center, props.x * 2 - 1, 1 - props.y * 2);
      for (const key of ['size', 'yaw', 'pitch', 'seconds', 'reveal', 'grain', 'breakup', 'visible', 'daylight', 'palette']) {
        gl.uniform1f(uniforms[key], props[key]);
      }
      gl.uniform1f(uniforms.wakeEnabled, trailActive ? 1 : 0);
      if (trailActive) {
        gl.uniform4fv(uniforms['wake[0]'], trail);
        gl.uniform2fv(uniforms['direction[0]'], directions);
      }
      gl.uniform1f(uniforms.pointPass, 0);
      bind(surface);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      if (trailActive || props.breakup > .01) {
        gl.depthMask(false);
        gl.uniform1f(uniforms.pointPass, 1);
        bind(points);
        gl.drawArrays(gl.POINTS, 0, mesh.particles.length / mesh.stride);
        gl.depthMask(true);
      }
    };
  };
})();
