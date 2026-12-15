// game.js — game state, input (mouse + keyboard), timer, scoring and rendering.
// The two pictures are the same scene drawn with variant 0 and variant 1;
// found markers, the keyboard ring and hint pulses live on overlay canvases.

// SCENES, W, H come from scenes.js; window.sfx from audio.js (loaded before this file).
const sfx = window.sfx;

const $ = (id) => document.getElementById(id);
const els = {
  board: $('board'), toast: $('toast'), live: $('liveRegion'),
  remaining: $('remainingValue'), found: $('foundValue'), time: $('timeValue'),
  timeCard: $('timeCard'), score: $('scoreValue'), dots: $('dots'),
  sceneTitle: $('sceneTitle'), sceneSub: $('sceneSub'),
  hintBtn: $('hintBtn'), restartBtn: $('restartBtn'), soundBtn: $('soundBtn'),
  endScreen: $('endScreen'), endStars: $('endStars'), endTitle: $('endTitle'),
  endText: $('endText'), endScore: $('endScore'), endTime: $('endTime'),
  endMiss: $('endMiss'), nextBtn: $('nextBtn'), againBtn: $('againBtn'),
  panels: [$('panelLeft'), $('panelRight')],
  scenes: [$('sceneLeft'), $('sceneRight')],
  overlays: [$('overlayLeft'), $('overlayRight')],
  levelButtons: [...document.querySelectorAll('nav.levels button')],
};

const state = {
  level: 0, found: new Set(), score: 0, levelStartScore: 0,
  mistakes: 0, hintsLeft: 3, combo: 0, lastFindAt: 0,
  timeLeft: 0, playing: false, finished: false,
  completed: new Set(), hintSpot: null, hintUntil: 0,
  cursor: { panel: 0, x: W / 2, y: H / 2, visible: false },
  ripples: [], // {x, y, born, ok} click feedback, drawn on both overlays
  demo: false,
};

const scene = () => SCENES[state.level];
const remaining = () => scene().diffs.length - state.found.size;
const fmtTime = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ---- HUD ------------------------------------------------------------------
let toastTimer = 0;
function toast(message, kind = '') {
  els.toast.textContent = message;
  els.toast.className = `show ${kind}`;
  els.live.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.className = ''; }, 2400);
}

function refreshHud() {
  const total = scene().diffs.length;
  els.remaining.textContent = remaining() === 1 ? '1 to find!' : `${remaining()} to find`;
  els.found.textContent = `${state.found.size} / ${total}`;
  els.time.textContent = fmtTime(state.timeLeft);
  els.timeCard.classList.toggle('low', state.playing && state.timeLeft <= 20);
  els.score.textContent = state.score.toLocaleString('en-US');
  els.hintBtn.textContent = `💡 Hint ×${state.hintsLeft}`;
  els.hintBtn.disabled = state.hintsLeft <= 0 || !state.playing;
  els.dots.innerHTML = scene().diffs
    .map((_, i) => `<i class="${state.found.has(i) ? 'found' : ''}"></i>`).join('');
  els.levelButtons.forEach((btn, i) => {
    btn.classList.toggle('active', i === state.level);
    const tick = state.completed.has(i) ? ' <span class="done">✓</span>' : '';
    btn.innerHTML = btn.dataset.label + tick;
  });
  els.panels.forEach((panel, i) =>
    panel.classList.toggle('active', state.cursor.visible && state.cursor.panel === i));
}

// ---- level flow -------------------------------------------------------------
function startLevel(index, keepScore = true) {
  state.level = index;
  state.found = new Set();
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.combo = 0;
  state.timeLeft = scene().time;
  state.playing = true;
  state.finished = false;
  state.hintSpot = null;
  state.ripples = [];
  if (!keepScore) state.score = 0;
  state.levelStartScore = state.score;
  els.sceneTitle.textContent = scene().title;
  els.sceneSub.textContent = scene().subtitle;
  els.endScreen.classList.remove('show');
  refreshHud();
}

function endLevel(won) {
  state.playing = false;
  state.finished = true;
  const used = scene().time - Math.max(0, state.timeLeft);
  if (won) {
    const bonus = Math.round(state.timeLeft) * 5;
    state.score += bonus;
    state.completed.add(state.level);
    const stars = state.mistakes === 0 && state.hintsLeft === 3 ? 3
      : state.mistakes <= 3 ? 2 : 1;
    els.endStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const last = state.level === SCENES.length - 1;
    els.endTitle.textContent = last ? '🏆 You finished the game!' : '🎉 Scene complete!';
    els.endText.textContent = last
      ? `All 27 differences found across the three scenes. Time bonus +${bonus}.`
      : `Every difference found, with ${fmtTime(state.timeLeft)} to spare. Time bonus +${bonus}.`;
    els.nextBtn.textContent = last ? '↻ Play from level 1' : 'Next scene ▶';
    sfx.playWin();
  } else {
    els.endStars.textContent = '☆☆☆';
    els.endTitle.textContent = '⏰ Time up!';
    els.endText.textContent =
      `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in ${scene().title.split('· ')[1]}. The rings show the ones you found — try again!`;
    els.nextBtn.textContent = 'Try again';
    sfx.playLose();
  }
  els.endScore.textContent = state.score.toLocaleString('en-US');
  els.endTime.textContent = fmtTime(used);
  els.endMiss.textContent = state.mistakes;
  els.endScreen.classList.add('show');
  refreshHud();
}

