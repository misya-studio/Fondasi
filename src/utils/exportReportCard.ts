import { ChildAvatarColor } from '../types/math';
import { withBase } from './basePath';
import { getAvatarColorMeta, getChildInitials } from './children';

export type ReportCardFormat = 'feed' | 'story';

export interface EarnedBadgeSummary {
  title: string;
  accentHex: string;
}

export interface ReportCardData {
  childName: string;
  avatarColor: ChildAvatarColor;
  photoDataUrl?: string | null;
  trackLabel: string;
  dateLabel: string;
  xp: number;
  streak: number;
  perfectLessons: number;
  badgesEarned: number;
  totalBadges: number;
  earnedBadgeList?: EarnedBadgeSummary[];
  mathDone: number;
  mathTotal: number;
  mathAvgAccuracy: number | null;
  readingDone: number;
  readingTotal: number;
  readingBoardMastered: number;
  readingBoardTotal: number;
  iqroDone: number;
  iqroTotal: number;
  hijaiyahMastered: number;
  hijaiyahTotal: number;
  format?: ReportCardFormat;
}

const THEME_PALETTES: Record<
  ChildAvatarColor,
  { gradA: string; gradB: string; bgTop: string; bgMid: string; bgBot: string; soft: string; ring: string }
> = {
  sky: {
    gradA: '#0EA5E9',
    gradB: '#0369A1',
    bgTop: '#E0F2FE',
    bgMid: '#F8FAFC',
    bgBot: '#ECFDF5',
    soft: '#F0F9FF',
    ring: '#7DD3FC',
  },
  emerald: {
    gradA: '#10B981',
    gradB: '#047857',
    bgTop: '#D1FAE5',
    bgMid: '#F8FAFC',
    bgBot: '#FEF9C3',
    soft: '#ECFDF5',
    ring: '#6EE7B7',
  },
  amber: {
    gradA: '#F59E0B',
    gradB: '#B45309',
    bgTop: '#FEF3C7',
    bgMid: '#FFFBEB',
    bgBot: '#E0F2FE',
    soft: '#FFFBEB',
    ring: '#FCD34D',
  },
  rose: {
    gradA: '#F43F5E',
    gradB: '#BE123C',
    bgTop: '#FFE4E6',
    bgMid: '#FFF1F2',
    bgBot: '#E0F2FE',
    soft: '#FFF1F2',
    ring: '#FDA4AF',
  },
  violet: {
    gradA: '#8B5CF6',
    gradB: '#5B21B6',
    bgTop: '#EDE9FE',
    bgMid: '#F5F3FF',
    bgBot: '#ECFDF5',
    soft: '#F5F3FF',
    ring: '#C4B5FD',
  },
  teal: {
    gradA: '#14B8A6',
    gradB: '#0F766E',
    bgTop: '#CCFBF1',
    bgMid: '#F8FAFC',
    bgBot: '#E0F2FE',
    soft: '#F0FDFA',
    ring: '#5EEAD4',
  },
};

