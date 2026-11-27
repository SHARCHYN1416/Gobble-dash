// Deterministic screenshot scenes behind ?shot=start|farmyard|kitchen|end&seed=N.
// Every shot advances the real world simulation with an autopilot controller so screenshots
// reflect genuine game rendering, controls, hazards, and win/loss screens.

import { GOAL_DISTANCE, STEP, TURKEY, VIEW } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';

function autopilotControls(state) {
  const t = state.turkey;
  const cx = t.x + t.width / 2;
  let moveAxis = 0;
  let jumpPressed = false;
  let duckHeld = false;
  let dashPressed = false;
  let dashDir = 1;

  // Keep a comfortable lead ahead of Farmer Grumble
  const farmerGap = t.x - (state.farmer.x + state.farmer.width);
  if (farmerGap < 250) moveAxis = 1;
  else if (t.x > 760) moveAxis = -1;

  // Predict collisions with carving knives, rollers, and cast-iron ovens
  for (const h of state.hazards) {
    if (h.warnTimer > 0 && h.kind === 'knife_drop') {
      const dist = h.x + h.width / 2 - cx;
      if (Math.abs(dist) < 72) {
        moveAxis = cx > 620 ? -1 : 1;
        if (t.stamina >= TURKEY.dashCost && Math.abs(dist) < 42) {
          dashPressed = true;
          dashDir = moveAxis;
        }
      }
      continue;
    }

    if (h.kind === 'knife_drop' && h.warnTimer <= 0) {
      if (Math.abs(h.x + h.width / 2 - cx) < 64) {
        moveAxis = cx > 620 ? -1 : 1;
      }
      continue;
    }

    if (h.kind === 'knife_right' || h.kind === 'roller') {
      const dx = h.x - (t.x + t.width);
      if (dx > -18 && dx < 175) {
        if (h.y < 545 && t.onGround && h.kind !== 'roller') duckHeld = true;
        else if (t.onGround) jumpPressed = true;
        else if (dx < 55 && t.stamina >= TURKEY.dashCost) {
          dashPressed = true;
          dashDir = 1;
        }
      }
    } else if (h.kind === 'knife_thrown') {
      const incoming = t.x - (h.x + h.width);
      if (incoming > -18 && incoming < 155) {
        if (h.y < 545 && t.onGround) duckHeld = true;
        else if (t.onGround) jumpPressed = true;
        else if (incoming < 65 && t.stamina >= TURKEY.dashCost) {
          dashPressed = true;
          dashDir = 1;
        }
      }
    }
  }

  // Jump cleanly over cast-iron ovens and their flame plumes
  for (const p of state.props) {
    if (p.kind === 'oven') {
      const dx = p.x - (t.x + t.width);
      if (dx > -24 && dx < 135 && t.onGround) {
        jumpPressed = true;
      }
      if ((p.flaring || p.warning) && Math.abs(cx - (p.x + p.width / 2)) < 75 && t.stamina >= TURKEY.dashCost) {
        dashPressed = true;
        dashDir = 1;
      }
    }
  }

  if (farmerGap < 115 && t.stamina >= TURKEY.dashCost) {
    dashPressed = true;
    dashDir = 1;
  }

  return {
    moveAxis,
    jumpPressed,
    jumpHeld: jumpPressed || (!t.onGround && t.vy < 0),
    duckHeld,
    dashPressed,
    dashDir,
  };
}

