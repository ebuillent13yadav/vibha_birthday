(() => {
  'use strict';

  // ==================== WEB AUDIO SYNTHESIZER (NO EXTERNAL AUDIO NEEDED) ====================
  let audioCtx = null;
  let musicPlaying = false;
  let musicTimer = null;
  let mutePranked = false;

  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playOink() {
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    // Double snort-oink oscillator
    [0, 0.13].forEach((offset, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      const base = idx === 0 ? 155 : 185;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + offset + 0.09);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(480, now + offset);
      filter.Q.setValueAtTime(3.2, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  function playBoing() {
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playFanfare() {
    ensureAudio();
    if (!audioCtx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const now = audioCtx.currentTime + i * 0.09;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  // Happy Birthday 8-bit chiptune loop
  const BDAY_MELODY = [
    [262, 0.28], [262, 0.28], [294, 0.45], [262, 0.45], [349, 0.45], [330, 0.75],
    [262, 0.28], [262, 0.28], [294, 0.45], [262, 0.45], [392, 0.45], [349, 0.75],
    [262, 0.28], [262, 0.28], [523, 0.45], [440, 0.45], [349, 0.45], [330, 0.45], [294, 0.65],
    [466, 0.28], [466, 0.28], [440, 0.45], [349, 0.45], [392, 0.45], [349, 0.85],
  ];
  let melodyIdx = 0;

  function scheduleNextNote() {
    if (!musicPlaying || !audioCtx) return;
    const [freq, dur] = BDAY_MELODY[melodyIdx];
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur * 0.9);

    melodyIdx = (melodyIdx + 1) % BDAY_MELODY.length;
    musicTimer = setTimeout(scheduleNextNote, dur * 1000);
  }

  function startMusic() {
    ensureAudio();
    if (musicPlaying) return;
    musicPlaying = true;
    melodyIdx = 0;
    scheduleNextNote();
    updateMusicBtn();
  }

  function stopMusic() {
    musicPlaying = false;
    clearTimeout(musicTimer);
    updateMusicBtn();
  }

  function updateMusicBtn() {
    const btn = document.getElementById('btn-music-toggle');
    if (btn) {
      btn.textContent = musicPlaying ? '🔊 Mute Beeper' : '🔇 Unmute Beeper';
    }
  }

  // ==================== CONFETTI ENGINE ====================
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  let confettiPieces = [];
  let confettiAnimating = false;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function launchConfetti(count = 70) {
    const colors = ['#ff4fa3', '#ffe14d', '#6ef3c5', '#67c7ff', '#ff7b54', '#1e152a'];
    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x: Math.random() * canvas.width,
        y: -15 - Math.random() * 120,
        w: 7 + Math.random() * 7,
        h: 7 + Math.random() * 7,
        vx: (Math.random() - 0.5) * 6,
        vy: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (!confettiAnimating) {
      confettiAnimating = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiPieces = confettiPieces.filter((p) => p.y < canvas.height + 30);
    confettiPieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vRot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (confettiPieces.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      confettiAnimating = false;
    }
  }

  // ==================== FLOATING BACKGROUND STICKERS ====================
  const bgContainer = document.getElementById('bg-stickers');
  const stickerIcons = ['🐷', '🐽', '🎂', '🎉', '🎈', '🍰'];
  for (let i = 0; i < 16; i++) {
    const span = document.createElement('span');
    span.className = 'floating-sticker';
    span.textContent = stickerIcons[i % stickerIcons.length];
    span.style.left = `${Math.random() * 96}%`;
    span.style.animationDuration = `${9 + Math.random() * 10}s`;
    span.style.animationDelay = `${-Math.random() * 12}s`;
    bgContainer.appendChild(span);
  }

  // ==================== GATEKEEPER FLOW ====================
  const gateCard = document.getElementById('gate-card');
  const step1 = document.getElementById('gate-step-1');
  const step2 = document.getElementById('gate-step-2');
  const step3 = document.getElementById('gate-step-3');
  const step1Error = document.getElementById('step1-error');

  document.getElementById('btn-not-pig').addEventListener('click', () => {
    playOink();
    gateCard.classList.remove('shake');
    void gateCard.offsetWidth;
    gateCard.classList.add('shake');
    step1Error.hidden = false;
    step1Error.textContent = "Nice try! Only Vibha (the Certified Birthday Pig) can enter. Click 'Yes, oink oink'!";
  });

  document.getElementById('btn-yes-pig').addEventListener('click', () => {
    playOink();
    step1.hidden = true;
    step2.hidden = false;
  });

  // Step 2: Runaway Button
  const dodgeArena = document.getElementById('dodge-arena');
  const runawayBtn = document.getElementById('btn-runaway');
  const dodgeCountEl = document.getElementById('dodge-count');
  const dodgeTauntEl = document.getElementById('dodge-taunt');
  let dodges = 0;
  const MAX_DODGES = 5;
  const TAUNTS = [
    'Haha too slow, Piggy! 🐷',
    'Cardio check! Try again 🏃‍♀️',
    'Nope, over here now!',
    'Almost had it... not really 😂',
    'One more dodge just to annoy you!',
    'Okay okay, you earned it. Click me! 🎁',
  ];

  function moveRunawayButton() {
    if (dodges >= MAX_DODGES) return;
    dodges += 1;
    playBoing();
    dodgeCountEl.textContent = String(dodges);
    dodgeTauntEl.textContent = TAUNTS[dodges] || TAUNTS[TAUNTS.length - 1];

    const arenaRect = dodgeArena.getBoundingClientRect();
    const btnRect = runawayBtn.getBoundingClientRect();
    const maxX = Math.max(10, arenaRect.width - btnRect.width - 14);
    const maxY = Math.max(10, arenaRect.height - btnRect.height - 14);
    const nextX = 7 + Math.random() * maxX;
    const nextY = 7 + Math.random() * maxY;

    runawayBtn.style.transform = 'none';
    runawayBtn.style.left = `${nextX}px`;
    runawayBtn.style.top = `${nextY}px`;
  }

  runawayBtn.addEventListener('mouseenter', moveRunawayButton);
  runawayBtn.addEventListener('touchstart', (e) => {
    if (dodges < MAX_DODGES) {
      e.preventDefault();
      moveRunawayButton();
    }
  }, { passive: false });

  runawayBtn.addEventListener('click', () => {
    if (dodges < MAX_DODGES) {
      moveRunawayButton();
      return;
    }
    playFanfare();
    step2.hidden = true;
    step3.hidden = false;
  });

  // Step 3: 5-Tap Oink Unlock
  let oinkCount = 0;
  const oinkProgress = document.getElementById('oink-progress-bar');
  const oinkCountEl = document.getElementById('oink-count');
  document.getElementById('btn-oink-unlock').addEventListener('click', () => {
    if (oinkCount >= 5) return;
    oinkCount += 1;
    playOink();
    oinkCountEl.textContent = String(oinkCount);
    oinkProgress.style.width = `${(oinkCount / 5) * 100}%`;

    if (oinkCount === 5) {
      setTimeout(() => {
        document.getElementById('gate-screen').hidden = true;
        document.getElementById('main-screen').hidden = false;
        launchConfetti(120);
        playFanfare();
        startMusic();
        scheduleFakeToasts();
      }, 280);
    }
  });

  // ==================== MAIN SCREEN CHAOS ====================
  let annoyancePct = 15;
  const annoyanceEl = document.getElementById('annoyance-pct');
  function bumpAnnoyance(amount = 7) {
    annoyancePct = Math.min(999, annoyancePct + amount);
    annoyanceEl.textContent = `${annoyancePct}%`;
  }

  document.getElementById('btn-confetti-spam').addEventListener('click', () => {
    playOink();
    launchConfetti(85);
    bumpAnnoyance(10);
  });

  document.getElementById('btn-music-toggle').addEventListener('click', () => {
    if (musicPlaying && !mutePranked) {
      mutePranked = true;
      playBoing();
      showToast("Haha nice try! Click 'Mute Beeper' one more time to actually stop it 😈");
      bumpAnnoyance(15);
      return;
    }
    if (musicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  // Boop the Snout
  let boops = 0;
  const boopCountEl = document.getElementById('boop-count');
  const boopReactionEl = document.getElementById('boop-reaction');
  const BOOP_LINES = [
    'Oink! That sounded way too natural.',
    'Booped! +10 piggy energy.',
    'Stop booping, go eat birthday cake!',
    'Snout integrity at 100% 🐽',
    'Official birthday boop registered 🐽',
    'Okay you clearly enjoy being called a pig.',
  ];

  document.getElementById('btn-boop-nose').addEventListener('click', () => {
    boops += 1;
    boopCountEl.textContent = String(boops);
    boopReactionEl.textContent = BOOP_LINES[boops % BOOP_LINES.length];
    playOink();
    launchConfetti(25);
    bumpAnnoyance(5);
  });

  // Polaroid Stamps
  const STAMPS = [
    'CERTIFIED PIG 🐷',
    'OLD TODAY 🎂',
    'FRIEND VIP 🤝',
    '100% OINK 🐽',
    'NO THOUGHTS JUST VIBES ✨',
  ];
  document.querySelectorAll('.polaroid').forEach((card) => {
    card.addEventListener('click', () => {
      playOink();
      launchConfetti(35);
      bumpAnnoyance(8);
      const stamp = card.querySelector('.stamp-overlay');
      stamp.textContent = STAMPS[Math.floor(Math.random() * STAMPS.length)];
      stamp.hidden = false;
      // Retrigger animation
      stamp.style.animation = 'none';
      void stamp.offsetWidth;
      stamp.style.animation = '';
    });
  });

  // ==================== MINI-GAME: CATCH 6 PIGS ====================
  const gameBoard = document.getElementById('game-board');
  const gameScoreEl = document.getElementById('game-score');
  const gamePlaceholder = document.getElementById('game-placeholder');
  let gameScore = 0;
  let gameActive = false;
  let spawnInterval = null;

  function unlockCake() {
    gameActive = false;
    clearInterval(spawnInterval);
    gameBoard.querySelectorAll('.pig-target').forEach((el) => el.remove());
    gamePlaceholder.hidden = false;
    gamePlaceholder.innerHTML = '🎉 <strong>Cake Unlocked!</strong> Scroll down to blow out your candles! 🎂';

    document.getElementById('cake-locked-overlay').hidden = true;
    document.getElementById('cake-unlocked-content').hidden = false;
    launchConfetti(100);
    playFanfare();
    document.getElementById('cake-section').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function spawnTarget() {
    if (!gameActive) return;
    gameBoard.querySelectorAll('.pig-target').forEach((el) => el.remove());

    const target = document.createElement('button');
    target.className = 'pig-target';
    target.textContent = Math.random() > 0.35 ? '🐷' : '🐽';
    const maxX = Math.max(20, gameBoard.clientWidth - 76);
    const maxY = Math.max(20, gameBoard.clientHeight - 76);
    target.style.left = `${8 + Math.random() * maxX}px`;
    target.style.top = `${8 + Math.random() * maxY}px`;

    target.addEventListener('click', () => {
      if (!gameActive) return;
      gameScore += 1;
      gameScoreEl.textContent = String(gameScore);
      playOink();
      bumpAnnoyance(6);
      target.remove();
      if (gameScore >= 6) {
        unlockCake();
      } else {
        spawnTarget();
      }
    });

    gameBoard.appendChild(target);
  }

  document.getElementById('btn-start-game').addEventListener('click', () => {
    gameScore = 0;
    gameScoreEl.textContent = '0';
    gameActive = true;
    gamePlaceholder.hidden = true;
    clearInterval(spawnInterval);
    spawnTarget();
    spawnInterval = setInterval(spawnTarget, 950);
  });

  document.getElementById('btn-skip-game').addEventListener('click', () => {
    playBoing();
    showToast('Lazy piggy detected! Unlocking cake anyway 🎂');
    unlockCake();
  });

  // ==================== CAKE & CANDLES ====================
  const candles = document.querySelectorAll('.candle');
  const cakeHint = document.getElementById('cake-hint');
  const finalWishCard = document.getElementById('final-wish-card');

  function checkCandles() {
    const remaining = document.querySelectorAll('.candle.lit').length;
    if (remaining === 0) {
      cakeHint.textContent = 'Wish made! Happy Birthday, Vibha! 🎉';
      if (finalWishCard.hidden) {
        finalWishCard.hidden = false;
        launchConfetti(140);
        playFanfare();
      }
    } else {
      cakeHint.textContent = `${remaining} candle${remaining > 1 ? 's' : ''} left! Tap to blow out!`;
    }
  }

  candles.forEach((c) => {
    c.addEventListener('click', () => {
      if (!c.classList.contains('lit')) return;
      c.classList.remove('lit');
      playBoing();
      checkCandles();
    });
  });

  document.getElementById('btn-blow-all').addEventListener('click', () => {
    candles.forEach((c) => c.classList.remove('lit'));
    checkCandles();
  });

  // ==================== FAKE PIGGY-OS TOASTS ====================
  const toastEl = document.getElementById('fake-toast');
  const toastBody = document.getElementById('toast-body');
  const TOAST_MSGS = [
    'Excess pig energy detected on this browser tab. 🐷',
    'Reminder: You are 1 year older today. Still annoying!',
    'Status Check: Still a piggy, still awesome 🐷',
    'Fun Fact: Every click makes you 10% more of a piggy.',
  ];
  let toastIdx = 0;

  function showToast(msg) {
    toastBody.textContent = msg;
    toastEl.hidden = false;
  }

  document.getElementById('btn-close-toast').addEventListener('click', () => {
    toastEl.hidden = true;
    playBoing();
  });

  function scheduleFakeToasts() {
    setTimeout(() => {
      showToast(TOAST_MSGS[toastIdx % TOAST_MSGS.length]);
      toastIdx += 1;
    }, 6000);

    setInterval(() => {
      if (toastEl.hidden) {
        showToast(TOAST_MSGS[toastIdx % TOAST_MSGS.length]);
        toastIdx += 1;
      }
    }, 22000);
  }
})();
