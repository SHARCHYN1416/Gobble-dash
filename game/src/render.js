// Master Canvas renderer: handles viewport scaling, screen shake, HUD, progress bar,
// and interactive Title, Pause, and Caught/Escaped End overlays with clickable button hitboxes.

import { FONT_DISPLAY, FONT_UI, GOAL_DISTANCE, PALETTE, TURKEY, VIEW } from './config.js';
import { drawTurkey, drawFarmer } from './art/characters.js';
import {
  drawBackdrop,
  drawCallouts,
  drawHazards,
  drawParticles,
  drawPickups,
  drawProps,
} from './art/environment.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function drawSpeakerIcon(ctx, cx, cy, muted) {
  ctx.save();
  ctx.fillStyle = PALETTE.cream;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 4);
  ctx.lineTo(cx - 3, cy - 4);
  ctx.lineTo(cx + 3, cy - 9);
  ctx.lineTo(cx + 3, cy + 9);
  ctx.lineTo(cx - 3, cy + 4);
  ctx.lineTo(cx - 8, cy + 4);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    ctx.strokeStyle = '#ff7b6b';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 5);
    ctx.lineTo(cx + 12, cy + 5);
    ctx.moveTo(cx + 12, cy - 5);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx + 4, cy, 5, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy, 9, -0.75, 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPauseIcon(ctx, cx, cy) {
  ctx.save();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(cx - 6, cy - 7, 4, 14);
  ctx.fillRect(cx + 2, cy - 7, 4, 14);
  ctx.restore();
}

