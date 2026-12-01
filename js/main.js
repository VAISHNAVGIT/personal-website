/* ==========================================================================
   MAIN APPLICATION INTERACTION LOGIC — VAISHNAV C PORTFOLIO
   Custom Cursor, Card Tilt Physics, Project Modals, Skills & Typed Text
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // --- 1. CINEMATIC LOADING SCREEN ---
  const loader = document.getElementById('loader');
  const loaderBar = document.querySelector('.loader-bar');
  const loaderPercent = document.querySelector('.loader-percent');

  let progress = 0;
  const loadInterval = setInterval(() => {
    progress += Math.floor(Math.random() * 15) + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(loadInterval);
      setTimeout(() => {
        if (loader) loader.classList.add('loaded');
      }, 400);
    }
    if (loaderBar) loaderBar.style.width = `${progress}%`;
    if (loaderPercent) loaderPercent.textContent = `${progress}%`;
  }, 60);



  // --- 3. HEADER SCROLL, MOBILE NAV & REAL FLUID GLASS NAV MENU SWITCHING ---
  const header = document.getElementById('header');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');
  let glassPill = document.querySelector('.fluid-glass-pill');
  let currentPillLeft = 0;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  if (mobileToggle && navMenu) {
    const setMobileMenuState = isOpen => {
      navMenu.classList.toggle('active', isOpen);
      mobileToggle.classList.toggle('bx-x', isOpen);
      if (header) header.classList.toggle('menu-open', isOpen);
    };

    mobileToggle.addEventListener('click', () => {
      setMobileMenuState(!navMenu.classList.contains('active'));
    });

    // Close menu when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => setMobileMenuState(false));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && navMenu.classList.contains('active')) {
        setMobileMenuState(false);
      }
    });
  }

  // Real Fluid Glass NavMenu Link Switching Controller
  if (navMenu && navLinks.length > 0) {
    if (!glassPill) {
      glassPill = document.createElement('div');
      glassPill.className = 'fluid-glass-pill';
      navMenu.insertBefore(glassPill, navMenu.firstChild);
    }

    function positionGlassPill(targetLink, isMorphing = true) {
      if (!targetLink || window.innerWidth <= 768) {
        if (glassPill) glassPill.style.opacity = '0';
        return;
      }

      const menuRect = navMenu.getBoundingClientRect();
      const linkRect = targetLink.getBoundingClientRect();

      const left = linkRect.left - menuRect.left;
      const width = linkRect.width;

      const distance = Math.abs(left - currentPillLeft);
      currentPillLeft = left;

      glassPill.style.left = `${left}px`;
      glassPill.style.width = `${width}px`;
      glassPill.style.opacity = '1';

      if (isMorphing && distance > 10) {
        glassPill.classList.add('morphing');
        setTimeout(() => glassPill.classList.remove('morphing'), 240);
      }
    }

    // Set initial position
    const initialActive = document.querySelector('.nav-link.active') || navLinks[0];
    setTimeout(() => positionGlassPill(initialActive, false), 150);

    // Hover preview & active link click switching
    navLinks.forEach(link => {
      link.addEventListener('mouseenter', () => positionGlassPill(link, true));
      link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        positionGlassPill(link, true);
      });
    });

    navMenu.addEventListener('mouseleave', () => {
      const currentActive = document.querySelector('.nav-link.active');
      if (currentActive) positionGlassPill(currentActive, true);
    });

    // ScrollSpy: auto switch nav active link & position fluid glass pill
    const sections = document.querySelectorAll('section[id]');
    window.addEventListener('scroll', () => {
      let currentSectionId = '';
      const scrollPos = window.scrollY + 250;

      sections.forEach(sec => {
        const top = sec.offsetTop;
        const height = sec.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          currentSectionId = sec.getAttribute('id');
        }
      });

      if (currentSectionId) {
        const matchingLink = document.querySelector(`.nav-link[href="#${currentSectionId}"]`);
        if (matchingLink && !matchingLink.classList.contains('active')) {
          navLinks.forEach(l => l.classList.remove('active'));
          matchingLink.classList.add('active');
          positionGlassPill(matchingLink, true);
        }
      }
    });

    window.addEventListener('resize', () => {
      const activeLink = document.querySelector('.nav-link.active');
      if (activeLink) positionGlassPill(activeLink, false);
    });
  }

  // --- 4. REACTBITS SHUFFLE TEXT ANIMATION ENGINE ---
  class ShuffleText {
    constructor(element, options = {}) {
      this.element = element;
      this.originalText = options.text || element.textContent.trim();
      this.chars = options.chars || '!@#$%^&*()_+-=[]{}|;:,.<>?/0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      this.duration = options.duration || 1.2;
      this.fps = options.fps || 30;
      this.isAnimating = false;
    }

    shuffle(onComplete) {
      if (this.isAnimating) return;
      this.isAnimating = true;

      const targetText = this.originalText;
      const length = targetText.length;
      let frame = 0;
      const totalFrames = Math.floor(this.duration * this.fps);
      const intervalTime = 1000 / this.fps;

      const timer = setInterval(() => {
        frame++;
        const progress = frame / totalFrames;
        const revealedCount = Math.floor(progress * length);

        let outputHtml = '';
        for (let i = 0; i < length; i++) {
          const char = targetText[i];
          if (char === ' ' || char === '\n' || char === '\t') {
            outputHtml += char;
            continue;
          }

          if (i < revealedCount) {
            outputHtml += char;
          } else {
            const randomChar = this.chars[Math.floor(Math.random() * this.chars.length)];
            outputHtml += `<span class="shuffle-glyph">${randomChar}</span>`;
          }
        }

        this.element.innerHTML = outputHtml;

        if (frame >= totalFrames) {
          clearInterval(timer);
          this.element.textContent = targetText;
          this.isAnimating = false;
          if (typeof onComplete === 'function') onComplete();
        }
      }, intervalTime);
    }
  }

  // B. Hero Headline Role Shuffle Animation
  const typedSpan = document.querySelector('.typed-text');
  if (typedSpan) {
    const roles = [
      "Electronics & Communication Engineer",
      "Freelance Web Developer",
      "Embedded Systems & IoT Developer",
      "Technology Builder"
    ];
    let roleIdx = 0;

    function shuffleNextRole() {
      const targetRole = roles[roleIdx];
      const roleShuffle = new ShuffleText(typedSpan, { text: targetRole, duration: 1.0, fps: 30 });
      roleShuffle.shuffle(() => {
        setTimeout(() => {
          roleIdx = (roleIdx + 1) % roles.length;
          shuffleNextRole();
        }, 2600);
      });
    }

    shuffleNextRole();
  }

  // --- 5. 3D CARD TILT EFFECT ---
  const tiltCards = document.querySelectorAll('.glass-card, .browser-mockup');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = (y - centerY) / 20;
      const rotateY = (centerX - x) / 20;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });

  // --- 6. PROJECTS DATA & MODAL INTERACTION ---
  const projectsData = [
    {
      id: "rf-fingerprinting",
      title: "Device-Free Human Detection using RF Fingerprinting",
      category: "major",
      type: "Major Academic Project (2026-2027)",
      image: "assets/img/portfolio/Device-Free Human Detection System.png", // Hardware / Microcontroller hardware visual
      shortDesc: "Real-time Channel State Information (CSI) extraction & edge ML classifier on ESP32 to detect human presence & motion without cameras or wearables (<200ms latency, >90% accuracy).",
      tags: ["ESP32", "WiFi CSI", "DSP", "Edge ML", "1D-CNN", "Python"],
      github: "https://github.com/VAISHNAVGIT",
      fullDesc: `
        <h4>Project Architecture & Breakthrough:</h4>
        <p>This major project leverages radio frequency (RF) signal perturbations introduced by the human body to achieve continuous, privacy-preserving indoor human detection. Standard WiFi router signals pass through space; when a person enters, the body acts as an RF absorber and reflector.</p>
        <div class="tech-pipeline" style="margin: 1.5rem 0; padding: 1.25rem; background: rgba(0,242,255,0.06); border-radius: 12px; border: 1px solid rgba(0,242,255,0.2);">
          <strong style="color: var(--accent-cyan);">3D Data Flow Pipeline:</strong><br>
          <span style="font-family: var(--font-mono); font-size: 0.9rem;">WiFi Router (Tx) ➔ CSI Matrix Extraction ➔ ESP32 Node ➔ Butterworth DSP Noise Filter ➔ Quantized 1D-CNN Model ➔ Instant Alert (<200ms)</span>
        </div>
        <ul>
          <li><strong>Key Metrics:</strong> >90% binary presence accuracy, >50% false alarm reduction vs PIR sensors, through-wall NLOS detection.</li>
          <li><strong>Role:</strong> Lead DSP Pipeline, Algorithm Design, and ML Feature Extraction.</li>
        </ul>
      `
    },
    {
      id: "smart-dairy",
      title: "Smart Dairy Monitoring System",
      category: "iot",
      type: "Minor Academic Project",
      image: "assets/img/portfolio/smart_dairy_dashboard.png",
      shortDesc: "IoT wearable sensor system (ESP32) for dairy cows tracking body temperature, heartbeat, physical steps/activity, and GPS geo-fencing location with live Firebase logging.",
      tags: ["ESP32", "IoT Sensors", "Firebase Cloud", "Web Dashboard", "C++"],
      github: "https://github.com/VAISHNAVGIT/Smart-Dairy-Monitoring-System",
      fullDesc: `
        <h4>Smart Livestock Care Platform:</h4>
        <p>An integrated hardware and cloud telemetry system designed to monitor cattle health in real time. Features wearable sensor collars connected to an ESP32 microcontroller that transmit livestock temperature, heart rate, physical motion, and GPS coordinates.</p>
        <ul>
          <li><strong>Cloud Logging:</strong> Real-time Firebase database integration.</li>
          <li><strong>Alert System:</strong> Instant push notifications when body temperature or movement deviates from safety baselines.</li>
        </ul>
      `
    },
    {
      id: "sankalp-hackathon",
      title: "SANKALP 2.0 National Hackathon Website",
      category: "web",
      type: "Official Client / Department Project",
      image: "assets/img/portfolio/sankalp_hackathon.png",
      shortDesc: "Official web portal for SANKALP 2.0, a national-level futuristic hackathon organized by ECE Department at Jyothi Engineering College. Live registrations & timeline.",
      tags: ["HTML5", "CSS3", "JavaScript", "Responsive Design", "Netlify"],
      live: "https://sankalp2k26.netlify.app/",
      github: "https://github.com/VAISHNAVGIT",
      fullDesc: `
        <h4>National Hackathon Web Hub:</h4>
        <p>Designed and deployed the official web portal for SANKALP 2.0, handling participant queries, showcase of the Urban Intelligence tracks (Smart Mobility, Grid IoT, Public Safety), schedule timelines, and registration workflows.</p>
      `
    },
    {
      id: "teeku-tinkerhub",
      title: "Teeku — Emotionally Sensitive Smart Trash Bin",
      category: "iot",
      type: "TinkerHub Useless Project",
      image: "assets/img/portfolio/Teeku — Emotionally Sensitive Smart Trash Bin.png",
      shortDesc: "Over-engineered TinkerHub hackathon project giving a trash bin mood swings and boundaries using an ESP32, IR sensor, dual servos, and a live Three.js + React dashboard.",
      tags: ["ESP32", "React 18", "Three.js", "WebSockets", "Servos", "IoT"],
      github: "https://github.com/VAISHNAVGIT/useless_proj_tinkerthub",
      fullDesc: `
        <h4>Hardware Meets Humor (TinkerHub Useless Project):</h4>
        <p>Built "Teeku", an over-engineered smart trash bin with a voice, mood states, and boundaries that rejects trash when it isn't in the mood.</p>
        <ul>
          <li><strong>Hardware & Firmware:</strong> ESP32 state-machine firmware, FC-51 IR obstacle detection, and dual SG90/MG90S servo actuation for the lid and rejection trapdoor.</li>
          <li><strong>3D Web Dashboard:</strong> Real-time WebSocket sync with a React 18 + Three.js interactive 3D bin model, Web Audio API sound effects, and an evasive confirmation UI.</li>
        </ul>
      `
    },
    {
      id: "school-attendance-mentoring",
      title: "RFID & Fingerprint School Attendance & DBMS",
      category: ["iot", "web"],
      type: "Mentored Student Project",
      image: "assets/img/portfolio/school_attendance_mentoring.jpg",
      shortDesc: "Mentored a 10th-grade student to build an RFID and biometric fingerprint attendance system paired with a school database management web platform.",
      tags: ["RFID", "Fingerprint Sensor", "School DBMS", "Mentorship", "Vercel"],
      live: "https://school-project-mentoring.vercel.app/",
      fullDesc: `
        <h4>Mentored Hardware & School Database Platform:</h4>
        <p>Guided a 10th-grade school student end-to-end in designing and building an integrated RFID and fingerprint biometric attendance tracker connected to a centralized school database management system.</p>
        <ul>
          <li><strong>Dual Biometric & Card Verification:</strong> Combines RFID scanning and fingerprint authentication for reliable student attendance logging.</li>
          <li><strong>School Database Management:</strong> Web interface deployed on Vercel for organizing student records, attendance tracking, and school management workflows.</li>
          <li><strong>Role:</strong> Project Mentor — guiding architecture, hardware integration concepts, and web deployment.</li>
        </ul>
      `
    },
    {
      id: "studytab-extension",
      title: "StudyTab — Student Productivity Chrome Extension",
      category: "web",
      type: "Chrome Extension",
      image: "assets/img/portfolio/chrome_extention.png",
      shortDesc: "A purpose-built Google Chrome extension designed to help students stay organized, focused, and productive right from their browser tabs.",
      tags: ["Chrome Extension", "JavaScript", "HTML5", "CSS3", "Productivity"],
      github: "https://github.com/VAISHNAVGIT/StudyTab_Chrome_Extention",
      fullDesc: `
        <h4>Student-Focused Browser Workspace:</h4>
        <p>StudyTab transforms everyday browser tabs into a clean, student-friendly productivity companion built with modern web technologies and Chrome Extension APIs.</p>
        <ul>
          <li><strong>Purpose:</strong> Streamlines student study workflows and reduces tab clutter during study sessions.</li>
          <li><strong>Architecture:</strong> Lightweight, fast client-side extension built with HTML5, CSS3, and modular JavaScript.</li>
        </ul>
      `
    },
    {
      id: "window-seat-invite",
      title: "Book Release Digital Invitation",
      category: "web",
      type: "Freelance Digital Invitation",
      image: "assets/img/portfolio/book_release.png",
      shortDesc: "Bespoke freelance digital invitation website crafted for the Window Seat book release event, featuring custom editorial styling, event schedule, and responsive mobile layout.",
      tags: ["Freelance", "HTML5", "CSS3", "JavaScript", "Vercel"],
      live: "https://book-release-window-seat.vercel.app/",
      fullDesc: `
        <h4>Freelance Event Invitation Web Experience:</h4>
        <p>Designed and deployed a tailored digital invitation page for the <em>Window Seat</em> book release, replacing static invites with an interactive, shareable web experience.</p>
        <ul>
          <li><strong>Delivery:</strong> Responsive cross-device UI deployed on Vercel for seamless sharing on mobile and desktop.</li>
        </ul>
      `
    },
    {
      id: "aishwarya-nicky-invite",
      title: "Digital Wedding Invitation",
      category: "web",
      type: "Freelance Digital Invitation",
      image: "assets/img/portfolio/wedding invitation.png",
      shortDesc: "Custom freelance digital wedding invitation crafted for a couple with refined visual storytelling, event details, and smooth mobile-first experience.",
      tags: ["Freelance", "Digital Invite", "Responsive UI", "Web Animation", "Vercel"],
      live: "https://aishwarya-nicky.vercel.app/",
      fullDesc: `
        <h4>Freelance Wedding Invitation Website:</h4>
        <p>Created a personalized, interactive digital wedding invitation, bringing ceremony schedules, venue information, and celebratory aesthetics together in an easily shareable web link.</p>
        <ul>
          <li><strong>Delivery:</strong> Mobile-first responsive design hosted on Vercel for instant guest access.</li>
        </ul>
      `
    },
    {
      id: "qr-expert",
      title: "QR Expert Scanner & Generator App",
      category: "app",
      type: "Mobile Application",
      image: "assets/img/portfolio/qr_expert_mobile.png",
      shortDesc: "Lightweight, high-performance Flutter Android app for ultra-fast camera QR scanning and custom QR code generation with history database & dark mode.",
      tags: ["Flutter", "Dart", "Camera API", "SQLite", "Android"],
      github: "https://github.com/VAISHNAVGIT/QR-code-flutter-app",
      fullDesc: `
        <h4>Cross-Platform Mobile Utility:</h4>
        <p>Built with Flutter and Dart, QR Expert provides zero-latency barcode and QR code reading, scan history management, custom color QR generation, and PNG export capabilities.</p>
      `
    },
    {
      id: "rewso-energy",
      title: "REWSO Sustainable Energy Portal",
      category: "web",
      type: "Web Development",
      image: "assets/img/portfolio/rewso_renewable.png",
      shortDesc: "Premium dark-mode product showcase and storytelling hub for clean energy technologies with interactive 3D Earth globe rendering & custom cursor.",
      tags: ["JavaScript", "Three.js", "GSAP", "CSS Glassmorphism"],
      github: "https://github.com/VAISHNAVGIT/REWSO",
      fullDesc: `
        <h4>Futuristic Clean Tech Interface:</h4>
        <p>A storytelling web platform highlighting renewable energy infrastructure including solar arrays, wind turbines, and grid inverters. Features 3D WebGL Earth globe and smooth scroll triggers.</p>
      `
    },
    {
      id: "hotstar-clone",
      title: "Disney+ Hotstar Web UI Replica",
      category: "web",
      type: "Web Development",
      image: "assets/img/portfolio/hotstar_clone.png",
      shortDesc: "Detailed client-side clone of the Hotstar streaming layout featuring carousel sliders, content categorization, and video preview hover effects.",
      tags: ["HTML5", "CSS3", "JavaScript", "Flexbox/Grid"],
      github: "https://github.com/VAISHNAVGIT/hotstar",
      fullDesc: `
        <h4>Streaming Platform Frontend:</h4>
        <p>Pixel-perfect frontend implementation of a high-traffic media streaming dashboard showcasing dynamic UI components and video trailer previews.</p>
      `
    },
    {
      id: "parallax-portal",
      title: "Interactive Layered Parallax Portal",
      category: "web",
      type: "Web Experience",
      image: "assets/img/portfolio/parallax.png",
      shortDesc: "Layered illustration platform creating an immersive 3D illusion upon scrolling using GSAP ScrollTrigger physics.",
      tags: ["GSAP", "ScrollTrigger", "CSS3", "UX Animation"],
      github: "https://github.com/VAISHNAVGIT/Parallax",
      fullDesc: `
        <h4>Depth & Animation Showcase:</h4>
        <p>Multi-layered parallax scrolling site that decouples foreground, midground, and background visual elements to move at offset velocities for an authentic 3D spatial effect.</p>
      `
    }
  ];

  // Modal setup
  const modalOverlay = document.getElementById('project-modal');
  const modalBody = document.querySelector('.modal-body-content');
  const modalClose = document.querySelector('.modal-close');

  function openProjectModal(project) {
    if (!project || !modalOverlay || !modalBody) return;
    modalBody.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <span class="section-tag">${project.type}</span>
        <h2 style="font-family: var(--font-heading); font-size: 1.8rem; font-weight: 800; color: #fff; margin-top: 0.5rem;">${project.title}</h2>
      </div>
      <img src="${project.image}" style="width: 100%; height: 260px; object-fit: cover; border-radius: 12px; margin-bottom: 1.5rem; border: 1px solid rgba(255,255,255,0.1);" alt="${project.title}">
      <div class="project-full-content" style="color: var(--text-muted); line-height: 1.7;">
        ${project.fullDesc}
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 2rem;">
        ${project.github ? `<a href="${project.github}" target="_blank" class="btn-glass btn-glass-primary"><i class="bx bxl-github"></i> View GitHub Repository</a>` : ''}
        ${project.live ? `<a href="${project.live}" target="_blank" class="btn-glass"><i class="bx bx-link-external"></i> Launch Live Website</a>` : ''}
      </div>
    `;
    modalOverlay.classList.add('active');
  }

  if (modalClose) {
    modalClose.addEventListener('click', () => {
      modalOverlay.classList.remove('active');
    });
  }
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.classList.remove('active');
      }
    });
  }

  // --- REACTBITS CARDSWAP PROJECTS SHOWCASE ---
  const filterBtns = document.querySelectorAll('.filter-btn');
  const spotlightPanel = document.querySelector('.project-spotlight-panel');
  const swapStage = document.querySelector('.card-swap-stage');
  const swapContainer = document.querySelector('.card-swap-container');

  let filteredProjects = [];
  let cardEls = [];
  let order = [];
  let activeTl = null;
  let swapIntervalId = null;
  let isHoverPaused = false;
  let isStageHovered = false;
  let isManualPaused = false;
  let suppressCardClick = false;

  const dragState = {
    active: false,
    cardIdx: -1,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    vx: 0,
    vy: 0,
    dx: 0,
    dy: 0,
    moved: false
  };

  function getCardSwapConfig() {
    const w = window.innerWidth;
    if (w <= 768) {
      return {
        xStep: 18,
        yStep: 19,
        zStep: 42,
        tailX: 5,
        tailY: 5,
        tailZ: 14,
        skewAmount: 0,
        hoverSpread: 0.12,
        dimMax: 0.45,
        parallax: 0.5,
        arcX: 155,
        arcY: 28,
        visibleCards: 5
      };
    }
    if (w <= 1024) {
      return {
        xStep: 36,
        yStep: 34,
        zStep: 64,
        tailX: 9,
        tailY: 8.5,
        tailZ: 22,
        skewAmount: 0,
        hoverSpread: 0.12,
        dimMax: 0.45,
        parallax: 0.5,
        arcX: 205,
        arcY: 36,
        visibleCards: 5
      };
    }
    return {
      xStep: 50,
      yStep: 46,
      zStep: 80,
      tailX: 13,
      tailY: 12,
      tailZ: 28,
      skewAmount: 0,
      hoverSpread: 0.12,
      dimMax: 0.45,
      parallax: 0.5,
      arcX: 255,
      arcY: 44,
      visibleCards: 5
    };
  }

  function formatSlotFilter(slot) {
    return `brightness(${slot.brightness.toFixed(3)}) blur(${slot.blur.toFixed(1)}px)`;
  }

  function makeSlot(depth, total, cfg, spread = 0) {
    const maxVisibleIdx = cfg.visibleCards - 1;
    const spreadMul = 1 + spread;
    const skew = total > 1 ? cfg.skewAmount : 0;

    let x, y, z, scale, brightness, blur, opacity;

    if (depth < cfg.visibleCards) {
      x = depth * cfg.xStep * spreadMul;
      y = -depth * cfg.yStep * spreadMul;
      z = -depth * cfg.zStep;
      scale = 1;
      brightness = Math.max(0.55, 1 - (depth / Math.max(1, maxVisibleIdx)) * cfg.dimMax);
      blur = 0;
      opacity = 1;
    } else {
      const tailStep = depth - maxVisibleIdx;
      x = (maxVisibleIdx * cfg.xStep + tailStep * cfg.tailX) * spreadMul;
      y = -(maxVisibleIdx * cfg.yStep + tailStep * cfg.tailY) * spreadMul;
      z = -(maxVisibleIdx * cfg.zStep + tailStep * cfg.tailZ);
      scale = 1;
      brightness = Math.max(0.36, 0.52 - tailStep * 0.02);
      blur = Math.min(6.0, 2.2 + tailStep * 0.55);
      opacity = Math.max(0.45, 0.88 - tailStep * 0.06);
    }

    return {
      x,
      y,
      z,
      scale,
      skewY: skew,
      rotateY: 0,
      rotateZ: 0,
      brightness,
      blur,
      opacity,
      zIndex: total - depth
    };
  }

  function placeCardNow(el, slot) {
    const filterStr = formatSlotFilter(slot);
    if (typeof gsap === 'undefined') {
      el.style.transform = `translate(-50%, -50%) translate3d(${slot.x}px, ${slot.y}px, ${slot.z}px) scale(${slot.scale}) skewY(${slot.skewY}deg) rotateY(${slot.rotateY}deg) rotateZ(${slot.rotateZ}deg)`;
      el.style.opacity = String(slot.opacity);
      el.style.filter = filterStr;
      el.style.zIndex = String(slot.zIndex);
      return;
    }
    gsap.set(el, {
      x: slot.x,
      y: slot.y,
      z: slot.z,
      scale: slot.scale,
      skewY: slot.skewY,
      rotateY: slot.rotateY,
      rotateZ: slot.rotateZ,
      xPercent: -50,
      yPercent: -50,
      opacity: slot.opacity,
      filter: filterStr,
      zIndex: slot.zIndex,
      transformOrigin: 'center center',
      force3D: true
    });
  }

  function syncFrontClasses() {
    cardEls.forEach((el, idx) => {
      const isFront = order[0] === idx;
      el.classList.toggle('is-front', isFront);
      el.style.pointerEvents = order.indexOf(idx) < getCardSwapConfig().visibleCards ? 'auto' : 'none';
    });
  }

  function renderSpotlight() {
    if (!spotlightPanel || filteredProjects.length === 0) return;
    const activeIdx = order[0] || 0;
    const project = filteredProjects[activeIdx];
    const total = filteredProjects.length;
    const numStr = String(activeIdx + 1).padStart(2, '0');
    const totalStr = String(total).padStart(2, '0');

    spotlightPanel.innerHTML = `
      <div class="spotlight-meta">
        <span class="spotlight-counter">${numStr} / ${totalStr}</span>
        <span class="spotlight-type">${project.type}</span>
      </div>
      <h3 class="spotlight-title">${project.title}</h3>
      <p class="spotlight-desc">${project.shortDesc}</p>
      <div class="project-tags">
        ${project.tags.map(t => `<span class="tag">${t}</span>`).join('')}
      </div>
      <div class="spotlight-actions">
        <button type="button" class="btn-glass btn-glass-primary spotlight-details-btn">
          View Details <i class="bx bx-right-arrow-alt"></i>
        </button>
        <div class="spotlight-external-links">
          ${project.github ? `<a href="${project.github}" target="_blank" class="project-link-icon" title="GitHub Code"><i class="bx bxl-github"></i></a>` : ''}
          ${project.live ? `<a href="${project.live}" target="_blank" class="project-link-icon" title="Live Site"><i class="bx bx-link-external"></i></a>` : ''}
        </div>
      </div>
      <div class="spotlight-nav-bar">
        <div class="spotlight-nav-controls">
          <button type="button" class="swap-ctrl-btn swap-prev-btn" title="Previous Project" ${total <= 1 ? 'disabled' : ''}>
            <i class="bx bx-chevron-left"></i>
          </button>
          <button type="button" class="swap-ctrl-btn swap-next-btn" title="Next Project" ${total <= 1 ? 'disabled' : ''}>
            <i class="bx bx-chevron-right"></i>
          </button>
          <button type="button" class="swap-ctrl-btn swap-toggle-btn" title="${isManualPaused ? 'Resume Autoplay' : 'Pause Autoplay'}" ${total <= 1 ? 'disabled' : ''}>
            <i class="bx ${isManualPaused ? 'bx-play' : 'bx-pause'}"></i>
          </button>
        </div>
        <div class="spotlight-dots">
          ${filteredProjects.map((item, i) => `
            <button type="button" class="spotlight-dot ${i === activeIdx ? 'active' : ''}" data-idx="${i}" title="${item.title}" aria-label="Show ${item.title}"></button>
          `).join('')}
        </div>
      </div>
    `;

    const detailsBtn = spotlightPanel.querySelector('.spotlight-details-btn');
    if (detailsBtn) {
      detailsBtn.addEventListener('click', () => openProjectModal(project));
    }

    const prevBtn = spotlightPanel.querySelector('.swap-prev-btn');
    const nextBtn = spotlightPanel.querySelector('.swap-next-btn');
    const toggleBtn = spotlightPanel.querySelector('.swap-toggle-btn');

    if (prevBtn) prevBtn.addEventListener('click', () => { swapPrev(); resetSwapTimer(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { swapNext(1); resetSwapTimer(); });
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isManualPaused = !isManualPaused;
        toggleBtn.innerHTML = `<i class="bx ${isManualPaused ? 'bx-play' : 'bx-pause'}"></i>`;
        toggleBtn.title = isManualPaused ? 'Resume Autoplay' : 'Pause Autoplay';
      });
    }

    spotlightPanel.querySelectorAll('.spotlight-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const targetIdx = Number(dot.getAttribute('data-idx'));
        if (!Number.isNaN(targetIdx)) {
          jumpToProject(targetIdx);
          resetSwapTimer();
        }
      });
    });
  }

  function finishActiveTimeline() {
    if (activeTl) {
      activeTl.progress(1);
      activeTl.kill();
      activeTl = null;
    }
    if (typeof gsap !== 'undefined' && cardEls.length > 0) {
      gsap.killTweensOf(cardEls);
    }
  }

  function swapNext(throwDir = 1, fromX = 0, fromY = 0, fromRot = 0) {
    if (order.length < 2) return;
    finishActiveTimeline();

    const cfg = getCardSwapConfig();
    const total = order.length;
    const spread = isStageHovered ? cfg.hoverSpread : 0;
    const [frontIdx, ...rest] = order;
    const frontEl = cardEls[frontIdx];

    order = [...rest, frontIdx];
    syncFrontClasses();
    renderSpotlight();

    if (typeof gsap === 'undefined') {
      order.forEach((idx, slotIdx) => placeCardNow(cardEls[idx], makeSlot(slotIdx, total, cfg, spread)));
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => { activeTl = null; }
    });
    activeTl = tl;

    const hasDragOffset = Math.hypot(fromX, fromY) > 10;
    const swingDir = hasDragOffset ? (fromX >= 0 ? 1 : -1) : -1;
    const swingX = hasDragOffset
      ? (swingDir > 0 ? Math.max(cfg.arcX, fromX + 60) : Math.min(-cfg.arcX, fromX - 60))
      : -cfg.arcX;
    const swingY = hasDragOffset ? (fromY > 20 ? fromY + 20 : fromY - 18) : cfg.arcY;

    const backSlot = makeSlot(total - 1, total, cfg, spread);
    const smoothBounce = 'elastic.out(0.45, 0.72)';

    // 1. Swing front card clear out in 3D from its current position (or left-open side on autoplay)
    tl.to(frontEl, {
      x: swingX,
      y: swingY,
      z: 40,
      rotateY: -swingDir * 24,
      rotateZ: swingDir * 10,
      scale: 0.95,
      opacity: 1,
      filter: 'brightness(0.95) blur(0.0px)',
      duration: 0.24,
      ease: 'power2.out'
    }, 0);

    // 2. Simultaneously spring all remaining cards forward one 3D slot
    rest.forEach((idx, i) => {
      const el = cardEls[idx];
      const slot = makeSlot(i, total, cfg, spread);
      tl.set(el, { zIndex: slot.zIndex }, 0.14);
      tl.to(el, {
        x: slot.x,
        y: slot.y,
        z: slot.z,
        scale: slot.scale,
        skewY: slot.skewY,
        rotateY: 0,
        rotateZ: 0,
        opacity: slot.opacity,
        filter: formatSlotFilter(slot),
        duration: 0.8,
        ease: smoothBounce
      }, 0.06 + i * 0.035);
    });

    // 3. Flip behind the stack in Z-space, sweep behind, and land visibly on the back of the stack
    tl.set(frontEl, { zIndex: backSlot.zIndex }, 0.24);
    tl.to(frontEl, {
      x: swingX * 0.35 + backSlot.x * 0.55,
      y: backSlot.y * 0.5,
      z: backSlot.z - 55,
      rotateY: -swingDir * 10,
      rotateZ: swingDir * 4,
      scale: 0.98,
      duration: 0.2,
      ease: 'power2.inOut'
    }, 0.24);
    tl.to(frontEl, {
      x: backSlot.x,
      y: backSlot.y,
      z: backSlot.z,
      scale: backSlot.scale,
      skewY: backSlot.skewY,
      rotateY: 0,
      rotateZ: 0,
      opacity: backSlot.opacity,
      filter: formatSlotFilter(backSlot),
      duration: 0.58,
      ease: smoothBounce
    }, 0.44);
  }

  function swapPrev() {
    if (order.length < 2) return;
    finishActiveTimeline();

    const cfg = getCardSwapConfig();
    const total = order.length;
    const spread = isStageHovered ? cfg.hoverSpread : 0;
    const backIdx = order[total - 1];
    const rest = order.slice(0, total - 1);
    const backEl = cardEls[backIdx];

    order = [backIdx, ...rest];
    syncFrontClasses();
    renderSpotlight();

    if (typeof gsap === 'undefined') {
      order.forEach((idx, slotIdx) => placeCardNow(cardEls[idx], makeSlot(slotIdx, total, cfg, spread)));
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => { activeTl = null; }
    });
    activeTl = tl;

    const frontSlot = makeSlot(0, total, cfg, spread);
    const smoothBounce = 'elastic.out(0.45, 0.72)';

    // 1. Swing previous back card out to the left side behind the stack
    tl.to(backEl, {
      x: -cfg.arcX * 0.9,
      y: cfg.arcY * 0.7,
      z: frontSlot.z - 40,
      scale: 0.96,
      skewY: frontSlot.skewY,
      rotateY: 22,
      rotateZ: -9,
      opacity: 1,
      filter: 'brightness(0.95) blur(0.0px)',
      duration: 0.24,
      ease: 'power2.out'
    }, 0);

    // 2. Step existing cards back one 3D slot
    rest.forEach((idx, i) => {
      const el = cardEls[idx];
      const slot = makeSlot(i + 1, total, cfg, spread);
      tl.set(el, { zIndex: slot.zIndex }, 0.14);
      tl.to(el, {
        x: slot.x,
        y: slot.y,
        z: slot.z,
        scale: slot.scale,
        skewY: slot.skewY,
        rotateY: 0,
        rotateZ: 0,
        opacity: slot.opacity,
        filter: formatSlotFilter(slot),
        duration: 0.8,
        ease: smoothBounce
      }, 0.05 + i * 0.035);
    });

    // 3. Promote to front zIndex and spring cleanly to center
    tl.set(backEl, { zIndex: frontSlot.zIndex }, 0.24);
    tl.to(backEl, {
      x: frontSlot.x,
      y: frontSlot.y,
      z: frontSlot.z,
      scale: frontSlot.scale,
      skewY: frontSlot.skewY,
      rotateY: 0,
      rotateZ: 0,
      opacity: frontSlot.opacity,
      filter: formatSlotFilter(frontSlot),
      duration: 0.62,
      ease: smoothBounce
    }, 0.24);
  }

  function jumpToProject(targetIdx) {
    if (order.length < 2 || order[0] === targetIdx) return;
    const posInOrder = order.indexOf(targetIdx);
    if (posInOrder === -1) return;

    if (posInOrder === 1) {
      swapNext(1);
      return;
    }
    if (posInOrder === order.length - 1) {
      swapPrev();
      return;
    }

    finishActiveTimeline();
    const cfg = getCardSwapConfig();
    const total = order.length;
    const spread = isStageHovered ? cfg.hoverSpread : 0;
    order = [...order.slice(posInOrder), ...order.slice(0, posInOrder)];
    syncFrontClasses();
    renderSpotlight();

    if (typeof gsap === 'undefined') {
      order.forEach((idx, slotIdx) => placeCardNow(cardEls[idx], makeSlot(slotIdx, total, cfg, spread)));
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => { activeTl = null; }
    });
    activeTl = tl;

    order.forEach((idx, slotIdx) => {
      const el = cardEls[idx];
      const slot = makeSlot(slotIdx, total, cfg, spread);
      tl.set(el, { zIndex: slot.zIndex }, 0);
      tl.to(el, {
        x: slot.x,
        y: slot.y,
        z: slot.z,
        scale: slot.scale,
        skewY: slot.skewY,
        rotateY: 0,
        rotateZ: slot.rotateZ,
        opacity: slot.opacity,
        filter: formatSlotFilter(slot),
        duration: 0.86,
        ease: 'elastic.out(0.45, 0.72)'
      }, slotIdx * 0.03);
    });
  }

  function resetSwapTimer() {
    if (swapIntervalId) {
      clearInterval(swapIntervalId);
      swapIntervalId = null;
    }
    if (filteredProjects.length <= 1) return;

    swapIntervalId = setInterval(() => {
      const modalOpen = modalOverlay && modalOverlay.classList.contains('active');
      if (!dragState.active && !isHoverPaused && !isManualPaused && !modalOpen && !document.hidden) {
        swapNext(1);
      }
    }, 2570);
  }

  function getProjectIcon(category) {
    const primary = Array.isArray(category) ? category[0] : category;
    if (primary === 'major') return 'bx-radar';
    if (primary === 'iot') return 'bx-chip';
    if (primary === 'app') return 'bx-mobile-alt';
    return 'bx-globe';
  }

  function renderProjects(filter = 'all') {
    if (!swapContainer || !spotlightPanel) return;

    finishActiveTimeline();
    dragState.active = false;
    swapContainer.innerHTML = '';

    filteredProjects = filter === 'all'
      ? projectsData
      : projectsData.filter(p => Array.isArray(p.category) ? p.category.includes(filter) : p.category === filter);

    cardEls = [];
    order = filteredProjects.map((_, i) => i);

    const cfg = getCardSwapConfig();
    const total = filteredProjects.length;
    const spread = isStageHovered ? cfg.hoverSpread : 0;

    filteredProjects.forEach((p, i) => {
      const card = document.createElement('div');
      card.className = `swap-project-card${i === 0 ? ' is-front' : ''}`;
      card.setAttribute('data-id', p.id);
      card.setAttribute('data-idx', String(i));

      const numStr = String(i + 1).padStart(2, '0');
      const iconClass = getProjectIcon(p.category);
      card.innerHTML = `
        <div class="swap-card-header">
          <div class="swap-card-header-left">
            <span class="swap-card-icon"><i class="bx ${iconClass}"></i></span>
            <h3 class="swap-card-title">${p.title}</h3>
          </div>
          <span class="swap-card-index">#${numStr}</span>
        </div>
        <div class="swap-card-img-wrap">
          <img src="${p.image}" alt="${p.title}" class="swap-card-img" loading="lazy" draggable="false">
        </div>
      `;

      card.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        if (order[0] !== i) return;
        finishActiveTimeline();

        dragState.active = true;
        dragState.cardIdx = i;
        dragState.pointerId = e.pointerId;
        dragState.startX = e.clientX;
        dragState.startY = e.clientY;
        dragState.lastX = e.clientX;
        dragState.lastY = e.clientY;
        dragState.lastTime = performance.now();
        dragState.vx = 0;
        dragState.vy = 0;
        dragState.dx = 0;
        dragState.dy = 0;
        dragState.moved = false;

        card.classList.add('is-dragging');
        try { card.setPointerCapture(e.pointerId); } catch (_) { }
      });

      card.addEventListener('click', () => {
        if (suppressCardClick) {
          suppressCardClick = false;
          return;
        }
        if (order[0] !== i) {
          jumpToProject(i);
          resetSwapTimer();
        }
      });

      swapContainer.appendChild(card);
      cardEls.push(card);
      placeCardNow(card, makeSlot(i, total, cfg, spread));
    });

    syncFrontClasses();
    renderSpotlight();
    resetSwapTimer();
  }

  window.addEventListener('pointermove', (e) => {
    if (!dragState.active) return;
    const frontEl = cardEls[dragState.cardIdx];
    if (!frontEl) return;

    const now = performance.now();
    const dt = Math.max(1, now - dragState.lastTime);
    dragState.vx = (e.clientX - dragState.lastX) / dt;
    dragState.vy = (e.clientY - dragState.lastY) / dt;
    dragState.lastX = e.clientX;
    dragState.lastY = e.clientY;
    dragState.lastTime = now;

    dragState.dx = e.clientX - dragState.startX;
    dragState.dy = e.clientY - dragState.startY;
    if (Math.hypot(dragState.dx, dragState.dy) > 6) {
      dragState.moved = true;
    }

    const rotZ = Math.max(-16, Math.min(16, dragState.dx * 0.065));
    const rotY = Math.max(-20, Math.min(20, -dragState.dx * 0.08));

    if (typeof gsap !== 'undefined') {
      gsap.set(frontEl, {
        x: dragState.dx,
        y: dragState.dy,
        z: 32,
        rotateY: rotY,
        rotateZ: rotZ,
        scale: 1.02,
        overwrite: true
      });

      // Subtly pull next card forward as front card is dragged away
      if (order.length > 1) {
        const cfg = getCardSwapConfig();
        const total = order.length;
        const spread = isStageHovered ? cfg.hoverSpread : 0;
        const nextEl = cardEls[order[1]];
        const s0 = makeSlot(0, total, cfg, spread);
        const s1 = makeSlot(1, total, cfg, spread);
        const pull = Math.min(1, Math.hypot(dragState.dx, dragState.dy) / 145) * 0.72;
        gsap.set(nextEl, {
          x: s1.x + (s0.x - s1.x) * pull,
          y: s1.y + (s0.y - s1.y) * pull,
          z: s1.z + (s0.z - s1.z) * pull,
          scale: s1.scale + (s0.scale - s1.scale) * pull,
          skewY: s1.skewY,
          rotateZ: s1.rotateZ + (s0.rotateZ - s1.rotateZ) * pull,
          filter: `brightness(${(s1.brightness + (s0.brightness - s1.brightness) * pull).toFixed(3)}) blur(0.0px)`,
          overwrite: true
        });
      }
    }
  });

  function handleDragEnd() {
    if (!dragState.active) return;
    const cardIdx = dragState.cardIdx;
    const frontEl = cardEls[cardIdx];
    const { dx, dy, vx, vy, moved, pointerId } = dragState;

    dragState.active = false;
    dragState.cardIdx = -1;
    dragState.pointerId = null;
    if (frontEl) {
      frontEl.classList.remove('is-dragging');
      if (pointerId !== null) {
        try { frontEl.releasePointerCapture(pointerId); } catch (_) { }
      }
    }

    if (!moved) {
      if (filteredProjects[cardIdx]) {
        openProjectModal(filteredProjects[cardIdx]);
      }
      return;
    }

    // Prevent the browser's trailing click event after drag from reversing the swap
    suppressCardClick = true;
    setTimeout(() => { suppressCardClick = false; }, 120);

    const dragDist = Math.hypot(dx, dy);
    const dragSpeed = Math.hypot(vx, vy);
    const shouldFling = dragDist > 72 || dragSpeed > 0.42;

    if (shouldFling && order.length > 1) {
      const dir = dx !== 0 ? (dx > 0 ? 1 : -1) : (vx >= 0 ? 1 : -1);
      const rot = Math.max(-16, Math.min(16, dx * 0.065));
      swapNext(dir, dx, dy, rot);
      resetSwapTimer();
    } else if (typeof gsap !== 'undefined' && frontEl) {
      const cfg = getCardSwapConfig();
      const total = order.length;
      const spread = isStageHovered ? cfg.hoverSpread : 0;
      const frontSlot = makeSlot(0, total, cfg, spread);
      gsap.to(frontEl, {
        x: frontSlot.x,
        y: frontSlot.y,
        z: frontSlot.z,
        scale: frontSlot.scale,
        skewY: frontSlot.skewY,
        rotateY: 0,
        rotateZ: frontSlot.rotateZ,
        duration: 0.72,
        ease: 'elastic.out(0.45, 0.72)',
        overwrite: true
      });
      if (order.length > 1) {
        const s1 = makeSlot(1, total, cfg, spread);
        gsap.to(cardEls[order[1]], {
          x: s1.x,
          y: s1.y,
          z: s1.z,
          scale: s1.scale,
          skewY: s1.skewY,
          rotateZ: s1.rotateZ,
          filter: formatSlotFilter(s1),
          duration: 0.68,
          ease: 'elastic.out(0.45, 0.72)',
          overwrite: true
        });
      }
    }
  }

  window.addEventListener('pointerup', handleDragEnd);
  window.addEventListener('pointercancel', handleDragEnd);

  // 3D Depth, Hover Spread (0.12) & Cursor Parallax (0.5) on CardSwap Stage
  if (swapStage && swapContainer) {
    swapStage.addEventListener('mouseenter', () => {
      isStageHovered = true;
      isHoverPaused = true;
    });

    swapStage.addEventListener('mousemove', (e) => {
      if (dragState.active || typeof gsap === 'undefined' || (activeTl && activeTl.isActive())) return;
      const rect = swapStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      const cfg = getCardSwapConfig();
      const total = order.length;
      const pStrength = cfg.parallax;

      gsap.to(swapContainer, {
        rotateY: nx * 5 * pStrength,
        rotateX: -ny * 3.5 * pStrength,
        duration: 0.45,
        ease: 'power2.out',
        overwrite: 'auto'
      });

      order.forEach((idx, depth) => {
        if (depth === 0) return;
        const slot = makeSlot(depth, total, cfg, cfg.hoverSpread);
        gsap.to(cardEls[idx], {
          x: slot.x + nx * Math.min(depth, 5) * 6 * pStrength,
          y: slot.y + ny * Math.min(depth, 5) * 4.5 * pStrength,
          duration: 0.45,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      });
    });

    swapStage.addEventListener('mouseleave', () => {
      isStageHovered = false;
      isHoverPaused = false;
      if (typeof gsap === 'undefined') return;

      gsap.to(swapContainer, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.55,
        ease: 'power2.out',
        overwrite: 'auto'
      });

      if (dragState.active || (activeTl && activeTl.isActive())) return;
      const cfg = getCardSwapConfig();
      const total = order.length;
      order.forEach((idx, depth) => {
        if (depth === 0) return;
        const slot = makeSlot(depth, total, cfg, 0);
        gsap.to(cardEls[idx], {
          x: slot.x,
          y: slot.y,
          duration: 0.55,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      });
    });
  }

  // Pause CardSwap when hovering the spotlight panel too
  if (spotlightPanel) {
    spotlightPanel.addEventListener('mouseenter', () => {
      isHoverPaused = true;
    });
    spotlightPanel.addEventListener('mouseleave', () => {
      isHoverPaused = false;
    });
  }

  // Reposition stack cleanly on viewport resize
  let swapResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(swapResizeTimer);
    swapResizeTimer = setTimeout(() => {
      if (swapContainer && typeof gsap !== 'undefined') {
        gsap.set(swapContainer, { clearProps: 'transform' });
      }
      if (cardEls.length === 0) return;
      finishActiveTimeline();
      const cfg = getCardSwapConfig();
      const total = order.length;
      order.forEach((idx, slotIdx) => {
        placeCardNow(cardEls[idx], makeSlot(slotIdx, total, cfg));
      });
      syncFrontClasses();
    }, 120);
  });

  if (filterBtns) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderProjects(btn.getAttribute('data-filter'));
      });
    });
  }

  renderProjects();

  // --- 7. SKILLS LOGO LOOP SCROLL HANDLER ---
  const skillBars = document.querySelectorAll('.skill-bar');
  if (skillBars.length > 0) {
    const animateSkills = () => {
      skillBars.forEach(bar => {
        const rect = bar.getBoundingClientRect();
        if (rect.top < window.innerHeight - 50) {
          const val = bar.getAttribute('data-val');
          bar.style.width = `${val}%`;
        }
      });
    };
    window.addEventListener('scroll', animateSkills);
  }

  // --- 8. CONTACT FORM SUBMISSION (WHATSAPP REDIRECT) ---
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;

      const nameInput = document.getElementById('form-name');
      const emailInput = document.getElementById('form-email');
      const typeSelect = document.getElementById('form-type');
      const messageInput = document.getElementById('form-message');

      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const projectType = typeSelect && typeSelect.selectedIndex >= 0
        ? typeSelect.options[typeSelect.selectedIndex].text.trim()
        : '';
      const message = messageInput ? messageInput.value.trim() : '';

      const whatsappNumber = '916282939647';
      const customMessage = [
        'Hello Vaishnav!',
        '',
        `*Name:* ${name}`,
        `*Email:* ${email}`,
        `*Project Type:* ${projectType}`,
        '',
        '*Message:*',
        message
      ].join('\n');

      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(customMessage)}`;

      btn.innerHTML = `<i class="bx bxl-whatsapp"></i> Redirecting to WhatsApp...`;

      // Open synchronously on user submit to avoid popup blockers; redirect same tab if blocked
      const popup = window.open(whatsappUrl, '_blank', 'noopener');
      if (!popup) {
        window.location.href = whatsappUrl;
      }

      setTimeout(() => {
        btn.innerHTML = `<i class="bx bx-check-circle"></i> Redirected to WhatsApp!`;
        btn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
        contactForm.reset();
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.background = '';
        }, 4000);
      }, 600);
    });
  }

  // ==========================================================================
  // REACTBITS TEXT ANIMATION ENGINES
  // 1. BlurText Heading Reveal
  // 2. ScrollReveal Paragraph Illumination
  // ==========================================================================

  // --- 9. REACTBITS BLUR TEXT ANIMATION FOR HEADINGS ---
  function initBlurText() {
    const headings = document.querySelectorAll('.section-title, .hero-card-name, .browser-preview-title, .footer-logo');
    headings.forEach(heading => {
      if (heading.dataset.blurTextInit) return;
      heading.dataset.blurTextInit = 'true';

      const nodes = Array.from(heading.childNodes);
      const newContent = document.createDocumentFragment();

      nodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent;
          const words = text.split(/(\s+)/);
          words.forEach(word => {
            if (word.trim().length === 0) {
              newContent.appendChild(document.createTextNode(word));
            } else {
              const span = document.createElement('span');
              span.className = 'blur-text-word';
              span.textContent = word;
              newContent.appendChild(span);
            }
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = node.cloneNode(false);
          const words = node.textContent.split(/(\s+)/);
          words.forEach(word => {
            if (word.trim().length === 0) {
              clone.appendChild(document.createTextNode(word));
            } else {
              const span = document.createElement('span');
              span.className = 'blur-text-word';
              span.textContent = word;
              clone.appendChild(span);
            }
          });
          newContent.appendChild(clone);
        }
      });

      heading.innerHTML = '';
      heading.appendChild(newContent);

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const wordSpans = heading.querySelectorAll('.blur-text-word');
            wordSpans.forEach((span, idx) => {
              setTimeout(() => {
                span.classList.add('is-visible');
              }, idx * 60);
            });
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });

      observer.observe(heading);
    });
  }
  initBlurText();

  // --- 10. REACTBITS SCROLL REVEAL ANIMATION FOR TEXT PARAGRAPHS ---
  function initScrollReveal() {
    const textElements = document.querySelectorAll('.section-subtitle, .hero-description, .about-bio-text p, .browser-preview-desc, .service-desc, .project-desc, .timeline-desc');

    textElements.forEach(el => {
      if (el.dataset.scrollRevealInit) return;
      el.dataset.scrollRevealInit = 'true';

      const words = el.textContent.split(/(\s+)/);
      el.innerHTML = '';

      words.forEach(word => {
        if (word.trim().length === 0) {
          el.appendChild(document.createTextNode(word));
        } else {
          const span = document.createElement('span');
          span.className = 'scroll-reveal-word';
          span.textContent = word;
          el.appendChild(span);
        }
      });
    });

    const scrollWords = document.querySelectorAll('.scroll-reveal-word');

    function animateScrollReveal() {
      const windowHeight = window.innerHeight;
      scrollWords.forEach(wordSpan => {
        const rect = wordSpan.getBoundingClientRect();
        if (rect.top < windowHeight * 0.88 && rect.bottom > 0) {
          wordSpan.classList.add('is-active');
        } else if (rect.top >= windowHeight * 0.88) {
          wordSpan.classList.remove('is-active');
        }
      });
    }

    window.addEventListener('scroll', animateScrollReveal);
    animateScrollReveal();
  }
  initScrollReveal();

  // --- 11. REACTBITS STROKE TEXT ANIMATION FOR HERO (VAISHNAV C) ---
  function initStrokeText() {
    const heroTitle = document.getElementById('hero-stroke-text');
    if (!heroTitle) return;

    const text = heroTitle.getAttribute('data-text') || 'VAISHNAV C';
    const characters = Array.from(text);

    const svgNS = "http://www.w3.org/2000/svg";
    const rawId = Math.random().toString(36).substring(2, 9);
    const wipeId = `stroke-text-wipe-${rawId}`;

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "stroke-text__svg");
    svg.setAttribute("aria-hidden", "true");

    const defs = document.createElementNS(svgNS, "defs");

    // ClipPath for wipe fill effect
    const clipPath = document.createElementNS(svgNS, "clipPath");
    clipPath.setAttribute("id", wipeId);
    clipPath.setAttribute("clipPathUnits", "userSpaceOnUse");

    const wipeRect = document.createElementNS(svgNS, "rect");
    wipeRect.setAttribute("x", "0");
    wipeRect.setAttribute("y", "0");
    wipeRect.setAttribute("width", "0");
    wipeRect.setAttribute("height", "200");
    clipPath.appendChild(wipeRect);
    defs.appendChild(clipPath);

    // Cyan to Violet Stroke Gradient
    const strokeGrad = document.createElementNS(svgNS, "linearGradient");
    strokeGrad.setAttribute("id", `stroke-grad-${rawId}`);
    strokeGrad.setAttribute("x1", "0%");
    strokeGrad.setAttribute("y1", "0%");
    strokeGrad.setAttribute("x2", "100%");
    strokeGrad.setAttribute("y2", "0%");

    const stop1 = document.createElementNS(svgNS, "stop");
    stop1.setAttribute("offset", "0%");
    stop1.setAttribute("stop-color", "#00f2ff");

    const stop2 = document.createElementNS(svgNS, "stop");
    stop2.setAttribute("offset", "100%");
    stop2.setAttribute("stop-color", "#8a2be2");

    strokeGrad.appendChild(stop1);
    strokeGrad.appendChild(stop2);
    defs.appendChild(strokeGrad);

    // White to Cyan Fill Gradient
    const fillGrad = document.createElementNS(svgNS, "linearGradient");
    fillGrad.setAttribute("id", `fill-grad-${rawId}`);
    fillGrad.setAttribute("x1", "0%");
    fillGrad.setAttribute("y1", "0%");
    fillGrad.setAttribute("x2", "100%");
    fillGrad.setAttribute("y2", "0%");

    const fStop1 = document.createElementNS(svgNS, "stop");
    fStop1.setAttribute("offset", "0%");
    fStop1.setAttribute("stop-color", "#ffffff");

    const fStop2 = document.createElementNS(svgNS, "stop");
    fStop2.setAttribute("offset", "70%");
    fStop2.setAttribute("stop-color", "#f8fafc");

    const fStop3 = document.createElementNS(svgNS, "stop");
    fStop3.setAttribute("offset", "100%");
    fStop3.setAttribute("stop-color", "#00f2ff");

    fillGrad.appendChild(fStop1);
    fillGrad.appendChild(fStop2);
    fillGrad.appendChild(fStop3);
    defs.appendChild(fillGrad);

    svg.appendChild(defs);

    // Stroke Text Element
    const strokeTextElem = document.createElementNS(svgNS, "text");
    strokeTextElem.setAttribute("class", "stroke-text__stroke");
    strokeTextElem.setAttribute("x", "0");
    strokeTextElem.setAttribute("y", "68");
    strokeTextElem.setAttribute("fill", "none");
    strokeTextElem.setAttribute("stroke", `url(#stroke-grad-${rawId})`);
    strokeTextElem.setAttribute("stroke-width", "2.2");
    strokeTextElem.setAttribute("stroke-linejoin", "round");
    strokeTextElem.setAttribute("stroke-linecap", "round");
    strokeTextElem.setAttribute("font-size", "72");
    strokeTextElem.setAttribute("font-weight", "900");
    strokeTextElem.setAttribute("letter-spacing", "-1.5");

    // Fill Text Element
    const fillTextElem = document.createElementNS(svgNS, "text");
    fillTextElem.setAttribute("class", "stroke-text__fill");
    fillTextElem.setAttribute("x", "0");
    fillTextElem.setAttribute("y", "68");
    fillTextElem.setAttribute("fill", `url(#fill-grad-${rawId})`);
    fillTextElem.setAttribute("stroke", "none");
    fillTextElem.setAttribute("font-size", "72");
    fillTextElem.setAttribute("font-weight", "900");
    fillTextElem.setAttribute("letter-spacing", "-1.5");
    fillTextElem.setAttribute("clip-path", `url(#${wipeId})`);

    const strokeSpans = [];
    const fillSpans = [];

    characters.forEach((char) => {
      const sSpan = document.createElementNS(svgNS, "tspan");
      sSpan.textContent = char === ' ' ? '\u00A0' : char;
      strokeTextElem.appendChild(sSpan);
      strokeSpans.push(sSpan);

      const fSpan = document.createElementNS(svgNS, "tspan");
      fSpan.textContent = char === ' ' ? '\u00A0' : char;
      fillTextElem.appendChild(fSpan);
      fillSpans.push(fSpan);
    });

    svg.appendChild(strokeTextElem);
    svg.appendChild(fillTextElem);

    heroTitle.innerHTML = '';
    heroTitle.appendChild(svg);

    const setupAnimation = () => {
      let bbox;
      try {
        bbox = strokeTextElem.getBBox();
      } catch (e) {
        bbox = { x: 0, y: -20, width: 700, height: 140 };
      }

      if (!bbox || !bbox.width) return;

      const pad = 15;
      const x = Math.floor(bbox.x - pad);
      const y = Math.floor(bbox.y - pad);
      const w = Math.ceil(bbox.width + pad * 2);
      const h = Math.ceil(bbox.height + pad * 2);

      svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
      wipeRect.setAttribute("x", `${x}`);
      wipeRect.setAttribute("y", `${y}`);
      wipeRect.setAttribute("height", `${h}`);

      const dash = Math.max(w, 600);

      if (typeof gsap !== 'undefined') {
        gsap.set(strokeSpans, { strokeDasharray: dash, strokeDashoffset: dash });
        gsap.set(wipeRect, { attr: { width: 0 } });

        const tl = gsap.timeline({
          defaults: { overwrite: 'auto' }
        });

        // 1. Draw character outlines with stagger
        tl.to(strokeSpans, {
          strokeDashoffset: 0,
          duration: 1.5,
          ease: 'power2.out',
          stagger: 0.08
        }, 0.2);

        // 2. Flood with fill color using wipe rect clip-path
        tl.to(wipeRect, {
          attr: { width: w },
          duration: 1.0,
          ease: 'power2.inOut'
        }, 1.3);

        // Interactive hover re-trigger
        heroTitle.addEventListener('pointerenter', () => {
          if (!tl.isActive()) {
            tl.restart();
          }
        });
      } else {
        wipeRect.setAttribute("width", `${w}`);
      }
    };

    setTimeout(setupAnimation, 60);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(setupAnimation).catch(() => { });
    }
  }
  initStrokeText();

  // --- 12. SCROLL-DRIVEN TIMELINE LINE & NODE PROGRESS ---
  function initTimelineScroll() {
    const timelinePaths = Array.from(document.querySelectorAll('.timeline-path'));
    if (timelinePaths.length === 0) return;

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const entries = timelinePaths
      .map(path => {
        const items = Array.from(path.querySelectorAll('.timeline-item'));
        const dots = items.map(item => item.querySelector('.timeline-dot')).filter(Boolean);
        if (items.length === 0 || dots.length === 0) return null;

        let track = path.querySelector('.timeline-track');
        if (!track) {
          track = document.createElement('div');
          track.className = 'timeline-track';
          track.setAttribute('aria-hidden', 'true');
          const fill = document.createElement('div');
          fill.className = 'timeline-track-fill';
          track.appendChild(fill);
          path.insertBefore(track, path.firstChild);
        }

        const entry = {
          path,
          items,
          dots,
          startY: 28,
          spanY: 200,
          thresholds: items.map(() => 0),
          current: reducedMotion ? 1 : 0,
          target: reducedMotion ? 1 : 0
        };

        if (reducedMotion) {
          path.style.setProperty('--timeline-progress', '1');
          path.style.setProperty('--timeline-tip-scale', '0');
          items.forEach(item => item.classList.add('is-active'));
        }

        return entry;
      })
      .filter(Boolean);

    if (entries.length === 0) return;

    const measureAll = () => {
      entries.forEach(entry => {
        const pathRect = entry.path.getBoundingClientRect();
        const centers = entry.dots.map(dot => {
          const r = dot.getBoundingClientRect();
          return r.top + r.height * 0.5 - pathRect.top;
        });

        const firstY = centers[0];
        const lastY = centers[centers.length - 1];
        const spanY = Math.max(1, lastY - firstY);

        entry.startY = firstY;
        entry.spanY = spanY;
        entry.path.style.setProperty('--track-top', `${firstY.toFixed(1)}px`);
        entry.path.style.setProperty('--track-height', `${spanY.toFixed(1)}px`);

        entry.thresholds = centers.map(c => (centers.length === 1 ? 0 : (c - firstY) / spanY));
      });
    };

    measureAll();
    if (reducedMotion) {
      window.addEventListener('resize', measureAll);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const updateTargets = () => {
      const triggerY = window.innerHeight * 0.68;
      entries.forEach(entry => {
        const rect = entry.path.getBoundingClientRect();
        const trackTopInView = rect.top + entry.startY;
        entry.target = Math.max(0, Math.min(1, (triggerY - trackTopInView) / entry.spanY));
      });
    };

    const tick = now => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-14 * dt);

      updateTargets();
      let needsMore = false;

      entries.forEach(entry => {
        const diff = entry.target - entry.current;
        if (Math.abs(diff) > 0.0015) {
          entry.current += diff * alpha;
          needsMore = true;
        } else {
          entry.current = entry.target;
        }

        entry.path.style.setProperty('--timeline-progress', entry.current.toFixed(4));
        entry.path.style.setProperty(
          '--timeline-tip-scale',
          entry.current > 0.012 && entry.current < 0.99 ? '1' : '0'
        );

        entry.items.forEach((item, idx) => {
          const reached = entry.current > 0.004 && entry.current + 0.015 >= entry.thresholds[idx];
          item.classList.toggle('is-active', reached);
        });
      });

      if (needsMore) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        measureAll();
        scheduleUpdate();
      });
      entries.forEach(entry => ro.observe(entry.path));
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureAll();
        scheduleUpdate();
      });
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener(
      'resize',
      () => {
        measureAll();
        scheduleUpdate();
      },
      { passive: true }
    );

    scheduleUpdate();
  }
  initTimelineScroll();

});

