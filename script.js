/* =========================================================================
   WILL YOU CELEBRATE? — main script
   Organized in small self-contained modules (no external deps).
   ========================================================================= */

(() => {
  "use strict";

  /* ---------------------------------------------------------------------
     0. TINY TWEEN ENGINE  (gsap-like animation with pure JS)
     --------------------------------------------------------------------- */
  const Easing = {
    easeOutCubic: t => 1 - Math.pow(1 - t, 3),
    easeOutBack: t => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    linear: t => t
  };

  /**
   * tween(target, props, duration, easingFn, onUpdate, onComplete)
   * props: { cssProp: [from, to] } — animates plain numeric CSS values.
   */
  function tween(el, props, duration = 600, easing = Easing.easeOutCubic, onComplete) {
    const start = performance.now();
    function frame(now) {
      const p = Math.min((now - start) / duration, 1);
      const e = easing(p);
      for (const key in props) {
        const [from, to] = props[key];
        const val = from + (to - from) * e;
        if (key === "opacity") {
          el.style.opacity = val;
        } else {
          el.style[key] = val + "px";
        }
      }
      if (p < 1) requestAnimationFrame(frame);
      else if (onComplete) onComplete();
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------------
     1. PARTICLE / STARFIELD BACKGROUND
     --------------------------------------------------------------------- */
  const pCanvas = document.getElementById("particle-canvas");
  const pCtx = pCanvas.getContext("2d");
  let particles = [];

  function resizeParticleCanvas() {
    pCanvas.width = window.innerWidth;
    pCanvas.height = window.innerHeight;
  }
  function initParticles() {
    const count = Math.floor((window.innerWidth * window.innerHeight) / 9000);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * pCanvas.width,
      y: Math.random() * pCanvas.height,
      r: Math.random() * 1.6 + 0.4,
      speedY: Math.random() * 0.25 + 0.05,
      twinkle: Math.random() * Math.PI * 2
    }));
  }
  function drawParticles() {
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    for (const s of particles) {
      s.twinkle += 0.02;
      const alpha = 0.4 + Math.sin(s.twinkle) * 0.35;
      pCtx.beginPath();
      pCtx.fillStyle = `rgba(255, 233, 176, ${Math.max(alpha, 0.1)})`;
      pCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      pCtx.fill();
      s.y -= s.speedY;
      if (s.y < -5) { s.y = pCanvas.height + 5; s.x = Math.random() * pCanvas.width; }
    }
    requestAnimationFrame(drawParticles);
  }
  resizeParticleCanvas();
  initParticles();
  drawParticles();
  window.addEventListener("resize", () => { resizeParticleCanvas(); initParticles(); });

  /* ---------------------------------------------------------------------
     2. FLOATING HEARTS
     --------------------------------------------------------------------- */
  const heartsContainer = document.getElementById("hearts-container");
  const HEART_EMOJIS = ["💖", "💕", "❤️", "💗", "💞"];

  function spawnHeart() {
    const heart = document.createElement("span");
    heart.className = "heart";
    heart.textContent = HEART_EMOJIS[Math.floor(Math.random() * HEART_EMOJIS.length)];
    const left = Math.random() * 100;
    const duration = 7 + Math.random() * 6;
    const drift = (Math.random() * 120 - 60) + "px";
    heart.style.left = left + "vw";
    heart.style.fontSize = 1 + Math.random() * 1.4 + "rem";
    heart.style.setProperty("--drift", drift);
    heart.style.animationDuration = duration + "s";
    heartsContainer.appendChild(heart);
    setTimeout(() => heart.remove(), duration * 1000 + 200);
  }
  setInterval(spawnHeart, 650);
  for (let i = 0; i < 6; i++) setTimeout(spawnHeart, i * 300);

  /* ---------------------------------------------------------------------
     3. COUNTDOWN TIMER
     --------------------------------------------------------------------- */
  // Target graduation date — edit this to your real date/time.
  const TARGET_DATE = new Date();
  TARGET_DATE.setDate(TARGET_DATE.getDate() + 5); // defaults to 5 days from now
  TARGET_DATE.setHours(18, 0, 0, 0);

  const elDays = document.getElementById("days");
  const elHours = document.getElementById("hours");
  const elMinutes = document.getElementById("minutes");
  const elSeconds = document.getElementById("seconds");

  function pad(n) { return String(n).padStart(2, "0"); }

  function updateCountdown() {
    const now = new Date();
    let diff = Math.max(0, TARGET_DATE - now);

    const days = Math.floor(diff / 86400000);
    diff -= days * 86400000;
    const hours = Math.floor(diff / 3600000);
    diff -= hours * 3600000;
    const minutes = Math.floor(diff / 60000);
    diff -= minutes * 60000;
    const seconds = Math.floor(diff / 1000);

    elDays.textContent = pad(days);
    elHours.textContent = pad(hours);
    elMinutes.textContent = pad(minutes);
    elSeconds.textContent = pad(seconds);
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ---------------------------------------------------------------------
     4. "NO" BUTTON — INTELLIGENT CURSOR ESCAPE
     --------------------------------------------------------------------- */
  const noBtn = document.getElementById("noBtn");
  const yesBtn = document.getElementById("yesBtn");
  const buttonRow = document.querySelector(".button-row");

  const DODGE_RADIUS = 110; // px — how close the cursor must get before it flees

  function getBoxRect() {
    return buttonRow.getBoundingClientRect();
  }

  function activateDodgeMode() {
    if (noBtn.classList.contains("dodging")) return;
    const rect = noBtn.getBoundingClientRect();
    noBtn.classList.add("dodging");
    noBtn.style.left = rect.left + "px";
    noBtn.style.top = rect.top + "px";
    noBtn.style.width = rect.width + "px";
  }

  function moveNoButtonAwayFrom(clientX, clientY) {
    activateDodgeMode();
    const btnW = noBtn.offsetWidth;
    const btnH = noBtn.offsetHeight;

    // Keep a generous safe margin so the button always stays clearly
    // within the visible background — never clipped at the edges,
    // and never on top of the music toggle in the bottom-right corner.
    const marginX = Math.max(24, window.innerWidth * 0.06);
    const marginY = Math.max(24, window.innerHeight * 0.08);
    const musicSafeZone = 90; // px kept clear around the music toggle

    const minLeft = marginX;
    const maxLeft = window.innerWidth - btnW - marginX;
    const minTop = marginY;
    const maxTop = window.innerHeight - btnH - marginY;

    let newLeft, newTop, attempts = 0;
    do {
      newLeft = minLeft + Math.random() * Math.max(1, maxLeft - minLeft);
      newTop = minTop + Math.random() * Math.max(1, maxTop - minTop);
      attempts++;
    } while (
      attempts < 10 &&
      (
        Math.hypot(newLeft + btnW / 2 - clientX, newTop + btnH / 2 - clientY) < DODGE_RADIUS * 1.3 ||
        (newLeft + btnW > window.innerWidth - musicSafeZone && newTop + btnH > window.innerHeight - musicSafeZone)
      )
    );

    noBtn.style.left = newLeft + "px";
    noBtn.style.top = newTop + "px";
  }

  function proximityCheck(clientX, clientY) {
    const rect = noBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(cx - clientX, cy - clientY);
    if (dist < DODGE_RADIUS) moveNoButtonAwayFrom(clientX, clientY);
  }

  document.addEventListener("mousemove", (e) => proximityCheck(e.clientX, e.clientY));
  noBtn.addEventListener("mouseenter", (e) => moveNoButtonAwayFrom(e.clientX, e.clientY));
  noBtn.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    moveNoButtonAwayFrom(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  // Safety net: if the cursor somehow lands a click anyway, make it flee
  // instead of registering — the button stays on screen but is never "pressable".
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    moveNoButtonAwayFrom(e.clientX, e.clientY);
  });

  // keep the button on-screen if the window resizes
  window.addEventListener("resize", () => {
    if (!noBtn.classList.contains("dodging")) return;
    const rect = noBtn.getBoundingClientRect();
    const marginX = Math.max(24, window.innerWidth * 0.06);
    const marginY = Math.max(24, window.innerHeight * 0.08);
    const maxLeft = window.innerWidth - rect.width - marginX;
    const maxTop = window.innerHeight - rect.height - marginY;
    noBtn.style.left = Math.min(rect.left, Math.max(marginX, maxLeft)) + "px";
    noBtn.style.top = Math.min(rect.top, Math.max(marginY, maxTop)) + "px";
  });

  /* ---------------------------------------------------------------------
     5. BACKGROUND MUSIC (synthesized — no external audio file needed)
     --------------------------------------------------------------------- */
  let audioCtx = null;
  let musicPlaying = false;
  let musicTimer = null;
  const musicToggleBtn = document.getElementById("musicToggle");

  const MELODY = [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 987.77]; // simple celebratory arpeggio (Hz)

  function ensureAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function playNote(freq, time, duration = 0.32) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  // Short triumphant "success" chime — played once, immediately on YES.
  function playSuccessSound(){ensureAudioCtx();const now=audioCtx.currentTime;for(let i=0;i<25;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="square";o.frequency.value=500+Math.random()*1200;g.gain.setValueAtTime(.25,now+i*.03);g.gain.exponentialRampToValueAtTime(.001,now+i*.03+.25);o.connect(g).connect(audioCtx.destination);o.start(now+i*.03);o.stop(now+i*.03+.26);}}

  function playMelodyLoop() {
    ensureAudioCtx();
    const now = audioCtx.currentTime + 0.05;
    const noteGap = 0.34;
    MELODY.forEach((freq, i) => playNote(freq, now + i * noteGap));
    const loopLength = MELODY.length * noteGap * 1000 + 400;
    musicTimer = setTimeout(() => { if (musicPlaying) playMelodyLoop(); }, loopLength);
  }

  function startMusic() {
    if (musicPlaying) return;
    musicPlaying = true;
    musicToggleBtn.textContent = "🔊";
    playMelodyLoop();
  }
  function stopMusic() {
    musicPlaying = false;
    musicToggleBtn.textContent = "🔈";
    clearTimeout(musicTimer);
  }
  musicToggleBtn.addEventListener("click", () => {
    ensureAudioCtx();
    musicPlaying ? stopMusic() : startMusic();
  });

  /* ---------------------------------------------------------------------
     6. CONFETTI
     --------------------------------------------------------------------- */
  const confettiContainer = document.getElementById("confetti-container");
  const CONFETTI_COLORS = ["#ffd166", "#ff6f91", "#fdf6ec", "#a13d78", "#7ee8fa"];
  let confettiActive = false;

  function spawnConfettiPiece() {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    const size = 6 + Math.random() * 8;
    const isCircle = Math.random() > 0.5;
    piece.style.width = size + "px";
    piece.style.height = (isCircle ? size : size * 1.6) + "px";
    piece.style.background = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    piece.style.borderRadius = isCircle ? "50%" : "2px";
    piece.style.left = Math.random() * 100 + "vw";

    confettiContainer.appendChild(piece);

    const fallDuration = 2600 + Math.random() * 2200;
    const rotateEnd = 360 + Math.random() * 720 * (Math.random() > 0.5 ? 1 : -1);
    const driftX = (Math.random() * 200 - 100);

    const anim = piece.animate(
      [
        { transform: `translate(0, 0) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${driftX}px, 110vh) rotate(${rotateEnd}deg)`, opacity: 0.9 }
      ],
      { duration: fallDuration, easing: "cubic-bezier(.4,.2,.6,1)" }
    );
    anim.onfinish = () => piece.remove();
  }

  let confettiInterval = null;
  function startConfetti() {
    if (confettiActive) return;
    confettiActive = true;
    confettiInterval = setInterval(() => {
      for (let i = 0; i < 12; i++) spawnConfettiPiece();
    }, 140);
    // initial burst
    for (let i = 0; i < 250; i++) setTimeout(spawnConfettiPiece, i * 12);
  }
  function stopConfetti() {
    confettiActive = false;
    clearInterval(confettiInterval);
  }

  /* ---------------------------------------------------------------------
     7. CANVAS FIREWORKS
     --------------------------------------------------------------------- */
  const fCanvas = document.getElementById("fireworks-canvas");
  const fCtx = fCanvas.getContext("2d");
  let fwParticles = [];
  let fireworksRunning = false;
  let fireworksAnimId = null;
  let fireworksSpawnTimer = null;

  function resizeFireworksCanvas() {
    fCanvas.width = window.innerWidth;
    fCanvas.height = window.innerHeight;
  }
  resizeFireworksCanvas();
  window.addEventListener("resize", resizeFireworksCanvas);

  function launchFirework() {
    const x = window.innerWidth * (0.15 + Math.random() * 0.7);
    const y = window.innerHeight * (0.2 + Math.random() * 0.35);
    const hue = Math.floor(Math.random() * 360);
    const count = 140 + Math.floor(Math.random() * 100);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 2 + Math.random() * 3.2;
      fwParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.008 + Math.random() * 0.012,
        color: `hsl(${hue + Math.random() * 30}, 95%, ${60 + Math.random() * 20}%)`,
        size: 2 + Math.random() * 2
      });
    }
  }

  function fireworksTick() {
    fCtx.fillStyle = "rgba(11, 15, 46, 0.18)";
    fCtx.fillRect(0, 0, fCanvas.width, fCanvas.height);

    fwParticles.forEach((p) => {
      p.vy += 0.045; // gravity
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      fCtx.globalAlpha = Math.max(p.life, 0);
      fCtx.fillStyle = p.color;
      fCtx.beginPath();
      fCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fCtx.fill();
    });
    fCtx.globalAlpha = 1;
    fwParticles = fwParticles.filter((p) => p.life > 0);

    if (fireworksRunning) fireworksAnimId = requestAnimationFrame(fireworksTick);
  }

  function startFireworks() {
    if (fireworksRunning) return;
    fireworksRunning = true;
    fCanvas.classList.add("active");
    fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);
    launchFirework();
    fireworksSpawnTimer = setInterval(launchFirework, 300);
    fireworksTick();
  }
  function stopFireworks() {
    fireworksRunning = false;
    fCanvas.classList.remove("active");
    clearInterval(fireworksSpawnTimer);
    cancelAnimationFrame(fireworksAnimId);
    fwParticles = [];
    fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);
  }

  /* ---------------------------------------------------------------------
     8. BALLOONS
     --------------------------------------------------------------------- */
  const balloonsContainer = document.getElementById("balloons-container");
  const BALLOON_COLORS = ["#ff6f91", "#ffd166", "#a13d78", "#7ee8fa", "#fdf6ec"];
  let balloonInterval = null;

  function spawnBalloon() {
    const balloon = document.createElement("div");
    balloon.className = "balloon";
    balloon.style.left = Math.random() * 92 + "vw";
    balloon.style.background = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    const scale = 0.7 + Math.random() * 0.8;
    balloon.style.transform = `scale(${scale})`;
    balloonsContainer.appendChild(balloon);

    const duration = 8000 + Math.random() * 6000;
    const sway = 40 + Math.random() * 60;

    const anim = balloon.animate(
      [
        { transform: `translate(0, 0) scale(${scale})` },
        { transform: `translate(${sway}px, -55vh) scale(${scale})` },
        { transform: `translate(${-sway}px, -120vh) scale(${scale})` }
      ],
      { duration, easing: "ease-in-out" }
    );
    anim.onfinish = () => balloon.remove();
  }

  function startBalloons() {
    spawnBalloon();
    balloonInterval = setInterval(spawnBalloon, 300);
  }
  function stopBalloons() {
    clearInterval(balloonInterval);
  }

  /* ---------------------------------------------------------------------
     9. SPARKLES
     --------------------------------------------------------------------- */
  const sparklesContainer = document.getElementById("sparkles-container");
  let sparkleInterval = null;

  function spawnSparkle() {
    const sparkle = document.createElement("div");
    sparkle.className = "sparkle";
    sparkle.style.left = Math.random() * 100 + "vw";
    sparkle.style.top = Math.random() * 100 + "vh";
    const size = 4 + Math.random() * 8;
    sparkle.style.width = size + "px";
    sparkle.style.height = size + "px";
    sparklesContainer.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 1500);
  }
  function startSparkles() {
    sparkleInterval = setInterval(spawnSparkle, 260);
  }
  function stopSparkles() {
    clearInterval(sparkleInterval);
  }

  /* ---------------------------------------------------------------------
     10. SCREEN TRANSITION — YES click
     --------------------------------------------------------------------- */
  const landingScreen = document.getElementById("landing-screen");
  const congratsScreen = document.getElementById("congrats-screen");
  const gradCap = document.getElementById("grad-cap");
  const raiseHand = document.getElementById("raise-hand");
  const congratsTitle = document.querySelector(".congrats-title");
  const congratsSub = document.querySelector(".congrats-sub");
  const congratsExtra = document.querySelector(".congrats-extra");
  const replayBtn = document.getElementById("replayBtn");

  function celebrate() {
    playSuccessSound();

    // Fade out the landing card with a custom tween
    const card = document.getElementById("glass-card");
    tween(card, { opacity: [1, 0], marginTop: [0, -20] }, 500, Easing.easeOutCubic, () => {
      landingScreen.style.display = "none";
    });

    setTimeout(() => {
      congratsScreen.classList.add("visible");
      congratsScreen.setAttribute("aria-hidden", "false");

      // reveal sequence
      gradCap.classList.add("drop");
      raiseHand.classList.add("raise");
      congratsTitle.classList.add("reveal");
      congratsSub.classList.add("reveal");
      congratsExtra.classList.add("reveal");
      replayBtn.classList.add("reveal");

      startConfetti();
      startFireworks();
      startBalloons();
      startSparkles();
      startMusic();
    }, 480);
  }

  function resetToLanding() {
    stopConfetti();
    stopFireworks();
    stopBalloons();
    stopSparkles();
    stopMusic();

    congratsScreen.classList.remove("visible");
    congratsScreen.setAttribute("aria-hidden", "true");
    gradCap.classList.remove("drop");
    raiseHand.classList.remove("raise");
    congratsTitle.classList.remove("reveal");
    congratsSub.classList.remove("reveal");
    congratsExtra.classList.remove("reveal");
    replayBtn.classList.remove("reveal");

    landingScreen.style.display = "flex";
    const card = document.getElementById("glass-card");
    card.style.opacity = 0;
    card.style.marginTop = "0px";
    tween(card, { opacity: [0, 1] }, 500, Easing.easeOutCubic);

    // reset the NO button to its natural place
    noBtn.classList.remove("dodging");
    noBtn.style.left = "";
    noBtn.style.top = "";
    noBtn.style.width = "";
  }

  yesBtn.addEventListener("click", () => {
    ensureAudioCtx();
    celebrate();
  });
  replayBtn.addEventListener("click", resetToLanding);

})();