function drawLifeHeart(ctx, cx, cy, alive) {
  ctx.save();
  ctx.fillStyle = alive ? PALETTE.crimson : 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.bezierCurveTo(cx - 12, cy + 1, cx - 11, cy - 9, cx, cy - 3);
  ctx.bezierCurveTo(cx + 11, cy - 9, cx + 12, cy + 1, cx, cy + 8);
  ctx.fill();
  if (alive) {
    ctx.fillStyle = '#ff9ebb';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPillButton(ctx, rect, label, primary, hovered) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 12);
  if (primary) {
    ctx.fillStyle = hovered ? '#ffd166' : PALETTE.gold;
  } else {
    ctx.fillStyle = hovered ? 'rgba(92, 48, 28, 0.94)' : 'rgba(42, 20, 12, 0.88)';
  }
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = primary ? '#fff3cf' : PALETTE.hudBorder;
  ctx.stroke();

  ctx.fillStyle = primary ? PALETTE.ink : PALETTE.cream;
  ctx.font = `bold 20px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let activeButtons = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
  }

  function drawHud(state, best, muted, pointer) {
    ctx.save();
    // Score & Combo card (Top-Left)
    ctx.fillStyle = PALETTE.hudBg;
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 16, 250, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`SCORE  ·  BEST ${best}`, 38, 25);

    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 32px ${FONT_UI}`;
    ctx.fillText(String(state.score), 38, 44);

    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 20px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText(`x${state.combo}`, 256, 52);
    }

    // Stage & Escape Progress Bar (Top-Center)
    ctx.fillStyle = PALETTE.hudBg;
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.beginPath();
    ctx.roundRect(350, 16, 540, 74, 12);
    ctx.fill();
    ctx.stroke();

    const stageNames = ['STAGE 1 · FARMYARD', 'STAGE 2 · PANTRY', 'STAGE 3 · KITCHEN'];
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(stageNames[state.stageIndex] ?? stageNames[2], 370, 26);

    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'right';
    const distText =
      state.mode === 'escape'
        ? `${Math.floor(state.distance)}m / ${GOAL_DISTANCE}m`
        : `${Math.floor(state.distance)}m (ENDLESS)`;
    ctx.fillText(distText, 870, 26);

    // Progress bar track
    const barX = 370;
    const barY = 56;
    const barW = 500;
    const barH = 14;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 7);
    ctx.fill();

    const progress =
      state.mode === 'escape'
        ? Math.min(1, state.distance / GOAL_DISTANCE)
        : (state.distance % 400) / 400;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(14, barW * progress), barH, 7);
    ctx.fill();

    // Stage dividers at 33% and 66%
    if (state.mode === 'escape') {
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(barX + barW / 3, barY - 2, 2, barH + 4);
      ctx.fillRect(barX + (barW * 2) / 3, barY - 2, 2, barH + 4);
    }

    // Mini turkey progress marker
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(barX + barW * progress, barY + barH / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.crimson;
    ctx.beginPath();
    ctx.arc(barX + barW * progress + 3, barY + barH / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Lives, Dash Stamina & Controls (Top-Right)
    ctx.fillStyle = PALETTE.hudBg;
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.beginPath();
    ctx.roundRect(928, 16, 330, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 944, 25);

    for (let i = 0; i < TURKEY.maxLives; i += 1) {
      drawLifeHeart(ctx, 952 + i * 28, 56, i < state.turkey.lives);
    }

    // Dash meter
    ctx.fillStyle = PALETTE.mutedText;
    ctx.fillText('DASH', 1044, 25);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(1044, 49, 108, 14, 7);
    ctx.fill();
    const dashFrac = state.turkey.stamina / TURKEY.maxStamina;
    ctx.fillStyle = state.turkey.stamina >= TURKEY.dashCost ? PALETTE.gold : '#a86538';
    ctx.beginPath();
    ctx.roundRect(1044, 49, 108 * dashFrac, 14, 7);
    ctx.fill();

    // Interactive Mute & Pause HUD buttons
    const muteBtn = { id: 'mute', x: 1168, y: 28, width: 38, height: 48 };
    const pauseBtn = { id: 'pause', x: 1212, y: 28, width: 38, height: 48 };
    activeButtons.push(muteBtn, pauseBtn);

    drawPillButton(ctx, muteBtn, '', false, pointInRect(pointer.x, pointer.y, muteBtn));
    drawSpeakerIcon(ctx, muteBtn.x + muteBtn.width / 2 - 2, muteBtn.y + muteBtn.height / 2, muted);
    drawPillButton(ctx, pauseBtn, '', false, pointInRect(pointer.x, pointer.y, pauseBtn));
    drawPauseIcon(ctx, pauseBtn.x + pauseBtn.width / 2, pauseBtn.y + pauseBtn.height / 2);

    // Stage transition banner
    if (state.stageBannerTimer > 0 && state.elapsed > 0.2) {
      const stages = [
        ['STAGE 1: GOLDEN FARMYARD', 'Jump knives & barrels — Hold S / ↓ inside Hay Bales to hide!'],
        ['STAGE 2: TWILIGHT PANTRY', 'Bounce off copper roasting pans — watch the glowing ovens!'],
        ['STAGE 3: MIDNIGHT KITCHEN', 'Final sprint to the woods! Dodge ovens & carving knives!'],
      ];
      const info = stages[state.stageIndex] ?? stages[2];
      const alpha = Math.min(1, state.stageBannerTimer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(24, 11, 7, 0.8)';
      ctx.beginPath();
      ctx.roundRect(360, 104, 560, 56, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 18px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText(info[0], VIEW.width / 2, 114);
      ctx.fillStyle = PALETTE.cream;
      ctx.font = `14px ${FONT_UI}`;
      ctx.fillText(info[1], VIEW.width / 2, 136);
    }

    ctx.restore();
  }

  function drawTitleOverlay(state, best, muted, pointer) {
    ctx.save();
    // Crisp central title banner leaving bottom chase action fully visible!
    const px = 210;
    const py = 56;
    const pw = 860;
    const ph = 316;

    ctx.fillStyle = 'rgba(24, 12, 8, 0.84)';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('THANKSGIVING ACTION-STEALTH ESCAPE', VIEW.width / 2, py + 22);

    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 58px ${FONT_DISPLAY}`;
    ctx.fillText('GOBBLE DASH', VIEW.width / 2, py + 44);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `19px ${FONT_UI}`;
    ctx.fillText(
      'Outrun Farmer Grumble from the Farmyard to the Kitchen — dodge ovens & carving knives!',
      VIEW.width / 2,
      py + 114,
    );

    // Controls strip
    ctx.fillStyle = 'rgba(255, 245, 225, 0.08)';
    ctx.beginPath();
    ctx.roundRect(px + 42, py + 150, pw - 84, 46, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.fillText(
      'MOVE: A / D or ← →    ·    JUMP: W / Space / R-Click    ·    HIDE: S / ↓    ·    DASH: Shift / Click',
      VIEW.width / 2,
      py + 166,
    );

    const startBtn = { id: 'start', x: VIEW.width / 2 - 220, y: py + 216, width: 224, height: 54 };
    const modeBtn = { id: 'mode', x: VIEW.width / 2 + 20, y: py + 216, width: 200, height: 54 };
    const muteBtn = { id: 'mute', x: px + pw - 64, y: py + 18, width: 46, height: 38 };
    activeButtons.push(startBtn, modeBtn, muteBtn);

    drawPillButton(ctx, startBtn, 'START ESCAPE', true, pointInRect(pointer.x, pointer.y, startBtn));
    drawPillButton(
      ctx,
      modeBtn,
      state.mode === 'escape' ? 'MODE: STORY' : 'MODE: ENDLESS',
      false,
      pointInRect(pointer.x, pointer.y, modeBtn),
    );
    drawPillButton(ctx, muteBtn, '', false, pointInRect(pointer.x, pointer.y, muteBtn));
    drawSpeakerIcon(ctx, muteBtn.x + muteBtn.width / 2 - 2, muteBtn.y + muteBtn.height / 2, muted);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.fillText(
      `BEST SCORE: ${best}   ·   PRESS SPACE OR CLICK START`,
      VIEW.width / 2,
      py + 284,
    );
    ctx.restore();
  }

  function drawPauseOverlay(muted, pointer) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 9, 6, 0.68)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const px = 410;
    const py = 180;
    const pw = 460;
    const ph = 330;
    ctx.fillStyle = 'rgba(30, 15, 10, 0.94)';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 44px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('PAUSED', VIEW.width / 2, py + 30);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `17px ${FONT_UI}`;
    ctx.fillText('Catch your breath — Barnaby is safe for now.', VIEW.width / 2, py + 88);

    const resumeBtn = { id: 'resume', x: VIEW.width / 2 - 140, y: py + 138, width: 280, height: 50 };
    const restartBtn = { id: 'restart', x: VIEW.width / 2 - 140, y: py + 200, width: 280, height: 48 };
    const muteBtn = { id: 'mute', x: VIEW.width / 2 - 140, y: py + 260, width: 280, height: 44 };
    activeButtons.push(resumeBtn, restartBtn, muteBtn);

    drawPillButton(ctx, resumeBtn, 'RESUME (P)', true, pointInRect(pointer.x, pointer.y, resumeBtn));
    drawPillButton(ctx, restartBtn, 'RESTART RUN', false, pointInRect(pointer.x, pointer.y, restartBtn));
    drawPillButton(ctx, muteBtn, muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)', false, pointInRect(pointer.x, pointer.y, muteBtn));
    ctx.restore();
  }

  function drawEndOverlay(state, best, rank, pointer) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 9, 6, 0.54)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const escaped = state.outcome === 'escaped';
    const px = 270;
    const py = 104;
    const pw = 740;
    const ph = 468;

    ctx.fillStyle = 'rgba(26, 13, 8, 0.92)';
    ctx.strokeStyle = escaped ? '#9ee493' : PALETTE.crimson;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = escaped ? '#9ee493' : '#ff7b6b';
    ctx.font = `bold 16px ${FONT_UI}`;
    ctx.fillText(escaped ? 'THANKSGIVING SANCTUARY REACHED!' : 'THANKSGIVING DINNER ALERT!', VIEW.width / 2, py + 24);

    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 48px ${FONT_DISPLAY}`;
    ctx.fillText(escaped ? 'ESCAPED TO FREEDOM!' : 'CAUGHT FOR DINNER!', VIEW.width / 2, py + 48);

    // Rank pill
    ctx.fillStyle = 'rgba(245, 184, 61, 0.16)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 150, py + 112, 300, 34, 17);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 17px ${FONT_UI}`;
    ctx.fillText(`RANK: ${rank.toUpperCase()}`, VIEW.width / 2, py + 120);

    // 2x3 Stats Grid
    const stats = [
      ['FINAL SCORE', String(state.score)],
      ['DISTANCE', `${Math.floor(state.distance)}m`],
      ['BEST SCORE', String(best)],
      ['KNIVES DODGED', String(state.knivesDodged)],
      ['CLOSE CALLS', String(state.closeCalls)],
      ['HARVEST PICKUPS', String(state.cornCollected)],
    ];
    const cellW = 200;
    const cellH = 74;
    const startX = VIEW.width / 2 - cellW * 1.5 - 16;
    const startY = py + 168;

    stats.forEach(([label, val], idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = startX + col * (cellW + 16);
      const cy = startY + row * (cellH + 14);
      ctx.fillStyle = 'rgba(255, 245, 225, 0.06)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, cellW, cellH, 10);
      ctx.fill();

      ctx.fillStyle = PALETTE.mutedText;
      ctx.font = `bold 12px ${FONT_UI}`;
      ctx.fillText(label, cx + cellW / 2, cy + 14);

      ctx.fillStyle = PALETTE.cream;
      ctx.font = `bold 26px ${FONT_UI}`;
      ctx.fillText(val, cx + cellW / 2, cy + 35);
    });

    const againBtn = { id: 'restart', x: VIEW.width / 2 - 224, y: py + 362, width: 236, height: 54 };
    const modeBtn = { id: 'mode', x: VIEW.width / 2 + 24, y: py + 362, width: 200, height: 54 };
    activeButtons.push(againBtn, modeBtn);

    drawPillButton(ctx, againBtn, 'PLAY AGAIN', true, pointInRect(pointer.x, pointer.y, againBtn));
    drawPillButton(
      ctx,
      modeBtn,
      state.mode === 'escape' ? 'TRY ENDLESS' : 'STORY ESCAPE',
      false,
      pointInRect(pointer.x, pointer.y, modeBtn),
    );

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `14px ${FONT_UI}`;
    ctx.fillText('Press Space / Enter or click Play Again', VIEW.width / 2, py + 430);
    ctx.restore();
  }

  function draw(state, screen, best, rank, muted, pointer = { x: -1, y: -1 }) {
    activeButtons = [];

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.letterbox;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0) {
      const mag = state.shakePower * (state.shakeTimer / 0.28);
      shakeX = Math.sin(state.elapsed * 90) * mag;
      shakeY = Math.cos(state.elapsed * 110) * mag;
    }

    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);

    drawBackdrop(ctx, state);
    drawProps(ctx, state);
    drawPickups(ctx, state);
    drawHazards(ctx, state);
    if (state.outcome !== 'caught') {
      drawTurkey(ctx, state.turkey, state);
    }
    if (state.outcome !== 'escaped') {
      drawFarmer(ctx, state.farmer, state.turkey, state.stageIndex);
    }
    drawParticles(ctx, state);
    drawCallouts(ctx, state);

    if (screen === SCREEN_TITLE) {
      drawTitleOverlay(state, best, muted, pointer);
      return;
    }

    drawHud(state, best, muted, pointer);
    if (screen === SCREEN_PAUSED) drawPauseOverlay(muted, pointer);
    else if (screen === SCREEN_OVER) drawEndOverlay(state, best, rank, pointer);
  }

  function hitTest(x, y) {
    for (let i = activeButtons.length - 1; i >= 0; i -= 1) {
      if (pointInRect(x, y, activeButtons[i])) return activeButtons[i].id;
    }
    return null;
  }

  resize();
  window.addEventListener('resize', resize);

  return { draw, hitTest };
}
