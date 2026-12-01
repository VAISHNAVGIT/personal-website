/**
 * Fluid Glass Cursor — "lens" Preset (React Bits style)
 * Hybrid real-time DOM radial optical refraction (SVG feDisplacementMap)
 * paired with a Three.js (r128) 3D biconvex lens dome shader for Fresnel rim
 * highlights, velocity tilt, and chromatic dispersion.
 */
(function () {
  'use strict';

  const LENS_SIZE = 78;
  const CANVAS_SIZE = 128;

  function buildLensDisplacementDataUrl(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = (size - 1) * 0.5;

    for (let y = 0; y < size; y++) {
      const ny = (y - half) / half;
      for (let x = 0; x < size; x++) {
        const nx = (x - half) / half;
        const r = Math.hypot(nx, ny);
        const idx = (y * size + x) * 4;

        if (r >= 1 || r < 1e-5) {
          data[idx] = 128;
          data[idx + 1] = 128;
          data[idx + 2] = 128;
          data[idx + 3] = 255;
          continue;
        }

        // Biconvex lens optical radial curve: gentle center magnification + steep bezel bend
        let mag;
        if (r <= 0.92) {
          const t = r / 0.92;
          mag = 0.28 * t + 0.72 * t * t * t;
        } else {
          const edge = Math.max(0, (1 - r) / 0.08);
          mag = edge * edge * (3 - 2 * edge);
        }

        // Negative radial direction pulls pixels toward center -> true convex magnification
        const ux = -nx / r;
        const uy = -ny / r;

        data[idx] = Math.round(127.5 + ux * mag * 126);
        data[idx + 1] = Math.round(127.5 + uy * mag * 126);
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return '';
    }
  }

  function supportsBackdropSvgRefraction() {
    const ua = navigator.userAgent || '';
    const isChromium = Boolean(window.chrome) || /Chrome|Chromium|Edg\//.test(ua);
    const isFirefoxOrSafari =
      /Firefox|FxiOS/.test(ua) || (/Safari/.test(ua) && !isChromium);
    return isChromium && !isFirefoxOrSafari;
  }

  function isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'a, button, input, select, textarea, label, [role="button"], .glass-card, .card-swap-card, .project-card, .skill-box, .cert-card, .lanyard-canvas, .lanyard-flip-btn, .social-icon'
      )
    );
  }

  function initFluidGlassCursor() {
    const coarsePointer =
      window.matchMedia &&
      window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const reducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (coarsePointer || reducedMotion) return;

    // Populate radial biconvex displacement map inside SVG #fluid-glass-lens
    const feImage = document.getElementById('fluid-glass-lens-map');
    const lensMapUrl = buildLensDisplacementDataUrl(192);
    if (feImage && lensMapUrl) {
      feImage.setAttribute('href', lensMapUrl);
      feImage.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', lensMapUrl);
    }

    const root = document.createElement('div');
    root.className = 'fluid-glass-cursor';
    root.setAttribute('aria-hidden', 'true');

    const refractEl = document.createElement('div');
    refractEl.className = 'fluid-glass-cursor-refract';
    if (supportsBackdropSvgRefraction() && lensMapUrl) {
      refractEl.classList.add('has-svg-refract');
    }
    root.appendChild(refractEl);

    // Optional Three.js r128 3D Biconvex Lens Rim & Specular Glint Layer
    let renderer = null;
    let scene = null;
    let camera = null;
    let lensMesh = null;
    let lensUniforms = null;

    if (typeof THREE !== 'undefined') {
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance'
        });
        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(CANVAS_SIZE, CANVAS_SIZE, false);

        const canvas = renderer.domElement;
        canvas.className = 'fluid-glass-cursor-canvas';
        root.appendChild(canvas);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
        camera.position.set(0, 0, 7.11);

        // True biconvex lens preset geometry (flattened sphere dome)
        const geometry = new THREE.SphereGeometry(1, 64, 48);
        geometry.scale(1, 1, 0.36);

        lensUniforms = {
          uTime: { value: 0 },
          uHover: { value: 0 },
          uPress: { value: 0 },
          uTilt: { value: new THREE.Vector2(0, 0) }
        };

        const material = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: lensUniforms,
          vertexShader: `
            varying vec3 vNormalView;
            varying vec3 vViewPos;
            varying vec2 vLocalUv;
            void main() {
              vLocalUv = position.xy;
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              vViewPos = -mvPosition.xyz;
              vNormalView = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * mvPosition;
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uHover;
            uniform float uPress;
            uniform vec2 uTilt;
            varying vec3 vNormalView;
            varying vec3 vViewPos;
            varying vec2 vLocalUv;

            void main() {
              vec3 N = normalize(vNormalView);
              vec3 V = normalize(vViewPos);
              float ndotv = clamp(dot(N, V), 0.0, 1.0);
              float fresnel = pow(1.0 - ndotv, 2.75);

              // Dual angled studio specular lights shifted dynamically with cursor velocity
              vec3 keyDir = normalize(vec3(-0.62 + uTilt.x * 0.45, 0.72 - uTilt.y * 0.45, 0.58));
              vec3 rimDir = normalize(vec3(0.68 - uTilt.x * 0.3, -0.58 + uTilt.y * 0.3, 0.42));
              vec3 H1 = normalize(keyDir + V);
              vec3 H2 = normalize(rimDir + V);

              float specKey = pow(max(dot(N, H1), 0.0), 42.0);
              float specSoft = pow(max(dot(N, H1), 0.0), 9.0) * 0.24;
              float specRim = pow(max(dot(N, H2), 0.0), 26.0);

              // Prismatic RGB dispersion gradient around the curved optical rim
              float angle = atan(N.y, N.x);
              float phase = angle + uTilt.x * 1.4 - uTilt.y * 1.4;
              vec3 prism = vec3(
                0.55 + 0.45 * cos(phase + 0.0),
                0.78 + 0.22 * cos(phase + 2.094),
                0.85 + 0.15 * cos(phase + 4.188)
              );

              vec3 cyanTint = vec3(0.0, 0.95, 1.0);
              vec3 violetTint = vec3(0.58, 0.28, 1.0);
              vec3 edgeTint = mix(prism, mix(cyanTint, violetTint, 0.45), 0.38);

              // Subtle crystalline caustic arc across upper-left glass curvature
              float sweep = smoothstep(0.32, 0.85, N.y * 0.68 - N.x * 0.55) * pow(1.0 - ndotv, 1.35);

              vec3 col = vec3(0.0);
              col += edgeTint * (fresnel * (0.85 + uHover * 0.42 + uPress * 0.35));
              col += mix(vec3(1.0), cyanTint, 0.25) * (specKey * 1.45 + specSoft);
              col += mix(cyanTint, violetTint, 0.35) * (specRim * 0.85);
              col += vec3(0.88, 0.98, 1.0) * sweep * 0.32;

              // Outer crisp refractive bevel highlight + clear optical center
              float rimHairline = smoothstep(0.18, 0.42, 1.0 - ndotv) * (1.0 - smoothstep(0.82, 1.0, 1.0 - ndotv));
              float alpha = clamp(
                fresnel * 0.72 +
                specKey * 0.92 +
                specSoft * 0.3 +
                specRim * 0.55 +
                sweep * 0.28 +
                rimHairline * 0.08 +
                0.015,
                0.0,
                0.96
              );

              gl_FragColor = vec4(col, alpha);
            }
          `
        });

        lensMesh = new THREE.Mesh(geometry, material);
        scene.add(lensMesh);
      } catch {
        renderer = null;
      }
    }

    document.body.appendChild(root);

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let curX = targetX;
    let curY = targetY;
    let vx = 0;
    let vy = 0;
    let hoverTarget = 0;
    let hoverCur = 0;
    let pressTarget = 0;
    let pressCur = 0;
    let visible = false;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = now => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const followAlpha = 1 - Math.exp(-15.5 * dt);
      const stateAlpha = 1 - Math.exp(-12 * dt);

      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * followAlpha;
      curY += dy * followAlpha;

      vx += (dx * 0.032 - vx) * stateAlpha;
      vy += (dy * 0.032 - vy) * stateAlpha;
      hoverCur += (hoverTarget - hoverCur) * stateAlpha;
      pressCur += (pressTarget - pressCur) * (1 - Math.exp(-20 * dt));

      const speed = Math.hypot(dx, dy);
      const scale = 1 + hoverCur * 0.24 - pressCur * 0.16 + Math.min(0.08, speed * 0.0012);

      // Center container at damped pointer coordinate; offset inside CSS handles centering
      root.style.transform = `translate3d(${curX}px, ${curY}px, 0) scale(${scale.toFixed(4)})`;

      if (renderer && lensMesh && lensUniforms) {
        const tiltX = Math.max(-0.42, Math.min(0.42, vx * 0.16));
        const tiltY = Math.max(-0.42, Math.min(0.42, vy * 0.16));
        lensMesh.rotation.y = tiltX;
        lensMesh.rotation.x = -tiltY;
        lensMesh.rotation.z = -tiltX * 0.2;
        lensUniforms.uTime.value = elapsed;
        lensUniforms.uHover.value = hoverCur;
        lensUniforms.uPress.value = pressCur;
        lensUniforms.uTilt.value.set(tiltX, tiltY);
        renderer.render(scene, camera);
      }

      const settled =
        Math.hypot(targetX - curX, targetY - curY) < 0.15 &&
        Math.hypot(vx, vy) < 0.01 &&
        Math.abs(hoverTarget - hoverCur) < 0.005 &&
        Math.abs(pressTarget - pressCur) < 0.005;

      if (visible && !settled) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const wake = () => {
      if (!rafId && visible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onPointerMove = event => {
      if (event.pointerType === 'touch') return;
      targetX = event.clientX;
      targetY = event.clientY;
      hoverTarget = isInteractiveTarget(event.target) ? 1 : 0;

      if (!visible) {
        visible = true;
        curX = targetX;
        curY = targetY;
        root.classList.add('is-visible');
      }
      wake();
    };

    const onPointerDown = event => {
      if (event.pointerType === 'touch' || event.button > 0) return;
      pressTarget = 1;
      wake();
    };

    const onPointerUp = () => {
      pressTarget = 0;
      wake();
    };

    const onPointerLeave = () => {
      visible = false;
      pressTarget = 0;
      hoverTarget = 0;
      root.classList.remove('is-visible');
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);

    // Paint initial frame so CSS box size matches immediately
    refractEl.style.width = `${LENS_SIZE}px`;
    refractEl.style.height = `${LENS_SIZE}px`;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFluidGlassCursor);
  } else {
    initFluidGlassCursor();
  }
})();