function getAchievementLevel(totalDone: number, xp: number): string {
  if (totalDone >= 80 || xp >= 1200) return 'Juara Bintang';
  if (totalDone >= 40 || xp >= 600) return 'Sahabat Ilmu';
  if (totalDone >= 15 || xp >= 200) return 'Petualang Ceria';
  if (totalDone >= 5 || xp >= 60) return 'Penjelajah Hebat';
  return 'Bintang Pemula';
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string,
  rotation = -Math.PI / 2
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = rotation + (i * Math.PI) / points;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawDonutChart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  thickness: number,
  pct: number,
  color: string,
  trackColor: string,
  displayFont: string,
  bodyFont: string,
  label: string,
  sublabel: string
) {
  const clamped = Math.max(0, Math.min(100, pct));

  // Track ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = trackColor;
  ctx.lineWidth = thickness;
  ctx.stroke();

  // Active arc
  if (clamped > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * clamped) / 100;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Percentage center
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${Math.round(radius * 0.56)}px ${displayFont}`;
  ctx.fillText(`${clamped}%`, cx, cy + 2);

  // Label below donut
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 22px ${displayFont}`;
  ctx.fillText(label, cx, cy + radius + 42);

  ctx.fillStyle = '#64748B';
  ctx.font = `600 18px ${bodyFont}`;
  ctx.fillText(sublabel, cx, cy + radius + 68);
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pct: number,
  fill: string
) {
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();

  const clamped = Math.max(0, Math.min(100, pct));
  if (clamped > 0) {
    const fw = Math.max(h, (w * clamped) / 100);
    roundRectPath(ctx, x, y, Math.min(w, fw), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left'
) {
  ctx.textAlign = align;
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

async function loadImageSafe(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawKpiIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'xp' | 'cards' | 'streak' | 'badge',
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  if (kind === 'xp') {
    drawStarShape(ctx, cx, cy, 18, 8, 5, color);
  } else if (kind === 'cards') {
    roundRectPath(ctx, cx - 14, cy - 12, 28, 24, 6);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx - 1, cy + 5);
    ctx.lineTo(cx + 7, cy - 5);
    ctx.stroke();
  } else if (kind === 'streak') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.bezierCurveTo(cx + 18, cy - 2, cx + 16, cy + 16, cx, cy + 18);
    ctx.bezierCurveTo(cx - 16, cy + 16, cx - 18, cy - 2, cx, cy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.bezierCurveTo(cx + 7, cy + 3, cx + 7, cy + 12, cx, cy + 14);
    ctx.bezierCurveTo(cx - 7, cy + 12, cx - 7, cy + 3, cx, cy - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 12, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 7);
    ctx.lineTo(cx - 10, cy + 19);
    ctx.lineTo(cx - 1, cy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 7, cy + 7);
    ctx.lineTo(cx + 10, cy + 19);
    ctx.lineTo(cx + 1, cy + 14);
    ctx.closePath();
    ctx.fill();
    drawStarShape(ctx, cx, cy - 3, 6, 3, 5, '#FFFFFF');
  }
  ctx.restore();
}

export async function generateReportCardBlob(data: ReportCardData): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // fallback fonts
    }
  }

  const format: ReportCardFormat = data.format ?? 'feed';
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung browser ini.');

  const colorMeta = getAvatarColorMeta(data.avatarColor);
  const palette = THEME_PALETTES[data.avatarColor] ?? THEME_PALETTES.sky;
  const displayFont = '"Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  const bodyFont = '"Plus Jakarta Sans", system-ui, sans-serif';

  const photoImg = await loadImageSafe(data.photoDataUrl);
  const logoImg = await loadImageSafe(withBase('rintik-logo-mark.png'));

  // Soft Instagrammable gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.bgTop);
  bg.addColorStop(0.5, palette.bgMid);
  bg.addColorStop(1, palette.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Gentle ambient bokeh circles + confetti dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(140, 140, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width - 100, height - 160, 220, 0, Math.PI * 2);
  ctx.fill();

  const confetti = [
    { x: 96, y: 60, r: 10, c: '#FDE047' },
    { x: 990, y: 80, r: 12, c: '#38BDF8' },
    { x: 48, y: height / 2, r: 8, c: '#34D399' },
    { x: width - 48, y: height / 2 + 120, r: 9, c: '#FB7185' },
    { x: 160, y: height - 42, r: 9, c: '#A78BFA' },
    { x: 920, y: height - 46, r: 10, c: '#FBBF24' },
  ];
  confetti.forEach((d) => {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = d.c;
    ctx.globalAlpha = 0.65;
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Main Elevated White Card
  const cardX = 52;
  const cardY = isStory ? 64 : 46;
  const cardW = width - cardX * 2;
  const cardH = height - cardY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top Hero Header Band (curved bottom wave effect)
  const headerH = isStory ? 448 : 318;
  ctx.save();
  roundRectPath(ctx, cardX, cardY, cardW, headerH, 48);
  ctx.clip();
  const hGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  hGrad.addColorStop(0, palette.gradA);
  hGrad.addColorStop(1, palette.gradB);
  ctx.fillStyle = hGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Decorative arcs inside header
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.arc(cardX + cardW - 60, cardY + 50, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + 90, cardY + headerH + 20, 170, 0, Math.PI * 2);
  ctx.fill();

  // Sparkles inside header
  drawSparkle(ctx, cardX + cardW - 110, cardY + 135, 16, 'rgba(254, 240, 138, 0.85)');
  drawSparkle(ctx, cardX + cardW - 155, cardY + 175, 10, 'rgba(255, 255, 255, 0.7)');
  drawSparkle(ctx, cardX + 86, cardY + 125, 12, 'rgba(254, 240, 138, 0.75)');
  ctx.restore();

  // Header Top Row: Brand & Date
  if (logoImg) {
    const iconBoxSize = 46;
    const iconX = cardX + 48;
    const iconY = cardY + 28;
    ctx.save();
    roundRectPath(ctx, iconX, iconY, iconBoxSize, iconBoxSize, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(logoImg, iconX + 4, iconY + 4, iconBoxSize - 8, iconBoxSize - 8);
    ctx.restore();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.font = `700 28px ${displayFont}`;
    ctx.fillText('Rintik Lab', iconX + iconBoxSize + 14, cardY + 61);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.font = `700 28px ${displayFont}`;
    ctx.fillText('Rintik Lab', cardX + 52, cardY + 62);
  }

  ctx.textAlign = 'right';
  ctx.font = `600 22px ${bodyFont}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(data.dateLabel, cardX + cardW - 52, cardY + 62);

  const totalDone = data.mathDone + data.readingDone + data.iqroDone;
  const levelTitle = getAchievementLevel(totalDone, data.xp);
  const trimmedName =
    data.childName.length > 18 ? `${data.childName.slice(0, 17)}…` : data.childName;

  if (isStory) {
    // Centered grand portrait layout for Instagram Story (9:16)
    const cx = width / 2;
    const avatarY = cardY + 190;
    const avatarR = 96;

    // Outer golden halo
    ctx.beginPath();
    ctx.arc(cx, avatarY, avatarR + 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.fill();

    // Inner white border + clipped photo or initials
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, avatarY, avatarR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    if (photoImg) {
      const srcSize = Math.min(photoImg.width, photoImg.height);
      const sx = (photoImg.width - srcSize) / 2;
      const sy = (photoImg.height - srcSize) / 2;
      ctx.drawImage(photoImg, sx, sy, srcSize, srcSize, cx - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    } else {
      ctx.fillStyle = palette.soft;
      ctx.fillRect(cx - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      ctx.fillStyle = colorMeta.hexDark;
      ctx.font = `700 72px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(getChildInitials(data.childName), cx, avatarY + 4);
    }
    ctx.restore();

    // Tiny golden star badge on avatar bottom-right
    ctx.beginPath();
    ctx.arc(cx + avatarR - 12, avatarY + avatarR - 16, 25, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawStarShape(ctx, cx + avatarR - 12, avatarY + avatarR - 16, 16, 7, 5, '#F59E0B');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 24px ${bodyFont}`;
    ctx.fillText('Rapor Pencapaian Belajar', cx, cardY + 328);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 58px ${displayFont}`;
    ctx.fillText(trimmedName, cx, cardY + 384);

    ctx.fillStyle = '#FEF08A';
    ctx.font = `700 23px ${displayFont}`;
    ctx.fillText(`${data.trackLabel}  ·  ${levelTitle}`, cx, cardY + 422);
  } else {
    // Balanced left-aligned portrait header for Feed (4:5)
    const avatarX = cardX + 132;
    const avatarY = cardY + 190;
    const avatarR = 80;

    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR + 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.90)';
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    if (photoImg) {
      const srcSize = Math.min(photoImg.width, photoImg.height);
      const sx = (photoImg.width - srcSize) / 2;
      const sy = (photoImg.height - srcSize) / 2;
      ctx.drawImage(
        photoImg,
        sx,
        sy,
        srcSize,
        srcSize,
        avatarX - avatarR,
        avatarY - avatarR,
        avatarR * 2,
        avatarR * 2
      );
    } else {
      ctx.fillStyle = palette.soft;
      ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      ctx.fillStyle = colorMeta.hexDark;
      ctx.font = `700 56px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(getChildInitials(data.childName), avatarX, avatarY + 3);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(avatarX + avatarR - 10, avatarY + avatarR - 14, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawStarShape(ctx, avatarX + avatarR - 10, avatarY + avatarR - 14, 14, 6, 5, '#F59E0B');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillText('Rapor Pencapaian Belajar', cardX + 244, cardY + 140);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 54px ${displayFont}`;
    ctx.fillText(trimmedName, cardX + 244, cardY + 202);

    ctx.fillStyle = '#FEF08A';
    ctx.font = `700 23px ${displayFont}`;
    ctx.fillText(`${data.trackLabel}  ·  ${levelTitle}`, cardX + 244, cardY + 246);
  }

  // ========== SECTION 1: 4-KPI Strip ==========
  const padX = 50;
  const innerW = cardW - padX * 2;
  let curY = cardY + headerH + (isStory ? 34 : 30);

  const kpiGap = 18;
  const kpiW = (innerW - kpiGap * 3) / 4;
  const kpiH = isStory ? 158 : 148;

  const kpis = [
    {
      kind: 'xp' as const,
      label: 'Total XP',
      value: `${data.xp}`,
      color: '#D97706',
      bg: '#FFFBEB',
      border: '#FDE68A',
    },
    {
      kind: 'cards' as const,
      label: 'Kartu Selesai',
      value: `${totalDone}`,
      color: '#0284C7',
      bg: '#F0F9FF',
      border: '#BAE6FD',
    },
    {
      kind: 'streak' as const,
      label: 'Beruntun',
      value: `${data.streak} hr`,
      color: '#EA580C',
      bg: '#FFF7ED',
      border: '#FED7AA',
    },
    {
      kind: 'badge' as const,
      label: 'Lencana',
      value: `${data.badgesEarned}/${data.totalBadges}`,
      color: '#059669',
      bg: '#ECFDF5',
      border: '#A7F3D0',
    },
  ];

  kpis.forEach((item, idx) => {
    const x = cardX + padX + idx * (kpiW + kpiGap);
    roundRectPath(ctx, x, curY, kpiW, kpiH, 26);
    ctx.fillStyle = item.bg;
    ctx.fill();
    ctx.strokeStyle = item.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawKpiIcon(ctx, item.kind, x + kpiW / 2, curY + (isStory ? 42 : 34), item.color);

    ctx.textAlign = 'center';
    ctx.fillStyle = item.color;
    ctx.font = `700 ${isStory ? 44 : 38}px ${displayFont}`;
    ctx.fillText(item.value, x + kpiW / 2, curY + (isStory ? 112 : 94));

    ctx.fillStyle = '#475569';
    ctx.font = `700 18px ${bodyFont}`;
    ctx.fillText(item.label, x + kpiW / 2, curY + (isStory ? 148 : 126));
  });

  curY += kpiH + (isStory ? 34 : 30);

  // ========== SECTION 2: 3 Radial Donut Charts ==========
  const mathPct = Math.round((data.mathDone / Math.max(data.mathTotal, 1)) * 100);
  const readPct = Math.round((data.readingDone / Math.max(data.readingTotal, 1)) * 100);
  const iqroPct = Math.round((data.iqroDone / Math.max(data.iqroTotal, 1)) * 100);

  const donutBoxH = isStory ? 280 : 254;
  roundRectPath(ctx, cardX + padX, curY, innerW, donutBoxH, 30);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 26px ${displayFont}`;
  ctx.fillText('Grafik Capaian Belajar', width / 2, curY + 44);

  const donutY = curY + (isStory ? 136 : 124);
  const donutR = isStory ? 60 : 54;
  const donutThick = isStory ? 16 : 15;
  const colW = innerW / 3;

  drawDonutChart(
    ctx,
    cardX + padX + colW * 0.5,
    donutY,
    donutR,
    donutThick,
    mathPct,
    '#0EA5E9',
    '#E0F2FE',
    displayFont,
    bodyFont,
    'Matematika',
    `${data.mathDone}/${data.mathTotal} kartu`
  );
  drawDonutChart(
    ctx,
    cardX + padX + colW * 1.5,
    donutY,
    donutR,
    donutThick,
    readPct,
    '#0D9488',
    '#CCFBF1',
    displayFont,
    bodyFont,
    'Membaca',
    `${data.readingDone}/${data.readingTotal} kartu`
  );
  drawDonutChart(
    ctx,
    cardX + padX + colW * 2.5,
    donutY,
    donutR,
    donutThick,
    iqroPct,
    '#10B981',
    '#D1FAE5',
    displayFont,
    bodyFont,
    'Iqro 1–6',
    `${data.iqroDone}/${data.iqroTotal} kartu`
  );

  curY += donutBoxH + (isStory ? 30 : 26);

  // ========== SECTION 3: Mini Bar Chart (Detail Kemahiran) ==========
  const boardPct = Math.round((data.readingBoardMastered / Math.max(data.readingBoardTotal, 1)) * 100);
  const hijaiyahPct = Math.round((data.hijaiyahMastered / Math.max(data.hijaiyahTotal, 1)) * 100);
  const accuracyPct = data.mathAvgAccuracy ?? 0;

  const bars = [
    {
      label: `Akurasi ${data.trackLabel}`,
      pct: accuracyPct,
      right: data.mathAvgAccuracy !== null ? `${data.mathAvgAccuracy}%` : 'Mulai yuk!',
      color: '#0EA5E9',
    },
    {
      label: 'Papan Huruf & Kata',
      pct: boardPct,
      right: `${data.readingBoardMastered}/${data.readingBoardTotal}`,
      color: '#0D9488',
    },
    {
      label: 'Huruf Hijaiyah',
      pct: hijaiyahPct,
      right: `${data.hijaiyahMastered}/${data.hijaiyahTotal}`,
      color: '#10B981',
    },
  ];

  const barBoxH = isStory ? 236 : 196;
  roundRectPath(ctx, cardX + padX, curY, innerW, barBoxH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  const barPadX = 32;
  let barY = curY + (isStory ? 44 : 40);
  const barStep = isStory ? 66 : 52;
  bars.forEach((b) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = `700 ${isStory ? 21 : 20}px ${bodyFont}`;
    ctx.fillText(b.label, cardX + padX + barPadX, barY);

    ctx.textAlign = 'right';
    ctx.fillStyle = b.color;
    ctx.font = `700 ${isStory ? 21 : 20}px ${displayFont}`;
    ctx.fillText(b.right, cardX + padX + innerW - barPadX, barY);

    drawProgressBar(
      ctx,
      cardX + padX + barPadX,
      barY + 12,
      innerW - barPadX * 2,
      isStory ? 16 : 14,
      b.pct,
      b.color
    );
    barY += barStep;
  });

  curY += barBoxH + (isStory ? 30 : 24);

  // ========== SECTION 4: Earned Badges Strip ==========
  const earnedList = (data.earnedBadgeList ?? []).slice(0, 4);
  if (isStory) {
    const badgeBoxH = 174;
    roundRectPath(ctx, cardX + padX, curY, innerW, badgeBoxH, 28);
    ctx.fillStyle = palette.soft;
    ctx.fill();
    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 23px ${displayFont}`;
    ctx.fillText('Lencana Pencapaian Terkini', width / 2, curY + 42);

    if (earnedList.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = `600 21px ${bodyFont}`;
      ctx.fillText('Selesaikan kartu pertama untuk membuka lencana pertamamu!', width / 2, curY + 110);
    } else {
      const chipGap = 16;
      const chipW = (innerW - 64 - chipGap * (earnedList.length - 1)) / earnedList.length;
      earnedList.forEach((b, i) => {
        const bx = cardX + padX + 32 + i * (chipW + chipGap);
        roundRectPath(ctx, bx, curY + 62, chipW, 86, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx + chipW / 2, curY + 92, 15, 0, Math.PI * 2);
        ctx.fillStyle = b.accentHex;
        ctx.fill();
        drawStarShape(ctx, bx + chipW / 2, curY + 92, 8, 4, 5, '#FFFFFF');

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 17px ${displayFont}`;
        const t = b.title.length > 15 ? `${b.title.slice(0, 14)}…` : b.title;
        ctx.fillText(t, bx + chipW / 2, curY + 134);
      });
    }
    curY += badgeBoxH + 30;
  }

  // ========== SECTION 5: Warm Appreciation Box ==========
  const cheerMessage =
    totalDone >= 30
      ? `MasyaAllah, luar biasa ${data.childName}! Konsistensimu belajar setiap hari sangat membanggakan!`
      : totalDone >= 10
      ? `Hebat sekali ${data.childName}! Banyak kartu sudah dituntaskan. Pertahankan semangat belajarmu ya!`
      : `Awal yang keren, ${data.childName}! Setiap langkah kecil membawa kemajuan besar. Yuk terus belajar gembira!`;

  const noteH = isStory ? 164 : 128;
  roundRectPath(ctx, cardX + padX, curY, innerW, noteH, 28);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawStarShape(ctx, cardX + padX + 42, curY + (isStory ? 46 : 38), 14, 6, 5, '#F59E0B');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#92400E';
  ctx.font = `700 22px ${displayFont}`;
  ctx.fillText(
    data.perfectLessons > 0
      ? `Catatan Apresiasi · ${data.perfectLessons}× Nilai 100%`
      : 'Catatan Apresiasi',
    cardX + padX + 66,
    curY + (isStory ? 54 : 46)
  );

  ctx.fillStyle = '#78350F';
  ctx.font = `600 ${isStory ? 24 : 21}px ${bodyFont}`;
  drawWrappedText(
    ctx,
    cheerMessage,
    cardX + padX + 34,
    curY + (isStory ? 96 : 80),
    innerW - 68,
    isStory ? 34 : 28
  );

  // ========== FOOTER ==========
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = `700 21px ${displayFont}`;
  ctx.fillText(
    'Rintik Lab  ·  Matematika · Membaca · Iqro',
    width / 2,
    cardY + cardH - 42
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 17px ${bodyFont}`;
  ctx.fillText(
    'Teman Belajar Harian Anak Indonesia',
    width / 2,
    cardY + cardH - 18
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat file gambar rapor.'));
    }, 'image/png');
  });
}

function safeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'anak'
  );
}

export async function downloadReportCard(data: ReportCardData): Promise<void> {
  const blob = await generateReportCardBlob(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const suffix = data.format === 'story' ? '-story' : '-feed';
  link.href = url;
  link.download = `rapor-rintik-lab-${safeFileSlug(data.childName)}${suffix}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareReportCard(data: ReportCardData): Promise<'shared' | 'downloaded'> {
  const blob = await generateReportCardBlob(data);
  const suffix = data.format === 'story' ? '-story' : '-feed';
  const fileName = `rapor-rintik-lab-${safeFileSlug(data.childName)}${suffix}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] }) &&
    typeof navigator.share === 'function'
  ) {
    await navigator.share({
      title: `Rapor Belajar ${data.childName} — Rintik Lab`,
      text: `Lihat perkembangan belajar ${data.childName} di Rintik Lab!`,
      files: [file],
    });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
