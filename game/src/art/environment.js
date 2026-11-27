// Procedural Thanksgiving stage environments, cast-iron ovens, carving knives, cover props,
// pickups, particles, and comic callouts rendered in a coherent warm autumn palette.

import { PALETTE, VIEW } from '../config.js';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawFarmyardBackdrop(ctx, scroll, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  sky.addColorStop(0, '#3a1f36');
  sky.addColorStop(0.45, '#a84729');
  sky.addColorStop(0.82, '#e88a38');
  sky.addColorStop(1, '#f7cc74');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);

  // Harvest sun glow
  ctx.fillStyle = 'rgba(255, 232, 166, 0.25)';
  ctx.beginPath();
  ctx.arc(980, 175, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe59c';
  ctx.beginPath();
  ctx.arc(980, 175, 68, 0, Math.PI * 2);
  ctx.fill();

  // Rolling autumn hills
  ctx.fillStyle = '#6c3128';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.groundY);
  for (let x = 0; x <= VIEW.width + 60; x += 60) {
    const h = Math.sin((x + scroll * 0.14) * 0.0042) * 52 + Math.cos((x + scroll * 0.14) * 0.009) * 24;
    ctx.lineTo(x, VIEW.groundY - 145 + h);
  }
  ctx.lineTo(VIEW.width, VIEW.groundY);
  ctx.closePath();
  ctx.fill();

  // Midground red barn silhouettes & silos scrolling slowly
  const barnSpan = 640;
  const barnOffset = -(scroll * 0.3) % barnSpan;
  for (let bx = barnOffset - barnSpan; bx < VIEW.width + barnSpan; bx += barnSpan) {
    // Red barn
    ctx.fillStyle = '#7c251d';
    ctx.fillRect(bx + 120, VIEW.groundY - 165, 150, 165);
    ctx.beginPath();
    ctx.moveTo(bx + 105, VIEW.groundY - 165);
    ctx.lineTo(bx + 195, VIEW.groundY - 225);
    ctx.lineTo(bx + 285, VIEW.groundY - 165);
    ctx.closePath();
    ctx.fillStyle = '#4a1b17';
    ctx.fill();
    // Barn X-cross door
    ctx.strokeStyle = '#f2d399';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 165, VIEW.groundY - 88, 60, 88);
    ctx.beginPath();
    ctx.moveTo(bx + 165, VIEW.groundY - 88);
    ctx.lineTo(bx + 225, VIEW.groundY);
    ctx.moveTo(bx + 225, VIEW.groundY - 88);
    ctx.lineTo(bx + 165, VIEW.groundY);
    ctx.stroke();

    // Silo
    ctx.fillStyle = '#8b6852';
    ctx.fillRect(bx + 278, VIEW.groundY - 190, 44, 190);
    ctx.beginPath();
    ctx.arc(bx + 300, VIEW.groundY - 190, 22, Math.PI, 0);
    ctx.fillStyle = '#a89f96';
    ctx.fill();
  }

  // Split-rail wooden fence
  const fenceSpan = 140;
  const fenceOffset = -(scroll * 0.65) % fenceSpan;
  ctx.fillStyle = '#57331a';
  ctx.fillRect(0, VIEW.groundY - 46, VIEW.width, 8);
  ctx.fillRect(0, VIEW.groundY - 22, VIEW.width, 8);
  for (let fx = fenceOffset - fenceSpan; fx < VIEW.width + fenceSpan; fx += fenceSpan) {
    ctx.fillStyle = '#4a2914';
    ctx.fillRect(fx, VIEW.groundY - 62, 12, 62);
  }

  // Drifting autumn maple leaves
  for (let i = 0; i < 14; i += 1) {
    const lx = ((i * 193 - scroll * 0.45 + time * 42) % (VIEW.width + 80) + (VIEW.width + 80)) % (VIEW.width + 80) - 40;
    const ly = 75 + ((i * 71 + Math.sin(time * 2 + i) * 30) % (VIEW.groundY - 140));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 1.4 + i);
    ctx.fillStyle = i % 2 === 0 ? '#d94826' : '#f2a83b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ground: autumn grass edge + warm dirt path
  ctx.fillStyle = '#8c5a2b';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = '#c47b33';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 14);
  ctx.fillStyle = '#633c1b';
  for (let gx = -(scroll % 90); gx < VIEW.width + 90; gx += 90) {
    ctx.fillRect(gx, VIEW.groundY + 34, 34, 6);
    ctx.fillRect(gx + 46, VIEW.groundY + 68, 24, 5);
  }
}