// ---- guessing ---------------------------------------------------------------
function guess(x, y) {
  if (!state.playing) return;
  const diffs = scene().diffs;
  let best = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.add(best);
    const now = performance.now();
    state.combo = now - state.lastFindAt < 8000 ? state.combo + 1 : 1;
    state.lastFindAt = now;
    const points = 100 * state.combo;
    state.score += points;
    state.ripples.push({ x: diffs[best].x, y: diffs[best].y, born: now, ok: true });
    sfx.playFound(state.combo);
    toast(`✓ Found it — ${diffs[best].label}!  +${points}${state.combo > 1 ? `  (combo ×${state.combo})` : ''}`, 'good');
    if (remaining() === 0) { refreshHud(); setTimeout(() => endLevel(true), 650); }
  } else {
    state.mistakes++;
    state.combo = 0;
    state.score = Math.max(0, state.score - 25);
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.ripples.push({ x, y, born: performance.now(), ok: false });
    els.board.classList.remove('shake');
    void els.board.offsetWidth; // restart the shake animation
    els.board.classList.add('shake');
    sfx.playMiss();
    toast('✗ Nothing different there — −25 pts, −5s', 'bad');
    if (state.timeLeft <= 0) endLevel(false);
  }
  refreshHud();
}

function useHint() {
  if (!state.playing || state.hintsLeft <= 0) return;
  const unfound = scene().diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  if (!unfound.length) return;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintsLeft--;
  state.score = Math.max(0, state.score - 50);
  state.hintSpot = scene().diffs[pick];
  state.hintUntil = performance.now() + 2600;
  sfx.playHint();
  toast('💡 Look inside the pulsing ring… (−50 pts)');
  refreshHud();
}

// ---- rendering --------------------------------------------------------------
function drawOverlay(ctx, panel, now) {
  ctx.clearRect(0, 0, W, H);
  // found markers: a bold ring + tick on BOTH pictures
  for (const i of state.found) {
    const d = scene().diffs[i];
    const r = Math.min(d.r, 34);
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x + r * 0.72, d.y - r * 0.72, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#1f9e9a'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d.x + r * 0.72 - 5, d.y - r * 0.72);
    ctx.lineTo(d.x + r * 0.72 - 1.5, d.y - r * 0.72 + 4);
    ctx.lineTo(d.x + r * 0.72 + 5.5, d.y - r * 0.72 - 4.5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.stroke();
  }
  // hint pulse
  if (state.hintSpot && now < state.hintUntil) {
    const left = (state.hintUntil - now) / 2600;
    const r = 26 + Math.sin(now / 130) * 9;
    ctx.beginPath(); ctx.arc(state.hintSpot.x, state.hintSpot.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(232,177,60,${0.35 + left * 0.6})`; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(state.hintSpot.x, state.hintSpot.y, r + 13, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,217,77,${left * 0.5})`; ctx.lineWidth = 3; ctx.stroke();
  }
  // click ripples
  state.ripples = state.ripples.filter((rp) => now - rp.born < 650);
  for (const rp of state.ripples) {
    const p = (now - rp.born) / 650;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, 10 + p * 42, 0, Math.PI * 2);
    ctx.strokeStyle = rp.ok ? `rgba(31,158,154,${1 - p})` : `rgba(201,59,30,${1 - p})`;
    ctx.lineWidth = 4.5 * (1 - p) + 1; ctx.stroke();
    if (!rp.ok) {
      const s = 11;
      ctx.strokeStyle = `rgba(201,59,30,${1 - p * 0.6})`; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rp.x - s, rp.y - s); ctx.lineTo(rp.x + s, rp.y + s);
      ctx.moveTo(rp.x + s, rp.y - s); ctx.lineTo(rp.x - s, rp.y + s);
      ctx.stroke();
    }
  }
  // keyboard ring (only on the active picture, mirrored faintly on the other)
  if (state.cursor.visible && state.playing) {
    const { x, y } = state.cursor;
    const mine = panel === state.cursor.panel;
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.strokeStyle = mine ? '#e8b13c' : 'rgba(232,177,60,0.4)';
    ctx.lineWidth = mine ? 4 : 2.5; ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
    if (mine) {
      ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        ctx.beginPath();
        ctx.moveTo(x + dx * 30, y + dy * 30);
        ctx.lineTo(x + dx * 38, y + dy * 38);
        ctx.stroke();
      }
      circleDot(ctx, x, y);
    }
  }
}
function circleDot(ctx, x, y) {
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b13c'; ctx.fill();
}

