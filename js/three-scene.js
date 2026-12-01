/* ==========================================================================
   THREE.JS 3D ENVIRONMENT CONTROLLER — VAISHNAV C PORTFOLIO
   Futuristic Engineering Core, Particle Web, Scroll & Mouse Reactivity
   ========================================================================== */

(function () {
  'use strict';

  // Global variables
  let scene, camera, renderer;
  let coreGroup, centralCore, innerSphere, orbitalRings = [];
  let particleSystem, particlePositions, particleVelocities;
  let linesMesh, lineGeometry;
  
  const particleCount = window.innerWidth < 768 ? 200 : 450;
  const maxDistance = 140;
  
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollProgress = 0;
  let targetScrollProgress = 0;

  function init() {
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) return;

    // 1. Scene setup
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07090e, 0.0015);

    // 2. Camera setup
    camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      1,
      2000
    );
    camera.position.set(0, 0, 800);

    // 3. Renderer setup
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const cyanLight = new THREE.PointLight(0x00f2ff, 2.5, 800);
    cyanLight.position.set(200, 300, 400);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x8a2be2, 2.5, 800);
    violetLight.position.set(-300, -200, 300);
    scene.add(violetLight);

    // 5. Create Core Group (Hero 3D Object)
    createEngineeringCore();

    // 6. Create Floating Particle System
    createParticleSystem();

    // 7. Event Listeners
    window.addEventListener('resize', onWindowResize, false);
    window.addEventListener('mousemove', onMouseMove, false);
    window.addEventListener('scroll', onScroll, false);

    // 8. Start Animation Loop
    animate();
  }

  // --- ENGINEERING CORE CREATION ---
  function createEngineeringCore() {
    coreGroup = new THREE.Group();
    coreGroup.position.set(280, 0, 0); // Positioned to right side of Hero

    // A. Central Crystalline Mesh
    const coreGeo = new THREE.IcosahedronGeometry(90, 2);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x00f2ff,
      emissive: 0x071b26,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      shininess: 100
    });
    centralCore = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(centralCore);

    // B. Inner Glowing Sphere
    const innerGeo = new THREE.SphereGeometry(50, 32, 32);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x8a2be2,
      wireframe: true,
      transparent: true,
      opacity: 0.7
    });
    innerSphere = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerSphere);

    // C. Concentric Orbital Rings
    const ringRadii = [130, 160, 190];
    const ringColors = [0x00f2ff, 0x8a2be2, 0x3b82f6];

    ringRadii.forEach((radius, idx) => {
      const ringGeo = new THREE.TorusGeometry(radius, 1.2, 16, 100);
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColors[idx],
        transparent: true,
        opacity: 0.6
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      orbitalRings.push(ring);
      coreGroup.add(ring);
    });

    scene.add(coreGroup);
  }

  // --- PARTICLE SYSTEM CREATION ---
  function createParticleSystem() {
    const pGroup = new THREE.Group();
    particlePositions = new Float32Array(particleCount * 3);
    particleVelocities = [];

    for (let i = 0; i < particleCount; i++) {
      const x = (Math.random() - 0.5) * 1400;
      const y = (Math.random() - 0.5) * 1400;
      const z = (Math.random() - 0.5) * 1000;

      particlePositions[i * 3] = x;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = z;

      particleVelocities.push({
        x: (Math.random() - 0.5) * 0.4,
        y: (Math.random() - 0.5) * 0.4,
        z: (Math.random() - 0.5) * 0.4
      });
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Particle texture canvas
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(0, 242, 255, 1)');
    grad.addColorStop(1, 'rgba(0, 242, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(8, 8, 8, 0, Math.PI * 2);
    ctx.fill();

    const pTexture = new THREE.CanvasTexture(canvas);

    const pMat = new THREE.PointsMaterial({
      color: 0x00f2ff,
      size: 6,
      map: pTexture,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    particleSystem = new THREE.Points(pGeo, pMat);
    scene.add(particleSystem);
  }

  // --- EVENT HANDLERS ---
  function onMouseMove(event) {
    mouse.targetX = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  function onScroll() {
    const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (totalHeight > 0) {
      targetScrollProgress = window.scrollY / totalHeight;
    }
  }

  function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Reposition engineering core for mobile responsiveness
    if (window.innerWidth < 992) {
      coreGroup.position.set(0, 200, -200);
      coreGroup.scale.set(0.7, 0.7, 0.7);
    } else {
      coreGroup.position.set(280, 0, 0);
      coreGroup.scale.set(1, 1, 1);
    }
  }

  // --- ANIMATION LOOP ---
  function animate() {
    requestAnimationFrame(animate);

    // Smooth interpolation for mouse & scroll
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    scrollProgress += (targetScrollProgress - scrollProgress) * 0.05;

    // 1. Rotate Engineering Core
    if (centralCore) {
      centralCore.rotation.x += 0.003;
      centralCore.rotation.y += 0.005;
    }
    if (innerSphere) {
      innerSphere.rotation.x -= 0.004;
      innerSphere.rotation.y -= 0.006;
    }

    orbitalRings.forEach((ring, idx) => {
      const speed = (idx + 1) * 0.003;
      ring.rotation.x += speed;
      ring.rotation.y += speed * 0.7;
    });

    // 2. Core Mouse Reactivity
    if (coreGroup) {
      coreGroup.rotation.y = mouse.x * 0.4;
      coreGroup.rotation.x = -mouse.y * 0.4;
      
      // Scroll progression transformation
      const scrollYOffset = scrollProgress * 600;
      coreGroup.position.z = -scrollProgress * 800;
      coreGroup.rotation.z = scrollProgress * Math.PI;
    }

    // 3. Move Particles
    const positions = particleSystem.geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] += particleVelocities[i].x + mouse.x * 0.2;
      positions[i * 3 + 1] += particleVelocities[i].y + mouse.y * 0.2;
      positions[i * 3 + 2] += particleVelocities[i].z;

      // Wrap around bounds
      if (positions[i * 3] > 700) positions[i * 3] = -700;
      if (positions[i * 3] < -700) positions[i * 3] = 700;
      if (positions[i * 3 + 1] > 700) positions[i * 3 + 1] = -700;
      if (positions[i * 3 + 1] < -700) positions[i * 3 + 1] = 700;
      if (positions[i * 3 + 2] > 500) positions[i * 3 + 2] = -500;
      if (positions[i * 3 + 2] < -500) positions[i * 3 + 2] = 500;
    }
    particleSystem.geometry.attributes.position.needsUpdate = true;

    // 4. Camera Parallax
    camera.position.x = mouse.x * 40;
    camera.position.y = mouse.y * 40;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
