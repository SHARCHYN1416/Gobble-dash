// Player turkey state and responsive movement physics:
// horizontal steering, coyote-time jump, variable jump arc, duck/stealth cover, and feather dash.

import { TURKEY, VIEW } from './config.js';

export function createTurkey() {
  const turkey = {
    x: TURKEY.startX,
    y: VIEW.groundY - TURKEY.height,
    vx: 0,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    coyoteTimer: 0,
    jumpBuffer: 0,
    crouching: false,
    hiding: false,
    dashTimer: 0,
    dashDir: 1,
    stamina: TURKEY.maxStamina,
    invuln: 0,
    lives: TURKEY.maxLives,
    facing: 1,
    animTime: 0,
    squashX: 1,
    squashY: 1,
    flapTimer: 0,
  };

  function reset() {
    turkey.x = TURKEY.startX;
    turkey.y = VIEW.groundY - TURKEY.height;
    turkey.vx = 0;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.coyoteTimer = 0;
    turkey.jumpBuffer = 0;
    turkey.crouching = false;
    turkey.hiding = false;
    turkey.dashTimer = 0;
    turkey.dashDir = 1;
    turkey.stamina = TURKEY.maxStamina;
    turkey.invuln = 0;
    turkey.lives = TURKEY.maxLives;
    turkey.facing = 1;
    turkey.animTime = 0;
    turkey.squashX = 1;
    turkey.squashY = 1;
    turkey.flapTimer = 0;
  }

  function getHitbox() {
    const duckTrim = turkey.crouching ? 22 : 0;
    const insetX = TURKEY.hitboxInsetX;
    const insetY = TURKEY.hitboxInsetY;
    return {
      x: turkey.x + insetX,
      y: turkey.y + insetY + duckTrim,
      width: turkey.width - insetX * 2,
      height: turkey.height - insetY - duckTrim,
    };
  }

  function triggerBounce(velocity = -940) {
    turkey.vy = velocity;
    turkey.onGround = false;
    turkey.coyoteTimer = 0;
    turkey.crouching = false;
    turkey.hiding = false;
    turkey.squashX = 0.78;
    turkey.squashY = 1.28;
    turkey.flapTimer = 0.35;
  }

  function update(dt, controls, insideCover, supportTopY) {
    let jumped = false;
    let dashed = false;
    let startedHide = false;

    turkey.animTime += dt;
    if (turkey.invuln > 0) turkey.invuln = Math.max(0, turkey.invuln - dt);
    if (turkey.flapTimer > 0) turkey.flapTimer = Math.max(0, turkey.flapTimer - dt);

    // Smoothly return squash/stretch to neutral
    turkey.squashX += (1 - turkey.squashX) * Math.min(1, dt * 14);
    turkey.squashY += (1 - turkey.squashY) * Math.min(1, dt * 14);

    if (controls.jumpPressed) {
      turkey.jumpBuffer = TURKEY.jumpBufferTime;
    } else if (turkey.jumpBuffer > 0) {
      turkey.jumpBuffer = Math.max(0, turkey.jumpBuffer - dt);
    }

    if (turkey.onGround) {
      turkey.coyoteTimer = TURKEY.coyoteTime;
    } else if (turkey.coyoteTimer > 0) {
      turkey.coyoteTimer = Math.max(0, turkey.coyoteTimer - dt);
    }

    // Ducking & stealth cover check
    const wantsDuck = controls.duckHeld && turkey.onGround && turkey.dashTimer <= 0;
    const wasHiding = turkey.hiding;
    turkey.crouching = wantsDuck;
    turkey.hiding = wantsDuck && insideCover;
    if (turkey.hiding && !wasHiding) {
      startedHide = true;
    }

    // Stamina regeneration (faster when tucked safely behind cover)
    const regenRate = turkey.hiding ? TURKEY.dashRegen * 2.1 : TURKEY.dashRegen;
    turkey.stamina = Math.min(TURKEY.maxStamina, turkey.stamina + regenRate * dt);

    // Trigger feather dash
    if (controls.dashPressed && turkey.dashTimer <= 0 && turkey.stamina >= TURKEY.dashCost) {
      turkey.stamina -= TURKEY.dashCost;
      turkey.dashTimer = TURKEY.dashDuration;
      turkey.dashDir = controls.dashDir || (controls.moveAxis !== 0 ? controls.moveAxis : 1);
      turkey.facing = turkey.dashDir;
      turkey.crouching = false;
      turkey.hiding = false;
      turkey.squashX = 1.26;
      turkey.squashY = 0.8;
      turkey.flapTimer = 0.25;
      dashed = true;
    }

    // Horizontal velocity
    if (turkey.dashTimer > 0) {
      turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
      turkey.vx = turkey.dashDir * TURKEY.dashSpeed;
    } else {
      const steerSpeed = turkey.hiding ? TURKEY.moveSpeed * 0.35 : turkey.crouching ? TURKEY.moveSpeed * 0.58 : TURKEY.moveSpeed;
      const targetVx = controls.moveAxis * steerSpeed;
      turkey.vx += (targetVx - turkey.vx) * Math.min(1, dt * 18);
      if (controls.moveAxis !== 0) turkey.facing = controls.moveAxis;
    }

    // Jump check with coyote time + input buffer
    if (turkey.jumpBuffer > 0 && turkey.coyoteTimer > 0) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      turkey.coyoteTimer = 0;
      turkey.jumpBuffer = 0;
      turkey.crouching = false;
      turkey.hiding = false;
      turkey.squashX = 0.82;
      turkey.squashY = 1.24;
      turkey.flapTimer = 0.3;
      jumped = true;
    }

    // Variable jump height for nimble dodging under high blades
    if (!controls.jumpHeld && turkey.vy < -280) {
      turkey.vy *= 0.86;
    }

    // Gravity (slightly reduced during dash for crisp horizontal leaps)
    const gravityScale = turkey.dashTimer > 0 ? 0.35 : 1;
    turkey.vy += TURKEY.gravity * gravityScale * dt;

    const prevBottom = turkey.y + turkey.height;
    turkey.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, turkey.x + turkey.vx * dt));
    turkey.y += turkey.vy * dt;

    // Platform / ground collision (supports standing on cool oven top racks!)
    const floorY = supportTopY !== null && prevBottom <= supportTopY + 12 && turkey.vy >= 0 ? supportTopY : VIEW.groundY;
    if (turkey.y + turkey.height >= floorY) {
      if (!turkey.onGround && turkey.vy > 220) {
        turkey.squashX = 1.18;
        turkey.squashY = 0.84;
      }
      turkey.y = floorY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
    } else {
      turkey.onGround = false;
    }

    return { jumped, dashed, startedHide };
  }

  return {
    turkey,
    reset,
    getHitbox,
    triggerBounce,
    update,
  };
}
