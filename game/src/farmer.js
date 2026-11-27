// Farmer Grumble AI: actively chases, searches with a lantern beam when turkey hides,
// throws carving knives, and surges when cornering the turkey near ovens or barriers.

import { FARMER, VIEW } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_CORNER = 'corner';
export const FARMER_STUNNED = 'stunned';

export function createFarmer() {
  const farmer = {
    x: FARMER.baseX,
    y: VIEW.groundY - FARMER.height,
    width: FARMER.width,
    height: FARMER.height,
    mode: FARMER_CHASE,
    searchTimer: 0,
    lungeTimer: 0,
    lungeCooldown: FARMER.lungeCooldown,
    throwTimer: FARMER.knifeThrowInterval,
    stunTimer: 0,
    animTime: 0,
    alertText: '',
    alertTimer: 0,
    lanternAngle: 0,
  };

  function reset() {
    farmer.x = FARMER.baseX;
    farmer.y = VIEW.groundY - FARMER.height;
    farmer.mode = FARMER_CHASE;
    farmer.searchTimer = 0;
    farmer.lungeTimer = 0;
    farmer.lungeCooldown = FARMER.lungeCooldown;
    farmer.throwTimer = FARMER.knifeThrowInterval;
    farmer.stunTimer = 0;
    farmer.animTime = 0;
    farmer.alertText = '';
    farmer.alertTimer = 0;
    farmer.lanternAngle = 0;
  }

  function showAlert(text, duration = 1.1) {
    farmer.alertText = text;
    farmer.alertTimer = duration;
  }

  function stun(seconds = 1.0, pushBack = 65) {
    farmer.mode = FARMER_STUNNED;
    farmer.stunTimer = seconds;
    farmer.lungeTimer = 0;
    farmer.x = Math.max(FARMER.minX, farmer.x - pushBack);
    showAlert('WHOA!', 0.9);
  }

  function getHitbox() {
    return {
      x: farmer.x + 14,
      y: farmer.y + 18,
      width: farmer.width - 24,
      height: farmer.height - 20,
    };
  }

  function update(dt, turkey, stage, hazardAhead, dashActive) {
    let threwKnife = false;
    let spottedTurkey = false;
    let stealthEscaped = false;

    farmer.animTime += dt;
    if (farmer.alertTimer > 0) farmer.alertTimer = Math.max(0, farmer.alertTimer - dt);

    const gap = turkey.x - (farmer.x + farmer.width);

    if (farmer.mode === FARMER_STUNNED) {
      farmer.stunTimer -= dt;
      farmer.x = Math.max(FARMER.minX, farmer.x - 45 * dt);
      if (farmer.stunTimer <= 0) {
        farmer.mode = FARMER_CHASE;
      }
      return { threwKnife, spottedTurkey, stealthEscaped };
    }

    // Handle stealth cover transitions
    if (turkey.hiding) {
      if (farmer.mode !== FARMER_SEARCH) {
        farmer.mode = FARMER_SEARCH;
        farmer.searchTimer = FARMER.searchDuration;
        farmer.lungeTimer = 0;
        showAlert('?', 1.3);
      }
      farmer.searchTimer -= dt;
      farmer.lanternAngle = Math.sin(farmer.animTime * 4.5) * 0.28;
      // Farmer creeps slowly while scanning; if he closes right onto cover or search ends, he spots the turkey
      farmer.x = Math.max(FARMER.minX, farmer.x - FARMER.hiddenDecayRate * 0.55 * dt);
      if (gap < 36 || farmer.searchTimer <= 0) {
        farmer.mode = FARMER_CHASE;
        showAlert('!', 1.2);
        spottedTurkey = true;
      }
      return { threwKnife, spottedTurkey, stealthEscaped };
    } else if (farmer.mode === FARMER_SEARCH) {
      // Turkey emerged from cover! If farmer was still scanning, count as a clean stealth slip
      if (gap > 170) {
        stealthEscaped = true;
        farmer.x = Math.max(FARMER.minX, farmer.x - 42);
      } else {
        showAlert('!', 1.1);
        spottedTurkey = true;
      }
      farmer.mode = FARMER_CHASE;
    }

    // Cornering check: turkey has an oven or tall hazard directly ahead and farmer is close behind
    if (hazardAhead && gap < 270) {
      if (farmer.mode !== FARMER_CORNER) {
        farmer.mode = FARMER_CORNER;
        showAlert('CORNERED!', 1.0);
      }
    } else {
      farmer.mode = FARMER_CHASE;
    }

    // Periodic lunge when close
    farmer.lungeCooldown -= dt * stage.farmerAggro;
    if (farmer.lungeCooldown <= 0 && gap > 70 && gap < 330 && !dashActive) {
      farmer.lungeTimer = FARMER.lungeDuration;
      farmer.lungeCooldown = FARMER.lungeCooldown / stage.farmerAggro;
      showAlert('!', 0.8);
    }

    // Farmer movement relative to camera scroll
    let speedDelta = FARMER.chaseRate * stage.farmerAggro;
    if (farmer.mode === FARMER_CORNER) speedDelta *= 1.45;
    if (farmer.lungeTimer > 0) {
      farmer.lungeTimer = Math.max(0, farmer.lungeTimer - dt);
      speedDelta += FARMER.lungeSpeed;
    }
    if (dashActive) {
      // Dashing creates breathing room against the pursuing farmer
      speedDelta -= 145;
    } else if (turkey.vx > 140) {
      // Sprinting right helps maintain lead
      speedDelta -= 28;
    } else if (turkey.vx < -90) {
      // Running backward toward the farmer rapidly narrows the gap
      speedDelta += 32;
    }

    farmer.x = Math.max(FARMER.minX, Math.min(FARMER.maxCatchX, farmer.x + speedDelta * dt));

    // Carving knife throw timer (only when enough distance to telegraph fairly)
    farmer.throwTimer -= dt * stage.farmerAggro;
    if (farmer.throwTimer <= 0 && gap > 220) {
      farmer.throwTimer = FARMER.knifeThrowInterval / stage.farmerAggro;
      threwKnife = true;
      showAlert('SLASH!', 0.7);
    }

    return { threwKnife, spottedTurkey, stealthEscaped };
  }

  return {
    farmer,
    reset,
    showAlert,
    stun,
    getHitbox,
    update,
  };
}
