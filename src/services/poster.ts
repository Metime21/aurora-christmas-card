/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import QRCode from 'qrcode';
import { detectMotif, drawMotifHallmark } from '../config/motifs';
import type { WishItem } from '../types/wish';

export interface PosterOptions {
  sceneDataUrl: string;
  shareUrl: string;
  wishCount: number;
  highlightWish?: WishItem | null;
}

/**
 * Generates a 900x1440 Deep Ink-Blue Velvet Holiday Keepsake Card:
 * - Seamless deep midnight ink-blue cotton cardstock with micro-fiber grain & soft moonlight sheen
 * - Chamfered double matte champagne-gold foil border + 4-point corner pins
 * - Light-italic serif ("Cormorant Garamond") Merry Christmas in brushed champagne foil
 * - Engraved miniature motif hallmark matching the wish's firework sculpture
 * - Compact 78px micro-gold postage-stamp QR seal
 */
export async function renderInvitationPoster(opts: PosterOptions): Promise<string> {
  const W = 900;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // 1. Deep Inky Midnight Blue-Black Velvet Cardstock Base (matches exact UI obsidian-navy tone!)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#03060f');
  bg.addColorStop(0.55, '#02050c');
  bg.addColorStop(1, '#040814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Full-Height Live Aurora + Sculpted Silver-Diamond Tree (melted seamlessly into deep ink blue-black!)
  const sceneImg = await loadImage(opts.sceneDataUrl);
  const artTop = 104;
  const artH = 910;
  const srcRatio = sceneImg.width / Math.max(sceneImg.height, 1);
  const dstRatio = W / artH;

  if (srcRatio < dstRatio) {
    // Portrait phone capture: preserve FULL vertical crown-to-base height so Crown Star is NEVER cropped!
    const drawH = artH;
    const drawW = drawH * srcRatio;
    const drawX = (W - drawW) * 0.5;
    // Softly blend left/right edges into deep ink blue-black
    ctx.drawImage(sceneImg, 0, 0, sceneImg.width, sceneImg.height * 0.82, drawX, artTop, drawW, drawH);
    const leftEdge = ctx.createLinearGradient(drawX, 0, drawX + 105, 0);
    leftEdge.addColorStop(0, 'rgba(3, 6, 15, 1)');
    leftEdge.addColorStop(1, 'rgba(3, 6, 15, 0)');
    ctx.fillStyle = leftEdge;
    ctx.fillRect(drawX - 2, artTop, 108, drawH);
    const rightEdge = ctx.createLinearGradient(drawX + drawW - 105, 0, drawX + drawW, 0);
    rightEdge.addColorStop(0, 'rgba(3, 6, 15, 0)');
    rightEdge.addColorStop(1, 'rgba(3, 6, 15, 1)');
    ctx.fillStyle = rightEdge;
    ctx.fillRect(drawX + drawW - 106, artTop, 108, drawH);
  } else {
    // Wide desktop capture: center horizontally, preserve top Crown Star cleanly
    const sw = sceneImg.height * 0.82 * dstRatio;
    const sx = (sceneImg.width - sw) * 0.5;
    ctx.drawImage(sceneImg, sx, 0, sw, sceneImg.height * 0.82, 0, artTop, W, artH);
  }

  // Smooth top fade below header + velvety bottom melt into deep ink blue-black paper
  const topFade = ctx.createLinearGradient(0, artTop, 0, artTop + 96);
  topFade.addColorStop(0, 'rgba(3, 6, 15, 1)');
  topFade.addColorStop(1, 'rgba(3, 6, 15, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, artTop, W, 96);

  const melt = ctx.createLinearGradient(0, artTop + artH - 210, 0, artTop + artH + 20);
  melt.addColorStop(0, 'rgba(3, 6, 15, 0)');
  melt.addColorStop(0.70, 'rgba(3, 6, 15, 0.95)');
  melt.addColorStop(1, 'rgba(4, 8, 20, 1)');
  ctx.fillStyle = melt;
  ctx.fillRect(0, artTop + artH - 210, W, H - (artTop + artH - 210));

  // Subtle physical cotton fiber micro-grain + whisper moonlight sheen
  ctx.save();
  ctx.fillStyle = 'rgba(232, 240, 255, 0.015)';
  for (let i = 0; i < 3600; i++) {
    const gx = (i * 197.3 + (i % 7) * 13) % W;
    const gy = (i * 353.7 + (i % 5) * 19) % H;
    ctx.fillRect(gx, gy, 1.3, 1.3);
  }
  const paperCatch = ctx.createRadialGradient(W * 0.5, H * 0.78, 10, W * 0.5, H * 0.78, 460);
  paperCatch.addColorStop(0, 'rgba(180, 210, 245, 0.035)');
  paperCatch.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = paperCatch;
  ctx.fillRect(0, 860, W, H - 860);
  ctx.restore();

  // 3. Chamfered Double 18K Brushed-Gold Foil Frame + Corner Star Pins
  drawChamferedFrame(ctx, 30, 30, W - 60, H - 60, 18, 'rgba(232, 200, 132, 0.48)', 1.25);
  drawChamferedFrame(ctx, 40, 40, W - 80, H - 80, 14, 'rgba(232, 200, 132, 0.20)', 0.75);

  drawTinyStarPin(ctx, 49, 49, 4.5, 'rgba(238, 208, 144, 0.78)');
  drawTinyStarPin(ctx, W - 49, 49, 4.5, 'rgba(238, 208, 144, 0.78)');
  drawTinyStarPin(ctx, 49, H - 49, 4.5, 'rgba(238, 208, 144, 0.78)');
  drawTinyStarPin(ctx, W - 49, H - 49, 4.5, 'rgba(238, 208, 144, 0.78)');

  // 4. Quiet-Luxury Maison Header
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(236, 214, 166, 0.58)';
  ctx.font = '300 16px "Cormorant Garamond", "Times New Roman", serif';
  ctx.fillText('N U I T   D ’ A U R O R E   ·   M M X X V I', W / 2, 82);

  // 5. Agile Parisian High-Fashion Light-Italic Serif "Merry Christmas" in Brushed Champagne Foil!
  const titleY = 1042;
  const foilGrad = ctx.createLinearGradient(W / 2 - 240, titleY - 62, W / 2 + 240, titleY + 14);
  foilGrad.addColorStop(0, '#fff9e8');
  foilGrad.addColorStop(0.45, '#edd396');
  foilGrad.addColorStop(0.75, '#d5ae62');
  foilGrad.addColorStop(1, '#f4dfae');
  ctx.fillStyle = foilGrad;
  ctx.font = 'italic 300 84px "Cormorant Garamond", "Times New Roman", serif';
  ctx.shadowColor = 'rgba(235, 202, 132, 0.30)';
  ctx.shadowBlur = 24;
  ctx.fillText('Merry Christmas', W / 2, titleY);
  ctx.shadowBlur = 0;

  // Razor-thin tapered champagne divider with center star pin
  const divY = titleY + 42;
  const lineGrad = ctx.createLinearGradient(W / 2 - 150, divY, W / 2 + 150, divY);
  lineGrad.addColorStop(0, 'rgba(226, 196, 132, 0)');
  lineGrad.addColorStop(0.44, 'rgba(226, 196, 132, 0.45)');
  lineGrad.addColorStop(0.56, 'rgba(226, 196, 132, 0.45)');
  lineGrad.addColorStop(1, 'rgba(226, 196, 132, 0)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, divY); ctx.lineTo(W / 2 - 16, divY);
  ctx.moveTo(W / 2 + 16, divY); ctx.lineTo(W / 2 + 150, divY);
  ctx.stroke();
  drawTinyStarPin(ctx, W / 2, divY, 5.5, 'rgba(236, 208, 148, 0.85)');

  // 6. Quiet-Luxury Asymmetric Velvet Footer (Zero marketing copy!)
  const fy = 1234;
  const serialNo = opts.highlightWish?.seqNumber ?? opts.wishCount;
  const editionStr = String(Math.max(1, serialNo)).padStart(2, '0');
  const motif = opts.highlightWish ? detectMotif(opts.highlightWish.content) : detectMotif('祈愿');

  // Bespoke engraved champagne-gold motif hallmark emblem (unique to this wish!)
  drawMotifHallmark(ctx, motif.id, 114, fy + 10, 23, 'rgba(232, 204, 144, 0.72)');

  ctx.textAlign = 'left';
  if (opts.highlightWish) {
    ctx.fillStyle = '#f8ecd0';
    ctx.font = '300 34px "Cormorant Garamond", "Noto Serif SC", serif';
    ctx.fillText(`For  ${opts.highlightWish.to}`, 158, fy + 8);

    ctx.fillStyle = 'rgba(226, 202, 154, 0.68)';
    ctx.font = 'italic 300 21px "Cormorant Garamond", "Noto Serif SC", serif';
    ctx.fillText(`— ${opts.highlightWish.from}   ·   ${motif.enName}`, 158, fy + 44);
  } else {
    ctx.fillStyle = '#f8ecd0';
    ctx.font = 'italic 300 34px "Cormorant Garamond", "Noto Serif SC", serif';
    ctx.fillText('Noël 2026', 158, fy + 8);

    ctx.fillStyle = 'rgba(226, 202, 154, 0.64)';
    ctx.font = '300 19px "Cormorant Garamond", "Noto Serif SC", serif';
    ctx.fillText('Aurora Starlight  ·  Private Card', 158, fy + 44);
  }

  // 7. Ultra-Compact 78px Micro 18K Champagne-Gold-on-Obsidian QR Stamp Seal (whisper-quiet!)
  const qrSize = 78;
  const qrX = W - 78 - qrSize;
  const qrY = fy - 28;

  ctx.fillStyle = '#040814';
  ctx.fillRect(qrX - 7, qrY - 7, qrSize + 14, qrSize + 14);
  ctx.strokeStyle = 'rgba(232, 200, 132, 0.44)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(qrX - 7, qrY - 7, qrSize + 14, qrSize + 14);

  const qrDataUrl = await QRCode.toDataURL(opts.shareUrl, {
    width: qrSize,
    margin: 1,
    color: {
      dark: '#f4dda8',
      light: '#040814',
    },
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226, 196, 132, 0.68)';
  ctx.font = '300 16px "Cormorant Garamond", serif';
  ctx.fillText(`N° ${editionStr}`, qrX + qrSize / 2, qrY + qrSize + 28);

  return canvas.toDataURL('image/png', 0.94);
}

function drawChamferedFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
  strokeStyle: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawTinyStarPin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
