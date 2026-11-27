// Hazard, cover prop, springboard, and pickup spawner and updater.
// Handles carving knives (thrown, high/low, overhead plunge), cast-iron ovens with heat plumes,
// rolling farm/kitchen obstacles, cover spots, spring pans, and collectible corn/cranberries/feathers.

import { VIEW } from './config.js';
import { randomRange } from './random.js';

export function createHazardSystem(rand) {
  const hazards = [];
  const props = [];
  const pickups = [];

  let knifeTimer = 1.4;
  let ovenTimer = 3.2;
  let rollerTimer = 2.6;
  let coverTimer = 2.1;
  let pickupTimer = 0.8;

  function reset() {
    hazards.length = 0;
    props.length = 0;
    pickups.length = 0;
    knifeTimer = 1.3;
    ovenTimer = 3.2;
    rollerTimer = 2.5;
    coverTimer = 1.8;
    pickupTimer = 0.7;
  }

  function spawnFarmerKnife(farmerX, farmerY, turkeyY, stageId) {
    const highShot = rand() < 0.42;
    const y = highShot ? VIEW.groundY - 76 : VIEW.groundY - 34;
    hazards.push({
      kind: 'knife_thrown',
      x: farmerX + 74,
      y,
      width: 62,
      height: 18,
      vx: 360 + stageId * 55,
      vy: 0,
      rotation: 0,
      spin: 0,
      warnTimer: 0.25,
      active: true,
      closeCallAwarded: false,
      fromFarmer: true,
    });
  }

  function spawnKitchenKnife(stage, forcedKind = null) {
    const useDrop = forcedKind ? forcedKind === 'knife_drop' : rand() < 0.48;
    if (useDrop) {
      // Overhead plunging carving knife with floor warning telegraph
      const targetX = randomRange(rand, 340, 1080);
      hazards.push({
        kind: 'knife_drop',
        x: targetX,
        y: -70,
        width: 26,
        height: 76,
        vx: -stage.scrollSpeed * 0.28,
        vy: 590 + stage.id * 70,
        rotation: 0,
        spin: 0,
        warnTimer: 0.65,
        active: true,
        closeCallAwarded: false,
      });
    } else {
      // Horizontal flying carving knife from the right counter (low jump or high duck!)
      const highLane = rand() < 0.45;
      const y = highLane ? VIEW.groundY - 76 : VIEW.groundY - 32;
      hazards.push({
        kind: 'knife_right',
        x: VIEW.width + 80,
        y,
        width: 66,
        height: 20,
        vx: -(stage.scrollSpeed + 220 + stage.id * 45),
        vy: 0,
        rotation: Math.PI,
        spin: 0,
        warnTimer: 0.48,
        active: true,
        closeCallAwarded: false,
      });
    }
  }

  function spawnRoller(stage) {
    const labels = ['pumpkin', 'barrel', 'roaster'];
    const variant = labels[stage.id] ?? 'pumpkin';
    const size = variant === 'barrel' ? 54 : 48;
    hazards.push({
      kind: 'roller',
      variant,
      x: VIEW.width + 60,
      y: VIEW.groundY - size,
      width: size,
      height: size,
      vx: -(stage.scrollSpeed + 115 + stage.id * 25),
      vy: 0,
      rotation: 0,
      spin: -6.2,
      warnTimer: 0,
      active: true,
      closeCallAwarded: false,
    });
  }

  function spawnOven(stage) {
    const width = 96;
    const height = 84;
    props.push({
      kind: 'oven',
      x: VIEW.width + 80,
      y: VIEW.groundY - height,
      width,
      height,
      solidTop: true,
      flarePhase: 0.35 + rand() * 0.45,
      flareCycle: Math.max(1.7, 2.5 - stage.id * 0.3),
      flaring: false,
      warning: false,
      closeCallAwarded: false,
    });
  }

  function spawnCoverOrSpring(stage) {
    const isSpring = rand() < 0.34;
    if (isSpring) {
      props.push({
        kind: 'spring_pan',
        x: VIEW.width + 70,
        y: VIEW.groundY - 26,
        width: 66,
        height: 26,
        bounceTimer: 0,
      });
      return;
    }
    const variants = ['hay', 'sacks', 'counter'];
    props.push({
      kind: 'cover',
      variant: variants[stage.id] ?? 'hay',
      x: VIEW.width + 80,
      y: VIEW.groundY - 72,
      width: 96,
      height: 72,
    });
  }

  function spawnPickupArc(stage) {
    const pattern = rand();
    const baseX = VIEW.width + 60;
    const isArc = pattern < 0.45;
    const count = isArc ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      let kind = 'corn';
      if (!isArc && rand() < 0.14) kind = 'feather';
      else if (rand() < 0.32) kind = 'cranberry';
      const arcOffset = isArc ? Math.sin((i / 2) * Math.PI) * 95 : randomRange(rand, 25, 130);
      pickups.push({
        kind,
        x: baseX + i * 54,
        y: VIEW.groundY - 46 - arcOffset,
        width: 30,
        height: 30,
        bobPhase: rand() * Math.PI * 2,
        collected: false,
      });
    }
  }

  function update(dt, stage, scrollDx) {
    let ovenFlared = false;
    let knifeSpawned = false;

    knifeTimer -= dt;
    if (knifeTimer <= 0) {
      knifeTimer = stage.knifeInterval * randomRange(rand, 0.78, 1.22);
      spawnKitchenKnife(stage);
      knifeSpawned = true;
    }

    ovenTimer -= dt;
    if (ovenTimer <= 0) {
      ovenTimer = stage.ovenInterval * randomRange(rand, 0.82, 1.18);
      if (stage.id >= 1) spawnOven(stage);
    }

    rollerTimer -= dt;
    if (rollerTimer <= 0) {
      rollerTimer = stage.rollerInterval * randomRange(rand, 0.8, 1.25);
      spawnRoller(stage);
    }

    coverTimer -= dt;
    if (coverTimer <= 0) {
      coverTimer = stage.coverInterval * randomRange(rand, 0.82, 1.2);
      spawnCoverOrSpring(stage);
    }

    pickupTimer -= dt;
    if (pickupTimer <= 0) {
      pickupTimer = stage.pickupInterval * randomRange(rand, 0.75, 1.25);
      spawnPickupArc(stage);
    }

    for (let i = hazards.length - 1; i >= 0; i -= 1) {
      const h = hazards[i];
      if (h.warnTimer > 0) {
        h.warnTimer -= dt;
        if (h.kind === 'knife_drop') h.x += h.vx * dt;
      } else {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.rotation += h.spin * dt;
      }
      if (
        h.x < -160 ||
        h.x > VIEW.width + 180 ||
        h.y > VIEW.groundY + 80 ||
        !h.active
      ) {
        hazards.splice(i, 1);
      }
    }

    for (let i = props.length - 1; i >= 0; i -= 1) {
      const p = props[i];
      p.x -= scrollDx;
      if (p.kind === 'oven') {
        p.flarePhase += dt;
        const cyclePos = p.flarePhase % p.flareCycle;
        const warnStart = p.flareCycle * 0.5;
        const flareStart = p.flareCycle * 0.72;
        const wasFlaring = p.flaring;
        p.warning = cyclePos >= warnStart && cyclePos < flareStart;
        p.flaring = cyclePos >= flareStart;
        if (p.flaring && !wasFlaring) {
          ovenFlared = true;
        }
      } else if (p.kind === 'spring_pan' && p.bounceTimer > 0) {
        p.bounceTimer = Math.max(0, p.bounceTimer - dt);
      }
      if (p.x + p.width < -140) {
        props.splice(i, 1);
      }
    }

    for (let i = pickups.length - 1; i >= 0; i -= 1) {
      const item = pickups[i];
      item.x -= scrollDx;
      item.bobPhase += dt * 4.2;
      if (item.collected || item.x + item.width < -80) {
        pickups.splice(i, 1);
      }
    }

    return { ovenFlared, knifeSpawned };
  }

  return {
    hazards,
    props,
    pickups,
    reset,
    spawnFarmerKnife,
    spawnOven,
    spawnKitchenKnife,
    spawnCoverOrSpring,
    spawnPickupArc,
    update,
  };
}