function drawPantryBackdrop(ctx, scroll, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  wall.addColorStop(0, '#221524');
  wall.addColorStop(0.55, '#4c2627');
  wall.addColorStop(1, '#7c3f29');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);

  // Wooden timber columns & hanging lanterns
  const baySpan = 320;
  const bayOffset = -(scroll * 0.45) % baySpan;
  for (let bx = bayOffset - baySpan; bx < VIEW.width + baySpan; bx += baySpan) {
    ctx.fillStyle = '#361b14';
    ctx.fillRect(bx, 0, 26, VIEW.groundY);
    // Pantry shelf with jars
    ctx.fillStyle = '#5e321c';
    ctx.fillRect(bx + 48, 220, 200, 14);
    for (let j = 0; j < 4; j += 1) {
      ctx.fillStyle = j % 2 === 0 ? '#c9382a' : '#f0b840';
      ctx.fillRect(bx + 65 + j * 44, 186, 26, 34);
      ctx.fillStyle = '#d9c5a0';
      ctx.fillRect(bx + 68 + j * 44, 180, 20, 6);
    }
    // Hanging glowing lantern
    const swing = Math.sin(time * 2.2 + bx * 0.01) * 5;
    ctx.strokeStyle = '#1f100b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 160, 0);
    ctx.lineTo(bx + 160 + swing, 108);
    ctx.stroke();

    const glow = ctx.createRadialGradient(bx + 160 + swing, 126, 8, bx + 160 + swing, 126, 120);
    glow.addColorStop(0, 'rgba(255, 214, 102, 0.55)');
    glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx + 160 + swing, 126, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffcf5c';
    ctx.fillRect(bx + 148 + swing, 108, 24, 32);
    ctx.strokeStyle = '#331c10';
    ctx.strokeRect(bx + 148 + swing, 108, 24, 32);
  }

  // Planked wooden porch floor
  ctx.fillStyle = '#4e2b18';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = '#724124';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 16);
  ctx.fillStyle = '#331a0d';
  for (let px = -(scroll % 110); px < VIEW.width + 110; px += 110) {
    ctx.fillRect(px, VIEW.groundY + 16, 4, VIEW.height - VIEW.groundY);
  }
}

function drawKitchenBackdrop(ctx, scroll, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  bg.addColorStop(0, '#2a1618');
  bg.addColorStop(0.55, '#59281f');
  bg.addColorStop(1, '#853c25');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);

  // Warm cream & terracotta kitchen wainscoting along lower wall
  ctx.fillStyle = '#3b1e1a';
  ctx.fillRect(0, VIEW.groundY - 190, VIEW.width, 190);
  ctx.fillStyle = '#a8673e';
  ctx.fillRect(0, VIEW.groundY - 194, VIEW.width, 8);
  const brickSpan = 96;
  const brickOffset = -(scroll * 0.45) % brickSpan;
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.1)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const by = VIEW.groundY - 180 + row * 44;
    const shift = row % 2 === 0 ? 0 : brickSpan / 2;
    for (let bx = brickOffset - brickSpan + shift; bx < VIEW.width + brickSpan; bx += brickSpan) {
      ctx.strokeRect(bx, by, brickSpan, 44);
    }
  }

  // Tiled kitchen wainscot & brick hearth arches
  const tileSpan = 420;
  const tileOffset = -(scroll * 0.45) % tileSpan;
  for (let kx = tileOffset - tileSpan; kx < VIEW.width + tileSpan; kx += tileSpan) {
    // Moonlit escape window showing autumn forest sanctuary ahead!
    ctx.fillStyle = '#18223d';
    ctx.fillRect(kx + 80, 120, 130, 150);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(kx + 170, 162, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d3b2b';
    ctx.beginPath();
    ctx.moveTo(kx + 80, 270);
    ctx.lineTo(kx + 112, 205);
    ctx.lineTo(kx + 146, 270);
    ctx.lineTo(kx + 178, 198);
    ctx.lineTo(kx + 210, 270);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9b589';
    ctx.lineWidth = 6;
    ctx.strokeRect(kx + 80, 120, 130, 150);
    ctx.beginPath();
    ctx.moveTo(kx + 145, 120);
    ctx.lineTo(kx + 145, 270);
    ctx.moveTo(kx + 80, 195);
    ctx.lineTo(kx + 210, 195);
    ctx.stroke();

    // Hanging copper pans & rack
    ctx.fillStyle = '#2d1c16';
    ctx.fillRect(kx + 250, 136, 130, 8);
    for (let p = 0; p < 2; p += 1) {
      const px = kx + 282 + p * 64;
      const sway = Math.sin(time * 3 + p) * 2;
      ctx.fillStyle = '#c86a32';
      ctx.beginPath();
      ctx.arc(px + sway, 206, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e58e49';
      ctx.beginPath();
      ctx.arc(px + sway, 206, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 3 + sway, 144, 6, 42);
    }
  }

  // Checkered warm kitchen tile floor
  const tileSize = 58;
  const floorOffset = -(scroll % (tileSize * 2));
  for (let row = 0; row < 2; row += 1) {
    const ty = VIEW.groundY + row * tileSize;
    for (let tx = floorOffset - tileSize * 2; tx < VIEW.width + tileSize * 2; tx += tileSize) {
      const idx = Math.round((tx - floorOffset) / tileSize) + row;
      ctx.fillStyle = idx % 2 === 0 ? '#d9bc91' : '#8e3d28';
      ctx.fillRect(tx, ty, tileSize + 1, tileSize + 1);
    }
  }
  ctx.fillStyle = 'rgba(255, 190, 95, 0.2)';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 8);
}

function drawSanctuaryBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  sky.addColorStop(0, PALETTE.forestSkyTop);
  sky.addColorStop(0.65, PALETTE.forestSkyBot);
  sky.addColorStop(1, '#9c523b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);

  // Full harvest moon
  ctx.fillStyle = 'rgba(255, 240, 195, 0.22)';
  ctx.beginPath();
  ctx.arc(1010, 145, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1c9';
  ctx.beginPath();
  ctx.arc(1010, 145, 52, 0, Math.PI * 2);
  ctx.fill();

  // Tall pine sanctuary silhouettes
  for (let i = 0; i < 16; i += 1) {
    const px = i * 92;
    const h = 190 + (i % 3) * 55;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pineDark : PALETTE.pineMid;
    ctx.beginPath();
    ctx.moveTo(px - 44, VIEW.groundY);
    ctx.lineTo(px + 20, VIEW.groundY - h);
    ctx.lineTo(px + 84, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
  }

  // Fireflies
  for (let i = 0; i < 18; i += 1) {
    const fx = (i * 77 + Math.sin(time + i) * 32) % VIEW.width;
    const fy = 180 + ((i * 53 + Math.cos(time * 1.4 + i) * 26) % 390);
    ctx.fillStyle = `rgba(255, 232, 117, ${0.45 + Math.sin(time * 3 + i) * 0.35})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#243d2a';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = '#3d6342';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 14);
}

export function drawBackdrop(ctx, state) {
  if (state.outcome === 'escaped') {
    drawSanctuaryBackdrop(ctx, state.elapsed);
    return;
  }
  if (state.stageIndex === 0) drawFarmyardBackdrop(ctx, state.scrollOffset, state.elapsed);
  else if (state.stageIndex === 1) drawPantryBackdrop(ctx, state.scrollOffset, state.elapsed);
  else drawKitchenBackdrop(ctx, state.scrollOffset, state.elapsed);
}

function drawOven(ctx, prop, time) {
  const { x, y, width, height, warning, flaring } = prop;
  // Soft warning glow pool
  if (warning || flaring) {
    const glowColor = flaring ? 'rgba(255, 110, 26, 0.38)' : 'rgba(255, 195, 65, 0.25)';
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width * 0.85, height * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oven chimney vent at back-top
  ctx.fillStyle = PALETTE.ovenIron;
  ctx.fillRect(x + width - 24, y - 24, 16, 26);

  // Main cast-iron body
  const jitter = warning ? Math.sin(time * 48) * 2 : 0;
  roundRectPath(ctx, x + jitter, y, width, height, 8);
  ctx.fillStyle = PALETTE.ovenIron;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ovenTrim;
  ctx.stroke();

  // Top safe rack bar
  ctx.fillStyle = '#8b838c';
  ctx.fillRect(x + 4 + jitter, y - 4, width - 8, 8);

  // Glowing oven door window & roasting embers
  const windowColor = flaring ? '#fff3a8' : warning ? '#ff8b2b' : '#d6451d';
  roundRectPath(ctx, x + 14 + jitter, y + 26, width - 28, 42, 5);
  ctx.fillStyle = windowColor;
  ctx.fill();
  ctx.strokeStyle = '#a397a0';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Window grate bars
  ctx.fillStyle = '#331510';
  ctx.fillRect(x + 28 + jitter, y + 26, 5, 42);
  ctx.fillRect(x + 46 + jitter, y + 26, 5, 42);
  ctx.fillRect(x + 64 + jitter, y + 26, 5, 42);

  // Dials & temperature badge
  for (let d = 0; d < 3; d += 1) {
    ctx.fillStyle = d === 2 && (warning || flaring) ? '#ff4d3b' : '#d8cfc4';
    ctx.beginPath();
    ctx.arc(x + 24 + d * 24 + jitter, y + 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Telegraph heat banner or active flame plume
  if (warning) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEAT!', x + width / 2, y - 16);
  }

  if (flaring) {
    // Roaring vertical oven flame plume
    for (let layer = 0; layer < 2; layer += 1) {
      const scale = layer === 0 ? 1 : 0.62;
      const sway = Math.sin(time * 26 + layer) * 8;
      ctx.fillStyle = layer === 0 ? PALETTE.ovenGlow : PALETTE.ovenCore;
      ctx.beginPath();
      ctx.moveTo(x + 16 + (1 - scale) * 32, y);
      ctx.quadraticCurveTo(
        x + width / 2 + sway,
        y - 122 * scale,
        x + width - 16 - (1 - scale) * 32,
        y,
      );
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawCover(ctx, prop, nearTurkey) {
  const { x, y, width, height, variant } = prop;
  ctx.save();
  if (variant === 'hay') {
    roundRectPath(ctx, x, y, width, height, 10);
    ctx.fillStyle = PALETTE.hayGold;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.hayShade;
    ctx.stroke();
    // Binding twine & straw texture
    ctx.fillStyle = '#7c4c1e';
    ctx.fillRect(x + 22, y, 5, height);
    ctx.fillRect(x + width - 27, y, 5, height);
    ctx.strokeStyle = '#f8d878';
    ctx.lineWidth = 2;
    for (let s = 0; s < 5; s += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 10 + s * 16, y + 16);
      ctx.lineTo(x + 24 + s * 16, y + 26);
      ctx.stroke();
    }
  } else if (variant === 'sacks') {
    ctx.fillStyle = '#c49d6c';
    ctx.strokeStyle = '#75532c';
    ctx.lineWidth = 3;
    roundRectPath(ctx, x, y + 24, width, height - 24, 14);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, x + 14, y, width - 28, 36, 12);
    ctx.fill();
    ctx.stroke();
  } else {
    // Kitchen prep block cover
    ctx.fillStyle = '#8c552b';
    ctx.fillRect(x + 6, y + 16, 12, height - 16);
    ctx.fillRect(x + width - 18, y + 16, 12, height - 16);
    roundRectPath(ctx, x, y, width, 20, 4);
    ctx.fillStyle = '#dfb176';
    ctx.fill();
    ctx.strokeStyle = '#5c3416';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (nearTurkey) {
    roundRectPath(ctx, x + width / 2 - 44, y - 30, 88, 22, 6);
    ctx.fillStyle = 'rgba(26, 13, 8, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#9ee493';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S / ↓ HIDE', x + width / 2, y - 14);
  }
  ctx.restore();
}

function drawSpringPan(ctx, prop) {
  const compress = prop.bounceTimer > 0 ? Math.sin((prop.bounceTimer / 0.25) * Math.PI) * 8 : 0;
  const { x, y, width, height } = prop;
  // Coiled spring base
  ctx.strokeStyle = '#d9b54a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + height);
  ctx.lineTo(x + 48, y + height - 8 + compress);
  ctx.lineTo(x + 18, y + 8 + compress);
  ctx.lineTo(x + 48, y + 8 + compress);
  ctx.stroke();

  // Copper roasting pan top
  roundRectPath(ctx, x, y + compress, width, 13, 5);
  ctx.fillStyle = '#df7d35';
  ctx.fill();
  ctx.strokeStyle = '#fff0c2';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawProps(ctx, state) {
  const t = state.turkey;
  for (const prop of state.props) {
    if (prop.kind === 'oven') {
      drawOven(ctx, prop, state.elapsed);
    } else if (prop.kind === 'spring_pan') {
      drawSpringPan(ctx, prop);
    } else if (prop.kind === 'cover') {
      const nearTurkey = Math.abs((t.x + t.width / 2) - (prop.x + prop.width / 2)) < 90;
      drawCover(ctx, prop, nearTurkey && !t.hiding);
    }
  }
}

function drawCarvingKnife(ctx, h, time) {
  if (h.warnTimer > 0) {
    const pulse = 0.55 + Math.sin(time * 24) * 0.45;
    if (h.kind === 'knife_drop') {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 92, 72, ${pulse})`;
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x + h.width / 2, 108);
      ctx.lineTo(h.x + h.width / 2, VIEW.groundY);
      ctx.stroke();
      ctx.setLineDash([]);
      roundRectPath(ctx, h.x + h.width / 2 - 22, 106, 44, 28, 8);
      ctx.fillStyle = 'rgba(201, 56, 42, 0.92)';
      ctx.fill();
      ctx.fillStyle = '#fff5e1';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▼ !', h.x + h.width / 2, 126);
      ctx.restore();
    } else if (h.kind === 'knife_right') {
      ctx.save();
      roundRectPath(ctx, VIEW.width - 68, h.y - 8, 54, 34, 8);
      ctx.fillStyle = `rgba(201, 56, 42, ${pulse})`;
      ctx.fill();
      ctx.fillStyle = '#fff5e1';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◄ !', VIEW.width - 41, h.y + 15);
      ctx.restore();
    }
    return;
  }

  ctx.save();
  const cx = h.x + h.width / 2;
  const cy = h.y + h.height / 2;
  ctx.translate(cx, cy);
  if (h.kind === 'knife_drop') {
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.rotate(h.rotation);
  }

  const len = h.kind === 'knife_drop' ? h.height : h.width;
  const thick = h.kind === 'knife_drop' ? h.width : h.height;
  const halfLen = len / 2;

  // Air streak behind knife
  ctx.fillStyle = 'rgba(255, 245, 225, 0.28)';
  ctx.fillRect(-halfLen - 24, -3, 24, 6);

  // Walnut wooden handle
  roundRectPath(ctx, -halfLen, -thick * 0.36, len * 0.32, thick * 0.72, 4);
  ctx.fillStyle = PALETTE.woodHandle;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brass rivets
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(-halfLen + 7, 0, 2.2, 0, Math.PI * 2);
  ctx.arc(-halfLen + 15, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Gleaming pointed carving steel blade
  ctx.beginPath();
  ctx.moveTo(-halfLen + len * 0.3, -thick * 0.48);
  ctx.lineTo(halfLen - 10, -thick * 0.42);
  ctx.lineTo(halfLen, 0);
  ctx.lineTo(halfLen - 14, thick * 0.48);
  ctx.lineTo(-halfLen + len * 0.3, thick * 0.48);
  ctx.closePath();
  ctx.fillStyle = PALETTE.steelLight;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bevel highlight
  ctx.fillStyle = PALETTE.steelEdge;
  ctx.beginPath();
  ctx.moveTo(-halfLen + len * 0.32, 0);
  ctx.lineTo(halfLen - 10, 0);
  ctx.lineTo(halfLen - 14, thick * 0.4);
  ctx.lineTo(-halfLen + len * 0.32, thick * 0.4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawRoller(ctx, h) {
  const cx = h.x + h.width / 2;
  const cy = h.y + h.height / 2;
  const r = h.width / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(h.rotation);

  if (h.variant === 'pumpkin') {
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#b5450b';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.45, r, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4f772d';
    ctx.fillRect(-4, -r - 6, 8, 9);
  } else if (h.variant === 'barrel') {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33292a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#c8cfd6';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c434d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHazards(ctx, state) {
  for (const h of state.hazards) {
    if (h.kind === 'roller') drawRoller(ctx, h);
    else drawCarvingKnife(ctx, h, state.elapsed);
  }
}

export function drawPickups(ctx, state) {
  for (const item of state.pickups) {
    const bob = Math.sin(item.bobPhase) * 5;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;

    // Subtle collectible glow
    ctx.fillStyle =
      item.kind === 'cranberry'
        ? 'rgba(255, 110, 140, 0.25)'
        : 'rgba(255, 224, 102, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'corn') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.3);
      ctx.fillStyle = PALETTE.cornGold;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.lineTo(0, 16);
      ctx.lineTo(8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (item.kind === 'cranberry') {
      ctx.fillStyle = '#4f772d';
      ctx.fillRect(cx - 2, cy - 13, 4, 8);
      for (const [ox, oy] of [[-5, 2], [5, 2], [0, -4]]) {
        ctx.fillStyle = PALETTE.cranberry;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff9ebb';
        ctx.beginPath();
        ctx.arc(cx + ox - 2, cy + oy - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Golden recovery feather
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.45);
      ctx.fillStyle = PALETTE.featherCyan;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'feather') {
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 0.48, pt.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();
  }
}

export function drawCallouts(ctx, state) {
  ctx.save();
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const c of state.callouts) {
    const alpha = Math.min(1, c.life / (c.maxLife * 0.45));
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1d0d08';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
  }
  ctx.restore();
}
