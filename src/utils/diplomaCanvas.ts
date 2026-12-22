import type { LocaleBundle } from '../i18n/types';
import { loadMattedCharacterImage } from './fluffMatte';
import { FLUFF_ORIGINAL_SRC } from '../components/FluffCharacter';

export interface DiplomaRenderParams {
  studentName: string;
  locale: LocaleBundle;
  date?: Date;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const x2 = cx + Math.cos(angle) * r;
    const y2 = cy + Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Small V branches
    const bx = cx + Math.cos(angle) * (r * 0.62);
    const by = cy + Math.sin(angle) * (r * 0.62);
    const branchLen = r * 0.28;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.55) * branchLen, by + Math.sin(angle + 0.55) * branchLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.55) * branchLen, by + Math.sin(angle - 0.55) * branchLen);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHollyCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  flipX: number,
  flipY: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flipX, flipY);

  // Two lush emerald holly leaves
  const drawLeaf = (angle: number) => {
    ctx.save();
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, -16, 62, 16);
    grad.addColorStop(0, '#16a34a');
    grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -24, 58, -4);
    ctx.quadraticCurveTo(24, 24, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(48, -2);
    ctx.stroke();
    ctx.restore();
  };

  drawLeaf(0.18);
  drawLeaf(1.32);

  // Three shiny crimson holly berries
  const berries: Array<[number, number]> = [
    [10, 8],
    [22, 16],
    [8, 22],
  ];
  berries.forEach(([bx, by]) => {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.arc(bx - 2.3, by - 2.3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawMiniChristmasTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(scale, scale);

  // Trunk
  ctx.fillStyle = '#92400e';
  drawRoundedRect(ctx, -11, -24, 22, 26, 4);
  ctx.fill();

  // 3 festive pine tiers
  const tiers: Array<{ y: number; halfW: number; h: number; c1: string; c2: string }> = [
    { y: -22, halfW: 56, h: 52, c1: '#15803d', c2: '#166534' },
    { y: -56, halfW: 44, h: 46, c1: '#16a34a', c2: '#15803d' },
    { y: -88, halfW: 30, h: 40, c1: '#22c55e', c2: '#16a34a' },
  ];
  tiers.forEach((t) => {
    const g = ctx.createLinearGradient(0, t.y - t.h, 0, t.y);
    g.addColorStop(0, t.c1);
    g.addColorStop(1, t.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, t.y - t.h);
    ctx.lineTo(-t.halfW, t.y);
    ctx.lineTo(t.halfW, t.y);
    ctx.closePath();
    ctx.fill();
  });

  // Colorful Christmas baubles
  const baubles: Array<[number, number, string]> = [
    [-22, -32, '#ef4444'],
    [18, -36, '#facc15'],
    [0, -48, '#38bdf8'],
    [-14, -68, '#f43f5e'],
    [16, -66, '#fde047'],
    [-5, -92, '#ef4444'],
  ];
  baubles.forEach(([bx, by, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(bx - 2, by - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Golden star topper
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1.5;
  drawStar(ctx, 0, -134, 5, 14, 6);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawHangingOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  stringLen: number,
  r: number,
  baseColor: string,
  highlightColor: string
) {
  ctx.save();
  // Gold string
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, topY + stringLen);
  ctx.stroke();

  const cy = topY + stringLen + r;
  // Cap
  ctx.fillStyle = '#f59e0b';
  drawRoundedRect(ctx, x - 7, cy - r - 6, 14, 9, 3);
  ctx.fill();

  // Glossy Christmas bauble sphere
  const grad = ctx.createRadialGradient(x - r * 0.3, cy - r * 0.3, r * 0.12, x, cy, r);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.55, baseColor);
  grad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Golden decorative belt
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, cy, r * 0.94, 0.25, Math.PI - 0.25);
  ctx.stroke();

  // Specular shine
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, cy - r * 0.3, r * 0.22, r * 0.13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopGarlandAndLights(ctx: CanvasRenderingContext2D, W: number) {
  ctx.save();
  // Festive pine swag curve across top
  const swags = 4;
  const startX = 96;
  const endX = W - 96;
  const span = (endX - startX) / swags;

  // Pine needle garland
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  for (let i = 0; i < swags; i++) {
    const x1 = startX + i * span;
    const x2 = x1 + span;
    const midX = (x1 + x2) / 2;
    ctx.beginPath();
    ctx.moveTo(x1, 76);
    ctx.quadraticCurveTo(midX, 128, x2, 76);
    ctx.stroke();
  }

  // Brighter highlight pine layer
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 6;
  for (let i = 0; i < swags; i++) {
    const x1 = startX + i * span;
    const x2 = x1 + span;
    const midX = (x1 + x2) / 2;
    ctx.beginPath();
    ctx.moveTo(x1, 74);
    ctx.quadraticCurveTo(midX, 124, x2, 74);
    ctx.stroke();
  }

  // Colorful glowing Christmas fairy bulbs along the garland
  const bulbColors = ['#ef4444', '#facc15', '#38bdf8', '#ec4899', '#22c55e', '#f97316'];
  let bulbIdx = 0;
  for (let i = 0; i < swags; i++) {
    const x1 = startX + i * span;
    const x2 = x1 + span;
    const midX = (x1 + x2) / 2;
    for (const t of [0.22, 0.5, 0.78]) {
      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
      const by = (1 - t) * (1 - t) * 76 + 2 * (1 - t) * t * 128 + t * t * 76;
      const col = bulbColors[bulbIdx % bulbColors.length];
      bulbIdx++;

      // Soft warm glow
      const glow = ctx.createRadialGradient(bx, by + 4, 2, bx, by + 4, 20);
      glow.addColorStop(0, `${col}88`);
      glow.addColorStop(1, `${col}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by + 4, 20, 0, Math.PI * 2);
      ctx.fill();

      // Bulb body
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by + 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx - 2.5, by + 1.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hanging ornaments on left and right sides
  drawHangingOrnament(ctx, 184, 86, 46, 22, '#dc2626', '#fca5a5');
  drawHangingOrnament(ctx, 248, 92, 24, 16, '#f59e0b', '#fef08a');
  drawHangingOrnament(ctx, W - 184, 86, 46, 22, '#dc2626', '#fca5a5');
  drawHangingOrnament(ctx, W - 248, 92, 24, 16, '#16a34a', '#86efac');

  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a bright, joyful, festive Christmas printable & shareable PNG Diploma (1600x1130)
 * celebrating "1 Year Studying!" with Christmas pine garland, glowing fairy lights,
 * holly corners, hanging baubles, mini Christmas trees, 3D Fluff in a Christmas wreath,
 * golden medal ribbon, and 6 sparkling stars.
 */
export async function renderDiplomaDataUrl({
  studentName,
  locale,
  date = new Date(),
}: DiplomaRenderParams): Promise<string> {
  const W = 1600;
  const H = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const d = locale.diploma;

  // 1. Joyful Festive Christmas Crimson-Berry Outer Frame
  const outerBg = ctx.createLinearGradient(0, 0, W, H);
  outerBg.addColorStop(0, '#b91c1c');
  outerBg.addColorStop(0.5, '#dc2626');
  outerBg.addColorStop(1, '#991b1b');
  ctx.fillStyle = outerBg;
  ctx.fillRect(0, 0, W, H);

  // Subtle candy-cane diagonal sheen stripes on the outer crimson frame
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 245, 230, 0.12)';
  ctx.lineWidth = 22;
  for (let x = -H; x < W + H; x += 68) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H, H);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Warm Bright Snowy-Cream Inner Certificate Card (Joyful & Printer-Friendly!)
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 38);
  const cardBg = ctx.createRadialGradient(W * 0.5, H * 0.36, 90, W * 0.5, H * 0.5, W * 0.68);
  cardBg.addColorStop(0, '#fffef9');
  cardBg.addColorStop(0.65, '#fff9eb');
  cardBg.addColorStop(1, '#fef0d5');
  ctx.fillStyle = cardBg;
  ctx.fill();

  // Shiny Gold Outer Border on the Cream Card
  const goldGrad = ctx.createLinearGradient(42, 42, W - 42, H - 42);
  goldGrad.addColorStop(0, '#f59e0b');
  goldGrad.addColorStop(0.35, '#fde047');
  goldGrad.addColorStop(0.7, '#d97706');
  goldGrad.addColorStop(1, '#fbbf24');
  ctx.lineWidth = 10;
  ctx.strokeStyle = goldGrad;
  ctx.stroke();

  // Festive Evergreen Inner Double Line
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 28);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#15803d';
  ctx.stroke();

  // 3. Soft Sparkling Snowflakes & Festive Confetti Dots in the Bright Background
  const snowflakePositions: Array<[number, number, number]> = [
    [140, 320, 22],
    [1460, 310, 24],
    [540, 360, 16],
    [1380, 620, 20],
    [220, 820, 18],
    [660, 860, 15],
    [1280, 420, 17],
  ];
  snowflakePositions.forEach(([sx, sy, sr]) => {
    drawSnowflake(ctx, sx, sy, sr, 'rgba(56, 189, 248, 0.28)');
  });

  const confettiColors = ['#ef4444', '#16a34a', '#f59e0b', '#38bdf8', '#ec4899'];
  for (let i = 0; i < 36; i++) {
    const cx = ((i * 251 + 110) % (W - 220)) + 110;
    const cy = ((i * 173 + 170) % (H - 300)) + 150;
    ctx.fillStyle = `${confettiColors[i % confettiColors.length]}38`;
    ctx.beginPath();
    ctx.arc(cx, cy, (i % 3) * 2 + 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Festive Pine Garland, Glowing Christmas Lights, Hanging Baubles & 4 Holly Corners!
  drawTopGarlandAndLights(ctx, W);
  drawHollyCorner(ctx, 74, 74, 1, 1);
  drawHollyCorner(ctx, W - 74, 74, -1, 1);
  drawHollyCorner(ctx, 74, H - 74, 1, -1);
  drawHollyCorner(ctx, W - 74, H - 74, -1, -1);

  // Cute Decorated Mini Christmas Trees anchoring the bottom corners
  drawMiniChristmasTree(ctx, 164, H - 110, 0.92);
  drawMiniChristmasTree(ctx, W - 164, H - 110, 0.92);

  // 5. Festive Red & Gold Top Celebration Ribbon Banner
  const ribbonW = 680;
  const ribbonX = (W - ribbonW) / 2;
  drawRoundedRect(ctx, ribbonX, 134, ribbonW, 52, 26);
  const redRibbon = ctx.createLinearGradient(ribbonX, 134, ribbonX + ribbonW, 186);
  redRibbon.addColorStop(0, '#dc2626');
  redRibbon.addColorStop(0.5, '#ef4444');
  redRibbon.addColorStop(1, '#b91c1c');
  ctx.fillStyle = redRibbon;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffbeb';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`❄  ${d.celebrationKicker.toUpperCase()}  ❄`, W / 2, 161);

  // 6. Joyful Main Christmas Title ("¡1 Año Estudiando!" / "1 Year Studying!")
  ctx.fillStyle = '#b91c1c';
  ctx.font = '700 76px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(d.certificateTitle, W / 2, 246);

  ctx.fillStyle = '#15803d';
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(d.certificateSubtitle, W / 2, 304);

  // 7. Left-Side 3D Fluff Inside a Festive Christmas Wreath + Golden Medal Seal
  const fluffCx = 345;
  const fluffCy = 588;
  const fluffR = 166;

  // Evergreen Christmas Wreath Ring behind Fluff's Medallion
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    const lx = fluffCx + Math.cos(a) * (fluffR + 14);
    const ly = fluffCy + Math.sin(a) * (fluffR + 14);
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 24, 14, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Red holly berries & gold dots dotted around the wreath
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12 + 0.12;
    const bx = fluffCx + Math.cos(a) * (fluffR + 16);
    const by = fluffCy + Math.sin(a) * (fluffR + 16);
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Bright Winter Sky Circle Portrait
  ctx.save();
  ctx.beginPath();
  ctx.arc(fluffCx, fluffCy, fluffR, 0, Math.PI * 2);
  const circleBg = ctx.createRadialGradient(fluffCx, fluffCy - 45, 25, fluffCx, fluffCy, fluffR);
  circleBg.addColorStop(0, '#7dd3fc');
  circleBg.addColorStop(0.65, '#0284c7');
  circleBg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = circleBg;
  ctx.fill();
  ctx.clip();

  try {
    const mattedUrl = await loadMattedCharacterImage(FLUFF_ORIGINAL_SRC);
    const fluffImg = await loadImage(mattedUrl);
    if (fluffImg) {
      const targetH = fluffR * 1.94;
      const aspect = fluffImg.naturalWidth / Math.max(1, fluffImg.naturalHeight);
      const targetW = targetH * aspect;
      ctx.drawImage(fluffImg, fluffCx - targetW / 2, fluffCy - targetH / 2 + 16, targetW, targetH);
    }
  } catch {
    // Graceful skip if image fails
  }
  ctx.restore();

  // Gold Rim on Portrait
  ctx.lineWidth = 8;
  ctx.strokeStyle = goldGrad;
  ctx.beginPath();
  ctx.arc(fluffCx, fluffCy, fluffR, 0, Math.PI * 2);
  ctx.stroke();

  // Festive Red Bow at Top of Wreath
  ctx.save();
  const bowY = fluffCy - fluffR - 18;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(fluffCx - 28, bowY, 26, 15, -0.3, 0, Math.PI * 2);
  ctx.ellipse(fluffCx + 28, bowY, 26, 15, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(fluffCx, bowY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Shiny Gold Award Medal with Crimson Ribbon on Bottom-Right of Wreath
  const sealX = fluffCx + 126;
  const sealY = fluffCy + 124;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(sealX - 26, sealY + 26);
  ctx.lineTo(sealX - 42, sealY + 92);
  ctx.lineTo(sealX - 12, sealY + 76);
  ctx.lineTo(sealX - 2, sealY + 28);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sealX + 26, sealY + 26);
  ctx.lineTo(sealX + 42, sealY + 92);
  ctx.lineTo(sealX + 12, sealY + 76);
  ctx.lineTo(sealX + 2, sealY + 28);
  ctx.closePath();
  ctx.fill();

  const sealGrad = ctx.createRadialGradient(sealX - 12, sealY - 12, 6, sealX, sealY, 48);
  sealGrad.addColorStop(0, '#fef08a');
  sealGrad.addColorStop(0.6, '#f59e0b');
  sealGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fffbeb';
  ctx.stroke();
  ctx.fillStyle = '#fffbeb';
  drawStar(ctx, sealX, sealY, 5, 25, 11);
  ctx.fill();

  // 8. Right-Side Personalized Recipient Panel
  const rightCx = 1030;
  ctx.textAlign = 'center';

  ctx.fillStyle = '#0369a1';
  ctx.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(d.awardedToLabel.toUpperCase(), rightCx, 396);

  // Student Name in Warm Festive Crimson-Gold Display Typography
  const cleanName = studentName.trim() || 'Super Star';
  const nameFontSize = cleanName.length > 14 ? 64 : 86;
  ctx.fillStyle = '#1e1b4b';
  ctx.font = `700 ${nameFontSize}px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(cleanName, rightCx, 482);

  // Festive Gold Flourish Underline with center diamond
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(rightCx - 290, 530);
  ctx.lineTo(rightCx + 290, 530);
  ctx.stroke();

  // Bright Festive Emerald Language Badge
  drawRoundedRect(ctx, rightCx - 175, 552, 350, 48, 24);
  ctx.fillStyle = '#15803d';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`★  ${locale.languageDisplayName.toUpperCase()}  ★`, rightCx, 577);

  // Achievement Message (Wrapped cleanly with high contrast)
  ctx.fillStyle = '#334155';
  ctx.font = '700 27px "Plus Jakarta Sans", system-ui, sans-serif';
  const bodyText = d.achievementLine(locale.languageDisplayName);
  const lines = wrapTextLines(ctx, bodyText, 740);
  lines.forEach((line, idx) => {
    ctx.fillText(line, rightCx, 650 + idx * 40);
  });

  // 9. Six Bright Sparkling Golden Stars Row
  const starsY = 804;
  const starGap = 72;
  const startStarX = rightCx - ((6 - 1) * starGap) / 2;
  for (let i = 0; i < 6; i++) {
    const sx = startStarX + i * starGap;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    drawStar(ctx, sx, starsY, 5, 25, 11);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#b45309';
  ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(d.starsEarnedLabel, rightCx, 854);

  // 10. Festive Bottom Signature & Date Footer
  const formattedDate = new Intl.DateTimeFormat(d.dateLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(250, 938);
  ctx.lineTo(W - 250, 938);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#b91c1c';
  ctx.font = '700 25px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(d.signatureLine, 260, 986);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#15803d';
  ctx.font = '700 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(formattedDate, W - 260, 986);

  return canvas.toDataURL('image/png');
}

export function downloadDiplomaPng(dataUrl: string, studentName: string) {
  if (!dataUrl) return;
  const safeName =
    studentName
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'SuperStar';
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `Fluff-Navidad-Diploma-${safeName}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
