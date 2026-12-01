/* ==========================================================================
   HERO HALFTONE REVEAL ENGINE — VAISHNAV C PORTFOLIO
   Inspired by React Bits Halftone Reveal (reactbits.dev/animations/halftone-reveal)
   Features: 45° rotated halftone dot matrix, duotone cyan/white ink with
   print misregistration & roughness, cursor swell-to-photo reveal, linger trail,
   click burst ripple wave, radial intro animation, and autonomous idle wander.
   ========================================================================== */

(function () {
  'use strict';

  const CONFIG = {
    imageSrc: 'assets/img/vaishnav-cutout-opt.png',
    fallbackSrc: 'assets/img/vaishnav-cutout.png',
    cellSize: 6.2,          // Halftone grid spacing in CSS pixels
    angleDeg: 45,           // Classic print screen angle
    revealRadius: 88,       // Cursor reveal radius in CSS pixels
    wanderRadius: 62,       // Idle wander spotlight radius in CSS pixels
    softness: 0.62,         // Reveal feathering (0 = hard edge, 1 = soft)
    lingerSeconds: 1.25,    // Trail decay duration in seconds
    misregistration: 1.5,   // Riso/print ink layer offset in CSS pixels
    roughness: 0.22,        // Ink edge texture roughness (0..1)
    contrast: 1.2,          // Pre-halftone tonal contrast
    brightness: 0.04,       // Pre-halftone brightness shift
    introDuration: 1.15,    // Load-in dot growth duration in seconds
    burstDuration: 0.85,    // Click ripple duration in seconds
    burstMaxRadius: 230,    // Click ripple max radius in CSS pixels
    enableWander: true      // Gentle autonomous reveal drift when pointer is away
  };

  const MAX_TRAIL = 16;
  const MAX_BURSTS = 4;

  let canvas = null;
  let gl = null;
  let ctx2d = null;
  let useWebGL = false;

  let canvasWidth = 300;
  let canvasHeight = 330;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let loadedImage = null;
  let isImageLoaded = false;
  let imageRect = { x: 0, y: 0, w: 300, h: 330 };

  // WebGL handles
  let program = null;
  let texture = null;
  let uniforms = {};

  // Fallback 2D offscreen image buffer
  let offscreenPhoto = null;
  let sampledCells = [];

  // Interaction & animation state
  let startTime = performance.now();
  let lastFrameTime = startTime;
  let rafId = null;

  const pointer = {
    targetX: 150,
    targetY: 165,
    x: 150,
    y: 165,
    isInside: false,
    strength: 0,
    lastTrailX: -999,
    lastTrailY: -999,
    lastTrailTime: 0
  };

  let wanderStrength = 0;
  let trail = [];
  let bursts = [];

  // --------------------------------------------------------------------------
  // SHADERS (WebGL1)
  // --------------------------------------------------------------------------

  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;

    varying vec2 v_uv;

    uniform sampler2D u_tex;
    uniform vec2 u_resolution;
    uniform vec4 u_imgRect;       // (offsetX, offsetY, width, height) in CSS px
    uniform float u_cellSize;
    uniform float u_angle;
    uniform float u_revealRadius;
    uniform float u_wanderRadius;
    uniform float u_softness;
    uniform float u_misregistration;
    uniform float u_roughness;
    uniform float u_contrast;
    uniform float u_brightness;
    uniform float u_intro;
    uniform float u_time;

    uniform vec3 u_mouse;         // (x, y, strength)
    uniform vec3 u_wander;        // (x, y, strength)
    uniform vec4 u_trail[${MAX_TRAIL}];   // (x, y, strength, unused)
    uniform vec4 u_bursts[${MAX_BURSTS}]; // (x, y, radius, alpha)

    vec2 rotate2D(vec2 v, float a) {
      float c = cos(a);
      float s = sin(a);
      return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float valueNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    vec4 samplePortrait(vec2 pos) {
      vec2 uv = (pos - u_imgRect.xy) / u_imgRect.zw;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        return vec4(0.0);
      }
      return texture2D(u_tex, uv);
    }

    float cleanAlpha(float a) {
      return smoothstep(0.14, 0.44, a);
    }

    float spotWeight(vec2 p, vec2 center, float radius, float strength) {
      if (strength <= 0.001) return 0.0;
      float d = distance(p, center);
      float inner = radius * (1.0 - clamp(u_softness, 0.05, 0.98));
      return (1.0 - smoothstep(inner, radius, d)) * strength;
    }

    void computeReveal(vec2 p, out float revealAmt, out float burstGlow) {
      revealAmt = 0.0;
      burstGlow = 0.0;

      // Active cursor
      revealAmt = max(revealAmt, spotWeight(p, u_mouse.xy, u_revealRadius, u_mouse.z));

      // Autonomous idle wander
      revealAmt = max(revealAmt, spotWeight(p, u_wander.xy, u_wanderRadius, u_wander.z));

      // Linger trail
      for (int i = 0; i < ${MAX_TRAIL}; i++) {
        vec4 t = u_trail[i];
        if (t.z > 0.001) {
          float r = mix(u_revealRadius * 0.45, u_revealRadius * 0.88, t.z);
          revealAmt = max(revealAmt, spotWeight(p, t.xy, r, t.z * 0.92));
        }
      }

      // Click burst shockwave rings
      for (int j = 0; j < ${MAX_BURSTS}; j++) {
        vec4 b = u_bursts[j];
        if (b.w > 0.001) {
          float d = distance(p, b.xy);
          float ringWidth = 34.0;
          float ring = exp(-pow((d - b.z) / ringWidth, 2.0)) * b.w;
          revealAmt = max(revealAmt, ring * 0.95);
          burstGlow = max(burstGlow, ring);
        }
      }

      // Intro shimmer pulse
      if (u_intro < 0.999) {
        vec2 center = u_imgRect.xy + u_imgRect.zw * vec2(0.5, 0.45);
        float maxDist = length(u_imgRect.zw) * 0.62;
        float waveR = u_intro * maxDist;
        float d = distance(p, center);
        float introRing = exp(-pow((d - waveR) / 28.0, 2.0)) * (1.0 - u_intro);
        burstGlow = max(burstGlow, introRing * 0.7);
      }

      revealAmt = clamp(revealAmt, 0.0, 1.0);
    }

    float computeHalftoneDot(vec2 p, vec2 offset, out vec4 cellTex, out float cellMask, out float lum) {
      vec2 center = u_resolution * 0.5;
      vec2 q = rotate2D(p - center + offset, u_angle);
      vec2 cellIdx = floor(q / u_cellSize);
      vec2 cellCenterRot = (cellIdx + 0.5) * u_cellSize;
      vec2 cellLocal = q - cellCenterRot;

      vec2 cellCenter = rotate2D(cellCenterRot, -u_angle) + center - offset;
      cellTex = samplePortrait(cellCenter);
      cellMask = cleanAlpha(cellTex.a);

      float rawLum = dot(cellTex.rgb, vec3(0.299, 0.587, 0.114));
      lum = clamp((rawLum - 0.5) * u_contrast + 0.5 + u_brightness, 0.0, 1.0);

      return length(cellLocal);
    }

    void main() {
      // Top-left CSS pixel coordinates
      vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_resolution;

      vec4 photoTex = samplePortrait(p);
      float photoMask = cleanAlpha(photoTex.a);

      // Intro growth factor per pixel (radiates from portrait center)
      vec2 portraitCenter = u_imgRect.xy + u_imgRect.zw * vec2(0.5, 0.45);
      float normDist = distance(p, portraitCenter) / (length(u_imgRect.zw) * 0.6);
      float introScale = smoothstep(normDist * 0.65, normDist * 0.65 + 0.35, u_intro * 1.15);

      float revealAmt = 0.0;
      float burstGlow = 0.0;
      computeReveal(p, revealAmt, burstGlow);

      // Primary halftone grid sample
      vec4 cellTex;
      float cellMask;
      float lum;
      float dist = computeHalftoneDot(p, vec2(0.0), cellTex, cellMask, lum);

      if (photoMask < 0.01 && cellMask < 0.01) {
        gl_FragColor = vec4(0.0);
        return;
      }

      // Organic print ink roughness
      float inkNoise = (valueNoise(p * 0.68) - 0.5) * u_roughness * u_cellSize * 0.55;
      float roughDist = dist + inkNoise * (1.0 - revealAmt * 0.85);

      // Base dot radius from luminance + swell as cursor approaches
      float baseRadius = mix(0.14, 0.47, pow(lum, 0.88)) * u_cellSize * introScale;
      float swollenRadius = mix(baseRadius, u_cellSize * 0.84, smoothstep(0.0, 0.68, revealAmt));

      float aa = 0.85;
      float dotAlpha = 1.0 - smoothstep(swollenRadius - aa, swollenRadius + aa, roughDist);

      // Duotone ink palette aligned with Liquid Glass portfolio theme (cyan -> crisp white)
      vec3 shadowInk = vec3(0.04, 0.56, 0.76);
      vec3 cyanInk = vec3(0.0, 0.949, 1.0);
      vec3 highlightInk = vec3(0.97, 0.985, 1.0);

      vec3 inkColor = mix(shadowInk, cyanInk, smoothstep(0.08, 0.45, lum));
      inkColor = mix(inkColor, highlightInk, smoothstep(0.42, 0.88, lum));

      // Misregistration secondary ink layer (violet/cyan print-press offset)
      vec4 misTex;
      float misMask;
      float misLum;
      vec2 misOffset = vec2(u_misregistration, -u_misregistration * 0.7) * (1.0 - revealAmt);
      float misDist = computeHalftoneDot(p, misOffset, misTex, misMask, misLum);
      float misRadius = mix(0.10, 0.36, pow(misLum, 0.95)) * u_cellSize * introScale;
      float misDot = (1.0 - smoothstep(misRadius - aa, misRadius + aa, misDist + inkNoise * 0.5)) * misMask;
      vec3 misColor = mix(vec3(0.54, 0.17, 0.89), cyanInk, 0.55); // violet/cyan offset

      // Blend dot color from halftone ink -> sampled cell color -> full-res crisp photo
      vec3 dotPrintColor = mix(inkColor, cellTex.rgb, smoothstep(0.12, 0.68, revealAmt));

      // Subtle translucent silhouette under halftone dots so dark hair/edges hold form
      vec3 backingColor = vec3(0.02, 0.10, 0.16);
      float backingAlpha = cellMask * 0.18 * introScale * (1.0 - revealAmt);

      float primaryCoverage = dotAlpha * cellMask;
      float misCoverage = misDot * (1.0 - primaryCoverage) * 0.36 * (1.0 - revealAmt);

      vec3 halftoneRgb = mix(backingColor, misColor, clamp(misCoverage * 2.2, 0.0, 1.0));
      halftoneRgb = mix(halftoneRgb, dotPrintColor, primaryCoverage);
      float halftoneAlpha = clamp(max(backingAlpha, max(primaryCoverage, misCoverage)), 0.0, 1.0);

      // Full-resolution photo reveal blend
      float photoReveal = smoothstep(0.42, 0.92, revealAmt);
      // Slight contrast/vividness boost on revealed photo
      vec3 vividPhoto = clamp((photoTex.rgb - 0.5) * 1.06 + 0.5, 0.0, 1.0);

      vec3 finalRgb = mix(halftoneRgb, vividPhoto, photoReveal);
      float finalAlpha = mix(halftoneAlpha, photoMask, photoReveal);

      // Click-burst luminous cyan/violet wave accent
      if (burstGlow > 0.005) {
        vec3 rippleTint = mix(cyanInk, vec3(0.54, 0.17, 0.89), 0.35);
        finalRgb = mix(finalRgb, rippleTint, clamp(burstGlow * 0.45, 0.0, 0.55));
      }

      gl_FragColor = vec4(finalRgb * finalAlpha, finalAlpha);
    }
  `;

  // --------------------------------------------------------------------------
  // INITIALIZATION & RENDER CONTEXT
  // --------------------------------------------------------------------------

  function init() {
    canvas = document.getElementById('hero-dot-canvas');
    if (!canvas) return;

    setupCanvasDimensions();

    loadedImage = new Image();
    if (window.location.protocol !== 'file:') {
      loadedImage.crossOrigin = 'Anonymous';
    }

    let triedFallback = false;
    loadedImage.onload = function () {
      computeImageFit(loadedImage);
      initRenderer(loadedImage);
      isImageLoaded = true;
      startTime = performance.now();
      lastFrameTime = startTime;
      syncIntroWithLoader();
      attachEvents();
      if (!rafId) animate();
    };

    loadedImage.onerror = function () {
      if (!triedFallback) {
        triedFallback = true;
        console.warn('Halftone Reveal: falling back to standard cutout');
        loadedImage.src = CONFIG.fallbackSrc;
      }
    };

    loadedImage.src = CONFIG.imageSrc;
  }

  function setupCanvasDimensions() {
    const parent = canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: 300, height: 330 };
    canvasWidth = Math.max(Math.round(rect.width) || 300, 120);
    canvasHeight = Math.max(Math.round(rect.height) || 330, 120);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
    canvas.style.width = canvasWidth + 'px';
    canvas.style.height = canvasHeight + 'px';

    if (useWebGL && gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
    } else if (ctx2d) {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Center default pointer
    if (!pointer.isInside) {
      pointer.x = canvasWidth * 0.5;
      pointer.y = canvasHeight * 0.42;
      pointer.targetX = pointer.x;
      pointer.targetY = pointer.y;
    }
  }

  function computeImageFit(img) {
    const imgAspect = img.width / img.height;
    let targetH = canvasHeight * 0.96;
    let targetW = targetH * imgAspect;

    if (targetW > canvasWidth * 0.96) {
      targetW = canvasWidth * 0.96;
      targetH = targetW / imgAspect;
    }

    imageRect = {
      x: (canvasWidth - targetW) * 0.5,
      y: (canvasHeight - targetH) * 0.5,
      w: targetW,
      h: targetH
    };
  }

  function initRenderer(img) {
    if (initWebGL(img)) {
      useWebGL = true;
    } else {
      useWebGL = false;
      initFallback2D(img);
    }
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Halftone Reveal shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function initWebGL(img) {
    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
      }) || canvas.getContext('experimental-webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true
      });

      if (!gl) return false;

      const vert = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      const frag = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vert || !frag) return false;

      program = gl.createProgram();
      gl.attachShader(program, vert);
      gl.attachShader(program, frag);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('Halftone Reveal program link error:', gl.getProgramInfoLog(program));
        return false;
      }

      gl.useProgram(program);

      // Fullscreen quad
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      // Upload portrait texture (NPOT-safe CLAMP_TO_EDGE + LINEAR)
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      // Cache uniform locations
      const names = [
        'u_tex', 'u_resolution', 'u_imgRect', 'u_cellSize', 'u_angle',
        'u_revealRadius', 'u_wanderRadius', 'u_softness', 'u_misregistration',
        'u_roughness', 'u_contrast', 'u_brightness', 'u_intro', 'u_time',
        'u_mouse', 'u_wander', 'u_trail[0]', 'u_bursts[0]'
      ];
      names.forEach((name) => {
        uniforms[name] = gl.getUniformLocation(program, name);
      });

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    } catch (err) {
      console.warn('Halftone Reveal WebGL fallback activated:', err);
      gl = null;
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // 2D CANVAS FALLBACK (for environments without WebGL)
  // --------------------------------------------------------------------------

  function syncIntroWithLoader() {
    const loader = document.getElementById('loader');
    if (!loader || loader.classList.contains('loaded')) return;

    const observer = new MutationObserver(function () {
      if (loader.classList.contains('loaded')) {
        startTime = performance.now();
        observer.disconnect();
      }
    });
    observer.observe(loader, { attributes: true, attributeFilter: ['class'] });
  }

  function initFallback2D(img) {
    ctx2d = canvas.getContext('2d');
    if (!ctx2d && canvas.parentNode) {
      // A canvas locked to a failed WebGL context cannot return a 2D context; replace node cleanly.
      const freshCanvas = canvas.cloneNode(false);
      canvas.parentNode.replaceChild(freshCanvas, canvas);
      canvas = freshCanvas;
      setupCanvasDimensions();
      ctx2d = canvas.getContext('2d');
    }
    if (!ctx2d) return;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildFallbackGrid(img);
  }

  function buildFallbackGrid(img) {
    sampledCells = [];
    if (!img || !ctx2d) return;

    // Prepare crisp offscreen photo at canvas CSS size
    offscreenPhoto = document.createElement('canvas');
    offscreenPhoto.width = canvasWidth;
    offscreenPhoto.height = canvasHeight;
    const octx = offscreenPhoto.getContext('2d');
    octx.drawImage(img, imageRect.x, imageRect.y, imageRect.w, imageRect.h);

    let data;
    try {
      data = octx.getImageData(0, 0, canvasWidth, canvasHeight).data;
    } catch (e) {
      // If tainted (e.g. strict file://), keep photo-only fallback
      sampledCells = [];
      return;
    }

    const angle = (CONFIG.angleDeg * Math.PI) / 180;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cx = canvasWidth * 0.5;
    const cy = canvasHeight * 0.5;
    const diag = Math.hypot(canvasWidth, canvasHeight) * 0.55;
    const step = CONFIG.cellSize;

    for (let gy = -diag; gy <= diag; gy += step) {
      for (let gx = -diag; gx <= diag; gx += step) {
        const px = cx + gx * cosA + gy * sinA;
        const py = cy - gx * sinA + gy * cosA;
        const ix = Math.round(px);
        const iy = Math.round(py);
        if (ix < 0 || ix >= canvasWidth || iy < 0 || iy >= canvasHeight) continue;

        const idx = (iy * canvasWidth + ix) * 4;
        const alpha = data[idx + 3] / 255;
        if (alpha < 0.16) continue;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const rawLum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
        const lum = Math.max(0, Math.min(1, (rawLum - 0.5) * CONFIG.contrast + 0.5 + CONFIG.brightness));

        sampledCells.push({
          x: px,
          y: py,
          r, g, b,
          alpha: Math.min(1, (alpha - 0.14) / 0.3),
          lum,
          baseRadius: (0.14 + Math.pow(lum, 0.88) * 0.33) * step
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // POINTER, LINGER TRAIL & CLICK BURST EVENTS
  // --------------------------------------------------------------------------

  function getRelativePos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: canvasWidth * 0.5, y: canvasHeight * 0.5 };
    return {
      x: ((clientX - rect.left) / rect.width) * canvasWidth,
      y: ((clientY - rect.top) / rect.height) * canvasHeight
    };
  }

  function pushTrailPoint(x, y, now) {
    const distMoved = Math.hypot(x - pointer.lastTrailX, y - pointer.lastTrailY);
    if (distMoved < 6 && now - pointer.lastTrailTime < 35) return;

    pointer.lastTrailX = x;
    pointer.lastTrailY = y;
    pointer.lastTrailTime = now;

    trail.unshift({ x, y, born: now });
    if (trail.length > MAX_TRAIL) {
      trail.length = MAX_TRAIL;
    }
  }

  function triggerBurst(x, y, now) {
    bursts.push({ x, y, born: now });
    if (bursts.length > MAX_BURSTS) {
      bursts.shift();
    }
  }

  function attachEvents() {
    const container = canvas.parentElement || canvas;

    container.addEventListener('mousemove', function (e) {
      const pos = getRelativePos(e.clientX, e.clientY);
      pointer.targetX = pos.x;
      pointer.targetY = pos.y;
      if (!pointer.isInside) {
        pointer.x = pos.x;
        pointer.y = pos.y;
      }
      pointer.isInside = true;
      pushTrailPoint(pos.x, pos.y, performance.now());
    });

    container.addEventListener('mouseenter', function (e) {
      const pos = getRelativePos(e.clientX, e.clientY);
      pointer.x = pos.x;
      pointer.y = pos.y;
      pointer.targetX = pos.x;
      pointer.targetY = pos.y;
      pointer.isInside = true;
    });

    container.addEventListener('mouseleave', function () {
      pointer.isInside = false;
    });

    container.addEventListener('click', function (e) {
      const pos = getRelativePos(e.clientX, e.clientY);
      triggerBurst(pos.x, pos.y, performance.now());
    });

    container.addEventListener('touchstart', function (e) {
      if (e.touches.length > 0) {
        const pos = getRelativePos(e.touches[0].clientX, e.touches[0].clientY);
        pointer.x = pos.x;
        pointer.y = pos.y;
        pointer.targetX = pos.x;
        pointer.targetY = pos.y;
        pointer.isInside = true;
        const now = performance.now();
        pushTrailPoint(pos.x, pos.y, now);
        triggerBurst(pos.x, pos.y, now);
      }
    }, { passive: true });

    container.addEventListener('touchmove', function (e) {
      if (e.touches.length > 0) {
        const pos = getRelativePos(e.touches[0].clientX, e.touches[0].clientY);
        pointer.targetX = pos.x;
        pointer.targetY = pos.y;
        pointer.isInside = true;
        pushTrailPoint(pos.x, pos.y, performance.now());
      }
    }, { passive: true });

    container.addEventListener('touchend', function () {
      pointer.isInside = false;
    });

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        setupCanvasDimensions();
        if (loadedImage) {
          computeImageFit(loadedImage);
          if (!useWebGL) {
            buildFallbackGrid(loadedImage);
          }
        }
      }, 100);
    });
  }

  // --------------------------------------------------------------------------
  // RENDER LOOP
  // --------------------------------------------------------------------------

  function updateState(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    const elapsed = (now - startTime) / 1000;

    // Smooth pointer follow & active fade
    const followRate = 1 - Math.exp(-16 * dt);
    pointer.x += (pointer.targetX - pointer.x) * followRate;
    pointer.y += (pointer.targetY - pointer.y) * followRate;

    const targetStrength = pointer.isInside ? 1.0 : 0.0;
    const strengthRate = 1 - Math.exp(-(pointer.isInside ? 14 : 6) * dt);
    pointer.strength += (targetStrength - pointer.strength) * strengthRate;

    // Intro progress
    const intro = Math.min(1.0, elapsed / CONFIG.introDuration);

    // Autonomous wander spotlight when pointer is away (after intro settles)
    let wanderX = canvasWidth * 0.5;
    let wanderY = canvasHeight * 0.42;
    const shouldWander = CONFIG.enableWander && !pointer.isInside && intro > 0.75;
    const targetWander = shouldWander ? 0.78 : 0.0;
    wanderStrength += (targetWander - wanderStrength) * (1 - Math.exp(-2.8 * dt));

    if (wanderStrength > 0.002) {
      const wt = elapsed * 0.75;
      wanderX = canvasWidth * 0.5 + Math.sin(wt) * (canvasWidth * 0.22);
      wanderY = canvasHeight * 0.43 + Math.sin(wt * 1.65) * (canvasHeight * 0.20);
    }

    // Prune expired linger trail points
    const lingerMs = CONFIG.lingerSeconds * 1000;
    trail = trail.filter((pt) => now - pt.born < lingerMs);

    // Prune expired click bursts
    const burstMs = CONFIG.burstDuration * 1000;
    bursts = bursts.filter((b) => now - b.born < burstMs);

    return { elapsed, intro, wanderX, wanderY, lingerMs, burstMs };
  }

  function renderWebGL(now, state) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.uniform1i(uniforms['u_tex'], 0);
    gl.uniform2f(uniforms['u_resolution'], canvasWidth, canvasHeight);
    gl.uniform4f(uniforms['u_imgRect'], imageRect.x, imageRect.y, imageRect.w, imageRect.h);
    gl.uniform1f(uniforms['u_cellSize'], CONFIG.cellSize);
    gl.uniform1f(uniforms['u_angle'], (CONFIG.angleDeg * Math.PI) / 180);
    gl.uniform1f(uniforms['u_revealRadius'], CONFIG.revealRadius);
    gl.uniform1f(uniforms['u_wanderRadius'], CONFIG.wanderRadius);
    gl.uniform1f(uniforms['u_softness'], CONFIG.softness);
    gl.uniform1f(uniforms['u_misregistration'], CONFIG.misregistration);
    gl.uniform1f(uniforms['u_roughness'], CONFIG.roughness);
    gl.uniform1f(uniforms['u_contrast'], CONFIG.contrast);
    gl.uniform1f(uniforms['u_brightness'], CONFIG.brightness);
    gl.uniform1f(uniforms['u_intro'], state.intro);
    gl.uniform1f(uniforms['u_time'], state.elapsed);

    gl.uniform3f(uniforms['u_mouse'], pointer.x, pointer.y, pointer.strength);
    gl.uniform3f(uniforms['u_wander'], state.wanderX, state.wanderY, wanderStrength);

    // Pack trail vec4 array
    const trailData = new Float32Array(MAX_TRAIL * 4);
    for (let i = 0; i < trail.length && i < MAX_TRAIL; i++) {
      const t = trail[i];
      const age = (now - t.born) / state.lingerMs;
      const strength = Math.pow(Math.max(0, 1 - age), 1.6);
      trailData[i * 4] = t.x;
      trailData[i * 4 + 1] = t.y;
      trailData[i * 4 + 2] = strength;
    }
    gl.uniform4fv(uniforms['u_trail[0]'], trailData);

    // Pack burst vec4 array
    const burstData = new Float32Array(MAX_BURSTS * 4);
    for (let j = 0; j < bursts.length && j < MAX_BURSTS; j++) {
      const b = bursts[j];
      const prog = (now - b.born) / state.burstMs;
      const eased = 1 - Math.pow(1 - prog, 2.2);
      const radius = eased * CONFIG.burstMaxRadius;
      const alpha = Math.sin(prog * Math.PI);
      burstData[j * 4] = b.x;
      burstData[j * 4 + 1] = b.y;
      burstData[j * 4 + 2] = radius;
      burstData[j * 4 + 3] = alpha;
    }
    gl.uniform4fv(uniforms['u_bursts[0]'], burstData);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function renderFallback2D(now, state) {
    if (!ctx2d) return;
    ctx2d.clearRect(0, 0, canvasWidth, canvasHeight);

    if (sampledCells.length === 0 && offscreenPhoto) {
      ctx2d.drawImage(offscreenPhoto, 0, 0);
      return;
    }

    const rMax = CONFIG.revealRadius;
    const rInner = rMax * (1 - CONFIG.softness);

    for (let i = 0; i < sampledCells.length; i++) {
      const c = sampledCells[i];
      let reveal = 0;

      if (pointer.strength > 0.01) {
        const d = Math.hypot(c.x - pointer.x, c.y - pointer.y);
        const w = Math.max(0, Math.min(1, 1 - (d - rInner) / Math.max(1, rMax - rInner)));
        reveal = Math.max(reveal, w * pointer.strength);
      }

      if (wanderStrength > 0.01) {
        const d = Math.hypot(c.x - state.wanderX, c.y - state.wanderY);
        const wMax = CONFIG.wanderRadius;
        const wInner = wMax * (1 - CONFIG.softness);
        const w = Math.max(0, Math.min(1, 1 - (d - wInner) / Math.max(1, wMax - wInner)));
        reveal = Math.max(reveal, w * wanderStrength);
      }

      for (let tIdx = 0; tIdx < trail.length; tIdx++) {
        const pt = trail[tIdx];
        const age = (now - pt.born) / state.lingerMs;
        const s = Math.pow(Math.max(0, 1 - age), 1.6);
        const tr = rMax * (0.45 + 0.43 * s);
        const d = Math.hypot(c.x - pt.x, c.y - pt.y);
        if (d < tr) {
          const w = Math.max(0, Math.min(1, 1 - (d - tr * (1 - CONFIG.softness)) / Math.max(1, tr * CONFIG.softness)));
          reveal = Math.max(reveal, w * s * 0.9);
        }
      }

      const radius = (c.baseRadius + (CONFIG.cellSize * 0.72 - c.baseRadius) * reveal) * state.intro;
      const cyanMix = c.lum;
      const ir = Math.round(cyanMix * 247);
      const ig = Math.round(220 + cyanMix * 32);
      const ib = 255;

      const rr = Math.round(ir + (c.r - ir) * reveal);
      const gg = Math.round(ig + (c.g - ig) * reveal);
      const bb = Math.round(ib + (c.b - ib) * reveal);

      ctx2d.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${(c.alpha * 0.95).toFixed(2)})`;
      ctx2d.beginPath();
      ctx2d.arc(c.x, c.y, Math.max(0.4, radius), 0, Math.PI * 2);
      ctx2d.fill();
    }

    // Crisp revealed photo mask inside cursor/wander circle
    if (offscreenPhoto && (pointer.strength > 0.05 || wanderStrength > 0.05)) {
      const rx = pointer.strength >= wanderStrength ? pointer.x : state.wanderX;
      const ry = pointer.strength >= wanderStrength ? pointer.y : state.wanderY;
      const rad = pointer.strength >= wanderStrength ? CONFIG.revealRadius * 0.65 : CONFIG.wanderRadius * 0.6;
      const strength = Math.max(pointer.strength, wanderStrength);

      ctx2d.save();
      ctx2d.globalAlpha = strength * 0.95;
      ctx2d.beginPath();
      ctx2d.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx2d.clip();
      ctx2d.drawImage(offscreenPhoto, 0, 0);
      ctx2d.restore();
    }
  }

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (!isImageLoaded) return;

    const current = typeof now === 'number' ? now : performance.now();
    const state = updateState(current);

    if (useWebGL) {
      renderWebGL(current, state);
    } else {
      renderFallback2D(current, state);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
