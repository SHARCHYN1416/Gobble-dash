// Core fixed-step world simulation: manages stages, collisions, particles, floating callouts,
// close calls, score/combo multipliers, and caught/escaped end conditions.

import { GOAL_DISTANCE, SCORING, STAGES, TURKEY, VIEW } from './config.js';
import { createFarmer } from './farmer.js';
import { createHazardSystem } from './hazards.js';
import { createTurkey } from './turkey.js';
import { randomRange } from './random.js';

export const EVENT_JUMP = 1;
export const EVENT_DASH = 2;
export const EVENT_PICKUP = 4;
export const EVENT_HIDE = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_KNIFE = 32;
export const EVENT_OVEN = 64;
export const EVENT_BOUNCE = 128;
export const EVENT_CLOSE_CALL = 256;
export const EVENT_HIT = 512;
export const EVENT_ESCAPED = 1024;
export const EVENT_CAUGHT = 2048;

function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function nearMiss(a, b, pad = 26) {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width + pad > b.x &&
    a.y < b.y + b.height + pad &&
    a.y + a.height + pad > b.y
  );
}

export function createWorld(rand) {
  const turkeyCtrl = createTurkey();
  const farmerCtrl = createFarmer();
  const hazardSys = createHazardSystem(rand);

  const particles = [];
  const callouts = [];

  const state = {
    mode: 'escape', // 'escape' or 'endless'
    turkey: turkeyCtrl.turkey,
    farmer: farmerCtrl.farmer,
    hazards: hazardSys.hazards,
    props: hazardSys.props,
    pickups: hazardSys.pickups,
    particles,
    callouts,
    stageIndex: 0,
    stageBannerTimer: 0,
    distance: 0,
    scrollOffset: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    knivesDodged: 0,
    closeCalls: 0,
    cornCollected: 0,
    elapsed: 0,
    shakeTimer: 0,
    shakePower: 0,
    outcome: null, // null | 'escaped' | 'caught'
    lastPickupKind: 'corn',
    meterAccumulator: 0,
  };

  function addCallout(text, x, y, color = '#ffe082') {
    let placedY = y;
    for (const existing of callouts) {
      if (Math.abs(existing.x - x) < 120 && Math.abs(existing.y - placedY) < 28) {
        placedY = existing.y - 28;
      }
    }
    if (callouts.length >= 4) callouts.shift();
    callouts.push({ text, x, y: Math.max(118, placedY), vy: -46, life: 0.95, maxLife: 0.95, color });
  }

  function spawnParticles(x, y, count, palette, speedScale = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = randomRange(rand, 0, Math.PI * 2);
      const speed = randomRange(rand, 60, 260) * speedScale;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: randomRange(rand, 4, 10),
        color: palette[Math.floor(rand() * palette.length)],
        life: randomRange(rand, 0.35, 0.75),
        maxLife: 0.75,
        kind: rand() < 0.45 ? 'feather' : 'spark',
        rotation: randomRange(rand, 0, Math.PI * 2),
      });
    }
  }

  function reset(mode = state.mode) {
    state.mode = mode;
    turkeyCtrl.reset();
    farmerCtrl.reset();
    hazardSys.reset();
    particles.length = 0;
    callouts.length = 0;
    state.stageIndex = 0;
    state.stageBannerTimer = 2.6;
    state.distance = 0;
    state.scrollOffset = 0;
    state.score = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.knivesDodged = 0;
    state.closeCalls = 0;
    state.cornCollected = 0;
    state.elapsed = 0;
    state.shakeTimer = 0;
    state.shakePower = 0;
    state.outcome = null;
    state.meterAccumulator = 0;
  }

  function currentStage() {
    if (state.mode === 'endless' && state.distance >= 800) {
      const base = STAGES[2];
      const extra = Math.floor((state.distance - 800) / 400);
      return {
        ...base,
        scrollSpeed: Math.min(470, base.scrollSpeed + extra * 24),
        knifeInterval: Math.max(0.55, base.knifeInterval - extra * 0.08),
        ovenInterval: Math.max(1.8, base.ovenInterval - extra * 0.16),
        farmerAggro: Math.min(1.85, base.farmerAggro + extra * 0.1),
      };
    }
    if (state.distance >= STAGES[2].startDist) return STAGES[2];
    if (state.distance >= STAGES[1].startDist) return STAGES[1];
    return STAGES[0];
  }

  function rankTitle() {
    if (state.outcome === 'escaped') {
      if (state.score >= 4200 && turkeyCtrl.turkey.lives === TURKEY.maxLives) return 'Thanksgiving Legend';
      if (state.score >= 2800) return 'Master Escapee';
      return 'Free Bird';
    }
    if (state.distance >= 800) return 'Kitchen Survivor';
    if (state.distance >= 400) return 'Pantry Sprinter';
    return 'Plump Target';
  }

  function applyHit(events, reason) {
    const t = turkeyCtrl.turkey;
    if (t.invuln > 0) return events;
    t.lives -= 1;
    t.invuln = TURKEY.invulnSeconds;
    t.squashX = 1.3;
    t.squashY = 0.72;
    state.combo = 1;
    state.comboTimer = 0;
    state.shakeTimer = 0.28;
    state.shakePower = 11;
    spawnParticles(t.x + t.width / 2, t.y + t.height / 2, 16, ['#b8332a', '#de6e24', '#f2b83a', '#ffffff'], 1.2);
    addCallout(reason, t.x + t.width / 2, t.y - 12, '#ff6b5a');
    events |= EVENT_HIT;
    if (t.lives <= 0) {
      state.outcome = 'caught';
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  function step(dt, controls, demoMode = false) {
    let events = 0;
    state.elapsed += dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.stageBannerTimer > 0) state.stageBannerTimer = Math.max(0, state.stageBannerTimer - dt);

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    const stage = currentStage();
    if (stage.id !== state.stageIndex) {
      state.stageIndex = stage.id;
      state.stageBannerTimer = 2.6;
      addCallout(stage.name.toUpperCase() + '!', VIEW.width / 2, 150, '#ffd56b');
    }

    const effectiveScroll = turkeyCtrl.turkey.hiding
      ? stage.scrollSpeed * 0.22
      : stage.scrollSpeed + (turkeyCtrl.turkey.dashTimer > 0 ? 150 : 0);
    const scrollDx = effectiveScroll * dt;
    state.scrollOffset += scrollDx;

    if (!demoMode) {
      const metersDelta = scrollDx * 0.055;
      state.distance += metersDelta;
      state.meterAccumulator += metersDelta;
      while (state.meterAccumulator >= 1) {
        state.meterAccumulator -= 1;
        state.score += SCORING.meterPoints;
      }
    }

    // Check cover overlap and standable oven tops
    const tBox = turkeyCtrl.getHitbox();
    let insideCover = false;
    let supportTopY = null;
    let hazardAhead = false;

    for (const p of hazardSys.props) {
      if (p.kind === 'cover' && boxesOverlap(tBox, p)) {
        insideCover = true;
      }
      if (p.kind === 'oven') {
        const horizMatch = tBox.x + tBox.width > p.x + 8 && tBox.x < p.x + p.width - 8;
        if (horizMatch) supportTopY = p.y;
        if (p.x > turkeyCtrl.turkey.x && p.x - turkeyCtrl.turkey.x < 170) hazardAhead = true;
      }
    }

    const tEvents = turkeyCtrl.update(dt, controls, insideCover, supportTopY);
    if (tEvents.jumped) {
      events |= EVENT_JUMP;
      spawnParticles(turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y + turkeyCtrl.turkey.height, 6, ['#e8c39e', '#d8a648'], 0.6);
    }
    if (tEvents.dashed) {
      events |= EVENT_DASH;
      spawnParticles(turkeyCtrl.turkey.x + 20, turkeyCtrl.turkey.y + 32, 12, ['#b8332a', '#de6e24', '#f2b83a'], 1.1);
      addCallout('DASH!', turkeyCtrl.turkey.x + 32, turkeyCtrl.turkey.y - 10, '#ffe066');
    }
    if (tEvents.startedHide) {
      events |= EVENT_HIDE;
      addCallout('HIDDEN!', turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y - 12, '#9ee493');
    }

    const hzEvents = hazardSys.update(dt, stage, scrollDx);
    if (hzEvents.knifeSpawned) events |= EVENT_KNIFE;
    if (hzEvents.ovenFlared) events |= EVENT_OVEN;

    const fEvents = farmerCtrl.update(dt, turkeyCtrl.turkey, stage, hazardAhead, turkeyCtrl.turkey.dashTimer > 0);
    if (fEvents.threwKnife) {
      hazardSys.spawnFarmerKnife(farmerCtrl.farmer.x, farmerCtrl.farmer.y, turkeyCtrl.turkey.y, stage.id);
      events |= EVENT_KNIFE;
    }
    if (fEvents.spottedTurkey) {
      events |= EVENT_SPOTTED;
      addCallout('SPOTTED!', turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y - 18, '#ff7b54');
    }
    if (fEvents.stealthEscaped) {
      state.score += SCORING.hideEscapePoints * state.combo;
      addCallout(`SLIPPED AWAY! +${SCORING.hideEscapePoints * state.combo}`, turkeyCtrl.turkey.x + 40, turkeyCtrl.turkey.y - 20, '#9ee493');
    }

    if (!demoMode) {
      const updatedBox = turkeyCtrl.getHitbox();

      // Roasting pan springboards
      for (const p of hazardSys.props) {
        if (p.kind === 'spring_pan' && turkeyCtrl.turkey.vy >= 0 && boxesOverlap(updatedBox, p)) {
          turkeyCtrl.triggerBounce(-950);
          p.bounceTimer = 0.25;
          events |= EVENT_BOUNCE;
          addCallout('BOING!', p.x + p.width / 2, p.y - 10, '#ffd166');
          spawnParticles(p.x + p.width / 2, p.y, 10, ['#ffd166', '#ffffff'], 0.8);
        }
        // Oven contact: glowing open front or upward flame plume
        if (p.kind === 'oven') {
          const frontBox = { x: p.x + 6, y: p.y + 18, width: p.width - 12, height: p.height - 18 };
          const plumeBox = { x: p.x + 14, y: p.y - 98, width: p.width - 28, height: 102 };
          if (boxesOverlap(updatedBox, frontBox) || (p.flaring && boxesOverlap(updatedBox, plumeBox))) {
            events = applyHit(events, 'ROASTED!');
          } else if (p.flaring && !p.closeCallAwarded && nearMiss(updatedBox, plumeBox, 24)) {
            p.closeCallAwarded = true;
            state.closeCalls += 1;
            const bonus = SCORING.closeCallPoints * state.combo;
            state.score += bonus;
            addCallout(`CLOSE CALL! +${bonus}`, turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y - 16, '#ffd166');
            events |= EVENT_CLOSE_CALL;
          }
        }
      }

      // Hazards (knives & rollers)
      for (const h of hazardSys.hazards) {
        if (h.warnTimer > 0) continue;
        const hitBox = { x: h.x + 4, y: h.y + 4, width: h.width - 8, height: h.height - 8 };
        if (boxesOverlap(updatedBox, hitBox)) {
          // Dash gives brief graze immunity on thrown/flying knives!
          if (turkeyCtrl.turkey.dashTimer > 0 && h.kind !== 'roller') {
            if (!h.closeCallAwarded) {
              h.closeCallAwarded = true;
              state.knivesDodged += 1;
              state.closeCalls += 1;
              const bonus = SCORING.closeCallPoints * state.combo;
              state.score += bonus;
              addCallout(`DASH DODGE! +${bonus}`, turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y - 16, '#ffe066');
              events |= EVENT_CLOSE_CALL;
            }
          } else {
            h.active = false;
            events = applyHit(events, h.kind === 'roller' ? 'TRIPPED!' : 'CARVED!');
          }
        } else if (!h.closeCallAwarded && nearMiss(updatedBox, hitBox, 26)) {
          h.closeCallAwarded = true;
          state.knivesDodged += 1;
          state.closeCalls += 1;
          const bonus = SCORING.closeCallPoints * state.combo;
          state.score += bonus;
          addCallout(`CLOSE CALL! +${bonus}`, turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y - 16, '#ffe066');
          events |= EVENT_CLOSE_CALL;
        }
      }

      // Farmer physical grab check
      if (!turkeyCtrl.turkey.hiding && boxesOverlap(updatedBox, farmerCtrl.getHitbox())) {
        events = applyHit(events, 'GRABBED!');
        if (turkeyCtrl.turkey.lives > 0) {
          farmerCtrl.stun(0.95, 110);
          turkeyCtrl.turkey.x = Math.min(TURKEY.maxX, turkeyCtrl.turkey.x + 115);
        }
      }

      // Pickups
      for (const item of hazardSys.pickups) {
        if (item.collected) continue;
        if (boxesOverlap(updatedBox, item)) {
          item.collected = true;
          state.lastPickupKind = item.kind;
          events |= EVENT_PICKUP;
          if (item.kind === 'feather') {
            if (turkeyCtrl.turkey.lives < TURKEY.maxLives) {
              turkeyCtrl.turkey.lives += 1;
              addCallout('+1 LIFE!', item.x + 15, item.y - 10, '#ffd166');
            } else {
              state.score += 100 * state.combo;
              addCallout(`GOLDEN FEATHER! +${100 * state.combo}`, item.x + 15, item.y - 10, '#ffd166');
            }
            spawnParticles(item.x + 15, item.y + 15, 10, ['#ffd166', '#ffffff'], 0.85);
          } else if (item.kind === 'cranberry') {
            state.combo = Math.min(SCORING.maxCombo, state.combo + 1);
            state.comboTimer = SCORING.comboTimeout;
            const pts = SCORING.cranberryPoints * state.combo;
            state.score += pts;
            state.cornCollected += 1;
            addCallout(`+${pts} x${state.combo}`, item.x + 15, item.y - 10, '#ff8fa3');
            spawnParticles(item.x + 15, item.y + 15, 7, ['#e63946', '#ff8fa3'], 0.7);
          } else {
            state.comboTimer = Math.max(state.comboTimer, SCORING.comboTimeout * 0.8);
            const pts = SCORING.cornPoints * state.combo;
            state.score += pts;
            state.cornCollected += 1;
            turkeyCtrl.turkey.stamina = Math.min(TURKEY.maxStamina, turkeyCtrl.turkey.stamina + 16);
            addCallout(`+${pts}`, item.x + 15, item.y - 10, '#ffe066');
            spawnParticles(item.x + 15, item.y + 15, 6, ['#f7cc46', '#6a994e'], 0.65);
          }
        }
      }

      // Check victory in story escape mode
      if (state.mode === 'escape' && state.distance >= GOAL_DISTANCE && state.outcome === null) {
        state.distance = GOAL_DISTANCE;
        state.outcome = 'escaped';
        state.score += SCORING.escapeBonus + turkeyCtrl.turkey.lives * SCORING.lifeBonus;
        hazardSys.hazards.length = 0;
        hazardSys.props.length = 0;
        hazardSys.pickups.length = 0;
        spawnParticles(turkeyCtrl.turkey.x + 34, turkeyCtrl.turkey.y + 20, 26, ['#f2b83a', '#de6e24', '#b8332a', '#ffffff'], 1.3);
        events |= EVENT_ESCAPED;
      }
    }

    // Update particles & floating callouts
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.life -= dt;
      pt.vy += 420 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += 4 * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = callouts.length - 1; i >= 0; i -= 1) {
      const c = callouts[i];
      c.life -= dt;
      c.y += c.vy * dt;
      if (c.life <= 0) callouts.splice(i, 1);
    }

    return events;
  }

  reset('escape');
  return {
    state,
    hazardSys,
    reset,
    currentStage,
    rankTitle,
    step,
    addCallout,
    spawnParticles,
  };
}
