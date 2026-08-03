/* =================================================================
   HAPPY BIRTHDAY, AFSANA MIM — SCRIPT
   Organized in small, single-purpose modules:
     1. Starry sky canvas (ambient background)
     2. Confetti canvas (bursts on demand)
     3. Floating decorations (balloons / hearts / sparkles / gifts)
     4. Intro countdown + reveal
     5. Hero typewriter
     6. Music controls
     7. Candle blowing
     8. Gift opening
     9. Letter + scroll reveal
     10. Gallery lightbox
     11. Replay control
   ================================================================= */

(() => {
  "use strict";

  /* -------------------------------------------------------------
     Shared helpers
  ----------------------------------------------------------------*/
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =================================================================
     1. STARRY SKY CANVAS
     A lightweight twinkling star field drawn once and re-painted
     with subtle brightness oscillation — cheap on CPU, no DOM nodes.
     ================================================================= */
  const skyCanvas = $("#sky-canvas");
  const skyCtx = skyCanvas.getContext("2d");
  let stars = [];

  function sizeCanvas(canvas) {
    canvas.width = window.innerWidth * devicePixelRatio;
    canvas.height = window.innerHeight * devicePixelRatio;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
  }

  function buildStars() {
    const count = Math.round((window.innerWidth * window.innerHeight) / 9000);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * skyCanvas.width,
      y: Math.random() * skyCanvas.height,
      r: rand(0.5, 1.8) * devicePixelRatio,
      phase: rand(0, Math.PI * 2),
      speed: rand(0.6, 1.6),
    }));
  }

  let skyTime = 0;
  function drawSky() {
    skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);
    skyTime += 0.015;
    for (const s of stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(skyTime * s.speed + s.phase);
      skyCtx.beginPath();
      skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      skyCtx.fillStyle = `rgba(255, 244, 214, ${0.25 + twinkle * 0.65})`;
      skyCtx.shadowBlur = 6 * twinkle;
      skyCtx.shadowColor = "rgba(245, 196, 81, 0.8)";
      skyCtx.fill();
    }
    requestAnimationFrame(drawSky);
  }

  function initSky() {
    sizeCanvas(skyCanvas);
    buildStars();
    if (!prefersReducedMotion) drawSky();
    else {
      // Draw a single static frame if motion is reduced
      drawSky = () => {}; // no-op override guard (already scheduled once above is skipped)
      skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);
      for (const s of stars) {
        skyCtx.beginPath();
        skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        skyCtx.fillStyle = "rgba(255, 244, 214, 0.6)";
        skyCtx.fill();
      }
    }
  }

  /* =================================================================
     2. CONFETTI CANVAS
     Reusable burst function — call confettiBurst() any time.
     ================================================================= */
  const confettiCanvas = $("#confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let confettiParticles = [];
  let confettiRunning = false;
  const CONFETTI_COLORS = ["#f5c451", "#ec4899", "#8b5cf6", "#6366f1", "#ffe4a3", "#f472b6"];

  function confettiBurst(originX, originY, amount = 90) {
    if (prefersReducedMotion) return;
    const ox = originX ?? confettiCanvas.width / 2;
    const oy = originY ?? confettiCanvas.height * 0.3;

    for (let i = 0; i < amount; i++) {
      confettiParticles.push({
        x: ox,
        y: oy,
        vx: rand(-6, 6) * devicePixelRatio,
        vy: rand(-9, -2) * devicePixelRatio,
        size: rand(4, 9) * devicePixelRatio,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.2, 0.2),
        gravity: rand(0.12, 0.22) * devicePixelRatio,
        life: 0,
        maxLife: rand(90, 160),
        shape: Math.random() > 0.5 ? "rect" : "circle",
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(runConfetti);
    }
  }

  function runConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiParticles.forEach((p) => {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.life++;

      const fade = 1 - p.life / p.maxLife;
      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rotation);
      confettiCtx.globalAlpha = Math.max(fade, 0);
      confettiCtx.fillStyle = p.color;
      if (p.shape === "rect") {
        confettiCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        confettiCtx.fill();
      }
      confettiCtx.restore();
    });

    confettiParticles = confettiParticles.filter((p) => p.life < p.maxLife);

    if (confettiParticles.length > 0) {
      requestAnimationFrame(runConfetti);
    } else {
      confettiRunning = false;
    }
  }

  /* =================================================================
     3. FLOATING DECORATIONS
     Periodically spawns a balloon / heart / sparkle / star / gift
     that drifts upward across the whole viewport, then removes itself.
     ================================================================= */
  const floatersContainer = $("#floaters");
  const FLOATER_ITEMS = [
    { type: "balloon", glyphs: ["🎈"] },
    { type: "star", glyphs: ["⭐", "✨"] },
    { type: "heart", glyphs: ["💖", "💗", "💕"] },
    { type: "sparkle", glyphs: ["✨", "🌟"] },
    { type: "gift", glyphs: ["🎁"] },
  ];

  function spawnFloater() {
    const pick = FLOATER_ITEMS[Math.floor(Math.random() * FLOATER_ITEMS.length)];
    const glyph = pick.glyphs[Math.floor(Math.random() * pick.glyphs.length)];

    const el = document.createElement("span");
    el.className = `floater floater--${pick.type}`;
    el.textContent = glyph;
    el.style.left = `${rand(2, 96)}vw`;

    const duration = rand(11, 19);
    el.style.animationDuration = `${duration}s`;
    el.style.animationDelay = "0s";

    floatersContainer.appendChild(el);
    setTimeout(() => el.remove(), duration * 1000 + 200);
  }

  let floaterInterval = null;
  function startFloaters() {
    if (prefersReducedMotion || floaterInterval) return;
    // Seed a few immediately so the sky doesn't feel empty
    for (let i = 0; i < 4; i++) setTimeout(spawnFloater, i * 400);
    floaterInterval = setInterval(spawnFloater, 1400);
  }

  /* =================================================================
     4. INTRO COUNTDOWN + REVEAL
     "Opening Surprise in..." counts 5 -> 0, then the intro fades out
     and the main site fades in with a confetti welcome.
     ================================================================= */
  const introEl = $("#intro");
  const beginScreen = $("#begin-screen");
  const countdownScreen = $("#countdown-screen");
  const beginBtn = $("#begin-btn");
  const countdownEl = $("#countdown");
  const siteEl = $("#site");
  const skipBtn = $("#skip-btn");

  let countdownTimer = null;

  // Step 1 -> Step 2: browsers only allow sound to start from a real
  // tap, so this click "unlocks" audio (silently — nothing plays yet).
  // The Happy Birthday tune then starts on its own the instant the
  // countdown below reaches 0, with no second tap required.
  beginBtn.addEventListener("click", () => {
    beginScreen.hidden = true;
    countdownScreen.hidden = false;
    unlockAudio();
    runCountdown();
  });

  function runCountdown() {
    let n = 5;
    countdownEl.textContent = n;
    clearInterval(countdownTimer);

    countdownTimer = setInterval(() => {
      n--;
      if (n < 0) {
        clearInterval(countdownTimer);
        revealSite();
        return;
      }
      countdownEl.textContent = n;
      countdownEl.classList.remove("is-pulsing");
      // Force reflow so the animation can re-trigger each tick
      void countdownEl.offsetWidth;
      countdownEl.classList.add("is-pulsing");
    }, 850);
  }

  function revealSite() {
    introEl.classList.add("is-hidden");
    siteEl.hidden = false;
    requestAnimationFrame(() => siteEl.classList.add("is-visible"));

    confettiBurst(confettiCanvas.width / 2, confettiCanvas.height * 0.25, 130);
    startFloaters();
    startTypewriter();
    initScrollReveal();
    startMusic(); // auto-play the Happy Birthday tune right as the surprise opens

    setTimeout(() => (introEl.hidden = true), 1200);
  }

  skipBtn.addEventListener("click", () => {
    clearInterval(countdownTimer);
    revealSite();
  });

  /* =================================================================
     5. HERO TYPEWRITER
     Types out the subtitle character by character.
     ================================================================= */
  const typewriterEl = $("#typewriter");
  const TYPEWRITER_TEXT = "Today is all about celebrating you.";
  let typewriterStarted = false;

  function startTypewriter() {
    if (typewriterStarted) return;
    typewriterStarted = true;

    if (prefersReducedMotion) {
      typewriterEl.textContent = TYPEWRITER_TEXT;
      return;
    }

    let i = 0;
    (function typeChar() {
      if (i <= TYPEWRITER_TEXT.length) {
        typewriterEl.textContent = TYPEWRITER_TEXT.slice(0, i);
        i++;
        setTimeout(typeChar, 42);
      }
    })();
  }

  /* =================================================================
     6. MUSIC — SYNTHESIZED "HAPPY BIRTHDAY TO YOU"
     Generated live with the Web Audio API, note by note, so no mp3
     file is needed at all (the melody itself is public domain).
     Browsers require one real tap on the page before any sound can
     play; the intro's "Tap to Open" button provides that tap (see
     unlockAudio below) and the tune then starts on its own — no
     second click — the moment the countdown reaches 0.
     ================================================================= */
  const soundPrompt = $("#sound-prompt");
  const musicButtons = [$("#music-btn-2")];
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

  // Melody as [note, beats] pairs — a standard transcription of
  // "Happy Birthday to You" (public domain).
  const MELODY = [
    ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
    ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
    ["G4", 0.75], ["G4", 0.25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
    ["F5", 0.75], ["F5", 0.25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 2],
  ];
  const BEAT_SECONDS = 0.34; // tempo — smaller = faster
  const NOTE_GAP = 0.03; // tiny silence between notes for clarity

  let audioCtx = null;
  let musicPlaying = false;
  let musicLoopTimer = null;

  function noteToFrequency(note) {
    const name = note.slice(0, -1);
    const octave = parseInt(note.slice(-1), 10);
    const midi = (octave + 1) * 12 + NOTE_NAMES.indexOf(name);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Called from the intro's "Tap to Open" button — creates/resumes the
  // AudioContext on a genuine user gesture without making any sound yet.
  function unlockAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }

  // Plays one soft, bell-like tone at a scheduled time.
  function playTone(freq, startTime, duration) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.3, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain).connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  // Schedules the full melody starting at `startTime`; returns its length.
  function scheduleMelody(startTime) {
    let t = startTime;
    MELODY.forEach(([note, beats]) => {
      const duration = beats * BEAT_SECONDS;
      playTone(noteToFrequency(note), t, duration);
      t += duration + NOTE_GAP;
    });
    return t - startTime;
  }

  function setMusicButtonsState(isPlaying) {
    musicButtons.forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle("is-playing", isPlaying);
      btn.setAttribute("aria-pressed", String(isPlaying));
      btn.title = isPlaying ? "Pause music" : "Play music";
      if (btn.id === "music-btn-2") btn.textContent = isPlaying ? "❚❚" : "♪";
    });
  }

  function startMusic() {
    unlockAudio();
    if (!audioCtx || audioCtx.state === "suspended") {
      // Still blocked (rare) — offer one tap to enable it.
      soundPrompt.hidden = false;
      return;
    }
    soundPrompt.hidden = true;
    if (musicPlaying) return;
    musicPlaying = true;
    setMusicButtonsState(true);

    (function loop() {
      if (!musicPlaying) return;
      const length = scheduleMelody(audioCtx.currentTime + 0.05);
      musicLoopTimer = setTimeout(loop, (length + 1) * 1000);
    })();
  }

  function stopMusic() {
    musicPlaying = false;
    clearTimeout(musicLoopTimer);
    setMusicButtonsState(false);
  }

  function toggleMusic() {
    if (musicPlaying) stopMusic();
    else startMusic();
  }

  musicButtons.forEach((btn) => btn && btn.addEventListener("click", toggleMusic));
  soundPrompt.addEventListener("click", () => {
    unlockAudio();
    startMusic();
  });

  /* =================================================================
     7. CANDLE BLOWING
     Click (or "blow" via the button) extinguishes each flame in a
     quick sequence, pops confetti, starts music, and reveals the
     wish message. A shooting-star trail ties the moment back to the
     starry background (the page's signature motion).
     ================================================================= */
  const blowBtn = $("#blow-btn");
  const candles = $$(".candle");
  const wishMsg = $("#wish-msg");
  let candlesBlown = false;

  function blowCandles() {
    if (candlesBlown) return;
    candlesBlown = true;

    candles.forEach((candle, i) => {
      setTimeout(() => candle.classList.add("is-blown"), i * 180);
    });

    setTimeout(() => {
      const rect = $("#cake-scene").getBoundingClientRect();
      confettiBurst(
        (rect.left + rect.width / 2) * devicePixelRatio,
        rect.top * devicePixelRatio,
        110
      );
      wishMsg.classList.add("is-shown");
      shootingStar();

      // Make sure the music is playing by this point too, just in case
      if (!musicPlaying) startMusic();
    }, candles.length * 180 + 150);

    blowBtn.disabled = true;
    blowBtn.textContent = "Wish Sent 🕊️";
  }

  blowBtn.addEventListener("click", blowCandles);

  // A single streaking star drawn on the sky canvas for the "wish" moment
  function shootingStar() {
    if (prefersReducedMotion) return;
    const star = {
      x: rand(skyCanvas.width * 0.6, skyCanvas.width),
      y: rand(0, skyCanvas.height * 0.25),
      len: 140 * devicePixelRatio,
      speed: 22 * devicePixelRatio,
      angle: (135 * Math.PI) / 180,
      life: 0,
      maxLife: 40,
    };

    function drawTrail() {
      star.x -= Math.cos(star.angle) * star.speed;
      star.y -= Math.sin(star.angle) * star.speed * -1;
      star.life++;

      const tailX = star.x + Math.cos(star.angle) * star.len;
      const tailY = star.y - Math.sin(star.angle) * star.len;

      skyCtx.save();
      skyCtx.globalAlpha = Math.max(1 - star.life / star.maxLife, 0);
      const grad = skyCtx.createLinearGradient(star.x, star.y, tailX, tailY);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      skyCtx.strokeStyle = grad;
      skyCtx.lineWidth = 2.5 * devicePixelRatio;
      skyCtx.beginPath();
      skyCtx.moveTo(star.x, star.y);
      skyCtx.lineTo(tailX, tailY);
      skyCtx.stroke();
      skyCtx.restore();

      if (star.life < star.maxLife) requestAnimationFrame(drawTrail);
    }
    requestAnimationFrame(drawTrail);
  }

  /* =================================================================
     8. GIFT OPENING
     Opens the lid, spawns flying hearts + confetti, and reveals a
     hidden message.
     ================================================================= */
  const giftBtn = $("#gift-btn");
  const giftScene = $("#gift-scene");
  const hiddenMessage = $("#hidden-message");
  let giftOpened = false;

  function openGift() {
    if (giftOpened) return;
    giftOpened = true;

    giftScene.classList.add("is-open");
    hiddenMessage.classList.add("is-shown");

    const rect = giftScene.getBoundingClientRect();
    confettiBurst(
      (rect.left + rect.width / 2) * devicePixelRatio,
      rect.top * devicePixelRatio,
      90
    );
    spawnHearts(rect);

    giftBtn.disabled = true;
    giftBtn.textContent = "🎁 Gift Opened";
  }

  function spawnHearts(rect) {
    if (prefersReducedMotion) return;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const heart = document.createElement("span");
      heart.className = "heart-burst";
      heart.textContent = ["💖", "💗", "💕", "❤️"][i % 4];
      heart.style.left = `${rect.left + rect.width / 2 + rand(-40, 40)}px`;
      heart.style.top = `${rect.top + rect.height / 2}px`;
      heart.style.setProperty("--dx", `${rand(-80, 80)}px`);
      heart.style.setProperty("--rot", `${rand(-30, 30)}deg`);
      document.body.appendChild(heart);
      setTimeout(() => heart.remove(), 2300);
    }
  }

  giftBtn.addEventListener("click", openGift);

  /* =================================================================
     9. LETTER REVEAL + GENERIC SCROLL REVEAL
     Uses IntersectionObserver to fade elements in as they enter view.
     The letter's lines are staggered individually for a gentle,
     line-by-line emotional read.
     ================================================================= */
  function initScrollReveal() {
    // Mark standard sections for fade-up on scroll
    $$(".gallery-section, .letter-section, .cake-section, .gift-section").forEach((el) =>
      el.classList.add("reveal")
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in-view");
          }
        });
      },
      { threshold: 0.15 }
    );

    $$(".reveal").forEach((el) => observer.observe(el));

    const letterLines = $$(".letter__line");
    const letterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            letterLines.forEach((line, i) => {
              setTimeout(() => line.classList.add("is-shown"), i * 260);
            });
            letterObserver.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    if (letterLines.length) letterObserver.observe($("#letter-card"));
  }

  /* =================================================================
     10. GALLERY LIGHTBOX
     ================================================================= */
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightbox-img");
  const lightboxClose = $("#lightbox-close");

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add("is-open"));
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    setTimeout(() => (lightbox.hidden = true), 350);
  }

  $$(".gallery__img").forEach((img) => {
    img.addEventListener("click", () => openLightbox(img.src, img.alt));
  });
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });

  /* =================================================================
     11. REPLAY CONTROL
     Resets candles, gift, and wish/message states, then scrolls back
     to the hero and re-runs the confetti welcome.
     ================================================================= */
  const replayBtn = $("#replay-btn");

  function replayAnimations() {
    // Reset candles
    candlesBlown = false;
    candles.forEach((c) => c.classList.remove("is-blown"));
    wishMsg.classList.remove("is-shown");
    blowBtn.disabled = false;
    blowBtn.textContent = "Blow the Candles";

    // Reset gift
    giftOpened = false;
    giftScene.classList.remove("is-open");
    hiddenMessage.classList.remove("is-shown");
    giftBtn.disabled = false;
    giftBtn.textContent = "🎁 Open Your Gift";

    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    confettiBurst(confettiCanvas.width / 2, confettiCanvas.height * 0.25, 100);
  }

  replayBtn.addEventListener("click", replayAnimations);

  /* -------------------------------------------------------------
     Resize handling — keep canvases crisp on orientation/viewport
     changes without recreating everything on every pixel of drag.
  ----------------------------------------------------------------*/
  let resizeTimeout;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      sizeCanvas(skyCanvas);
      sizeCanvas(confettiCanvas);
      buildStars();
    }, 200);
  });

  /* -------------------------------------------------------------
     Boot sequence
  ----------------------------------------------------------------*/
  function init() {
    sizeCanvas(confettiCanvas);
    initSky();
    // Countdown + music now start together from the "Tap to Open" button.
  }

  document.addEventListener("DOMContentLoaded", init);
})();