let lastTickSecond = -1;
function frame(now) {
  // countdown
  if (state.playing && !state.demo) {
    state.timeLeft -= 1 / 60;
    const whole = Math.ceil(state.timeLeft);
    if (whole !== lastTickSecond) {
      lastTickSecond = whole;
      if (whole <= 10 && whole > 0) sfx.playTick();
      refreshHud();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; endLevel(false); }
  }
  for (let panel = 0; panel < 2; panel++) {
    scene().draw(els.scenes[panel].getContext('2d'), panel, now);
    drawOverlay(els.overlays[panel].getContext('2d'), panel, now);
  }
  requestAnimationFrame(frame);
}

// ---- input ------------------------------------------------------------------
function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
els.scenes.forEach((canvas, panel) => {
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event, canvas);
    state.cursor = { panel, x: p.x, y: p.y, visible: false };
    guess(p.x, p.y);
  });
});

document.addEventListener('keydown', (event) => {
  const key = event.key;
  const step = event.shiftKey ? 42 : 16;
  const move = (dx, dy) => {
    state.cursor.visible = true;
    state.cursor.x = Math.min(W - 8, Math.max(8, state.cursor.x + dx));
    state.cursor.y = Math.min(H - 8, Math.max(8, state.cursor.y + dy));
    refreshHud();
  };
  if (key === 'ArrowLeft') { move(-step, 0); event.preventDefault(); }
  else if (key === 'ArrowRight') { move(step, 0); event.preventDefault(); }
  else if (key === 'ArrowUp') { move(0, -step); event.preventDefault(); }
  else if (key === 'ArrowDown') { move(0, step); event.preventDefault(); }
  else if (key === 'Tab') {
    state.cursor.panel = 1 - state.cursor.panel;
    state.cursor.visible = true;
    refreshHud();
    event.preventDefault();
  } else if (key === 'Enter' || key === ' ') {
    if (state.cursor.visible) { guess(state.cursor.x, state.cursor.y); event.preventDefault(); }
  } else if (key === 'h' || key === 'H') useHint();
  else if (key === 'r' || key === 'R') { state.score = state.levelStartScore; startLevel(state.level); }
  else if (key === 'm' || key === 'M') toggleSound();
  else if (['1', '2', '3'].includes(key)) startLevel(Number(key) - 1);
});

function toggleSound() {
  sfx.setMuted(!sfx.isMuted());
  els.soundBtn.textContent = sfx.isMuted() ? '🔇' : '🔊';
  if (!sfx.isMuted()) sfx.playClick();
}
els.hintBtn.addEventListener('click', useHint);
els.restartBtn.addEventListener('click', () => {
  sfx.playClick();
  state.score = state.levelStartScore;
  startLevel(state.level);
  toast('↻ Fresh start — good luck!');
});
els.soundBtn.addEventListener('click', toggleSound);
els.levelButtons.forEach((btn, i) => {
  btn.dataset.label = btn.innerHTML;
  btn.addEventListener('click', () => { sfx.playClick(); startLevel(i); });
});
els.nextBtn.addEventListener('click', () => {
  sfx.playClick();
  if (!state.finished || remaining() > 0) startLevel(state.level);       // retry after time-up
  else if (state.level < SCENES.length - 1) startLevel(state.level + 1);
  else startLevel(0, false);                                              // finished the game
});
els.againBtn.addEventListener('click', () => {
  sfx.playClick();
  state.score = state.levelStartScore;
  startLevel(state.level);
});

// ---- boot (+ ?demo= states used only to take the entry screenshots) ---------
const params = new URLSearchParams(location.search);
const demo = params.get('demo');
startLevel(Math.min(2, Math.max(0, Number(params.get('level') || 1) - 1)), false);
if (demo) {
  // ?demo=1|2|3 opens that level mid-game (some found, several still hidden);
  // ?demo=win shows the finished-game screen. Normal play never uses these.
  state.demo = true;
  if (demo === 'win') {
    startLevel(2);
    state.found = new Set(scene().diffs.map((_, i) => i));
    state.completed = new Set([0, 1]);
    state.score = 3650; state.mistakes = 2; state.timeLeft = 74;
    endLevel(true);
  } else {
    const level = Math.min(3, Math.max(1, Number(demo) || 1)) - 1;
    startLevel(level, false);
    const preset = [3, 4, 5][level];
    for (let i = 0; i < preset; i++) state.found.add(i);
    state.completed = new Set([...Array(level).keys()]);
    state.score = [450, 1250, 2300][level];
    state.timeLeft = [104, 96, 121][level];
    const park = [[300, 118], [470, 92], [150, 92]][level]; // keyboard ring, parked clear of markers
    state.cursor = { panel: 1, x: park[0], y: park[1], visible: true };
    toast(`✓ Found it — ${scene().diffs[preset - 1].label}!  +200  (combo ×2)`, 'good');
    clearTimeout(toastTimer); // keep the toast up for the screenshot
    refreshHud();
  }
} else {
  toast('👀 Two pictures, 8 differences — click one to begin!');
}
requestAnimationFrame(frame);
