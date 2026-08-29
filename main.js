/* ====================================================
   SolarTrack — Interactive Logic & Animations
   ==================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ══════════════════════════════════════════════════
  // NAVBAR — Scroll effects
  // ══════════════════════════════════════════════════
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('nav-toggle');
  const navLinksContainer = document.getElementById('nav-links');

  // Scroll — add .scrolled class
  function handleNavScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }
  window.addEventListener('scroll', handleNavScroll, { passive: true });

  // Mobile hamburger toggle
  navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('open');
    navLinksContainer.classList.toggle('open');
  });

  // ══════════════════════════════════════════════════
  // HERO PARTICLES — Ambient floating dots
  // ══════════════════════════════════════════════════
  const particlesContainer = document.getElementById('hero-particles');
  const particleCount = 30;

  for (let i = 0; i < particleCount; i++) {
    const p = document.createElement('div');
    p.classList.add('hero-particle');
    p.style.left = Math.random() * 100 + '%';
    p.style.bottom = -(Math.random() * 20) + '%';
    p.style.animationDelay = Math.random() * 8 + 's';
    p.style.animationDuration = (6 + Math.random() * 6) + 's';
    p.style.width = p.style.height = (2 + Math.random() * 3) + 'px';
    particlesContainer.appendChild(p);
  }

  // ══════════════════════════════════════════════════
  // COUNTER ANIMATION — Hero stats
  // ══════════════════════════════════════════════════
  const statNums = document.querySelectorAll('.hero-stat-num');
  let statsCounted = false;

  function animateCounters() {
    if (statsCounted) return;
    statsCounted = true;

    statNums.forEach(el => {
      const target = parseInt(el.dataset.count);
      const duration = 1800;
      const startTime = performance.now();

      function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased);
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  // Start counters when hero is visible
  const heroObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounters();
        heroObserver.disconnect();
      }
    });
  }, { threshold: 0.3 });

  const heroSection = document.getElementById('hero');
  if (heroSection) heroObserver.observe(heroSection);

  // ══════════════════════════════════════════════════
  // SCROLL REVEAL — Fade-in sections
  // ══════════════════════════════════════════════════
  const reveals = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  reveals.forEach(el => revealObserver.observe(el));

  // ══════════════════════════════════════════════════
  // INTERACTIVE SOLAR SIMULATION — Canvas
  // ══════════════════════════════════════════════════
  const canvas = document.getElementById('sim-canvas');
  const ctx = canvas.getContext('2d');
  const slider = document.getElementById('sim-time-slider');
  const fixedValEl = document.getElementById('sim-fixed-val');
  const trackingValEl = document.getElementById('sim-tracking-val');
  const gainValEl = document.getElementById('sim-gain-val');

  // ── Weather Simulator Data & Logic ──────────────────
  let currentWeather = 'sunny';
  const weatherData = {
    'sunny': {
      title: 'Optimal Direct Sunlight Mode',
      desc: 'LDR sensors detect high direct beam radiation. Servos actively maintain a 90° perpendicular angle with peak 1000 W/m² irradiance.',
      icon: '☀️',
      irr: '1000 W/m²',
      mode: 'Active Tracking',
      irrFactor: 1.0,
      windSpeed: '12 km/h'
    },
    'cloudy': {
      title: 'Diffuse Radiation Adaptation Mode',
      desc: 'Thick cloud cover scatters direct rays. LDR averaging algorithm adjusts panel to catch diffuse ambient light across the hemisphere.',
      icon: '⛅',
      irr: '550 W/m²',
      mode: 'Diffuse Mode',
      irrFactor: 0.55,
      windSpeed: '24 km/h'
    },
    'storm': {
      title: '🛡️ Gale Wind Safeguard: Stow Mode Activated',
      desc: 'High wind velocity detected (>65 km/h). Smart tracker automatically overrides sun tracking and flattens panel to 0° horizontal to prevent motor and structural damage.',
      icon: '⛈️',
      irr: '180 W/m²',
      mode: 'Safe 0° Stow',
      irrFactor: 0.20,
      windSpeed: '82 km/h (Gale)'
    },
    'dust': {
      title: '🧹 Self-Cleaning Angle: Dust Shedding Mode',
      desc: 'Dust & sand accumulation alert. Actuators tilt panels to steep 60° angle to shed particulate matter and maximize rainwash cleaning efficiency.',
      icon: '🏜️',
      irr: '720 W/m²',
      mode: 'Clean 60° Tilt',
      irrFactor: 0.72,
      windSpeed: '35 km/h'
    }
  };

  function setWeatherCondition(weather) {
    if (!weatherData[weather]) return;
    currentWeather = weather;

    // Update active preset buttons
    document.querySelectorAll('.weather-btn').forEach(btn => {
      if (btn.getAttribute('data-weather') === weather) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update banner text & telemetry
    const data = weatherData[weather];
    const wsIcon = document.getElementById('ws-icon');
    const wsTitle = document.getElementById('ws-title');
    const wsDesc = document.getElementById('ws-desc');
    const wsIrr = document.getElementById('ws-irr');
    const wsMode = document.getElementById('ws-mode');

    if (wsIcon) wsIcon.textContent = data.icon;
    if (wsTitle) wsTitle.textContent = data.title;
    if (wsDesc) wsDesc.textContent = data.desc;
    if (wsIrr) wsIrr.textContent = data.irr;
    if (wsMode) wsMode.textContent = data.mode;

    drawSim(parseFloat(slider.value));
  }
  window.setWeatherCondition = setWeatherCondition;

  // High-DPI canvas
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return; // Skip if hidden
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    drawSim(parseFloat(slider.value));
  }

  // Sim parameters
  function drawSim(timePercent) {
    const W = canvas.getBoundingClientRect().width;
    const H = canvas.getBoundingClientRect().height;
    if (W === 0 || H === 0) return; // Skip if hidden
    const bodyStyles = getComputedStyle(document.body);
    const wInfo = weatherData[currentWeather] || weatherData['sunny'];

    ctx.clearRect(0, 0, W, H);

    // --- Sky gradient ---
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    const t = timePercent / 100; // 0 = sunrise, 0.5 = noon, 1 = sunset

    if (currentWeather === 'storm') {
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.7, '#1e293b');
      skyGrad.addColorStop(1, '#334155');
    } else if (currentWeather === 'dust') {
      skyGrad.addColorStop(0, '#78350f');
      skyGrad.addColorStop(0.5, '#b45309');
      skyGrad.addColorStop(1, '#d97706');
    } else if (currentWeather === 'cloudy') {
      skyGrad.addColorStop(0, '#334155');
      skyGrad.addColorStop(0.6, '#64748b');
      skyGrad.addColorStop(1, '#94a3b8');
    } else {
      if (t < 0.2) {
        skyGrad.addColorStop(0, '#1a1a3e');
        skyGrad.addColorStop(1, '#2d1b4e');
      } else if (t < 0.4) {
        skyGrad.addColorStop(0, '#1e3a5f');
        skyGrad.addColorStop(1, '#4a6741');
      } else if (t < 0.6) {
        skyGrad.addColorStop(0, '#1e3a5f');
        skyGrad.addColorStop(1, '#2d5a27');
      } else if (t < 0.8) {
        skyGrad.addColorStop(0, '#2d1b4e');
        skyGrad.addColorStop(1, '#5a3e1b');
      } else {
        skyGrad.addColorStop(0, '#1a1a3e');
        skyGrad.addColorStop(1, '#3e1a1a');
      }
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // --- Sun position (arc path) ---
    const sunRadius = Math.min(W, H) * 0.06;
    const arcCenterX = W / 2;
    const arcCenterY = H * 0.85;
    const arcRadiusX = W * 0.42;
    const arcRadiusY = H * 0.72;
    const angle = Math.PI + t * Math.PI;
    const sunX = arcCenterX + arcRadiusX * Math.cos(angle);
    const sunY = arcCenterY + arcRadiusY * Math.sin(angle);

    // Sun glow
    const glowOpacity = currentWeather === 'sunny' ? 0.35 : (currentWeather === 'cloudy' ? 0.15 : (currentWeather === 'dust' ? 0.2 : 0.05));
    const glowGrad = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.5, sunX, sunY, sunRadius * 5);
    glowGrad.addColorStop(0, `rgba(251, 191, 36, ${glowOpacity})`);
    glowGrad.addColorStop(0.5, `rgba(249, 115, 22, ${glowOpacity * 0.4})`);
    glowGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    // Sun body
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fillStyle = currentWeather === 'storm' ? '#94A3B8' : (currentWeather === 'dust' ? '#F59E0B' : '#FBBF24');
    ctx.fill();

    // Overlays
    if (currentWeather === 'cloudy') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(W * 0.25 + i * (W * 0.2), H * 0.25 + (i % 2) * 20, 45, 0, Math.PI * 2);
        ctx.arc(W * 0.29 + i * (W * 0.2), H * 0.2 + (i % 2) * 20, 60, 0, Math.PI * 2);
        ctx.arc(W * 0.35 + i * (W * 0.2), H * 0.25 + (i % 2) * 20, 40, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (currentWeather === 'storm') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 35; i++) {
        const rx = (i * 24 + timePercent * 15) % W;
        const ry = (i * 37) % (H * 0.75);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 24);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.fillText('💨 82 km/h WIND DETECTED — SAFE STOW MODE (0°)', W / 2, 30);
    } else if (currentWeather === 'dust') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.25)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.arc((i * 31 + timePercent * 10) % W, (i * 47) % (H * 0.75), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#D97706';
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.fillText('🧹 DUST SHEDDING ANGLE ACTIVE (60° TILT)', W / 2, 30);
    }

    const groundY = H * 0.75;
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
    const groundC1 = bodyStyles.getPropertyValue('--ground-bg-1').trim() || '#A7F3D0';
    const groundC2 = bodyStyles.getPropertyValue('--ground-bg-2').trim() || '#34D399';
    groundGrad.addColorStop(0, groundC1);
    groundGrad.addColorStop(1, groundC2);
    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.15, groundY - 15, W * 0.3, groundY);
    ctx.quadraticCurveTo(W * 0.45, groundY + 10, W * 0.55, groundY - 5);
    ctx.quadraticCurveTo(W * 0.7, groundY - 20, W * 0.85, groundY);
    ctx.quadraticCurveTo(W * 0.95, groundY + 5, W, groundY);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const panelBaseY = groundY + 5;
    const fixedPanelX = W * 0.3;
    const trackingPanelX = W * 0.7;
    const panelWidth = Math.min(W * 0.12, 80);
    const panelHeight = panelWidth * 0.15;
    const poleHeight = panelWidth * 0.4;
    const pivotY = panelBaseY - poleHeight;

    const sunAngleFixed = Math.atan2(sunY - pivotY, sunX - fixedPanelX);
    const sunAngleTracking = Math.atan2(sunY - pivotY, sunX - trackingPanelX);
    const fixedAngle = -Math.PI / 8;

    let trackingAngle;
    if (currentWeather === 'storm') {
      trackingAngle = 0;
    } else if (currentWeather === 'dust') {
      trackingAngle = -Math.PI / 3;
    } else {
      trackingAngle = sunAngleTracking + Math.PI / 2;
    }

    if (sunY < groundY && currentWeather !== 'storm') {
      ctx.save();
      ctx.globalAlpha = currentWeather === 'sunny' ? 0.2 : 0.08;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.lineTo(fixedPanelX, pivotY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.lineTo(trackingPanelX, pivotY); ctx.stroke();
      ctx.restore();
    }

    function drawPanel(x, y, angle, label, isTracking) {
      const pivotX = x;
      const poleC = bodyStyles.getPropertyValue('--canvas-pole-color').trim() || '#64748B';
      
      ctx.strokeStyle = isTracking ? '#FBBF24' : poleC;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(pivotX, pivotY); ctx.stroke();

      ctx.beginPath(); ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2);
      ctx.fillStyle = isTracking ? '#FBBF24' : poleC;
      ctx.fill();

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angle);
      
      const panelGrad = ctx.createLinearGradient(-panelWidth / 2, 0, panelWidth / 2, 0);
      if (isTracking) {
        if (currentWeather === 'storm') {
          panelGrad.addColorStop(0, '#EF4444'); panelGrad.addColorStop(1, '#DC2626');
        } else {
          panelGrad.addColorStop(0, '#1E3A5F'); panelGrad.addColorStop(1, '#2563EB');
        }
      } else {
        panelGrad.addColorStop(0, '#1E293B'); panelGrad.addColorStop(1, '#334155');
      }
      
      ctx.fillStyle = panelGrad;
      ctx.fillRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);
      ctx.restore();

      const labelC = bodyStyles.getPropertyValue('--canvas-label-color').trim() || '#0F2D24';
      ctx.fillStyle = labelC;
      ctx.font = `600 ${Math.max(11, W * 0.014)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 22);
    }

    const trackLabel = currentWeather === 'storm' ? '🛡️ Stow Mode (0°)' : (currentWeather === 'dust' ? '🧹 Clean Tilt (60°)' : '🔄 Tracking Panel');
    drawPanel(fixedPanelX, panelBaseY, fixedAngle, '🔒 Fixed Panel', false);
    drawPanel(trackingPanelX, panelBaseY, trackingAngle, trackLabel, true);

    function calcEfficiency(panelAngle, panelX) {
      const dx = sunX - panelX;
      const dy = sunY - pivotY;
      const sunAngle = Math.atan2(dy, dx);
      const normalAngle = panelAngle - Math.PI / 2;
      let diff = Math.abs(sunAngle - normalAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      let eff = Math.cos(diff);
      if (eff < 0 || sunY >= groundY) eff = 0;
      return Math.round(eff * 100 * wInfo.irrFactor);
    }

    const fixedEff = calcEfficiency(fixedAngle, fixedPanelX);
    const trackingEff = calcEfficiency(trackingAngle, trackingPanelX);
    const gain = trackingEff - fixedEff;

    fixedValEl.innerHTML = `${fixedEff}<small>%</small>`;
    trackingValEl.innerHTML = `${trackingEff}<small>%</small>`;
    gainValEl.innerHTML = `+${gain >= 0 ? gain : 0}<small>%</small>`;
  }
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
    const groundC1 = bodyStyles.getPropertyValue('--ground-bg-1').trim() || '#A7F3D0';
    const groundC2 = bodyStyles.getPropertyValue('--ground-bg-2').trim() || '#34D399';
    groundGrad.addColorStop(0, groundC1);
    groundGrad.addColorStop(1, groundC2);
    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    // Rolling hills
    ctx.quadraticCurveTo(W * 0.15, groundY - 15, W * 0.3, groundY);
    ctx.quadraticCurveTo(W * 0.45, groundY + 10, W * 0.55, groundY - 5);
    ctx.quadraticCurveTo(W * 0.7, groundY - 20, W * 0.85, groundY);
    ctx.quadraticCurveTo(W * 0.95, groundY + 5, W, groundY);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // --- Calculate sun angle from panels ---
    const panelBaseY = groundY + 5;

    // Angle of sun relative to each panel position
    const fixedPanelX = W * 0.3;
    const trackingPanelX = W * 0.7;
    const panelWidth = Math.min(W * 0.12, 80);
    const panelHeight = panelWidth * 0.15;
    const poleHeight = panelWidth * 0.4;

    const pivotY = panelBaseY - poleHeight;

    // Sun angle relative to each panel position
    const sunAngleFixed = Math.atan2(sunY - pivotY, sunX - fixedPanelX);
    const sunAngleTracking = Math.atan2(sunY - pivotY, sunX - trackingPanelX);

    // Fixed panel angle (static at -25 degrees from horizontal, facing slightly East/left)
    const fixedAngle = -Math.PI / 8;

    // Tracking panel rotates to face the sun perfectly
    const trackingAngle = sunAngleTracking + Math.PI / 2;

    // --- Draw light rays to panels ---
    if (sunY < groundY) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);

      // Ray to fixed panel
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(fixedPanelX, panelBaseY - poleHeight);
      ctx.stroke();

      // Ray to tracking panel
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(trackingPanelX, panelBaseY - poleHeight);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.restore();
    }

    // --- Draw panels ---
    function drawPanel(x, y, angle, label, isTracking) {
      const pivotX = x;
      const pivotY = y - poleHeight;

      // Pole
      const poleC = bodyStyles.getPropertyValue('--canvas-pole-color').trim() || '#64748B';
      ctx.strokeStyle = isTracking ? '#FBBF24' : poleC;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(pivotX, pivotY);
      ctx.stroke();

      // Base
      ctx.beginPath();
      ctx.moveTo(x - panelWidth * 0.3, y);
      ctx.lineTo(x + panelWidth * 0.3, y);
      ctx.stroke();

      // Pivot joint
      const jointC = bodyStyles.getPropertyValue('--canvas-pole-color').trim() || '#64748B';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2);
      ctx.fillStyle = isTracking ? '#FBBF24' : jointC;
      ctx.fill();

      // Panel
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angle);

      // Panel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(-panelWidth / 2 + 2, -panelHeight / 2 + 2, panelWidth, panelHeight);

      // Panel body
      const panelGrad = ctx.createLinearGradient(-panelWidth / 2, 0, panelWidth / 2, 0);
      if (isTracking) {
        panelGrad.addColorStop(0, '#1E3A5F');
        panelGrad.addColorStop(1, '#2563EB');
      } else {
        panelGrad.addColorStop(0, '#1E293B');
        panelGrad.addColorStop(1, '#334155');
      }
      ctx.fillStyle = panelGrad;
      ctx.fillRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);

      // Panel border
      ctx.strokeStyle = isTracking ? 'rgba(251, 191, 36, 0.5)' : 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);

      // Grid lines on panel
      ctx.strokeStyle = isTracking ? 'rgba(251, 191, 36, 0.15)' : 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 0.5;
      const cellCount = 6;
      for (let i = 1; i < cellCount; i++) {
        const lx = -panelWidth / 2 + (panelWidth / cellCount) * i;
        ctx.beginPath();
        ctx.moveTo(lx, -panelHeight / 2);
        ctx.lineTo(lx, panelHeight / 2);
        ctx.stroke();
      }

      ctx.restore();

      // Label
      const labelC = bodyStyles.getPropertyValue('--canvas-label-color').trim() || '#0F2D24';
      ctx.fillStyle = labelC;
      ctx.font = `600 ${Math.max(11, W * 0.014)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 22);
    }

    drawPanel(fixedPanelX, panelBaseY, fixedAngle, '🔒 Fixed Panel', false);
    drawPanel(trackingPanelX, panelBaseY, trackingAngle, '🔄 Tracking Panel', true);

    // --- Calculate efficiency ---
    // Efficiency based on angle between sun direction and panel normal
    function calcEfficiency(panelAngle, panelX) {
      const pivotY = panelBaseY - poleHeight;
      const dx = sunX - panelX;
      const dy = sunY - pivotY;
      const sunAngle = Math.atan2(dy, dx);

      // Panel normal (perpendicular to panel surface)
      const normalAngle = panelAngle - Math.PI / 2;

      // Angle between sun direction and panel normal
      let diff = Math.abs(sunAngle - normalAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;

      // Cosine efficiency (0 to 1)
      let eff = Math.cos(diff);
      if (eff < 0) eff = 0;

      // Also factor in if sun is below horizon
      if (sunY >= groundY) eff = 0;

      return Math.round(eff * 100);
    }

    const fixedEff = calcEfficiency(fixedAngle, fixedPanelX);
    const trackingEff = calcEfficiency(trackingAngle, trackingPanelX);
    const gain = trackingEff - fixedEff;

    fixedValEl.innerHTML = `${fixedEff}<small>%</small>`;
    trackingValEl.innerHTML = `${trackingEff}<small>%</small>`;
    gainValEl.innerHTML = `+${gain >= 0 ? gain : 0}<small>%</small>`;

    // --- Labels on canvas ---
    // "Sun Path" arc
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(arcCenterX, arcCenterY, arcRadiusX, arcRadiusY, 0, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // E/W labels
    ctx.fillStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.font = `500 ${Math.max(10, W * 0.012)}px Outfit, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('East ☀️', W * 0.05, groundY - 10);
    ctx.textAlign = 'right';
    ctx.fillText('☀️ West', W * 0.95, groundY - 10);
    ctx.textAlign = 'center';
    ctx.fillText('Noon', W * 0.5, H * 0.08);
  }

  slider.addEventListener('input', () => {
    drawSim(parseFloat(slider.value));
  });

  // Also support canvas drag
  let isDragging = false;
  canvas.addEventListener('mousedown', () => { isDragging = true; });
  canvas.addEventListener('mouseup', () => { isDragging = false; });
  canvas.addEventListener('mouseleave', () => { isDragging = false; });
  canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    slider.value = pct;
    drawSim(pct);
  });

  // Touch support
  canvas.addEventListener('touchstart', (e) => { isDragging = true; e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', () => { isDragging = false; });
  canvas.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    slider.value = pct;
    drawSim(pct);
    e.preventDefault();
  }, { passive: false });

  // Initial draw + resize
  window.addEventListener('resize', resizeCanvas);
  // Delay initial draw slightly for layout
  setTimeout(resizeCanvas, 100);

  // ── Tabbed SPA View Switcher Logic ──────────────────
  const pageGroups = {
    'hero': ['#hero', '#intro'],
    'how-it-works': ['#how-it-works', '#interactive-components', '#simulation'],
    'types': ['#types'],
    'impact': ['#impact'],
    'agrivoltaics': ['#agrivoltaics']
  };

  function resolvePageKey(hash) {
    if (!hash) return 'hero';
    const targetId = '#' + hash;
    for (const [key, selectors] of Object.entries(pageGroups)) {
      if (selectors.includes(targetId)) {
        return key;
      }
    }
    return 'hero';
  }

  function showPage(pageKey) {
    if (!pageGroups[pageKey]) pageKey = 'hero';

    // 1. Hide all pages by adding .hidden-page
    Object.keys(pageGroups).forEach(key => {
      pageGroups[key].forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.classList.add('hidden-page');
      });
    });

    // 2. Reveal active page
    pageGroups[pageKey].forEach(selector => {
      const el = document.querySelector(selector);
      if (el) el.classList.remove('hidden-page');
    });

    // 3. Highlight active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href').replace('#', '');
      const targetKey = href === 'hero' ? 'hero' : href;
      
      if (targetKey === pageKey) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // 4. Reset scroll
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 5. Refresh animations & canvas
    if (typeof AOS !== 'undefined' && AOS.refresh) {
      setTimeout(() => {
        AOS.refresh();
      }, 50);
    }

    // 6. Re-initialize simulation canvas if now visible
    if (pageKey === 'how-it-works' && typeof resizeCanvas === 'function') {
      setTimeout(resizeCanvas, 100);
    }
  }

  // Intercept all local hash links (nav links, CTA buttons, logo)
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const hash = href.replace('#', '');
        const pageKey = resolvePageKey(hash);
        
        history.pushState(null, null, href);
        showPage(pageKey);
        
        // Close mobile menu if open
        const navToggle = document.getElementById('nav-toggle');
        const mobileMenu = document.getElementById('nav-links');
        if (navToggle && navToggle.classList.contains('open')) {
          navToggle.classList.remove('open');
          mobileMenu.classList.remove('open');
        }
      }
    });
  });

  // Handle direct link entry or hash change
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '') || 'hero';
    showPage(resolvePageKey(hash));
  });

  // Initial load
  const initialHash = window.location.hash.replace('#', '') || 'hero';
  showPage(resolvePageKey(initialHash));

  // ══════════════════════════════════════════════════
  // SCROLL INDICATOR — hide on scroll
  // ══════════════════════════════════════════════════
  const scrollIndicator = document.getElementById('scroll-indicator');
  let scrollIndicatorHidden = false;

  function handleScrollIndicator() {
    if (!scrollIndicatorHidden && window.scrollY > 100) {
      scrollIndicator.style.opacity = '0';
      scrollIndicator.style.transform = 'translateX(-50%) translateY(20px)';
      scrollIndicatorHidden = true;
    }
  }
  window.addEventListener('scroll', handleScrollIndicator, { passive: true });

  // ══════════════════════════════════════════════════
  // ADVANCED CHATBOT WIDGET LOGIC & GEMINI INTEGRATION
  // ══════════════════════════════════════════════════
  const chatbotContainer = document.getElementById('chatbot-container');
  const chatbotToggle = document.getElementById('chatbot-toggle');
  const chatbotWindow = document.getElementById('chatbot-window');
  const chatbotClose = document.getElementById('chatbot-close');
  const chatbotForm = document.getElementById('chatbot-form');
  const chatbotInput = document.getElementById('chatbot-input');
  const chatbotBody = document.getElementById('chatbot-body');
  const chatbotNudge = document.getElementById('chatbot-nudge');
  const nudgeText = document.getElementById('nudge-text');
  
  // Settings elements
  const settingsToggle = document.getElementById('chatbot-settings-toggle');
  const settingsPanel = document.getElementById('chatbot-settings-panel');
  const apiKeyInput = document.getElementById('chatbot-api-key');
  const saveKeyBtn = document.getElementById('chatbot-save-key-btn');

  // Load saved key from local storage
  let savedApiKey = localStorage.getItem('solartrack_gemini_key') || '';
  if (savedApiKey && apiKeyInput) {
    apiKeyInput.value = savedApiKey;
  }

  function setBotState(state) {
    if (!chatbotContainer) return;
    chatbotContainer.classList.remove('state-idle', 'state-processing', 'state-speaking');
    chatbotContainer.classList.add(`state-${state}`);
  }
  window.setBotState = setBotState;

  function openSolarBotChat() {
    if (chatbotWindow) chatbotWindow.classList.add('open');
    if (chatbotNudge) chatbotNudge.classList.remove('active');
    if (chatbotInput) chatbotInput.focus();
  }
  window.openSolarBotChat = openSolarBotChat;

  function dismissNudge() {
    if (chatbotNudge) chatbotNudge.classList.remove('active');
  }
  window.dismissNudge = dismissNudge;

  // Proactive Nudge Controller
  const nudgeMessages = [
    "Curious about your Solar ROI? Ask me! ☀️",
    "Want to see how dual-axis tracking saves 40%? 💡",
    "Need Arduino hardware specs & wiring? 🤖",
    "Ask about Agrivoltaics crop farming! 🌾",
    "See how Gale Wind Stow Mode safeguards panels! 🛡️"
  ];
  let nudgeIdx = 0;

  setTimeout(() => {
    if (chatbotWindow && !chatbotWindow.classList.contains('open') && chatbotNudge) {
      chatbotNudge.classList.add('active');
    }
  }, 3500);

  setInterval(() => {
    if (chatbotWindow && !chatbotWindow.classList.contains('open') && chatbotNudge && chatbotNudge.classList.contains('active') && nudgeText) {
      nudgeIdx = (nudgeIdx + 1) % nudgeMessages.length;
      nudgeText.style.opacity = '0';
      setTimeout(() => {
        nudgeText.textContent = nudgeMessages[nudgeIdx];
        nudgeText.style.opacity = '1';
      }, 300);
    }
  }, 8000);

  // Toggle chat window open/close
  if (chatbotToggle) {
    chatbotToggle.addEventListener('click', () => {
      if (chatbotWindow) {
        chatbotWindow.classList.toggle('open');
        if (chatbotWindow.classList.contains('open')) {
          dismissNudge();
          if (chatbotInput) chatbotInput.focus();
        }
      }
    });
  }

  if (chatbotClose) {
    chatbotClose.addEventListener('click', () => {
      if (chatbotWindow) chatbotWindow.classList.remove('open');
      if (settingsPanel) settingsPanel.classList.remove('open');
    });
  }

  // Toggle Settings Panel
  if (settingsToggle) {
    settingsToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (settingsPanel) settingsPanel.classList.toggle('open');
    });
  }

  // Save API Key
  if (saveKeyBtn) {
    saveKeyBtn.addEventListener('click', () => {
      const enteredKey = (apiKeyInput ? apiKeyInput.value.trim() : '');
      localStorage.setItem('solartrack_gemini_key', enteredKey);
      savedApiKey = enteredKey;
      if (settingsPanel) settingsPanel.classList.remove('open');
      
      if (enteredKey) {
        appendMessage("🔑 **System:** Gemini API Key saved successfully! Live Gemini responses are now active.", "bot");
      } else {
        appendMessage("🔑 **System:** API Key removed. Reverting to automated project answers.", "bot");
      }
    });
  }

  // Append a message to the chat body
  function appendMessage(text, sender) {
    if (!chatbotBody) return;
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('chat-message', `${sender}-message`);
    
    let formattedText = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n• /g, '<br>• ')
      .replace(/\n\d+\. /g, (match) => '<br>' + match.trim() + ' ');
      
    messageDiv.innerHTML = formattedText;
    
    chatbotBody.appendChild(messageDiv);
    chatbotBody.scrollTop = chatbotBody.scrollHeight;
    return messageDiv;
  }

  // Get offline response based on user input (fallback)
  function getOfflineResponse(userMsg) {
    const msg = userMsg.toLowerCase().trim();

    if (msg.includes('roi') || msg.includes('saving') || msg.includes('cost') || msg.includes('payback') || msg.includes('calculate')) {
      return "☀️ **Solar ROI & Payback Analysis**:\n\n• **Energy Yield Gain**: Dual-axis trackers generate **+35% to +40%** more kWh annually than fixed arrays.\n• **Land Savings**: Requires **30% less land** for identical megawatt capacity.\n• **Payback Period**: Reduced by **2.2 years** due to extended morning and late-afternoon peak electricity harvesting at top utility rates!";
    }
    if (msg.includes('how it works') || msg.includes('mechanism') || msg.includes('hardware') || msg.includes('arduino') || msg.includes('sensor') || msg.includes('ldr') || msg.includes('motor') || msg.includes('spec')) {
      return "🔧 **Hardware Architecture & Mechanism**:\n\n1. **Sensors**: 4x Light Dependent Resistors (LDRs) arranged in cross-quadrants with divider shields.\n2. **Microcontroller**: Arduino UNO / Nano sampling ADC analog differential voltages.\n3. **Actuation**: Metal-gear servo motors (MG996R) adjusting Azimuth (0°–180°) and Altitude (15°–75°).\n4. **Algorithm**: Error threshold differential tracking with 5-second hysteresis to eliminate motor chatter.";
    }
    if (msg.includes('efficiency') || msg.includes('increase') || msg.includes('yield') || msg.includes('output') || msg.includes('gain') || msg.includes('single') || msg.includes('dual') || msg.includes('compare')) {
      return "📊 **Tracker Comparison Matrix**:\n\n• **Fixed Tilt (0-Axis)**: Baseline (0% gain), static angle, prone to off-peak cosine loss.\n• **Single-Axis (1-Axis)**: Rotates East ↔ West, delivers **+25% to 30%** extra energy.\n• **Dual-Axis (2-Axis)**: Full 3D tracking (East ↔ West + North ↔ South), delivers **+35% to 40%** peak energy output!";
    }
    if (msg.includes('environment') || msg.includes('carbon') || msg.includes('land') || msg.includes('grid') || msg.includes('co2') || msg.includes('footprint') || msg.includes('sustainable')) {
      return "🌿 **Environmental Impact Summary**:\n\n1. **Carbon Offset**: Offsets **1,850 kg CO₂ per kW** installed over lifecycle.\n2. **Grid Balance**: Flattens the 'duck curve' by supplying steady solar generation during high 8-10 AM and 4-6 PM grid demand peaks.\n3. **Land Efficiency**: 30% reduction in land footprint preserves local biodiversity.";
    }
    if (msg.includes('agri') || msg.includes('farm') || msg.includes('irrigation') || msg.includes('pump') || msg.includes('crop') || msg.includes('maharashtra') || msg.includes('india')) {
      return "🌾 **Agrivoltaics in Maharashtra, India**:\n\n• Dual-land synergy: Co-locating crops (onions, tomatoes, leafy greens) directly under tracking panels.\n• Shading reduces soil evaporation by **30%**, saving groundwater.\n• Solar electricity generated directly powers **micro-irrigation and drip pumps**!";
    }
    if (msg.includes('storm') || msg.includes('wind') || msg.includes('stow') || msg.includes('dust') || msg.includes('safeguard')) {
      return "🛡️ **Smart Mechanical Safeguards**:\n\n• **Gale Wind Stow Mode**: When wind speeds exceed 65 km/h, tracker rotates panel flat to **0° horizontal** to eliminate wind drag and prevent torque failure.\n• **Dust Shedding Angle**: Panel tilts to **60° steep angle** to shake off sand and optimize natural rainwash cleaning!";
    }
    if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey') || msg.includes('greetings')) {
      return "Hello! I'm **SolarBot 🤖**. I'm here to assist you with Smart Solar Tracking, engineering hardware, ROI calculations, and Environmental Studies!";
    }

    return null;
  }

  async function processUserMessage(userText) {
    appendMessage(userText, 'user');
    if (chatbotInput) chatbotInput.value = '';

    setBotState('processing');

    const typingIndicator = document.createElement('div');
    typingIndicator.classList.add('typing-indicator');
    typingIndicator.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
    chatbotBody.appendChild(typingIndicator);
    chatbotBody.scrollTop = chatbotBody.scrollHeight;

    if (!savedApiKey) {
      const offlineResp = getOfflineResponse(userText);
      if (offlineResp) {
        setTimeout(() => {
          typingIndicator.remove();
          appendMessage(offlineResp, 'bot');
          setBotState('idle');
        }, 600 + Math.random() * 300);
        return;
      }
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText, apiKey: savedApiKey })
      });

      const data = await response.json();
      typingIndicator.remove();

      if (data.response) {
        appendMessage(data.response, 'bot');
      } else {
        throw new Error('No response');
      }
      setBotState('idle');
    } catch {
      typingIndicator.remove();
      const offlineResp = getOfflineResponse(userText);
      appendMessage(offlineResp || "I'm **SolarBot**, specialized strictly in Smart Solar Tracking Systems and renewable energy! Try asking me about LDR sensors, ROI calculations, efficiency gains, environmental benefits, or Agrivoltaics in Maharashtra.", 'bot');
      setBotState('idle');
    }
  }

  if (chatbotForm) {
    chatbotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const userText = chatbotInput ? chatbotInput.value.trim() : '';
      if (!userText) return;
      processUserMessage(userText);
    });
  }

  function handleQuickChip(query) {
    processUserMessage(query);
  }
  window.handleQuickChip = handleQuickChip;

    // 2. Efficiency
    if (msg.includes('efficiency') || msg.includes('increase') || msg.includes('yield') || msg.includes('output') || msg.includes('gain') || msg.includes('more energy')) {
      return "Compared to fixed panels, solar tracking increases efficiency significantly:\n\n• **Single-Axis Trackers** rotate daily (East-to-West) and gain **+25% to 30%** efficiency.\n• **Dual-Axis Trackers** rotate daily and adjust seasonally (North-to-South), yielding **+35% to 40%** efficiency!";
    }

    // 3. Environmental Impact
    if (msg.includes('environment') || msg.includes('carbon') || msg.includes('land') || msg.includes('grid') || msg.includes('co2') || msg.includes('footprint') || msg.includes('sustainable')) {
      return "Solar tracking promotes sustainability in 3 key ways:\n\n1. **Land Conservation:** Generating more power per panel means we need 30% less land to produce the same energy.\n2. **Grid Stability:** By capturing morning and late-afternoon sun, trackers create a steady power curve matching consumer usage.\n3. **Carbon Offset:** Maximizing panel output improves the overall lifecycle carbon offset of solar manufacturing!";
    }

    // 4. Agrivoltaics / Agriculture
    if (msg.includes('agri') || msg.includes('farm') || msg.includes('irrigation') || msg.includes('pump') || msg.includes('crop') || msg.includes('maharashtra') || msg.includes('india')) {
      return "In places like **Maharashtra, India**, smart trackers are vital for **Agrivoltaics** (co-locating crops underneath solar panels). Trackers tilt to provide optimal shading to protect crops and reduce soil water evaporation by 30%, while generating enough extra power to run micro-irrigation pumps!";
    }

    // 5. Greetings
    if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey') || msg.includes('greetings')) {
      return "Hello! I'm **SolarBot**. How can I help you with your Smart Solar Tracking System project today?";
    }

    return null; // Standard fallback needed
  }

  // Handle Form Submission
  chatbotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userText = chatbotInput.value.trim();
    if (!userText) return;

    // Display user message
    appendMessage(userText, 'user');
    chatbotInput.value = '';

    // Show typing indicator
    showTypingIndicator();

    // 1. Try local offline response first if there is NO api key
    if (!savedApiKey) {
      const offlineResp = getOfflineResponse(userText);
      if (offlineResp) {
        setTimeout(() => {
          removeTypingIndicator();
          appendMessage(offlineResp, 'bot');
        }, 600 + Math.random() * 400);
        return;
      }
    }

    // 2. Make API Call to Flask backend
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userText,
          apiKey: savedApiKey
        })
      });

      const data = await response.json();
      removeTypingIndicator();

      if (data.response) {
        appendMessage(data.response, 'bot');
      } else {
        throw new Error('No response in data');
      }

    } catch (err) {
      removeTypingIndicator();
      
      // If server is not reachable or errored, output local fallback response
      const offlineResp = getOfflineResponse(userText);
      if (offlineResp) {
        appendMessage(offlineResp, 'bot');
      } else {
        appendMessage(
          "I'm **SolarBot**, specialized strictly in Smart Solar Tracking Systems and renewable energy! Try asking me about LDR sensors, efficiency gains, environmental benefits, or Agrivoltaics in Maharashtra. \n\n*Configure Gemini in the settings ⚙️ for advanced live responses!*",
          'bot'
        );
      }
    }
  });

  // ══════════════════════════════════════════════════
  // THEME TOGGLE LOGIC
  // ══════════════════════════════════════════════════
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  
  // Load saved theme preference
  const savedTheme = localStorage.getItem('solartrack_theme') || 'light';
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
  }

  themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('solartrack_theme', isDark ? 'dark' : 'light');
    
    // Redraw simulation canvas with the new theme colors
    if (typeof resizeCanvas === 'function') {
      resizeCanvas();
    }
  });

  // ── Interactive Components Logic ───────────────────
  const componentsData = {
    'comp-panel': {
      title: 'Solar Panel',
      subtitle: 'Energy Generation Unit',
      purpose: 'Converts sunlight into electrical energy.',
      role: 'Provides the electrical energy generated from sunlight.',
      signalPaths: ['active-shaft-servo-panel'],
      elementsToShow: ['sun-rays']
    },
    'comp-ldr': {
      title: 'LDR Sensor',
      subtitle: 'Light Intensity Detector',
      purpose: 'Detects the intensity of light.',
      role: 'Helps determine the direction of maximum sunlight so the panel can track the sun.',
      signalPaths: ['active-wire-ldr-left', 'active-wire-ldr-right'],
      elementsToShow: ['ldr-rays']
    },
    'comp-servo': {
      title: 'Servo Motor',
      subtitle: 'Position Actuator',
      purpose: 'Controls the physical movement/rotation of the solar panel.',
      role: 'Rotates the panel according to the signals received from the Arduino.',
      signalPaths: ['active-wire-indigo-servo', 'active-wire-arduino-servo', 'active-shaft-servo-panel']
    },
    'comp-arduino': {
      title: 'Arduino UNO',
      subtitle: 'Microcontroller Brain',
      purpose: 'Acts as the main controller.',
      role: 'Reads the LDR sensor values, processes the data, and controls the servo motor.',
      signalPaths: ['active-wire-ldr-left', 'active-wire-ldr-right', 'active-wire-arduino-servo']
    }
  };

  const svgEl = document.querySelector('.solar-system-svg');
  const interactiveParts = document.querySelectorAll('.interactive-part');
  const labelTriggers = document.querySelectorAll('.svg-label-trigger');
  const detailsCard = document.getElementById('details-card');

  const defaultDetailsHTML = `
    <div class="details-content-wrapper">
      <div>
        <div class="details-header">
          <div class="details-title-wrap">
            <span class="details-subtitle">System Overview</span>
            <h3>Solar Tracker Anatomy</h3>
          </div>
        </div>
        <div class="details-body">
          <div class="details-section">
            <div class="details-section-title">Description</div>
            <div class="details-section-body">
              Click on any component in the engineering diagram (like the Solar Panel, LDR Sensors, Servo Motor, or Arduino UNO) to view its purpose, functional role, and real-time connectivity within the overall tracking system.
            </div>
          </div>
          <div class="details-section">
            <div class="details-section-title">How Interactivity Works</div>
            <div class="details-section-body">
              Hovering over a component highlights it visually. Clicking updates this card dynamically and simulates signal flow wires in the schematic, showing how data and power transfer across the device.
            </div>
          </div>
        </div>
      </div>
      <div class="details-footer">
        <div class="flow-chart-title">Component Relationship Flow</div>
        <div class="flow-chart">
          <div class="flow-node" data-flow="comp-ldr">LDR Sensors</div>
          <span class="flow-arrow">→</span>
          <div class="flow-node" data-flow="comp-arduino">Arduino UNO</div>
          <span class="flow-arrow">→</span>
          <div class="flow-node" data-flow="comp-servo">Servo Motor</div>
          <span class="flow-arrow">→</span>
          <div class="flow-node" data-flow="comp-panel">Panel Position</div>
        </div>
      </div>
    </div>
  `;

  function selectComponent(compId) {
    if (!compId || !componentsData[compId]) {
      resetComponents();
      return;
    }

    const data = componentsData[compId];

    // 1. Highlight clicked component, dim rest
    if (svgEl) svgEl.classList.add('has-active');
    interactiveParts.forEach(part => {
      if (part.id === compId) {
        part.classList.add('active');
      } else {
        part.classList.remove('active');
      }
    });

    // 2. Highlight matching label trigger
    labelTriggers.forEach(trigger => {
      if (trigger.getAttribute('data-target') === compId) {
        trigger.classList.add('active');
      } else {
        trigger.classList.remove('active');
      }
    });

    // 3. Reset and animate SVG signal paths and toggle elements
    document.querySelectorAll('.signal-path').forEach(path => {
      path.classList.remove('active-signal');
    });

    // Reset toggle elements (rays)
    const ldrRays = document.getElementById('ldr-rays');
    const sunRays = document.getElementById('sun-rays');
    if (ldrRays) ldrRays.style.opacity = '0';
    if (sunRays) sunRays.style.opacity = '0';

    if (data.signalPaths) {
      data.signalPaths.forEach(pathId => {
        const p = document.getElementById(pathId);
        if (p) p.classList.add('active-signal');
      });
    }

    if (data.elementsToShow) {
      data.elementsToShow.forEach(elemId => {
        const el = document.getElementById(elemId);
        if (el) el.style.opacity = '1';
      });
    }

    // 4. Update the Details Panel HTML
    if (detailsCard) {
      detailsCard.innerHTML = `
        <div class="details-content-wrapper">
          <div>
            <div class="details-header">
              <div class="details-title-wrap">
                <span class="details-subtitle">${data.subtitle}</span>
                <h3>${data.title}</h3>
              </div>
              <button class="details-close-btn" id="details-close" aria-label="Reset view">✕</button>
            </div>
            <div class="details-body">
              <div class="details-section">
                <div class="details-section-title">Purpose</div>
                <div class="details-section-body">${data.purpose}</div>
              </div>
              <div class="details-section">
                <div class="details-section-title">Role in the System</div>
                <div class="details-section-body">${data.role}</div>
              </div>
            </div>
          </div>
          <div class="details-footer">
            <div class="flow-chart-title">Component Relationship Flow</div>
            <div class="flow-chart">
              <div class="flow-node ${compId === 'comp-ldr' ? 'active-node' : ''}" data-flow="comp-ldr">LDR Sensors</div>
              <span class="flow-arrow">→</span>
              <div class="flow-node ${compId === 'comp-arduino' ? 'active-node' : ''}" data-flow="comp-arduino">Arduino UNO</div>
              <span class="flow-arrow">→</span>
              <div class="flow-node ${compId === 'comp-servo' ? 'active-node' : ''}" data-flow="comp-servo">Servo Motor</div>
              <span class="flow-arrow">→</span>
              <div class="flow-node ${compId === 'comp-panel' ? 'active-node' : ''}" data-flow="comp-panel">Panel Position</div>
            </div>
          </div>
        </div>
      `;

      // Attach event listener for the dynamic close button
      const closeBtn = document.getElementById('details-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          resetComponents();
        });
      }
    }
  }

  function resetComponents() {
    // Clear SVG active classes
    if (svgEl) svgEl.classList.remove('has-active');
    interactiveParts.forEach(part => part.classList.remove('active'));
    labelTriggers.forEach(trigger => trigger.classList.remove('active'));

    // Reset signal paths & rays
    document.querySelectorAll('.signal-path').forEach(path => path.classList.remove('active-signal'));
    const ldrRays = document.getElementById('ldr-rays');
    const sunRays = document.getElementById('sun-rays');
    if (ldrRays) ldrRays.style.opacity = '0';
    if (sunRays) sunRays.style.opacity = '0';

    // Revert card content
    if (detailsCard) detailsCard.innerHTML = defaultDetailsHTML;
  }

  // Add click handlers on SVG shapes
  interactiveParts.forEach(part => {
    part.addEventListener('click', (e) => {
      e.stopPropagation();
      selectComponent(part.id);
    });

    // Add keyboard trigger for accessibility
    part.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectComponent(part.id);
      }
    });
  });

  // Add click handlers on text labels
  labelTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = trigger.getAttribute('data-target');
      selectComponent(target);
    });
  });

  // Clicking outside components in the SVG or wrapper resets it
  const wrapper = document.querySelector('.components-wrapper');
  if (wrapper) {
    wrapper.addEventListener('click', (e) => {
      if (!e.target.closest('.interactive-part') && !e.target.closest('.svg-label-trigger') && !e.target.closest('#details-card')) {
        resetComponents();
      }
    });
  }

  // ── Carbon Offset Calculator Logic ──────────────────
  const panelsInput = document.getElementById('calc-panels');
  const hoursInput = document.getElementById('calc-hours');
  const valPanels = document.getElementById('val-panels');
  const valHours = document.getElementById('val-hours');
  const tabBtns = document.querySelectorAll('.calc-tab-btn');
  
  const resCO2 = document.getElementById('res-co2');
  const resCoal = document.getElementById('res-coal');
  const resTrees = document.getElementById('res-trees');

  let currentTrackerType = 'single'; // Default: Single-Axis

  // Event listener for inputs
  if (panelsInput && hoursInput) {
    panelsInput.addEventListener('input', () => {
      if (valPanels) valPanels.textContent = panelsInput.value;
      calculateOffsets();
    });

    hoursInput.addEventListener('input', () => {
      if (valHours) valHours.textContent = parseFloat(hoursInput.value).toFixed(1) + ' hrs';
      calculateOffsets();
    });
  }

  // Event listener for tracker type tabs
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTrackerType = btn.getAttribute('data-type');
      calculateOffsets();
    });
  });

  function calculateOffsets() {
    const panels = parseInt(panelsInput.value, 10);
    const hours = parseFloat(hoursInput.value);

    // Power generated = panels * 400W (0.4 kW) * hours/day * 365 days
    const baselineEnergy = panels * 0.4 * hours * 365;

    // Efficiency multipliers
    let multiplier = 1.0;
    if (currentTrackerType === 'single') multiplier = 1.30;
    else if (currentTrackerType === 'dual') multiplier = 1.40;

    const totalEnergy = baselineEnergy * multiplier;

    // CO2 factor = 0.7 kg / kWh
    const co2Saved = totalEnergy * 0.7;

    // Coal factor = 0.45 kg / kWh
    const coalSaved = totalEnergy * 0.45;

    // Trees = CO2 saved / 22 kg/tree/year
    const treesEquivalent = co2Saved / 22;

    // Update the UI with animated counters
    animateValue(resCO2, co2Saved, ' kg/yr');
    animateValue(resCoal, coalSaved, ' kg/yr');
    animateValue(resTrees, treesEquivalent, ' trees', 1);
  }

  function animateValue(element, targetValue, suffix = '', decimals = 0) {
    if (!element) return;
    
    const duration = 400; // ms
    const startValue = parseFloat(element.innerText.replace(/[^0-9.]/g, '')) || 0;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out quad
      const easeProgress = progress * (2 - progress);
      const currentValue = startValue + (targetValue - startValue) * easeProgress;

      if (decimals > 0) {
        element.innerHTML = `${currentValue.toFixed(decimals)}<span style="font-size: 0.85rem; font-weight: 600; color: var(--text-muted); margin-left: 2px;">${suffix}</span>`;
      } else {
        element.innerHTML = `${Math.round(currentValue).toLocaleString()}<span style="font-size: 0.85rem; font-weight: 600; color: var(--text-muted); margin-left: 2px;">${suffix}</span>`;
      }

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }
    
    requestAnimationFrame(update);
  }

  // Initial calculation
  calculateOffsets();

  // ── Video & AI Simulation Modal Logic ──────────────────
  const trackerTypeData = {
    'fixed': {
      title: 'Fixed Tilt Solar Panel (Stationary Baseline)',
      badge: 'Baseline Setup',
      videoId: 'L_q6LRgKp74',
      eff: '0% (Baseline Reference)',
      axis: 'None (Stationary Tilt Angle)',
      use: 'Residential rooftops & weight-constrained spaces',
      simSvg: `
        <div style="text-align: center; width: 100%;">
          <svg viewBox="0 0 500 240" style="max-width: 440px; width: 100%; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.5));">
            <path d="M 50 200 A 200 130 0 0 1 450 200" fill="none" stroke="rgba(251,191,36,0.3)" stroke-width="2" stroke-dasharray="6 6"/>
            <g>
              <circle cx="250" cy="70" r="22" fill="#FBBF24" filter="drop-shadow(0 0 15px #F59E0B)"/>
              <circle cx="250" cy="70" r="30" fill="none" stroke="#FBBF24" stroke-width="1.5" opacity="0.4"/>
            </g>
            <line x1="30" y1="210" x2="470" y2="210" stroke="#34D399" stroke-width="4"/>
            <line x1="250" y1="210" x2="250" y2="150" stroke="#94A3B8" stroke-width="8" stroke-linecap="round"/>
            <line x1="220" y1="210" x2="280" y2="210" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>
            <rect x="170" y="130" width="160" height="22" rx="4" fill="url(#panelGradDark)" stroke="#60A5FA" stroke-width="2" transform="rotate(-20 250 145)"/>
            <defs>
              <linearGradient id="panelGradDark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#1E3A8A"/>
                <stop offset="100%" stop-color="#0284C7"/>
              </linearGradient>
            </defs>
          </svg>
          <p style="margin-top: 14px; font-size: 0.9rem; color: #94A3B8; font-weight: 500;">
            🔒 Fixed position only captures peak direct overhead sun at solar noon, losing valuable morning & evening energy.
          </p>
        </div>
      `
    },
    'single': {
      title: 'Single-Axis Solar Tracker (Daily Rotation)',
      badge: 'High Yield',
      videoId: 'Z6yvWbI8wQ0',
      eff: '+25% to 30% Output',
      axis: 'East ↔ West (Daily Continuous)',
      use: 'Large commercial & utility solar farms',
      simSvg: `
        <div style="text-align: center; width: 100%;">
          <svg viewBox="0 0 500 240" style="max-width: 440px; width: 100%; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.5));">
            <path d="M 50 200 A 200 130 0 0 1 450 200" fill="none" stroke="rgba(251,191,36,0.3)" stroke-width="2" stroke-dasharray="6 6"/>
            <circle cx="250" cy="70" r="22" fill="#FBBF24">
              <animate attributeName="cx" values="100;250;400;250;100" dur="8s" repeatCount="indefinite" />
              <animate attributeName="cy" values="150;70;150;70;150" dur="8s" repeatCount="indefinite" />
            </circle>
            <line x1="30" y1="210" x2="470" y2="210" stroke="#34D399" stroke-width="4"/>
            <line x1="250" y1="210" x2="250" y2="145" stroke="#10B981" stroke-width="8" stroke-linecap="round"/>
            <circle cx="250" cy="145" r="7" fill="#FBBF24"/>
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-35 250 145; 0 250 145; 35 250 145; 0 250 145; -35 250 145" dur="8s" repeatCount="indefinite" />
              <rect x="160" y="134" width="180" height="22" rx="4" fill="url(#singleGradModal)" stroke="#34D399" stroke-width="2.5"/>
              <circle cx="250" cy="130" r="4" fill="#EF4444"/>
            </g>
            <defs>
              <linearGradient id="singleGradModal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#065F46"/>
                <stop offset="100%" stop-color="#10B981"/>
              </linearGradient>
            </defs>
          </svg>
          <p style="margin-top: 14px; font-size: 0.9rem; color: #34D399; font-weight: 600;">
            🔄 Automatically tracks the sun East to West, sustaining 90° angle throughout daylight hours.
          </p>
        </div>
      `
    },
    'dual': {
      title: 'Dual-Axis Solar Tracker (Full 3D Tracking)',
      badge: 'Maximum Yield (Best)',
      videoId: 'J_GgU77jGkM',
      eff: '+35% to 40% Output',
      axis: 'East ↔ West AND North ↔ South (Dual Motor)',
      use: 'High-latitude & concentrated photovoltaic systems',
      simSvg: `
        <div style="text-align: center; width: 100%;">
          <svg viewBox="0 0 500 240" style="max-width: 440px; width: 100%; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.5));">
            <path d="M 50 200 A 200 130 0 0 1 450 200" fill="none" stroke="rgba(251,191,36,0.3)" stroke-width="2" stroke-dasharray="6 6"/>
            <circle cx="250" cy="60" r="24" fill="#F59E0B">
              <animate attributeName="cx" values="120;250;380;250;120" dur="6s" repeatCount="indefinite" />
              <animate attributeName="cy" values="130;50;130;50;130" dur="6s" repeatCount="indefinite" />
            </circle>
            <line x1="30" y1="210" x2="470" y2="210" stroke="#34D399" stroke-width="4"/>
            <rect x="236" y="160" width="28" height="50" rx="4" fill="#475569"/>
            <line x1="250" y1="160" x2="250" y2="135" stroke="#F59E0B" stroke-width="9" stroke-linecap="round"/>
            <circle cx="250" cy="135" r="9" fill="#FBBF24"/>
            <circle cx="250" cy="175" r="5" fill="#3B82F6"/>
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-40 250 135; 5 250 135; 40 250 135; 0 250 135; -40 250 135" dur="6s" repeatCount="indefinite" />
              <rect x="155" y="123" width="190" height="24" rx="5" fill="url(#dualGradModal)" stroke="#F59E0B" stroke-width="2.5"/>
              <circle cx="170" cy="135" r="3.5" fill="#EF4444"/>
              <circle cx="330" cy="135" r="3.5" fill="#EF4444"/>
            </g>
            <defs>
              <linearGradient id="dualGradModal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#78350F"/>
                <stop offset="50%" stop-color="#D97706"/>
                <stop offset="100%" stop-color="#F59E0B"/>
              </linearGradient>
            </defs>
          </svg>
          <p style="margin-top: 14px; font-size: 0.9rem; color: #F59E0B; font-weight: 600;">
            ☀️ Dual motors adjust for daily solar azimuth + seasonal altitude for maximum energy harvest.
          </p>
        </div>
      `
    }
  };

  function openTypeVideo(type) {
    const data = trackerTypeData[type] || trackerTypeData['single'];
    const videoModal = document.getElementById('video-modal');
    const videoModalIframe = document.getElementById('video-modal-iframe');
    const videoModalTitle = document.getElementById('video-modal-title');
    const videoModalBadge = document.getElementById('video-modal-badge');
    const modalStatEff = document.getElementById('modal-stat-eff');
    const modalStatAxis = document.getElementById('modal-stat-axis');
    const modalStatUse = document.getElementById('modal-stat-use');
    const aiSimScreen = document.getElementById('ai-sim-screen');

    if (videoModalTitle) videoModalTitle.textContent = data.title;
    if (videoModalBadge) videoModalBadge.textContent = data.badge;
    if (modalStatEff) modalStatEff.textContent = data.eff;
    if (modalStatAxis) modalStatAxis.textContent = data.axis;
    if (modalStatUse) modalStatUse.textContent = data.use;
    if (aiSimScreen) aiSimScreen.innerHTML = data.simSvg;

    if (videoModalIframe && data.videoId) {
      videoModalIframe.src = `https://www.youtube-nocookie.com/embed/${data.videoId}?autoplay=1&rel=0`;
    }

    switchModalTab('video');

    if (videoModal) {
      videoModal.classList.add('active');
    }
  }

  function closeVideoModal() {
    const videoModal = document.getElementById('video-modal');
    const videoModalIframe = document.getElementById('video-modal-iframe');
    if (videoModal) {
      videoModal.classList.remove('active');
    }
    if (videoModalIframe) {
      videoModalIframe.src = '';
    }
  }

  function switchModalTab(tab) {
    const videoView = document.getElementById('modal-video-view');
    const simView = document.getElementById('modal-sim-view');
    const tabVideo = document.getElementById('v-tab-video');
    const tabSim = document.getElementById('v-tab-sim');

    if (tab === 'video') {
      if (videoView) videoView.classList.add('active');
      if (simView) simView.classList.remove('active');
      if (tabVideo) tabVideo.classList.add('active');
      if (tabSim) tabSim.classList.remove('active');
    } else {
      if (simView) simView.classList.add('active');
      if (videoView) videoView.classList.remove('active');
      if (tabSim) tabSim.classList.add('active');
      if (tabVideo) tabVideo.classList.remove('active');
    }
  }

  // Attach functions to window scope for global accessibility
  window.openTypeVideo = openTypeVideo;
  window.closeVideoModal = closeVideoModal;
  window.switchModalTab = switchModalTab;

  // Event listener backups
  document.querySelectorAll('.type-card, .type-video-btn').forEach(elem => {
    elem.addEventListener('click', (e) => {
      const type = elem.getAttribute('data-type');
      if (type) {
        e.stopPropagation();
        openTypeVideo(type);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    const videoModal = document.getElementById('video-modal');
    if (e.key === 'Escape' && videoModal && videoModal.classList.contains('active')) {
      closeVideoModal();
    }
  });

  // ── Tabbed SPA View Switcher Logic ──────────────────
  const pageGroups = {
    'hero': ['#hero', '#intro'],
    'how-it-works': ['#how-it-works', '#interactive-components', '#simulation'],
    'types': ['#types'],
    'impact': ['#impact'],
    'agrivoltaics': ['#agrivoltaics']
  };

  function resolvePageKey(hash) {
    if (!hash) return 'hero';
    const targetId = '#' + hash;
    for (const [key, selectors] of Object.entries(pageGroups)) {
      if (selectors.includes(targetId)) {
        return key;
      }
    }
    return 'hero';
  }

  function showPage(pageKey) {
    if (!pageGroups[pageKey]) pageKey = 'hero';

    // 1. Hide all pages by adding .hidden-page
    Object.keys(pageGroups).forEach(key => {
      pageGroups[key].forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.classList.add('hidden-page');
      });
    });

    // 2. Reveal active page
    pageGroups[pageKey].forEach(selector => {
      const el = document.querySelector(selector);
      if (el) el.classList.remove('hidden-page');
    });

    // 3. Highlight active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = (link.getAttribute('href') || '').replace('#', '');
      const targetKey = href === 'hero' ? 'hero' : href;
      
      if (targetKey === pageKey) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // 4. Update browser URL cleanly
    try {
      if (window.location.hash !== '#' + pageKey) {
        history.pushState(null, '', '#' + pageKey);
      }
    } catch (e) {}

    // 5. Reset scroll
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 6. Close mobile menu if open
    const navToggle = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('nav-links');
    if (navToggle && navToggle.classList.contains('open')) {
      navToggle.classList.remove('open');
      if (mobileMenu) mobileMenu.classList.remove('open');
    }

    // 7. Refresh animations & canvas
    if (typeof AOS !== 'undefined' && AOS.refresh) {
      setTimeout(() => {
        AOS.refresh();
      }, 60);
    }

    // 8. Re-initialize simulation canvas if now visible
    if (pageKey === 'how-it-works' && typeof resizeCanvas === 'function') {
      setTimeout(resizeCanvas, 100);
    }
  }

  // Make showPage and resolvePageKey global on window immediately
  window.showPage = showPage;
  window.resolvePageKey = resolvePageKey;

  // Intercept all local hash links (nav links, CTA buttons, logo)
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const hash = href.replace('#', '');
        const pageKey = resolvePageKey(hash);
        showPage(pageKey);
      }
    });
  });

  // Handle direct link entry or browser back/forward buttons
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '') || 'hero';
    showPage(resolvePageKey(hash));
  });

  // ── Voice Explainer / Robotic Audio Tour Logic (Web Speech & Audio API) ──
  const audioTourTexts = {
    'hero': "SolarBot online. Welcome to SolarTrack, an Environmental Studies project on Smart Solar Tracking Systems. Unlike stationary solar panels, our intelligent tracking system uses Light Dependent Resistors and servo motors to follow the sun's trajectory from dawn to dusk. This active alignment increases clean energy output by up to 40 percent while requiring 30 percent less land.",
    'how-it-works': "SolarBot telemetry analysis. The solar tracking system operates in three automated stages: Sense, Decide, and Actuate. First, quadrant LDR sensors detect sunlight intensity. Second, an Arduino microcontroller compares differential voltages. Third, high-torque servo motors rotate the panel to maintain a perpendicular 90-degree angle to incoming solar radiation.",
    'types': "SolarBot system comparison. Solar trackers are categorized by their degrees of freedom. Fixed panels have zero movement and serve as our baseline. Single-axis trackers rotate daily from East to West, boosting efficiency by 25 to 30 percent. Dual-axis trackers adjust for both daily rotation and seasonal altitude shifts, yielding the maximum 35 to 40 percent efficiency gain.",
    'impact': "SolarBot environmental assessment. Smart solar tracking accelerates carbon reduction and sustainability. Generating 40 percent more electricity per panel significantly accelerates lifecycle carbon offset payback, prevents thousands of kilograms of coal combustion annually, and provides a balanced morning-to-evening power curve that stabilizes electric grids.",
    'agrivoltaics': "SolarBot agricultural report. Agrivoltaics is the dual-use practice of combining agricultural crops with solar tracking. In regions like Maharashtra, India, smart trackers tilt dynamically to provide cooling shade for shade-tolerant crops like onions and tomatoes, reducing soil evaporation by 30 percent while generating clean electricity to power farm irrigation pumps."
  };

  let currentPlayingSection = null;
  let robotAudioCtx = null;

  function playRobotChirp(type = 'start') {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!robotAudioCtx) robotAudioCtx = new AudioContext();
      if (robotAudioCtx.state === 'suspended') robotAudioCtx.resume();

      const now = robotAudioCtx.currentTime;
      const osc = robotAudioCtx.createOscillator();
      const gain = robotAudioCtx.createGain();
      osc.type = 'sawtooth';

      if (type === 'start') {
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(1800, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(robotAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      } else {
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(450, now + 0.15);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(robotAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    } catch (e) {}
  }

  function stopVoiceSummary() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (currentPlayingSection) {
      playRobotChirp('stop');
    }
    document.querySelectorAll('.voice-tour-badge').forEach(badge => {
      badge.classList.remove('playing');
    });
    currentPlayingSection = null;
  }

  function playVoiceSummary(sectionKey) {
    if (!('speechSynthesis' in window)) {
      alert("Web Speech API is not supported in your browser.");
      return;
    }

    const badge = document.getElementById(`voice-badge-${sectionKey}`);

    if (currentPlayingSection === sectionKey && window.speechSynthesis.speaking) {
      stopVoiceSummary();
      return;
    }

    window.speechSynthesis.cancel();
    document.querySelectorAll('.voice-tour-badge').forEach(b => b.classList.remove('playing'));

    const text = audioTourTexts[sectionKey];
    if (!text) return;

    playRobotChirp('start');

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 0.65;
    utterance.lang = 'en-US';

    const voices = window.speechSynthesis.getVoices();
    const robotVoice = voices.find(v => 
      v.name.toLowerCase().includes('zarvox') || 
      v.name.toLowerCase().includes('trinoids') ||
      v.name.toLowerCase().includes('fred') ||
      v.name.toLowerCase().includes('robot') ||
      (v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Daniel') || v.name.includes('Alex') || v.name.includes('Samantha')))
    );

    if (robotVoice) {
      utterance.voice = robotVoice;
      if (robotVoice.name.toLowerCase().includes('zarvox')) {
        utterance.pitch = 1.0;
        utterance.rate = 1.0;
      }
    }

    utterance.onstart = () => {
      currentPlayingSection = sectionKey;
      if (badge) badge.classList.add('playing');
    };

    utterance.onend = () => {
      playRobotChirp('stop');
      document.querySelectorAll('.voice-tour-badge').forEach(b => b.classList.remove('playing'));
      currentPlayingSection = null;
    };

    utterance.onerror = () => {
      document.querySelectorAll('.voice-tour-badge').forEach(b => b.classList.remove('playing'));
      currentPlayingSection = null;
    };

    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 150);
  }
  window.playVoiceSummary = playVoiceSummary;
  window.stopVoiceSummary = stopVoiceSummary;

  // Stop audio tour on tab switch
  const originalShowPage = window.showPage;
  window.showPage = function(pageKey) {
    stopVoiceSummary();
    if (typeof originalShowPage === 'function') originalShowPage(pageKey);
  };

  // Initial load
  const initialHash = window.location.hash.replace('#', '') || 'hero';
  showPage(resolvePageKey(initialHash));

});



