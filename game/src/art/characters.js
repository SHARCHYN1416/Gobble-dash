// Procedural expressive character art for Barnaby the Turkey and Farmer Grumble,
// complete with tail-feather animation, wing flaps, search lantern cone, and comic alert bubbles.

import { PALETTE, VIEW } from '../config.js';
import { FARMER_CORNER, FARMER_SEARCH, FARMER_STUNNED } from '../farmer.js';

export function drawTurkey(ctx, turkey, state) {
  // Blink cleanly during post-hit invulnerability frames
  if (turkey.invuln > 0 && Math.floor(turkey.invuln * 14) % 2 === 0) return;

  const cx = turkey.x + turkey.width / 2;
  const footY = turkey.y + turkey.height;

  // Ground shadow scales with height above ground
  const heightAboveGround = Math.max(0, VIEW.groundY - footY);
  const shadowScale = Math.max(0.35, 1 - heightAboveGround / 280);
  ctx.fillStyle = 'rgba(20, 10, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, VIEW.groundY + 4, 28 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden dash trail afterimages
  if (turkey.dashTimer > 0) {
    for (let g = 1; g <= 3; g += 1) {
      ctx.fillStyle = `rgba(245, 184, 61, ${0.35 - g * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(cx - turkey.dashDir * g * 18, footY - 26, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(turkey.facing * turkey.squashX, turkey.squashY * (turkey.crouching ? 0.68 : 1));

  // Stealth shield halo when tucked inside cover
  if (turkey.hiding) {
    ctx.strokeStyle = 'rgba(158, 228, 147, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -24, 42, Math.PI, 0);
    ctx.stroke();
  }

  // Animated kicking legs
  const stride = turkey.onGround && !turkey.crouching ? Math.sin(turkey.animTime * 18) * 8 : 5;
  ctx.strokeStyle = PALETTE.beak;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -14);
  ctx.lineTo(-9 + stride, -2);
  ctx.moveTo(7, -14);
  ctx.lineTo(9 - stride, -2);
  ctx.stroke();

  // Fanned layered autumn tail feathers (behind body)
  const tailSpread = turkey.onGround ? 0 : 0.16;
  for (let i = 0; i < PALETTE.turkeyTail.length; i += 1) {
    const radius = 37 - i * 5.5;
    ctx.fillStyle = PALETTE.turkeyTail[i];
    ctx.beginPath();
    ctx.ellipse(-10, -28, radius, radius * 0.85, -0.35 - tailSpread, Math.PI * 0.72, Math.PI * 1.92);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Plump chestnut body + belly highlight
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -26, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.turkeyBelly;
  ctx.beginPath();
  ctx.ellipse(5, -24, 14, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated flapping wing
  const wingAngle = turkey.flapTimer > 0 || !turkey.onGround ? Math.sin(turkey.animTime * 34) * 0.45 : -0.1;
  ctx.save();
  ctx.translate(-3, -27);
  ctx.rotate(wingAngle);
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-2, 4, 13, 8, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Bobbing head, cartoon eyes, beak, and red Thanksgiving wattle
  const headBob = Math.sin(turkey.animTime * 14) * 1.5;
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(16, -45 + headBob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Red snood & wattle
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(19, -33 + headBob, 4.5, 7.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24, -52 + headBob, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Orange beak
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(25, -47 + headBob);
  ctx.lineTo(36, -43 + headBob);
  ctx.lineTo(25, -39 + headBob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Expressive eye (widens when farmer is close!)
  const dangerClose = state.turkey.x - state.farmer.x < 240;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(19, -47 + headBob, dangerClose ? 5.2 : 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18100d';
  ctx.beginPath();
  ctx.arc(dangerClose ? 17.5 : 20, -47 + headBob, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawFarmer(ctx, farmer, turkey, stageId) {
  const cx = farmer.x + farmer.width / 2;
  const footY = farmer.y + farmer.height;
  const stride = Math.sin(farmer.animTime * 14);
  const bob = Math.abs(stride) * 4;

  // Lantern search cone when turkey is hiding behind cover
  if (farmer.mode === FARMER_SEARCH) {
    ctx.save();
    ctx.translate(farmer.x + farmer.width - 6, footY - 62);
    ctx.rotate(farmer.lanternAngle);
    const beam = ctx.createLinearGradient(0, 0, 290, 0);
    beam.addColorStop(0, 'rgba(255, 224, 112, 0.45)');
    beam.addColorStop(1, 'rgba(255, 224, 112, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(290, -78);
    ctx.lineTo(290, 74);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 10, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, VIEW.groundY + 4, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, footY - bob);
  if (farmer.mode === FARMER_STUNNED) ctx.rotate(-0.14);

  // Stomping boots
  ctx.fillStyle = '#2d1a12';
  ctx.fillRect(-20 + stride * 12, -20, 18, 20);
  ctx.fillRect(4 - stride * 12, -20, 18, 20);

  // Overalls & plaid shirt
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-24, -76, 48, 34);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-22, -52, 44, 36);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-22, -52, 44, 36);

  // Chef apron in Stage 2 Kitchen
  if (stageId >= 2) {
    ctx.fillStyle = PALETTE.farmerApron;
    ctx.fillRect(-16, -64, 32, 44);
    ctx.strokeStyle = '#c9bfb3';
    ctx.strokeRect(-16, -64, 32, 44);
  }

  // Brandished Carving Knife in front hand!
  const swing = farmer.mode === FARMER_CORNER ? Math.sin(farmer.animTime * 22) * 0.4 : Math.sin(farmer.animTime * 10) * 0.2;
  ctx.save();
  ctx.translate(22, -62);
  ctx.rotate(-0.55 + swing);
  ctx.fillStyle = PALETTE.woodHandle;
  ctx.fillRect(0, -4, 16, 8);
  ctx.fillStyle = PALETTE.steelLight;
  ctx.beginPath();
  ctx.moveTo(16, -7);
  ctx.lineTo(54, -4);
  ctx.lineTo(50, 7);
  ctx.lineTo(16, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Head, bushy brows, mustache
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(2, -92, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Angry brows & eye
  ctx.fillStyle = '#4a2914';
  ctx.fillRect(2, -98, 12, 4);
  ctx.fillStyle = '#1d0d08';
  ctx.beginPath();
  ctx.arc(10, -91, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Handlebar mustache
  ctx.fillStyle = '#5c3318';
  ctx.beginPath();
  ctx.ellipse(8, -82, 12, 4.5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Straw farm hat (Stage 0-1) or tall chef toque (Stage 2)
  if (stageId >= 2) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-14, -124, 28, 22);
    ctx.beginPath();
    ctx.arc(-6, -126, 11, 0, Math.PI * 2);
    ctx.arc(8, -126, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -124, 28, 22);
  } else {
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -105, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillRect(-15, -122, 30, 16);
    ctx.strokeRect(-15, -122, 30, 16);
    ctx.fillStyle = PALETTE.crimson;
    ctx.fillRect(-15, -110, 30, 4);
  }

  // Alert / Search / Cornered comic badge above farmer
  if (farmer.alertTimer > 0 && farmer.alertText) {
    const isWarn = farmer.alertText === '!' || farmer.alertText === 'CORNERED!' || farmer.alertText === 'SLASH!';
    ctx.fillStyle = isWarn ? '#e63946' : '#f4b942';
    ctx.strokeStyle = '#1d0d08';
    ctx.lineWidth = 2.5;
    const bw = Math.max(36, farmer.alertText.length * 11 + 20);
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -162, bw, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(farmer.alertText, 0, -143);
  }

  ctx.restore();
}