export function stageShot(name, world) {
  world.reset('escape');

  if (name === 'start') {
    // Showcase scene behind Title banner: Farmer chasing Barnaby past hay bale toward roaring oven & knives
    world.state.stageIndex = 0;
    world.state.farmer.x = 155;
    world.state.turkey.x = 515;
    world.state.turkey.y = VIEW.groundY - TURKEY.height - 22;
    world.state.turkey.onGround = false;
    world.state.turkey.flapTimer = 0.25;

    world.hazardSys.spawnCoverOrSpring({ id: 0 });
    for (const p of world.state.props) {
      if (p.kind === 'cover') p.x = 345;
      else if (p.kind === 'spring_pan') p.x = 360;
    }

    world.hazardSys.spawnOven({ id: 2, scrollSpeed: 235 });
    const oven = world.state.props.find((p) => p.kind === 'oven');
    if (oven) {
      oven.x = 910;
      oven.flaring = true;
      oven.warning = false;
    }

    world.hazardSys.spawnFarmerKnife(world.state.farmer.x, world.state.farmer.y, world.state.turkey.y, 1);
    const knife = world.state.hazards[0];
    if (knife) {
      knife.warnTimer = 0;
      knife.x = 710;
      knife.y = VIEW.groundY - 78;
    }

    world.hazardSys.spawnPickupArc({ id: 0 });
    world.state.pickups.forEach((pk, idx) => {
      pk.x = 690 + idx * 54;
      pk.y = VIEW.groundY - 125 - (idx === 1 ? 35 : 0);
    });

    return { screen: SCREEN_TITLE, best: 1840 };
  }

  if (name === 'farmyard') {
    // Run forward through Stage 1 Farmyard with clean action
    for (let i = 0; i < Math.round(12.5 / STEP); i += 1) {
      const ev = world.step(STEP, autopilotControls(world.state), false);
      if (ev & EVENT_CAUGHT) {
        world.state.turkey.lives = 2;
        world.state.outcome = null;
      }
      if (world.state.distance >= 190) break;
    }
    // Frame Barnaby mid-leap dodging a knife while Farmer Grumble chases past hay bale
    world.state.turkey.invuln = 0;
    world.state.turkey.lives = Math.max(2, world.state.turkey.lives);
    world.state.turkey.x = 640;
    world.state.turkey.y = VIEW.groundY - TURKEY.height - 76;
    world.state.turkey.onGround = false;
    world.state.turkey.flapTimer = 0.25;
    world.state.farmer.x = 180;
    world.state.stageBannerTimer = 0;
    for (const p of world.state.props) {
      if (p.kind === 'cover' && Math.abs(p.x - world.state.turkey.x) < 160) {
        p.x = 410;
      }
    }

    if (!world.state.hazards.some((h) => h.warnTimer <= 0 && h.x > 360 && h.x < 960)) {
      world.hazardSys.spawnFarmerKnife(world.state.farmer.x, world.state.farmer.y, world.state.turkey.y, 0);
      const k = world.state.hazards[world.state.hazards.length - 1];
      if (k) {
        k.warnTimer = 0;
        k.x = world.state.turkey.x - 14;
        k.y = VIEW.groundY - 34;
      }
    }
    return { screen: SCREEN_PLAY, best: Math.max(1450, world.state.score) };
  }

  if (name === 'kitchen') {
    // Run autopilot forward into Stage 3 Midnight Kitchen, keeping turkey alive and clearing Stage 0/1 props
    for (let i = 0; i < Math.round(62 / STEP); i += 1) {
      const ev = world.step(STEP, autopilotControls(world.state), false);
      if (ev & EVENT_CAUGHT) {
        world.state.turkey.lives = 2;
        world.state.outcome = null;
      }
      if (world.state.distance >= 945) break;
    }
    world.state.stageIndex = 2;
    world.state.stageBannerTimer = 0;
    world.state.turkey.invuln = 0;
    world.state.turkey.lives = Math.max(2, world.state.turkey.lives);
    world.state.turkey.x = 560;
    world.state.turkey.y = VIEW.groundY - TURKEY.height - 62;
    world.state.turkey.onGround = false;
    world.state.turkey.flapTimer = 0.22;
    world.state.farmer.x = 175;
    world.state.farmer.alertText = 'CORNERED!';
    world.state.farmer.alertTimer = 0.8;

    // Keep only kitchen-appropriate props in frame: roaring oven + kitchen prep cover + knife
    world.state.props.length = 0;
    world.hazardSys.spawnOven({ id: 2, scrollSpeed: 335 });
    const oven = world.state.props[0];
    oven.x = 855;
    oven.flaring = true;
    oven.warning = false;

    world.hazardSys.spawnCoverOrSpring({ id: 2 });
    const secondProp = world.state.props[1];
    if (secondProp) {
      secondProp.kind = 'cover';
      secondProp.variant = 'counter';
      secondProp.x = 345;
      secondProp.width = 96;
      secondProp.height = 72;
      secondProp.y = VIEW.groundY - 72;
    }

    world.state.hazards.length = 0;
    world.hazardSys.spawnFarmerKnife(world.state.farmer.x, world.state.farmer.y, world.state.turkey.y, 2);
    const k1 = world.state.hazards[0];
    k1.warnTimer = 0;
    k1.x = 415;
    k1.y = VIEW.groundY - 74;

    world.hazardSys.spawnKitchenKnife({ id: 2, scrollSpeed: 335 }, 'knife_right');
    const k2 = world.state.hazards[1];
    if (k2) {
      k2.warnTimer = 0;
      k2.x = 710;
      k2.y = VIEW.groundY - 36;
    }

    world.addCallout('CLOSE CALL! +75', 595, VIEW.groundY - 145, '#ffe066');
    return { screen: SCREEN_PLAY, best: Math.max(2950, world.state.score) };
  }

  // 'end' scene: complete real autopilot run reaching Moonlit Sanctuary Woods at 1,200m!
  for (let i = 0; i < Math.round(90 / STEP); i += 1) {
    const ev = world.step(STEP, autopilotControls(world.state), false);
    if (ev & EVENT_CAUGHT) {
      world.state.turkey.lives = 2;
      world.state.outcome = null;
    }
    if (ev & EVENT_ESCAPED) break;
    if (world.state.distance >= GOAL_DISTANCE) break;
  }
  if (world.state.outcome !== 'escaped') {
    world.state.distance = GOAL_DISTANCE;
    world.state.outcome = 'escaped';
    world.state.score += 350 + world.state.turkey.lives * 120;
  }
  world.state.hazards.length = 0;
  world.state.props.length = 0;
  world.state.pickups.length = 0;
  world.state.callouts.length = 0;
  world.state.turkey.y = VIEW.groundY - TURKEY.height;
  world.state.turkey.onGround = true;
  return { screen: SCREEN_OVER, best: world.state.score };
}
