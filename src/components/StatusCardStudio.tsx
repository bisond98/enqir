import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import type { RegionalPosterData } from '@/lib/regionalListingPoster';

type CardStyle =
  | 'wanted'
  | 'showcase'
  | 'classic'
  | 'photo'
  | 'paper'
  | 'regional'
  | 'red'
  | 'igpost'
  | 'banner'
  | 'editorial'
  | 'poster'
  | 'framed'
  | 'post';

/** One fact in the translucent chips row of the Showcase design. */
export interface ShowcaseChip {
  label: string;
  value: string;
  icon?: 'category' | 'condition' | 'location' | 'fuel' | 'gearbox' | 'owner' | 'price' | 'car' | 'calendar' | 'engine';
}

/**
 * Facts for the enquiry Story card — the full-bleed photo poster a vehicle
 * enquiry is shared as (model wanted, budget, what's needed).
 */
export interface WantedData {
  /** Big headline — the model, e.g. "Pajero SFX". */
  title: string;
  location?: string;
  /** Blue lead phrase of the description. */
  lead?: string;
  /** Ink continuation of the description. */
  rest?: string;
  /** Label + value above the blue tile, e.g. MODEL YEAR / 2008. */
  figure?: { label: string; value: string };
  /** The blue tile: buyer's budget or the deadline. */
  accent?: { label: string; value: string; icon?: 'clock' };
  /** Up to three facts in the chips row. */
  chips?: ShowcaseChip[];
}

/** Structured facts for the Showcase (story) card — the listing share card. */
export interface ShowcaseData {
  /** Big headline (the listing title). */
  title: string;
  /** Place under the headline. */
  location?: string;
  /** Deal label for the pill and the status tile — "For Sale", "For Rent"… */
  dealLabel?: string;
  /** Blue lead phrase of the description. */
  lead?: string;
  /** Black continuation of the description ("for sale in Kochi"). */
  rest?: string;
  /** Right-hand figure: OWNER / PRICE / QUALITY. */
  badge?: { label: string; value: string; note?: string };
  /** Up to three facts in the chips row. */
  chips?: ShowcaseChip[];
  /** Poster-only leading figure (usually the price). */
  posterFigure?: { label: string; value: string };
  /** Extra specs from the listing detail page, shown on the Poster design. */
  posterDetails?: ShowcaseChip[];
}

interface StatusCardStudioProps {
  open: boolean;
  onClose: () => void;
  /** Listing or enquiry title — the headline of the card. */
  title: string;
  /** Share text; its first line becomes the kicker, the rest the details. */
  text: string;
  /** Link shown at the foot of the card. */
  url: string;
  /** Listing / enquiry photo used by the Photo design. */
  imageUrl?: string;
  /** Facts for the Showcase (story) design — the listing card. */
  showcase?: ShowcaseData;
  /** Facts for the Wanted (story) design — the vehicle enquiry card. */
  wanted?: WantedData;
  /** Regional-language facts for the For Sale status poster. */
  regional?: RegionalPosterData;
}

const CARD_W = 1080;
const CARD_H = 1920;
const POST_H = 1440;
const PAD = 112;
// The card is drawn in 1080 × 1920 design units but rasterised at 2× (2160 ×
// 3840). WhatsApp and the gallery downscale on upload, so handing them a
// double-size PNG keeps the type and the shield mark crisp instead of soft.
const EXPORT_SCALE = 2;

const STYLES: { id: CardStyle; label: string }[] = [
  { id: 'wanted', label: 'Story' },
  { id: 'showcase', label: 'Story' },
  { id: 'post', label: 'Post' },
  { id: 'poster', label: 'Poster' },
  { id: 'photo', label: 'Photo' },
  { id: 'regional', label: 'Regional' },
  { id: 'classic', label: 'Classic' },
  { id: 'paper', label: 'Paper' },
  { id: 'red', label: 'Red' },
  { id: 'igpost', label: 'Instagram POST' },
  { id: 'banner', label: 'Banner' },
];

const FONT = "'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'SF Mono', 'Menlo', 'Consolas', monospace";

// Showcase palette — the cream page, ink type and single blue accent the
// listing share card is drawn in.
const SC_CREAM = '#F7F5F0';
const SC_INK = '#0B0F14';
const SC_BLUE = '#1673FF';
// The urgency red used by the WANTED pill and the deadline tile.
const SC_RED = '#D92D20';
const SC_MUTED = '#8A9099';
const SC_HAIR = '#DDD8CD';

/** Shield outline — the Enqir mark used at the top of the status card. */
function shieldPath(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number) {
  const half = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx + half, top + h * 0.2);
  ctx.lineTo(cx + half, top + h * 0.55);
  ctx.quadraticCurveTo(cx + half, top + h * 0.86, cx, top + h);
  ctx.quadraticCurveTo(cx - half, top + h * 0.86, cx - half, top + h * 0.55);
  ctx.lineTo(cx - half, top + h * 0.2);
  ctx.closePath();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

/** Shrink a headline until it fits the given width in at most `maxLines`. */
function fitHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  maxLines: number,
  weight = 800
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${FONT}`;
  let lines = wrap(ctx, text, maxWidth);
  while (lines.length > maxLines && size > 48) {
    size -= 6;
    ctx.font = `${weight} ${size}px ${FONT}`;
    lines = wrap(ctx, text, maxWidth);
  }
  return { lines: lines.slice(0, maxLines), size };
}

/** Size a single line down until it fits the given width. */
function fitLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight: number,
  family: string
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > 10) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

/** A call to action that shrinks, then wraps to two lines — never clipped. */
function drawCta(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baseline: number,
  maxWidth: number,
  startSize: number,
  weight: number,
  family: string
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > 30) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  const lines = wrap(ctx, text, maxWidth).slice(0, 2);
  const lead = Math.round(size * 1.18);
  let y = baseline - (lines.length - 1) * lead;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lead;
  }
}

/**
 * Posters set type, not emoji. Emoji advances differ from the glyphs the
 * browser actually paints (especially the ❗ and pin marks), which pushes a
 * centred line off centre and can clip it at the card edge.
 */
function plainText(text: string): string {
  return text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function ctaAndBody(details: string[]) {
  const i = details.findIndex((d) => d.includes('\uD83D\uDC47'));
  const cta = (i >= 0 ? details[i].replace(/\uD83D\uDC47/g, '') : 'Click here to close the deal').trim();
  const body = details
    .filter((_, idx) => idx !== i)
    // Share lines may end in a separator that reads as a stray mark once the
    // line is its own row on the poster.
    .map((line) => line.replace(/\s*[|·]\s*$/, '').trim())
    .filter(Boolean);
  return { cta, body };
}

/** Cream ticket on black — headline, perfs, dashed rule, black footer. */
function drawTicket(ctx: CanvasRenderingContext2D, title: string, kicker: string, details: string[], url: string) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const m = 64;
  roundRect(ctx, m, m, CARD_W - m * 2, CARD_H - m * 2, 52);
  ctx.fillStyle = '#f4f1ea';
  ctx.fill();

  const inset = m + 72;
  const innerW = CARD_W - inset * 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#111111';
  ctx.font = `600 30px ${MONO}`;
  ctx.letterSpacing = '6px';
  ctx.fillText('ENQIR.IN · STATUS', inset, m + 108);
  ctx.letterSpacing = '0px';

  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  shieldPath(ctx, CARD_W - inset - 34, m + 50, 68, 84);
  ctx.stroke();

  const { cta, body } = ctaAndBody(details);
  const head = fitHeadline(ctx, (kicker || title).toUpperCase(), innerW, 92, 4);
  let y = m + 260;
  ctx.fillStyle = '#111111';
  ctx.font = `800 ${head.size}px ${FONT}`;
  for (const line of head.lines) {
    ctx.fillText(line, inset, y);
    y += Math.round(head.size * 1.14);
  }

  y += 34;
  ctx.strokeStyle = '#bbb3a4';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(inset, y);
  ctx.lineTo(CARD_W - inset, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 92;
  ctx.fillStyle = '#2b2b2b';
  ctx.font = `400 44px ${FONT}`;
  const lines: string[] = [];
  for (const d of body) lines.push(...wrap(ctx, d, innerW));
  const room = Math.max(0, Math.floor((CARD_H - m - 360 - y) / 64) + 1);
  for (const line of lines.slice(0, Math.min(9, room))) {
    ctx.fillText(line, inset, y);
    y += 64;
  }

  // Black footer band with the call to action and the link — it sits under the
  // details, but never past the bottom of the ticket.
  const footerH = 260;
  const footerTop = CARD_H - m - footerH;
  ctx.fillStyle = '#111111';
  roundRect(ctx, m, footerTop, CARD_W - m * 2, footerH, 40);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  drawCta(ctx, cta, inset, footerTop + 96, innerW, 44, 700, FONT);
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 24, 34, 500, MONO);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `500 ${linkSize}px ${MONO}`;
  ctx.fillText(link, inset, footerTop + 186);
}

/** Red wanted ticket — big WANTED on red with a cream ticket card of facts. */
function drawTicketRed(
  ctx: CanvasRenderingContext2D,
  title: string,
  kicker: string,
  details: string[],
  url: string,
  showcase: ShowcaseData | null,
  wanted: WantedData | null,
  regional: RegionalPosterData | null
) {
  const RED = '#E4141E';
  const CREAM = '#F5F1E6';
  const INK = '#111111';
  const MUTED = '#6E6E6E';
  const BLUE = '#2F5BFF';

  const { cta: plainCta, body } = ctaAndBody(details);
  const headline = (showcase ? (showcase.dealLabel || 'For Sale') : (regional?.forSale || 'Wanted')).toUpperCase();
  let label = (showcase ? kicker : regional ? (regional.category || kicker) : wanted ? (wanted.lead || kicker) : kicker).trim();
  const mainTitle = plainText(regional?.title || wanted?.title || showcase?.title || title || '');
  let place = regional?.place || wanted?.location || showcase?.location || '';
  const isListing = !!showcase;

  const rows: { label: string; value: string }[] = [];
  let accent: { label: string; value: string } | undefined;
  if (regional) {
    if (regional.price && regional.price !== '—') rows.push({ label: regional.priceLabel || 'Price', value: regional.price });
    for (const f of regional.facts || []) {
      if (f.red) accent = { label: f.label, value: f.value };
      else if (rows.length < 4) rows.push({ label: f.label, value: f.value });
    }
  } else if (wanted) {
    if (wanted.figure) rows.push({ label: wanted.figure.label, value: wanted.figure.value });
    for (const c of wanted.chips || []) {
      if (/^make$/i.test(c.label || '')) continue;
      if (rows.length < 4) rows.push({ label: c.label || '', value: c.value });
    }
    if (wanted.accent) accent = { label: wanted.accent.label, value: wanted.accent.value };
  } else if (showcase) {
    if (showcase.badge) rows.push({ label: showcase.badge.label, value: showcase.badge.value });
    for (const c of showcase.chips || []) {
      if (rows.length < 4) rows.push({ label: c.label || '', value: c.value });
    }
  } else {
    // Plain English share text — pull budget, place, deadline and chips out of it.
    for (const raw of body) {
      const line = raw.trim();
      const dm = line.replace(/^[^\w]+/, '').match(/^(Needed|Available)\s+(?:within\s+)?(.+)$/i);
      if (dm) { accent = { label: `${dm[1]} within`, value: dm[2] }; continue; }
      if (line.includes('|')) {
        for (const part of line.split('|')) {
          const t = part.trim();
          if (!t) continue;
          if (/📍/.test(t)) {
            if (!place) place = plainText(t);
          } else if (/₹|discussion/i.test(t)) {
            if (rows.length < 4) rows.push({ label: "Buyer's Budget", value: plainText(t) });
          } else if (rows.length < 4) {
            rows.push({ label: '', value: plainText(t) });
          }
        }
        continue;
      }
      const cleaned = plainText(line);
      if (!cleaned) continue;
      const kv = cleaned.match(/^([^:–-]{2,28})\s*[-:–]\s*(.+)$/);
      if (kv) {
        if (rows.length < 4) rows.push({ label: kv[1].trim(), value: kv[2].trim() });
      } else if (rows.length < 4) {
        rows.push({ label: '', value: cleaned });
      }
    }
    label = plainText(label);
    if (label.toUpperCase().replace(/:$/, '') === headline.replace(/:$/, '')) label = '';
  }
  let ctaText = (regional?.cta || (isListing ? 'Interested? Contact now →' : wanted ? 'Have one? Respond now →' : plainText(plainCta)) || 'Respond now →').trim();
  if (!/→$/.test(ctaText)) ctaText = `${ctaText} →`;

  // Red background.
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = 'alphabetic';

  // Wordmark and strapline.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 62px ${FONT}`;
  ctx.fillText('enqir.in', 64, 150);
  ctx.textAlign = 'right';
  ctx.font = `700 20px ${FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('FIND · ENQUIRE · CONNECT', CARD_W - 64, 142);
  ctx.letterSpacing = '0px';

  // Giant headline.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  const headSize = fitLine(ctx, headline, CARD_W - 128, 230, 900, FONT);
  ctx.font = `900 ${headSize}px ${FONT}`;
  ctx.fillText(headline, CARD_W / 2, 486);

  // Cream ticket card.
  const cardX = 64;
  const cardY = 548;
  const cardW = CARD_W - cardX * 2;
  const cardH = 1152;
  const cardBottom = cardY + cardH;
  roundRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.fillStyle = CREAM;
  ctx.fill();

  const innerX = cardX + 68;
  const innerW = cardW - 136;

  // Small blue label — shrink (and clip if needed) so it stays inside the ticket.
  if (label) {
    const labelText = label.toUpperCase();
    let labelSize = 26;
    let tracking = 5;
    ctx.textAlign = 'left';
    ctx.fillStyle = BLUE;
    const setLabelFont = () => {
      ctx.font = `700 ${labelSize}px ${FONT}`;
      ctx.letterSpacing = `${tracking}px`;
    };
    const labelWidth = (t: string) => ctx.measureText(t).width + Math.max(0, t.length - 1) * tracking;
    setLabelFont();
    while (labelWidth(labelText) > innerW && labelSize > 14) {
      labelSize -= 1;
      if (labelSize <= 20) tracking = Math.max(1, tracking - 0.4);
      setLabelFont();
    }
    let drawLabel = labelText;
    if (labelWidth(drawLabel) > innerW) {
      let clipped = labelText;
      while (clipped.length > 1 && labelWidth(`${clipped}…`) > innerW) clipped = clipped.slice(0, -1);
      drawLabel = `${clipped}…`;
    }
    ctx.fillText(drawLabel, innerX, cardY + 96);
    ctx.letterSpacing = '0px';
  }

  // Title.
  const titleHead = fitHeadline(ctx, mainTitle.toUpperCase(), innerW, 128, 2, 900);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `900 ${titleHead.size}px ${FONT}`;
  const titleLead = Math.round(titleHead.size * 1.02);
  let ty = cardY + 156 + titleHead.size;
  for (const line of titleHead.lines) {
    ctx.fillText(line, innerX, ty);
    ty += titleLead;
  }
  const lastBaseline = ty - titleLead;

  // Verified line.
  const verifiedY = lastBaseline + 70;
  const vCy = verifiedY - 10;
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(innerX + 18, vCy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(innerX + 10, vCy + 1);
  ctx.lineTo(innerX + 16, vCy + 7);
  ctx.lineTo(innerX + 26, vCy - 6);
  ctx.stroke();
  ctx.lineCap = 'butt';
  const verifiedText = place
    ? `${isListing ? 'Verified seller' : 'Verified buyer'} · ${place}`
    : (isListing ? 'Verified seller' : 'Verified buyer');
  const vSize = fitLine(ctx, verifiedText, innerW - 48, 30, 700, FONT);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `700 ${vSize}px ${FONT}`;
  ctx.fillText(verifiedText, innerX + 48, verifiedY);

  // Thick rule under the verified line.
  const ruleY = verifiedY + 58;
  ctx.fillStyle = INK;
  ctx.fillRect(innerX, ruleY, innerW, 4);

  // Fact rows: label left, value right, hairline under each.
  const dashedY = cardBottom - 400;
  const n = Math.max(1, rows.length);
  const rowsStart = ruleY + 72;
  const step = Math.min(84, (dashedY - 24 - rowsStart) / n);
  let ry = rowsStart;
  for (const row of rows) {
    if (row.label) {
      const lSize = fitLine(ctx, row.label.toUpperCase(), innerW * 0.36, 22, 700, FONT);
      ctx.textAlign = 'left';
      ctx.fillStyle = MUTED;
      ctx.font = `700 ${lSize}px ${FONT}`;
      ctx.letterSpacing = '3px';
      ctx.fillText(row.label.toUpperCase(), innerX, ry);
      ctx.letterSpacing = '0px';
    }
    const valSize = fitLine(ctx, row.value, innerW * 0.6, 34, 700, FONT);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = `700 ${valSize}px ${FONT}`;
    ctx.fillText(row.value, innerX + innerW, ry + 2);
    ctx.fillStyle = 'rgba(17,17,17,0.12)';
    ctx.fillRect(innerX, ry + 24, innerW, 2);
    ry += step;
  }

  // Perforation line with round notches at both edges.
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(cardX, dashedY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, dashedY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(17,17,17,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 56, dashedY);
  ctx.lineTo(cardX + cardW - 56, dashedY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Big red deadline / accent block.
  if (accent) {
    ctx.textAlign = 'center';
    ctx.fillStyle = RED;
    const accLabel = (accent.label || '').toUpperCase();
    const alSize = fitLine(ctx, accLabel, innerW, 24, 700, FONT);
    ctx.font = `700 ${alSize}px ${FONT}`;
    ctx.letterSpacing = '6px';
    ctx.fillText(accLabel, CARD_W / 2, dashedY + 64);
    ctx.letterSpacing = '0px';
    const accValue = accent.value.toUpperCase();
    const avSize = fitLine(ctx, accValue, innerW - 20, 106, 900, FONT);
    ctx.font = `900 ${avSize}px ${FONT}`;
    ctx.fillText(accValue, CARD_W / 2, dashedY + 182);
  }

  // Black pill call to action.
  const ctaH = 96;
  const ctaY = cardBottom - 52 - ctaH;
  roundRect(ctx, cardX + 56, ctaY, cardW - 112, ctaH, ctaH / 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  drawCta(ctx, ctaText, CARD_W / 2, ctaY + 60, cardW - 176, 36, 800, FONT);

  // Link below the card.
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, CARD_W - 128, 28, 700, FONT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${linkSize}px ${FONT}`;
  ctx.fillText(link, CARD_W / 2, cardBottom + 86);
}

/** Split banner — giant headline up top, blue information band below. */
function drawBanner(ctx: CanvasRenderingContext2D, title: string, kicker: string, details: string[], url: string) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const m = 96;
  const innerW = CARD_W - m * 2;
  const bandTop = CARD_H - 760;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `600 28px ${MONO}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('ENQIR.IN', m, 150);
  ctx.letterSpacing = '0px';

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 20;
  ctx.lineJoin = 'round';
  shieldPath(ctx, CARD_W / 2, 300, 118, 146);
  ctx.stroke();

  const { cta, body } = ctaAndBody(details);
  const head = fitHeadline(ctx, (kicker || title).toUpperCase(), innerW, 104, 5);
  let y = 640;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${head.size}px ${FONT}`;
  for (const line of head.lines) {
    ctx.fillText(line, m, y);
    y += Math.round(head.size * 1.1);
  }

  // Blue information band
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, bandTop, CARD_W, 760);

  let dy = bandTop + 130;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = `400 42px ${FONT}`;
  const lines: string[] = [];
  for (const d of body) lines.push(...wrap(ctx, d, innerW));
  const room = Math.max(0, Math.floor((bandTop + 400 - dy) / 60) + 1);
  for (const line of lines.slice(0, Math.min(6, room))) {
    ctx.fillText(line, m, dy);
    dy += 60;
  }

  ctx.fillStyle = '#ffffff';
  drawCta(ctx, cta, m, bandTop + 500, innerW, 46, 700, FONT);

  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 240, 32, 500, MONO);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `500 ${linkSize}px ${MONO}`;
  ctx.fillText(link, m, bandTop + 590);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `500 36px ${MONO}`;
  ctx.fillText('enqir.in', CARD_W - m, bandTop + 690);
}

/** Full-bleed photo with a dark scrim, the type stacked over the bottom third. */
function drawPhoto(
  ctx: CanvasRenderingContext2D,
  title: string,
  kicker: string,
  details: string[],
  url: string,
  photo: HTMLImageElement | null
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  if (photo && photo.width && photo.height) {
    // Cover-fit: fill the whole card, crop the overflow evenly.
    const scale = Math.max(CARD_W / photo.width, CARD_H / photo.height);
    const w = photo.width * scale;
    const h = photo.height * scale;
    ctx.drawImage(photo, (CARD_W - w) / 2, (CARD_H - h) / 2, w, h);
  }

  // Scrim: light at the top for the wordmark, deep at the bottom for the type.
  const scrim = ctx.createLinearGradient(0, 0, 0, CARD_H);
  scrim.addColorStop(0, 'rgba(0,0,0,0.55)');
  scrim.addColorStop(0.3, 'rgba(0,0,0,0.08)');
  scrim.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.95)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const m = 90;
  const innerW = CARD_W - m * 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `600 28px ${MONO}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('ENQIR.IN', m, 124);
  ctx.letterSpacing = '0px';

  const { cta, body } = ctaAndBody(details);
  const boxTop = CARD_H - 340;
  const boxH = 112;
  const ctaBase = boxTop - 70;

  // Details, bottom-up above the call to action.
  ctx.font = `400 40px ${FONT}`;
  const detailLines: string[] = [];
  for (const d of body) detailLines.push(...wrap(ctx, d, innerW));
  const shown = detailLines.slice(0, 4);
  const lead = 54;
  const lastDetailBase = ctaBase - 76;
  const firstDetailBase = lastDetailBase - (shown.length - 1) * lead;
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  shown.forEach((line, i) => ctx.fillText(line, m, firstDetailBase + i * lead));

  // Headline above the details.
  const head = fitHeadline(ctx, (kicker || title).toUpperCase(), innerW, 84, 3);
  const headLead = Math.round(head.size * 1.12);
  const lastHeadBase = firstDetailBase - 70;
  const firstHeadBase = lastHeadBase - (head.lines.length - 1) * headLead;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${head.size}px ${FONT}`;
  head.lines.forEach((line, i) => ctx.fillText(line, m, firstHeadBase + i * headLead));

  // CTA
  ctx.fillStyle = '#ffffff';
  drawCta(ctx, cta, m, ctaBase, innerW, 46, 700, FONT);

  // Link in a white box
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(m, boxTop, innerW, boxH);
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 56, 34, 500, MONO);
  ctx.fillStyle = '#000000';
  ctx.font = `500 ${linkSize}px ${MONO}`;
  ctx.fillText(link, m + 28, boxTop + boxH / 2 + linkSize * 0.36);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `500 36px ${MONO}`;
  ctx.fillText('enqir.in', CARD_W - m, CARD_H - 110);
}

/** Paper: white card, black type — the light counterpart of Classic. */
function drawPaper(ctx: CanvasRenderingContext2D, title: string, kicker: string, details: string[], url: string) {
  ctx.fillStyle = '#f8f7f4';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.strokeStyle = 'rgba(17,24,39,0.10)';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, CARD_W - 88, CARD_H - 88);

  const m = 96;
  const innerW = CARD_W - m * 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#111827';
  ctx.font = `600 28px ${MONO}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('ENQIR.IN', m, 158);
  ctx.letterSpacing = '0px';

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 18;
  ctx.lineJoin = 'round';
  shieldPath(ctx, CARD_W / 2, 300, 112, 138);
  ctx.stroke();

  const { cta, body } = ctaAndBody(details);

  // ---- Measure the stack, then centre it between the shield and the bottom
  // margin so nothing sits against the frame.
  const head = fitHeadline(ctx, plainText(kicker || title).toUpperCase(), innerW, 92, 4);
  const headLead = Math.round(head.size * 1.16);
  ctx.font = `400 44px ${FONT}`;
  const detailLines: string[] = [];
  for (const d of body) detailLines.push(...wrap(ctx, plainText(d), innerW));
  const detailSize = 44;
  const detailLead = 68;
  const ctaSize = 50;
  const boxH = 118;
  const detailGap = 52;
  const ctaGap = 88;
  const boxGap = 44;

  const textH =
    head.lines.length * headLead +
    (detailLines.length ? detailGap + detailLines.length * detailLead : 0);
  const stackH = textH + ctaGap + boxGap + boxH;

  const zoneTop = 470;
  const zoneBottom = CARD_H - 110;
  const top = Math.min(
    Math.max(zoneTop, Math.round((CARD_H - stackH) / 2)),
    Math.max(zoneTop, zoneBottom - stackH)
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = `800 ${head.size}px ${FONT}`;
  head.lines.forEach((line, i) =>
    ctx.fillText(line, CARD_W / 2, top + head.size + i * headLead)
  );

  if (detailLines.length) {
    const detailTop = top + head.lines.length * headLead + detailGap;
    ctx.font = `400 ${detailSize}px ${FONT}`;
    ctx.fillStyle = '#4b5563';
    detailLines.forEach((line, i) =>
      ctx.fillText(line, CARD_W / 2, detailTop + detailSize + i * detailLead)
    );
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  drawCta(ctx, cta, m, top + textH + ctaGap, innerW, ctaSize, 700, FONT);

  // Black link box with white type
  const boxTop = top + textH + ctaGap + boxGap;
  ctx.fillStyle = '#111827';
  ctx.fillRect(m, boxTop, innerW, boxH);
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 56, 34, 500, MONO);
  ctx.fillStyle = '#ffffff';
  ctx.font = `500 ${linkSize}px ${MONO}`;
  ctx.fillText(link, m + 28, boxTop + boxH / 2 + linkSize * 0.36);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#111827';
  ctx.font = `500 40px ${MONO}`;
  ctx.fillText('enqir.in', CARD_W - m, CARD_H - 150);
}

/**
 * The reference poster: black canvas, shield mark, the need as a centred
 * uppercase headline, the emoji detail lines under it, a closing call to
 * action, the link in a white box and the wordmark in the corner.
 */
function drawClassic(
  ctx: CanvasRenderingContext2D,
  title: string,
  kicker: string,
  details: string[],
  url: string
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Shield mark
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 26;
  ctx.lineJoin = 'round';
  shieldPath(ctx, CARD_W / 2, 250, 152, 186);
  ctx.stroke();

  const maxW = CARD_W - 200;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const m = 90;

  // Closing call to action travels with the share text; the reference wording
  // is the fallback.
  const { cta, body } = ctaAndBody(details);

  // ---- Measure the stack (headline, details, call to action, link box) so it
  // can be centred between the shield and the bottom margin.
  const head = fitHeadline(ctx, plainText(kicker || title || '').toUpperCase(), maxW, 96, 4);
  const headLead = Math.round(head.size * 1.18);
  ctx.font = `400 46px ${FONT}`;
  const detailLines: string[] = [];
  for (const raw of body) detailLines.push(...wrap(ctx, plainText(raw), maxW));
  const detailSize = 46;
  const detailLead = 74;
  const ctaSize = 54;
  const boxH = 132;
  const detailGap = 56;
  const ctaGap = 92;
  const boxGap = 48;

  const textH =
    head.lines.length * headLead +
    (detailLines.length ? detailGap + detailLines.length * detailLead : 0);
  const stackH = textH + ctaGap + boxGap + boxH;

  const zoneTop = 430;
  const zoneBottom = CARD_H - 100;
  const top = Math.min(
    Math.max(zoneTop, Math.round((CARD_H - stackH) / 2)),
    Math.max(zoneTop, zoneBottom - stackH)
  );

  // Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${head.size}px ${FONT}`;
  head.lines.forEach((line, i) =>
    ctx.fillText(line, CARD_W / 2, top + head.size + i * headLead)
  );

  // Detail lines
  if (detailLines.length) {
    const detailTop = top + head.lines.length * headLead + detailGap;
    ctx.font = `400 ${detailSize}px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    detailLines.forEach((line, i) =>
      ctx.fillText(line, CARD_W / 2, detailTop + detailSize + i * detailLead)
    );
  }

  // Call to action, left aligned below the details
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  drawCta(ctx, cta, m, top + textH + ctaGap, maxW, ctaSize, 700, FONT);

  // Link in a white box
  const boxTop = top + textH + ctaGap + boxGap;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(m, boxTop, maxW, boxH);
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, maxW - 64, 40, 500, MONO);
  ctx.fillStyle = '#000000';
  ctx.font = `500 ${linkSize}px ${MONO}`;
  ctx.fillText(link, m + 32, boxTop + boxH / 2 + linkSize * 0.36);

  // Wordmark
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `500 44px ${MONO}`;
  ctx.fillText('enqir.in', CARD_W - m, CARD_H - 110);
}

/** Break a line into lines that fit `maxWidth` at the given font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * "Post" design — a plain white social-post card: the Enqir avatar, the name
 * with a blue verified tick and the @handle, then the whole share message
 * underneath, centred, with the link at the foot. Every line of the share text
 * is drawn (wrapped), so no detail is dropped.
 */
function drawPost(
  ctx: CanvasRenderingContext2D,
  title: string,
  kicker: string,
  details: string[],
  url: string
) {
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const m = 96;
  const contentW = CARD_W - m * 2;

  // ---- Measure the whole stack (header, message, link, wordmark) so it can be
  // centred in the card with real margins on every side.
  const head = fitHeadline(ctx, plainText(kicker || title), contentW, 64, 4, 700);
  const headLead = Math.round(head.size * 1.2);
  ctx.font = `500 32px ${FONT}`;
  const detailLines: string[] = [];
  for (const raw of details.filter(Boolean)) {
    detailLines.push(...wrap(ctx, plainText(raw), contentW));
  }
  const detailSize = 32;
  const detailLead = 48;

  const avatar = 108;
  const headGap = 78;
  const detailGap = 46;
  const linkGap = 96;
  const wordGap = 58;
  const linkH = 30;
  const wordH = 28;

  const textH =
    head.lines.length * headLead +
    (detailLines.length ? detailGap + detailLines.length * detailLead : 0);
  const stackH = avatar + headGap + textH + linkGap + linkH + wordGap + wordH;
  const top = Math.max(m, Math.round((CARD_H - stackH) / 2));

  // ---- Header: avatar + name + verified tick + handle
  const name = 'Enqir.in';
  const handle = '@enqir.in';
  const gap = 28;
  ctx.font = `700 38px ${FONT}`;
  const nameW = ctx.measureText(name).width;
  ctx.font = `400 28px ${FONT}`;
  const handleW = ctx.measureText(handle).width;
  const blockW = Math.max(nameW + 44, handleW);
  const groupX = (CARD_W - (avatar + gap + blockW)) / 2;
  const groupY = top;

  ctx.fillStyle = '#0f1419';
  ctx.beginPath();
  ctx.arc(groupX + avatar / 2, groupY + avatar / 2, avatar / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  shieldPath(ctx, groupX + avatar / 2, groupY + 34, 52, 62);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0f1419';
  ctx.font = `700 38px ${FONT}`;
  ctx.fillText(name, groupX + avatar + gap, groupY + 50);

  const tickX = groupX + avatar + gap + nameW + 14;
  const tickY = groupY + 34;
  ctx.fillStyle = '#1d9bf0';
  ctx.beginPath();
  ctx.arc(tickX + 14, tickY + 14, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tickX + 8, tickY + 15);
  ctx.lineTo(tickX + 12, tickY + 19);
  ctx.lineTo(tickX + 21, tickY + 9);
  ctx.stroke();
  ctx.lineCap = 'butt';

  ctx.fillStyle = '#536471';
  ctx.font = `400 28px ${FONT}`;
  ctx.fillText(handle, groupX + avatar + gap, groupY + 88);

  // ---- Message: the first share line as the headline, the rest below it
  const messageTop = top + avatar + headGap;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f1419';
  ctx.font = `700 ${head.size}px ${FONT}`;
  head.lines.forEach((line, i) =>
    ctx.fillText(line, CARD_W / 2, messageTop + head.size + i * headLead)
  );

  if (detailLines.length) {
    const detailTop = messageTop + head.lines.length * headLead + detailGap;
    ctx.fillStyle = '#0f1419';
    ctx.font = `500 ${detailSize}px ${FONT}`;
    detailLines.forEach((line, i) =>
      ctx.fillText(line, CARD_W / 2, detailTop + detailSize + i * detailLead)
    );
  }

  // ---- Foot: link then wordmark, right under the message
  const linkTop = top + avatar + headGap + textH + linkGap;
  ctx.fillStyle = '#536471';
  ctx.font = `500 28px ${FONT}`;
  ctx.fillText(url.replace(/^https?:\/\//, ''), CARD_W / 2, linkTop + linkH);

  ctx.fillStyle = '#9ca3af';
  ctx.font = `600 26px ${FONT}`;
  ctx.letterSpacing = '6px';
  ctx.fillText('ENQIR.IN', CARD_W / 2, linkTop + linkH + wordGap + wordH);
  ctx.letterSpacing = '0px';
}

/** Small line-art glyph inside a chips pill of the Showcase design. */
function chipGlyph(
  ctx: CanvasRenderingContext2D,
  kind: NonNullable<ShowcaseChip['icon']>,
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(17,24,39,0.58)';
  ctx.fillStyle = 'rgba(17,24,39,0.58)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'location') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.bezierCurveTo(cx - 9, cy + 1, cx - 9, cy - 9, cx, cy - 9);
    ctx.bezierCurveTo(cx + 9, cy - 9, cx + 9, cy + 1, cx, cy + 12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 2.8, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'condition') {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, cy + 0.5);
    ctx.lineTo(cx - 1, cy + 4);
    ctx.lineTo(cx + 5, cy - 3.5);
    ctx.stroke();
  } else if (kind === 'fuel') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.bezierCurveTo(cx + 7, cy - 2, cx + 8, cy + 1, cx + 8, cy + 3);
    ctx.bezierCurveTo(cx + 8, cy + 8, cx + 4, cy + 11, cx, cy + 11);
    ctx.bezierCurveTo(cx - 4, cy + 11, cx - 8, cy + 8, cx - 8, cy + 3);
    ctx.bezierCurveTo(cx - 8, cy + 1, cx - 7, cy - 2, cx, cy - 11);
    ctx.stroke();
  } else if (kind === 'gearbox') {
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 11, 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'car') {
    // Car silhouette — roof, glass and two wheels.
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 3);
    ctx.lineTo(cx - 9, cy - 3);
    ctx.lineTo(cx - 4, cy - 6);
    ctx.lineTo(cx + 4, cy - 6);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 12, cy + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 3);
    ctx.lineTo(cx + 12, cy + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 6, cy + 5, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 6, cy + 5, 2.6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'calendar') {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx, cy + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, cy + 1);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx + 3.5, cy - 3);
    ctx.stroke();
  } else if (kind === 'engine') {
    ctx.beginPath();
    ctx.arc(cx, cy - 9, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6.5);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 2);
    ctx.lineTo(cx + 9, cy - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 2.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'owner') {
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 9, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (kind === 'price') {
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', cx, cy + 1);
  } else {
    // category — two interlocking links
    ctx.beginPath();
    ctx.arc(cx - 4, cy, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy, 5.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Showcase — the listing share card: cream page, wordmark and strapline, the
 * deal pill, the big headline with a verified tick, the place, the description
 * beside a figure and the blue STATUS tile, then the photograph shown whole
 * (never cropped), the fact chips over it, and a black footer with the call to
 * action and the link.
 */
function drawShowcase(
  ctx: CanvasRenderingContext2D,
  data: ShowcaseData,
  url: string,
  photo: HTMLImageElement | null
) {
  const m = 63;
  const innerW = CARD_W - m * 2;
  const dealLabel = data.dealLabel || 'For Sale';

  // ---- Layout first, so the type and the photo never fight for space.
  const head = fitHeadline(ctx, data.title || '', innerW - 80, 132, 2, 800);
  let baseline = 300;
  for (const _line of head.lines) baseline += Math.round(head.size * 1.15);
  const lastBaseline = baseline - Math.round(head.size * 1.15);
  const locBase = lastBaseline + 84;
  const descBase = locBase + 106;
  const colX = 717;
  const colW = 570;
  const tileTop = descBase + 91;
  const tileH = 112;
  const bandTop = Math.max(800, descBase + 150);
  const bandBottom = 1780;
  const bandH = bandBottom - bandTop;
  const chipTop = bandTop + 140;
  const chipH = 76;

  // ---- Page
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = SC_CREAM;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Hairline swoosh across the top right.
  ctx.strokeStyle = SC_HAIR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(500, 0);
  ctx.quadraticCurveTo(940, 90, CARD_W, 400);
  ctx.stroke();

  // ---- Photograph: it fills the whole band edge to edge, whatever shape the
  // photo is, so the card never shows an empty strip around it.
  if (photo && photo.width && photo.height) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bandTop, CARD_W, bandH);
    ctx.clip();
    const scale = Math.max(CARD_W / photo.width, bandH / photo.height);
    const pw = photo.width * scale;
    const ph = photo.height * scale;
    const pTop = bandTop + (bandH - ph) / 2;
    ctx.drawImage(photo, (CARD_W - pw) / 2, pTop, pw, ph);
    ctx.restore();

    // Repeating wordmark, clipped to the photo band.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bandTop, CARD_W, bandH);
    ctx.clip();
    ctx.translate(CARD_W / 2, bandTop + bandH / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.font = `800 46px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let wy = -bandH; wy <= bandH; wy += 330) {
      for (let wx = -CARD_W; wx <= CARD_W; wx += 420) ctx.fillText('enqir', wx, wy);
    }
    ctx.restore();

    // The photo melts into the cream page at its top edge.
    // The fade always reaches past the photo's top edge, so no hard seam
    // appears where the picture begins.
    const fadeEnd = Math.min(bandBottom, pTop + 160);
    const fade = ctx.createLinearGradient(0, bandTop, 0, fadeEnd);
    fade.addColorStop(0, SC_CREAM);
    fade.addColorStop(1, 'rgba(247,245,240,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, bandTop, CARD_W, fadeEnd - bandTop);

    // ...and melts into the black footer at the bottom edge.
    const foot = ctx.createLinearGradient(0, bandBottom - 140, 0, bandBottom);
    foot.addColorStop(0, 'rgba(11,15,20,0)');
    foot.addColorStop(1, 'rgba(11,15,20,0.92)');
    ctx.fillStyle = foot;
    ctx.fillRect(0, bandBottom - 140, CARD_W, 140);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---- Wordmark and strapline
  ctx.font = `800 46px ${FONT}`;
  const brandW = ctx.measureText('enqir').width;
  ctx.fillStyle = SC_INK;
  ctx.fillText('enqir', m, 103);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', m + brandW, 103);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `700 17px ${FONT}`;
  ctx.letterSpacing = '5px';
  ctx.fillText('FIND • ENQUIRE • CONNECT', CARD_W - m, 100);
  ctx.letterSpacing = '0px';

  // ---- Deal pill
  const deal = dealLabel.toUpperCase();
  ctx.textAlign = 'center';
  ctx.font = `700 19px ${FONT}`;
  ctx.letterSpacing = '2.4px';
  const pillW = Math.min(innerW, ctx.measureText(deal).width + 78);
  ctx.letterSpacing = '0px';
  roundRect(ctx, m, 148, pillW, 52, 26);
  ctx.fillStyle = SC_BLUE;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(deal, m + pillW / 2, 183);

  // ---- Headline and the verified tick beside its last line
  let lastWidth = 0;
  let y = 300;
  ctx.textAlign = 'left';
  ctx.fillStyle = SC_INK;
  ctx.font = `800 ${head.size}px ${FONT}`;
  for (const line of head.lines) {
    ctx.fillText(line, m, y);
    lastWidth = ctx.measureText(line).width;
    y += Math.round(head.size * 1.15);
  }

  const tickR = 22;
  const tickCx = Math.min(m + lastWidth + 28 + tickR, CARD_W - m - tickR);
  const tickCy = lastBaseline - 38;
  ctx.fillStyle = SC_BLUE;
  ctx.beginPath();
  ctx.arc(tickCx, tickCy, tickR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tickCx - 9, tickCy + 1);
  ctx.lineTo(tickCx - 2, tickCy + 8);
  ctx.lineTo(tickCx + 10, tickCy - 8);
  ctx.stroke();
  ctx.lineCap = 'butt';

  // ---- Place
  if (data.location) {
    const px = m + 11;
    const py = locBase - 14;
    ctx.fillStyle = SC_MUTED;
    ctx.beginPath();
    ctx.moveTo(px, py + 16);
    ctx.bezierCurveTo(px - 12, py + 3, px - 12, py - 10, px, py - 10);
    ctx.bezierCurveTo(px + 12, py - 10, px + 12, py + 3, px, py + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SC_CREAM;
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = SC_MUTED;
    const locSize = fitLine(ctx, data.location, colW - 30, 24, 600, FONT);
    ctx.font = `600 ${locSize}px ${FONT}`;
    ctx.fillText(data.location, m + 28, locBase);
  }

  // ---- Description: blue lead phrase, then the rest in ink
  let dy = descBase;
  const leadLines = data.lead ? wrap(ctx, data.lead, colW).slice(0, 2) : [];
  const restLines = data.rest ? wrap(ctx, data.rest, colW) : [];
  ctx.fillStyle = SC_BLUE;
  ctx.font = `700 30px ${FONT}`;
  for (const line of leadLines) {
    ctx.fillText(line, m, dy);
    dy += 42;
  }
  ctx.fillStyle = SC_INK;
  ctx.font = `500 30px ${FONT}`;
  for (const line of restLines.slice(0, Math.max(1, 3 - leadLines.length))) {
    ctx.fillText(line, m, dy);
    dy += 42;
  }

  // Hairline rule between the description and the figure column.
  ctx.strokeStyle = SC_HAIR;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(672, descBase - 46);
  ctx.lineTo(672, descBase + 112);
  ctx.stroke();

  // ---- Figure column
  const figW = CARD_W - m - colX;
  if (data.badge) {
    ctx.fillStyle = '#6B7280';
    ctx.font = `700 13px ${FONT}`;
    ctx.letterSpacing = '2.6px';
    ctx.fillText(data.badge.label.toUpperCase(), colX, descBase - 42);
    ctx.letterSpacing = '0px';

    const valSize = fitLine(ctx, data.badge.value, figW, 34, 800, FONT);
    ctx.fillStyle = SC_INK;
    ctx.font = `800 ${valSize}px ${FONT}`;
    ctx.fillText(data.badge.value, colX, descBase + 6);

    if (data.badge.note) {
      const noteSize = fitLine(ctx, data.badge.note, figW, 20, 500, FONT);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 ${noteSize}px ${FONT}`;
      ctx.fillText(data.badge.note, colX, descBase + 40);
    }
  }

  // Blue STATUS tile
  roundRect(ctx, colX, tileTop, figW, tileH, 12);
  ctx.fillStyle = SC_BLUE;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `700 12px ${FONT}`;
  ctx.letterSpacing = '2.6px';
  ctx.fillText('STATUS', colX + 24, tileTop + 36);
  ctx.letterSpacing = '0px';
  const dealSize = fitLine(ctx, dealLabel, figW - 48, 27, 800, FONT);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${dealSize}px ${FONT}`;
  ctx.fillText(dealLabel, colX + 24, tileTop + 82);

  // ---- Fact chips over the photo
  const chips = (data.chips || []).slice(0, 3);
  if (chips.length) {
    const gap = 18;
    const chipW = (innerW - gap * (chips.length - 1)) / chips.length;
    chips.forEach((chip, i) => {
      const x = m + i * (chipW + gap);
      roundRect(ctx, x, chipTop, chipW, chipH, chipH / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.86)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 44, chipTop + chipH / 2, 23, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(17,24,39,0.34)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      chipGlyph(ctx, chip.icon || 'category', x + 44, chipTop + chipH / 2);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5A6270';
      ctx.font = `600 12px ${FONT}`;
      ctx.letterSpacing = '1.4px';
      ctx.fillText(chip.label.toUpperCase(), x + 80, chipTop + 30);
      ctx.letterSpacing = '0px';

      const valueSize = fitLine(ctx, chip.value, chipW - 98, 18, 700, FONT);
      ctx.fillStyle = SC_INK;
      ctx.font = `700 ${valueSize}px ${FONT}`;
      ctx.fillText(chip.value, x + 80, chipTop + 60);
    });
  }

  // ---- Black footer
  ctx.fillStyle = SC_INK;
  ctx.fillRect(0, bandBottom, CARD_W, CARD_H - bandBottom);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 15px ${FONT}`;
  ctx.letterSpacing = '2.6px';
  ctx.fillText('CLICK HERE TO CLOSE THE DEAL.', m, 1836);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(m, 1852, innerW, 1.5);

  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 240, 15, 500, FONT);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `500 ${linkSize}px ${FONT}`;
  ctx.fillText(link, m, 1890);

  ctx.textAlign = 'right';
  ctx.font = `800 30px ${FONT}`;
  const inW = ctx.measureText('.in').width;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('enqir', CARD_W - m - inW, 1892);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', CARD_W - m, 1892);
  ctx.textAlign = 'left';
}

/**
 * Wanted — the enquiry card. The buyer's own photo fills the whole poster and
 * sits under a pale wash at the top so the ink type stays crisp; the model, the
 * budget and the fact chips ride over it, and the call to action closes the foot.
 */
function drawWanted(
  ctx: CanvasRenderingContext2D,
  data: WantedData,
  url: string,
  photo: HTMLImageElement | null
) {
  const m = 64;
  const innerW = CARD_W - m * 2;
  const colX = 706;
  const descW = colX - m - 44;
  const figW = CARD_W - m - colX;

  // ---- Photograph, edge to edge, whatever shape it is
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = SC_CREAM;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // No picture (no buyer attachment and no model photo yet) leaves the cream
  // page showing and the type in ink — the card never gets an empty band.
  const hasPhoto = !!(photo && photo.width && photo.height);
  if (hasPhoto && photo) {
    // Ambient layer: the same picture filling the card, washed almost to paper,
    // so the top of the poster has the colour of the scene without hiding type.
    const cover = Math.max(CARD_W / photo.width, CARD_H / photo.height);
    ctx.drawImage(
      photo,
      (CARD_W - photo.width * cover) / 2,
      (CARD_H - photo.height * cover) / 2,
      photo.width * cover,
      photo.height * cover
    );
    ctx.fillStyle = 'rgba(247,245,240,0.82)';
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Hero layer: the vehicle fills the foot of the card. Portrait shots (the
    // editorial ones) crop from the sky, landscape shots crop from the sides,
    // so the car itself is never cut down to a door.
    const boxTop = 700;
    const boxH = CARD_H - boxTop;
    const fit = Math.max(CARD_W / photo.width, boxH / photo.height);
    const pw = photo.width * fit;
    const ph = photo.height * fit;
    const px = (CARD_W - pw) / 2;
    const py = CARD_H - ph;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, boxTop, CARD_W, boxH);
    ctx.clip();

    // Cinematic grade: a touch more contrast and a slightly held-back
    // saturation, then cool shadows and warm light over the top, a vignette
    // and fine grain — so a plain daylight snapshot reads like an editorial
    // photograph rather than a phone picture.
    try {
      ctx.filter = 'contrast(1.16) saturate(0.92) brightness(0.95)';
    } catch {
      /* filter unsupported — draw ungraded */
    }
    ctx.drawImage(photo, px, py, pw, ph);
    ctx.filter = 'none';

    const cool = ctx.createLinearGradient(0, boxTop, CARD_W * 0.6, CARD_H);
    cool.addColorStop(0, 'rgba(14,26,38,0.26)');
    cool.addColorStop(0.55, 'rgba(12,20,30,0.10)');
    cool.addColorStop(1, 'rgba(38,22,12,0.18)');
    ctx.fillStyle = cool;
    ctx.fillRect(0, boxTop, CARD_W, boxH);

    const vig = ctx.createRadialGradient(
      CARD_W / 2,
      boxTop + boxH * 0.55,
      boxH * 0.22,
      CARD_W / 2,
      boxTop + boxH * 0.55,
      boxH * 0.82
    );
    vig.addColorStop(0, 'rgba(8,10,14,0)');
    vig.addColorStop(1, 'rgba(8,10,14,0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, boxTop, CARD_W, boxH);

    ctx.restore();

    // The hero melts into the page along its top edge, so there is no seam.
    const fade = ctx.createLinearGradient(0, boxTop - 40, 0, boxTop + 200);
    fade.addColorStop(0, 'rgba(247,245,240,0.96)');
    fade.addColorStop(1, 'rgba(247,245,240,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, Math.max(0, py - 40), CARD_W, 240);

    // Foot shade so the white call to action reads over any picture.
    const shade = ctx.createLinearGradient(0, 1600, 0, CARD_H);
    shade.addColorStop(0, 'rgba(11,15,20,0)');
    shade.addColorStop(1, 'rgba(11,15,20,0.6)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 1600, CARD_W, CARD_H - 1600);
  }

  // Without a photograph the middle of the card would sit empty, so it takes a
  // faint wordmark watermark — the same language the listing card uses over its
  // photo.
  if (!hasPhoto) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 1040, CARD_W, 660);
    ctx.clip();
    ctx.translate(CARD_W / 2, 1370);
    ctx.rotate(-Math.PI / 6);
    ctx.font = `800 60px ${FONT}`;
    ctx.fillStyle = 'rgba(11,15,20,0.06)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let wy = -700; wy <= 700; wy += 300) {
      for (let wx = -CARD_W; wx <= CARD_W; wx += 460) ctx.fillText('enqir', wx, wy);
    }
    ctx.restore();
  }

  // ---- Hairline swoosh
  ctx.strokeStyle = 'rgba(11,15,20,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(520, 0);
  ctx.quadraticCurveTo(960, 90, CARD_W, 420);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---- Wordmark and strapline
  ctx.font = `800 40px ${FONT}`;
  const brandW = ctx.measureText('enqir').width;
  ctx.fillStyle = SC_INK;
  ctx.fillText('enqir', m, 103);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', m + brandW, 103);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `700 15px ${FONT}`;
  ctx.letterSpacing = '5px';
  ctx.fillText('FIND • ENQUIRE • CONNECT', CARD_W - m, 100);
  ctx.letterSpacing = '0px';

  // ---- WANTED pill
  ctx.textAlign = 'center';
  ctx.font = `700 19px ${FONT}`;
  ctx.letterSpacing = '2.4px';
  const pillW = Math.min(innerW, ctx.measureText('WANTED').width + 78);
  ctx.letterSpacing = '0px';
  roundRect(ctx, m, 148, pillW, 52, 26);
  ctx.fillStyle = SC_RED;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('WANTED', m + pillW / 2, 183);

  // ---- Headline: the model. Two words break onto two lines, as the model
  // names read best stacked.
  const words = (data.title || '').trim().split(/\s+/).filter(Boolean);
  const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : [data.title || ''];
  let size = 132;
  ctx.font = `800 ${size}px ${FONT}`;
  for (const line of lines) size = Math.min(size, fitLine(ctx, line, innerW - 90, 132, 800, FONT));
  ctx.font = `800 ${size}px ${FONT}`;

  let lastBaseline = 300;
  ctx.textAlign = 'left';
  ctx.fillStyle = SC_INK;
  for (const line of lines) {
    ctx.fillText(line, m, lastBaseline);
    lastBaseline += Math.round(size * 1.14);
  }
  lastBaseline -= Math.round(size * 1.14);

  // Verified tick beside the last line
  const lastText = lines[lines.length - 1] || '';
  const lastWidth = ctx.measureText(lastText).width;
  const tickR = 22;
  const tickCx = Math.min(m + lastWidth + 28 + tickR, CARD_W - m - tickR);
  const tickCy = lastBaseline - Math.round(size * 0.3);
  ctx.fillStyle = SC_BLUE;
  ctx.beginPath();
  ctx.arc(tickCx, tickCy, tickR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tickCx - 9, tickCy + 1);
  ctx.lineTo(tickCx - 2, tickCy + 8);
  ctx.lineTo(tickCx + 10, tickCy - 8);
  ctx.stroke();
  ctx.lineCap = 'butt';

  const locBase = lastBaseline + 84;
  const descBase = locBase + 106;

  // ---- Place
  if (data.location) {
    const px = m + 11;
    const py = locBase - 14;
    ctx.fillStyle = SC_MUTED;
    ctx.beginPath();
    ctx.moveTo(px, py + 16);
    ctx.bezierCurveTo(px - 12, py + 3, px - 12, py - 10, px, py - 10);
    ctx.bezierCurveTo(px + 12, py - 10, px + 12, py + 3, px, py + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SC_CREAM;
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fill();

    const locSize = fitLine(ctx, data.location, descW - 30, 24, 600, FONT);
    ctx.fillStyle = SC_MUTED;
    ctx.font = `600 ${locSize}px ${FONT}`;
    ctx.fillText(data.location, m + 28, locBase);
  }

  // ---- Description: blue lead, then the ink continuation
  let dy = descBase;
  const leadLines = data.lead ? wrap(ctx, data.lead, descW).slice(0, 2) : [];
  const restLines = data.rest ? wrap(ctx, data.rest, descW) : [];
  ctx.fillStyle = SC_BLUE;
  ctx.font = `700 30px ${FONT}`;
  for (const line of leadLines) {
    ctx.fillText(line, m, dy);
    dy += 42;
  }
  ctx.fillStyle = SC_INK;
  ctx.font = `500 30px ${FONT}`;
  for (const line of restLines.slice(0, Math.max(1, 3 - leadLines.length))) {
    ctx.fillText(line, m, dy);
    dy += 42;
  }

  // Hairline between the description and the figure column
  ctx.strokeStyle = 'rgba(11,15,20,0.18)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(678, descBase - 46);
  ctx.lineTo(678, descBase + 124);
  ctx.stroke();

  // ---- Figure column: label + value, then the solid blue tile
  if (data.figure) {
    ctx.fillStyle = '#6B7280';
    ctx.font = `700 13px ${FONT}`;
    ctx.letterSpacing = '2.6px';
    ctx.fillText(data.figure.label.toUpperCase(), colX, descBase - 42);
    ctx.letterSpacing = '0px';

    const valSize = fitLine(ctx, data.figure.value, figW, 36, 800, FONT);
    ctx.fillStyle = SC_INK;
    ctx.font = `800 ${valSize}px ${FONT}`;
    ctx.fillText(data.figure.value, colX, descBase + 6);
  }

  if (data.accent) {
    const tileTop = descBase + (data.figure ? 48 : -44);
    const tileH = 118;
    roundRect(ctx, colX, tileTop, figW, tileH, 14);
    // The deadline is urgent, so it carries the red; the budget stays blue.
    ctx.fillStyle = data.accent.icon === 'clock' ? SC_RED : SC_BLUE;
    ctx.fill();

    const withIcon = data.accent.icon === 'clock';
    if (withIcon) {
      const cx = colX + 42;
      const cy = tileTop + 42;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + 5, cy + 3);
      ctx.stroke();
    }

    const textX = colX + (withIcon ? 68 : 24);
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = `700 12px ${FONT}`;
    ctx.letterSpacing = '2.6px';
    ctx.fillText(data.accent.label.toUpperCase(), textX, tileTop + 40);
    ctx.letterSpacing = '0px';

    const accSize = fitLine(ctx, data.accent.value, figW - (withIcon ? 92 : 48), 28, 800, FONT);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${accSize}px ${FONT}`;
    ctx.fillText(data.accent.value, textX, tileTop + 88);
  }

  // ---- Fact chips over the photo
  const chips = (data.chips || []).slice(0, 3);
  if (chips.length) {
    const chipTop = 900;
    const chipH = 88;
    const gap = 18;
    const chipW = (innerW - gap * (chips.length - 1)) / chips.length;
    chips.forEach((chip, i) => {
      const x = m + i * (chipW + gap);
      roundRect(ctx, x, chipTop, chipW, chipH, chipH / 2);
      ctx.fillStyle = hasPhoto ? 'rgba(255,255,255,0.70)' : 'rgba(255,255,255,0.92)';
      ctx.fill();
      ctx.strokeStyle = hasPhoto ? 'rgba(255,255,255,0.85)' : 'rgba(11,15,20,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const cx = x + 48;
      const cy = chipTop + chipH / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(17,24,39,0.26)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      chipGlyph(ctx, chip.icon || 'category', cx, cy);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5A6270';
      ctx.font = `600 12px ${FONT}`;
      ctx.letterSpacing = '1.4px';
      ctx.fillText(chip.label.toUpperCase(), x + 88, chipTop + 34);
      ctx.letterSpacing = '0px';

      const valueSize = fitLine(ctx, chip.value, chipW - 106, 19, 700, FONT);
      ctx.fillStyle = SC_INK;
      ctx.font = `700 ${valueSize}px ${FONT}`;
      ctx.fillText(chip.value, x + 88, chipTop + 68);
    });
  }

  // ---- Foot: call to action, link, wordmark
  ctx.textAlign = 'left';
  ctx.fillStyle = hasPhoto ? '#FFFFFF' : SC_INK;
  ctx.font = `700 15px ${FONT}`;
  ctx.letterSpacing = '2.6px';
  ctx.fillText('CAN YOU SUPPLY THIS? RESPOND HERE.', m, 1836);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = hasPhoto ? 'rgba(255,255,255,0.30)' : SC_HAIR;
  ctx.fillRect(m, 1852, innerW, 1.5);

  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 240, 15, 500, FONT);
  ctx.fillStyle = hasPhoto ? 'rgba(255,255,255,0.92)' : '#4B5563';
  ctx.font = `500 ${linkSize}px ${FONT}`;
  ctx.fillText(link, m, 1890);

  ctx.textAlign = 'right';
  ctx.font = `800 30px ${FONT}`;
  const inW = ctx.measureText('.in').width;
  ctx.fillStyle = hasPhoto ? '#FFFFFF' : SC_INK;
  ctx.fillText('enqir', CARD_W - m - inW, 1892);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', CARD_W - m, 1892);
  ctx.textAlign = 'left';
}

/**
 * Regional poster — For Sale listings use the red page; regional enquiries
 * keep the cream page. Every block is placed from the measured glyph box of
 * the line above, so no two lines touch, even with tall regional scripts.
 */
function drawRegionalPoster(
  ctx: CanvasRenderingContext2D,
  data: RegionalPosterData,
  url: string,
  photo: HTMLImageElement | null
) {
  const m = 64;
  const innerW = CARD_W - m * 2;
  const red = Boolean(data.red);
  const ink = red ? '#FFFFFF' : '#111111';
  const muted = red ? 'rgba(255,255,255,0.82)' : '#5F6368';
  const rule = red ? 'rgba(255,255,255,0.30)' : '#D8D2C7';
  const page = red ? '#E4141E' : '#F5F2EC';
  const ctaBg = red ? '#F5F1E6' : '#111111';
  const ctaInk = red ? '#111111' : '#FFFFFF';

  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = page;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = 'alphabetic';
  const hasPhoto = Boolean(photo && photo.width && photo.height);

  // Measured glyph box for one line: ascent above the baseline and descent
  // below it. Fallback values keep layout safe if a browser has no metrics.
  const box = (text: string, size: number, weight: number) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const mt = ctx.measureText(text);
    const asc = mt.actualBoundingBoxAscent || size * 0.8;
    const desc = Math.max(mt.actualBoundingBoxDescent || 0, size * 0.08);
    return { asc, desc };
  };

  // Header row: wordmark left, English category right on the same baseline.
  // Each is capped under half the inner width, so they can never touch.
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText('enqir.in', m, 108);
  if (data.category) {
    const catText = `Category - ${data.category}`;
    const catSize = fitLine(ctx, catText, innerW * 0.42, 24, 800, FONT);
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.font = `800 ${catSize}px ${FONT}`;
    ctx.fillText(catText, CARD_W - m, 104);
    ctx.textAlign = 'left';
  }
  const wordDesc = box('enqir.in', 46, 800).desc;
  let cursor = 108 + wordDesc + 24;

  if (!hasPhoto) {
    // No preview image: give the regional headline a little more breathing room.
    cursor += 96;
  }

  // Regional headline ("For Sale" / "Wanted" / …) — big, on the left.
  const saleSize = fitLine(ctx, data.forSale, innerW, 112, 800, FONT);
  const saleBox = box(data.forSale, saleSize, 800);
  ctx.fillStyle = red ? ink : (data.headlineColor || ink);
  ctx.font = `800 ${saleSize}px ${FONT}`;
  let baseline = Math.round(cursor + saleBox.asc);
  ctx.fillText(data.forSale, m, baseline);
  cursor = baseline + saleBox.desc + 26;

  if (data.brand) {
    const brandSize = fitLine(ctx, data.brand, innerW, 46, 600, FONT);
    const brandBox = box(data.brand, brandSize, 600);
    ctx.fillStyle = muted;
    ctx.font = `600 ${brandSize}px ${FONT}`;
    baseline = Math.round(cursor + brandBox.asc);
    ctx.fillText(data.brand, m, baseline);
    cursor = baseline + brandBox.desc + 20;
  }

  if (!hasPhoto) {
    // No preview image: move the title and location down to use the open space.
    cursor = Math.max(cursor, 600);
  }

  // Listing title — one or two lines, left aligned under the brand.
  const title = fitHeadline(ctx, data.title, innerW, 92, 2, 800);
  ctx.fillStyle = ink;
  for (const line of title.lines) {
    const lineBox = box(line, title.size, 800);
    ctx.font = `800 ${title.size}px ${FONT}`;
    baseline = Math.round(cursor + lineBox.asc);
    ctx.fillText(line, m, baseline);
    cursor = baseline + lineBox.desc + 10;
  }
  cursor += 14;

  // Place under the title, with a pin on the same centre line as the text.
  if (data.place) {
    const placeSize = fitLine(ctx, data.place, innerW - 48, 36, 700, FONT);
    const placeBox = box(data.place, placeSize, 700);
    ctx.fillStyle = ink;
    ctx.font = `700 ${placeSize}px ${FONT}`;
    baseline = Math.round(cursor + placeBox.asc);
    ctx.fillText(data.place, m + 42, baseline);
    const pinCy = cursor + (placeBox.asc + placeBox.desc) / 2;
    const px = m + 12;
    ctx.beginPath();
    ctx.moveTo(px, pinCy + 14);
    ctx.bezierCurveTo(px - 12, pinCy + 1, px - 12, pinCy - 12, px, pinCy - 12);
    ctx.bezierCurveTo(px + 12, pinCy - 12, px + 12, pinCy + 1, px, pinCy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = page;
    ctx.beginPath();
    ctx.arc(px, pinCy - 1, 3.4, 0, Math.PI * 2);
    ctx.fill();
    cursor = baseline + placeBox.desc + 28;
  }

  let priceLabelY = 1262;
  let priceY = 1370;
  let ruleY = 1408;
  let factRuleY = 1456;
  let factLabelY = 1506;
  let factValueY = 1558;

  if (hasPhoto && photo) {
    // Main photo panel — starts below the text block, never over it.
    const photoTop = Math.max(cursor, 500);
    const photoBottom = 1188;
    const photoH = Math.max(220, photoBottom - photoTop);
    const fit = Math.max(innerW / photo.width, photoH / photo.height);
    const pw = photo.width * fit;
    const ph = photo.height * fit;
    ctx.save();
    roundRect(ctx, m, photoTop, innerW, photoH, 34);
    ctx.clip();
    ctx.drawImage(photo, m + (innerW - pw) / 2, photoTop + (photoH - ph) / 2, pw, ph);
    ctx.restore();
  } else {
    // No uploaded image: skip the photo panel and spread the details over the
    // whole space between the text block and the call-to-action pill.
    const span = 1620 - cursor;
    priceLabelY = Math.round(cursor + span * 0.22);
    priceY = Math.round(cursor + span * 0.42);
    ruleY = Math.round(cursor + span * 0.48);
    factRuleY = Math.round(cursor + span * 0.60);
    factLabelY = Math.round(cursor + span * 0.68);
    factValueY = Math.round(cursor + span * 0.80);
  }

  // Price.
  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.font = `600 30px ${FONT}`;
  ctx.fillText(data.priceLabel, m, priceLabelY);
  const priceSize = fitLine(ctx, data.price, innerW, 96, 800, FONT);
  ctx.fillStyle = ink;
  ctx.font = `800 ${priceSize}px ${FONT}`;
  ctx.fillText(data.price, m, priceY);
  ctx.fillStyle = rule;
  ctx.fillRect(m, ruleY, innerW, 2);

  // Two fact columns.
  const facts = data.facts.slice(0, 2);
  const gap = 44;
  const colW = facts.length === 2 ? (innerW - gap) / 2 : innerW;
  facts.forEach((fact, index) => {
    const x = m + index * (colW + gap);
    ctx.fillStyle = rule;
    ctx.fillRect(x, factRuleY, colW, 2);
    const labelSize = fitLine(ctx, fact.label, colW, 28, 600, FONT);
    ctx.fillStyle = fact.red && !red ? '#D92D20' : muted;
    ctx.font = `600 ${labelSize}px ${FONT}`;
    ctx.fillText(fact.label, x, factLabelY);
    const valueSize = fitLine(ctx, fact.value, colW, 44, 800, FONT);
    ctx.fillStyle = fact.red && !red ? '#D92D20' : ink;
    ctx.font = `800 ${valueSize}px ${FONT}`;
    ctx.fillText(fact.value, x, factValueY);
  });

  // Call-to-action pill.
  const ctaTop = 1620;
  const ctaH = 122;
  roundRect(ctx, m, ctaTop, innerW, ctaH, ctaH / 2);
  ctx.fillStyle = ctaBg;
  ctx.fill();
  const ctaSize = fitLine(ctx, data.cta, innerW - 96, 46, 800, FONT);
  ctx.fillStyle = ctaInk;
  ctx.font = `800 ${ctaSize}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(data.cta, CARD_W / 2, ctaTop + ctaH / 2 + ctaSize * 0.35);

  // Footer link.
  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW, 28, 500, FONT);
  ctx.fillStyle = muted;
  ctx.font = `500 ${linkSize}px ${FONT}`;
  ctx.fillText(link, CARD_W / 2, 1828);
  ctx.textAlign = 'left';
}

/**
 * Poster — the cream editorial page: wordmark, WANTED pill, the model as a
 * huge headline, the budget / deadline pair under a rule, three circled facts,
 * then the photograph in a rounded panel and the foot line. Same facts as the
 * Story card, laid out as a printed wanted poster.
 */
function drawPoster(
  ctx: CanvasRenderingContext2D,
  data: WantedData,
  url: string,
  photo: HTMLImageElement | null,
  posterLabel = 'WANTED',
  ctaText = 'CAN YOU SUPPLY THIS? RESPOND HERE.',
  listingMode = false
) {
  const m = 72;
  const innerW = CARD_W - m * 2;
  const ink = '#121212';
  const paper = '#F2EFE8';
  const muted = '#6F7275';
  const rule = 'rgba(18,18,18,0.16)';

  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---- Wordmark and strapline
  ctx.font = `800 42px ${FONT}`;
  const brandW = ctx.measureText('enqir').width;
  ctx.fillStyle = ink;
  ctx.fillText('enqir', m, 120);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', m + brandW, 120);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5A5D60';
  ctx.font = `600 15px ${FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('FIND · ENQUIRE · CONNECT', CARD_W - m, 116);
  ctx.letterSpacing = '0px';

  // ---- Deal pill
  ctx.textAlign = 'center';
  ctx.font = `800 40px ${FONT}`;
  ctx.letterSpacing = '3px';
  const pillW = ctx.measureText(posterLabel).width + 72;
  ctx.letterSpacing = '0px';
  roundRect(ctx, m, 176, pillW, 96, 48);
  ctx.fillStyle = SC_RED;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 40px ${FONT}`;
  ctx.letterSpacing = '3px';
  ctx.fillText(posterLabel, m + pillW / 2, 238);
  ctx.letterSpacing = '0px';

  // ---- Headline
  const head = fitHeadline(ctx, plainText(data.title || ''), innerW - 90, 132, 2, 800);
  ctx.font = `800 ${head.size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  const lead = Math.round(head.size * 1.08);
  let base = 360 + Math.round(head.size * 0.78);
  for (const line of head.lines) {
    ctx.fillText(line, m, base);
    base += lead;
  }
  base -= lead;

  // Verified tick after the last line
  const lastW = ctx.measureText(head.lines[head.lines.length - 1] || '').width;
  const tickCx = Math.min(m + lastW + 46, CARD_W - m - 26);
  const tickCy = base - Math.round(head.size * 0.28);
  ctx.fillStyle = SC_BLUE;
  ctx.beginPath();
  ctx.arc(tickCx, tickCy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tickCx - 10, tickCy + 1);
  ctx.lineTo(tickCx - 2, tickCy + 9);
  ctx.lineTo(tickCx + 11, tickCy - 9);
  ctx.stroke();
  ctx.lineCap = 'butt';

  // ---- Place
  let y = base + 82;
  if (data.location) {
    const px = m + 12;
    const py = y - 12;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(px, py + 17);
    ctx.bezierCurveTo(px - 13, py + 3, px - 13, py - 11, px, py - 11);
    ctx.bezierCurveTo(px + 13, py - 11, px + 13, py + 3, px, py + 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();

    const locSize = fitLine(ctx, data.location, innerW - 44, 32, 800, FONT);
    ctx.fillStyle = ink;
    ctx.font = `800 ${locSize}px ${FONT}`;
    ctx.fillText(data.location, m + 34, y);
  }

  // ---- Lead and continuation
  y += listingMode ? 52 : 92;
  if (data.lead) {
    const leadSize = fitLine(ctx, data.lead, innerW, 44, 800, FONT);
    ctx.fillStyle = SC_BLUE;
    ctx.font = `800 ${leadSize}px ${FONT}`;
    ctx.fillText(data.lead, m, y);
    y += 62;
  }
  // ---- Rule, then the budget / deadline pair
  y += listingMode ? 0 : 62;
  ctx.fillStyle = rule;
  ctx.fillRect(m, y, innerW, 2);

  const money = data.accent && data.accent.icon !== 'clock' ? data.accent : data.figure;
  const needed = data.accent && data.accent.icon === 'clock' ? data.accent : undefined;
  const colTop = y + (listingMode ? 52 : 62);
  const splitX = needed ? m + innerW * 0.52 : null;

  ctx.textAlign = 'left';
  if (money) {
    ctx.fillStyle = '#5A5D60';
    ctx.font = `700 20px ${FONT}`;
    ctx.letterSpacing = '3px';
    ctx.fillText(money.label.toUpperCase(), m, colTop);
    ctx.letterSpacing = '0px';
    const vSize = fitLine(ctx, money.value, (splitX ? splitX - 60 : innerW) - m, 60, 800, FONT);
    ctx.fillStyle = ink;
    ctx.font = `800 ${vSize}px ${FONT}`;
    ctx.fillText(money.value, m, colTop + 68);
  }

  if (needed && splitX) {
    ctx.fillStyle = rule;
    ctx.fillRect(splitX - 30, colTop - 34, 2, 132);

    // Clock mark before the label
    const cx = splitX + 26;
    const cy = colTop - 8;
    ctx.strokeStyle = SC_RED;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 5, cy + 3);
    ctx.stroke();

    ctx.fillStyle = SC_RED;
    ctx.font = `700 20px ${FONT}`;
    ctx.letterSpacing = '3px';
    ctx.fillText(needed.label.toUpperCase(), cx + 26, colTop);
    ctx.letterSpacing = '0px';
    const nSize = fitLine(ctx, needed.value, CARD_W - m - (splitX + 20), 52, 800, FONT);
    ctx.fillStyle = SC_RED;
    ctx.font = `800 ${nSize}px ${FONT}`;
    ctx.fillText(needed.value, splitX + 20, colTop + 66);
  }

  // ---- Rule, then the three circled facts
  y = colTop + (listingMode ? 118 : 132);
  ctx.fillStyle = rule;
  ctx.fillRect(m, y, innerW, 2);

  const hasPhoto = !!(photo && photo.width && photo.height);
  const chips = (data.chips || []).slice(0, 6);
  if (!hasPhoto) {
    // No preview image — use the space for the enquiry details instead of a
    // blank photo panel. Each fact becomes a full-width row with a larger
    // icon, label and value. Only used when the enquiry has no photo.
    const blockTop = y + 44;
    const blockBottom = 1674;
    if (chips.length) {
      const rowH = (blockBottom - blockTop) / chips.length;
      chips.forEach((chip, i) => {
        const rowTop = blockTop + i * rowH;
        const rowMid = rowTop + rowH / 2;
        if (i > 0) {
          ctx.fillStyle = rule;
          ctx.fillRect(m, rowTop, innerW, 2);
        }
        const r = Math.min(46, rowH * 0.17);
        const cx = m + r + 6;
        ctx.strokeStyle = 'rgba(18,18,18,0.28)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, rowMid, r, 0, Math.PI * 2);
        ctx.stroke();
        const gScale = Math.max(1, r / 27);
        ctx.save();
        ctx.translate(cx, rowMid);
        ctx.scale(gScale, gScale);
        chipGlyph(ctx, chip.icon || 'category', 0, 0);
        ctx.restore();

        const textX = cx + r + 32;
        const labelSize = Math.min(22, Math.max(15, rowH * 0.085));
        const valueSize = Math.min(64, Math.max(34, rowH * 0.24));
        ctx.textAlign = 'left';
        ctx.fillStyle = '#5A5D60';
        ctx.font = `700 ${labelSize}px ${FONT}`;
        ctx.letterSpacing = '2.4px';
        ctx.fillText(chip.label.toUpperCase(), textX, rowMid - 14);
        ctx.letterSpacing = '0px';

        const vSize = fitLine(ctx, chip.value, innerW - (textX - m), valueSize, 800, FONT);
        ctx.fillStyle = ink;
        ctx.font = `800 ${vSize}px ${FONT}`;
        ctx.fillText(chip.value, textX, rowMid + vSize * 0.82);
      });
    } else {
      // No facts to show — place the call to action in the free space.
      let ctaSize = 76;
      ctx.font = `800 ${ctaSize}px ${FONT}`;
      let lines = wrap(ctx, ctaText, innerW);
      while (lines.length > 3 && ctaSize > 36) {
        ctaSize -= 4;
        ctx.font = `800 ${ctaSize}px ${FONT}`;
        lines = wrap(ctx, ctaText, innerW);
      }
      const lh = Math.round(ctaSize * 1.12);
      const total = lh * (lines.length - 1);
      let ry = Math.round((blockTop + blockBottom) / 2 - total / 2 + ctaSize * 0.35);
      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      ctx.font = `800 ${ctaSize}px ${FONT}`;
      for (const line of lines) {
        ctx.fillText(line, m, ry);
        ry += lh;
      }
    }
  } else {
    if (chips.length) {
      const rows: ShowcaseChip[][] = [];
      for (let i = 0; i < chips.length; i += 3) rows.push(chips.slice(i, i + 3));
      const compact = chips.length > 3;
      const rowH = compact ? 150 : 236;
      const iconR = compact ? 22 : 27;
      const iconOffset = compact ? 46 : 72;
      const labelOffset = compact ? 102 : 152;
      const valueOffset = compact ? 140 : 196;
      const divideTop = compact ? 28 : 42;
      const divideH = compact ? 92 : 148;
      const colW = innerW / 3;
      rows.forEach((rowChips, rowIdx) => {
        const rowY = y + rowIdx * rowH;
        rowChips.forEach((chip, i) => {
          const x = m + i * colW;
          if (i > 0) {
            ctx.fillStyle = rule;
            ctx.fillRect(x - 12, rowY + divideTop, 2, divideH);
          }
          const cx = x + (compact ? 26 : 30);
          const cy = rowY + iconOffset;
          ctx.strokeStyle = 'rgba(18,18,18,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, iconR, 0, Math.PI * 2);
          ctx.stroke();
          if (compact) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(0.85, 0.85);
            chipGlyph(ctx, chip.icon || 'category', 0, 0);
            ctx.restore();
          } else {
            chipGlyph(ctx, chip.icon || 'category', cx, cy);
          }

          ctx.textAlign = 'left';
          ctx.fillStyle = '#5A5D60';
          ctx.font = `700 ${compact ? 15 : 17}px ${FONT}`;
          ctx.letterSpacing = '2.4px';
          ctx.fillText(chip.label.toUpperCase(), x, rowY + labelOffset);
          ctx.letterSpacing = '0px';

          const vSize = fitLine(ctx, chip.value, colW - 40, compact ? 26 : 30, 800, FONT);
          ctx.fillStyle = ink;
          ctx.font = `800 ${vSize}px ${FONT}`;
          ctx.fillText(chip.value, x, rowY + valueOffset);
        });
      });
      y += rows.length * rowH;
    }

    // ---- Photograph panel
    const photoTop = y + 26;
    const photoH = Math.max(240, 1690 - photoTop);
    const fit = Math.max(innerW / photo.width, photoH / photo.height);
    const pw = photo.width * fit;
    const ph = photo.height * fit;
    ctx.save();
    roundRect(ctx, m, photoTop, innerW, photoH, 34);
    ctx.clip();
    ctx.drawImage(photo, m + (innerW - pw) / 2, photoTop + (photoH - ph) / 2, pw, ph);
    ctx.restore();
  }

  // ---- Foot
  if (!(!hasPhoto && !chips.length)) {
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = `800 22px ${FONT}`;
    ctx.letterSpacing = '2.4px';
    ctx.fillText(ctaText, m, 1786);
    ctx.letterSpacing = '0px';
  }

  ctx.fillStyle = rule;
  ctx.fillRect(m, 1814, innerW, 2);

  const link = url.replace(/^https?:\/\//, '');
  const linkSize = fitLine(ctx, link, innerW - 300, 21, 500, FONT);
  ctx.fillStyle = '#3F4245';
  ctx.font = `500 ${linkSize}px ${FONT}`;
  ctx.fillText(link, m, 1866);

  ctx.textAlign = 'right';
  ctx.font = `800 34px ${FONT}`;
  const inW = ctx.measureText('.in').width;
  ctx.fillStyle = ink;
  ctx.fillText('enqir', CARD_W - m - inW, 1868);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', CARD_W - m, 1868);
  ctx.textAlign = 'left';
}

/**
 * Instagram POST — the portrait (1080 × 1440) sibling of the Wanted / Showcase
 * story card: same cream page, pill, headline, description and facts row, with
 * a full-width photo band and a footer CTA for the feed.
 */
function drawInstagramPost(
  ctx: CanvasRenderingContext2D,
  title: string,
  kicker: string,
  details: string[],
  url: string,
  photo: HTMLImageElement | null,
  showcase: ShowcaseData | null,
  wanted: WantedData | null
) {
  const W = CARD_W;
  const H = POST_H;
  const m = 46;
  const innerW = W - m * 2;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = SC_CREAM;
  ctx.fillRect(0, 0, W, H);

  // Soft lifted corner at the top right, like the story card.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.66, 0);
  ctx.quadraticCurveTo(W * 0.76, 190, W, 330);
  ctx.lineTo(W, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const hasPhoto = !!(photo && photo.width && photo.height);
  // Upward shift for the facts row and photo band on enquiry cards with a
  // preview image (set after the title/description has been measured).
  let factsShift = 0;
  // Without a preview picture the page has extra room, so spread the content
  // down the card instead of leaving one big empty band.
  const Y = (y: number) => (hasPhoto ? y + (y >= 606 ? factsShift : 0) : Math.round(180 + (y - 166) * 1.6));

  const isListing = !!showcase && !wanted;
  const headline = plainText(wanted?.title || showcase?.title || title || '');
  let location = (wanted?.location || showcase?.location || '').trim();
  let lead = plainText(wanted?.lead || showcase?.lead || '');
  let rest = plainText(wanted?.rest || showcase?.rest || '');
  let figure = wanted?.figure || (showcase?.badge ? { label: showcase.badge.label, value: showcase.badge.value } : undefined);
  let accent: WantedData['accent'] = wanted?.accent;
  const chips: ShowcaseChip[] = [...(wanted?.chips || showcase?.chips || [])];
  let pillLabel = wanted
    ? 'WANTED'
    : showcase
      ? (showcase.dealLabel || 'For Sale').toUpperCase()
      : (plainText(kicker).replace(/:.*$/, '').trim() || 'WANTED').toUpperCase();
  let plainCta = '';

  // Plain share text (no structured facts) — pull the facts out of the lines.
  if (!wanted && !showcase) {
    if (!lead) lead = plainText(kicker).replace(/^[^:]*:\s*/, '').trim();
    for (const raw of details) {
      const line = raw.trim();
      if (!line) continue;
      if (line.includes('\uD83D\uDC47')) {
        plainCta = plainText(line);
        continue;
      }
      const dm = line.replace(/^[^\w]+/, '').match(/^(Needed|Available)\s+(?:within\s+)?(.+)$/i);
      if (dm) {
        accent = { label: `${dm[1]} within`, value: dm[2], icon: 'clock' };
        continue;
      }
      if (line.includes('|')) {
        for (const part of line.split('|')) {
          const t = part.trim();
          if (!t) continue;
          if (/\uD83D\uDCCD/.test(t)) {
            if (!location) location = plainText(t);
          } else if (/₹|discussion/i.test(t)) {
            if (!figure) figure = { label: "Buyer's Budget", value: plainText(t) };
          } else if (!figure) {
            figure = { label: '', value: plainText(t) };
          }
        }
        continue;
      }
      const cleaned = plainText(line);
      if (!cleaned || chips.length >= 3) continue;
      const kv = cleaned.match(/^([^:–-]{2,24})\s*[-:–]\s*(.+)$/);
      if (kv) chips.push({ label: kv[1].trim(), value: kv[2].trim() });
      else chips.push({ label: '', value: cleaned });
    }
  }

  // ---- Header: wordmark + strapline
  ctx.font = `800 38px ${FONT}`;
  const brandW = ctx.measureText('enqir').width;
  ctx.fillStyle = SC_INK;
  ctx.fillText('enqir', m, 106);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', m + brandW, 106);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#34363A';
  ctx.font = `700 12px ${FONT}`;
  ctx.letterSpacing = '2.8px';
  ctx.fillText('FIND · ENQUIRE · CONNECT', W - m, 102);
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'left';

  // ---- Deal pill
  let pillSize = 27;
  ctx.font = `700 ${pillSize}px ${FONT}`;
  ctx.letterSpacing = '2.2px';
  while (ctx.measureText(pillLabel).width + 78 > innerW && pillSize > 17) {
    pillSize -= 1;
    ctx.font = `700 ${pillSize}px ${FONT}`;
  }
  const pillW = Math.min(innerW, ctx.measureText(pillLabel).width + 78);
  roundRect(ctx, m, Y(166), pillW, 66, 33);
  ctx.fillStyle = SC_RED;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(pillLabel, m + pillW / 2, Y(166) + 44);
  ctx.letterSpacing = '0px';

  // ---- Headline + verified tick
  // Enquiry posts with a preview image get a bigger title. Long titles wrap
  // onto a second line so the type stays large instead of shrinking to fit.
  const enquiryWithPhoto = !isListing && hasPhoto;
  let head = enquiryWithPhoto
    ? fitHeadline(ctx, headline, innerW - 96, 128, 2, 800)
    : { size: fitLine(ctx, headline, innerW - 92, hasPhoto ? 106 : 118, 800, FONT), lines: [headline] };
  if (enquiryWithPhoto && head.lines.length > 1 && head.size > 104) {
    head = fitHeadline(ctx, headline, innerW - 96, 104, 2, 800);
  }
  const headSize = head.size;
  const headLead = Math.round(headSize * (head.lines.length > 1 ? 1.04 : 1.06));
  ctx.font = `800 ${headSize}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = SC_INK;
  const headBase = Y(enquiryWithPhoto ? 346 : 332);
  head.lines.forEach((line, i) => ctx.fillText(line, m, headBase + i * headLead));
  const lastHeadLine = head.lines[head.lines.length - 1] || '';
  const lastHeadBase = headBase + (head.lines.length - 1) * headLead;
  const headW = ctx.measureText(lastHeadLine).width;
  const tickR = 23;
  const tickCx = Math.min(m + headW + 30 + tickR, W - m - tickR);
  const tickCy = lastHeadBase - Math.round(headSize * 0.32);
  ctx.fillStyle = SC_BLUE;
  ctx.beginPath();
  ctx.arc(tickCx, tickCy, tickR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tickCx - 8.5, tickCy + 1);
  ctx.lineTo(tickCx - 2, tickCy + 7.5);
  ctx.lineTo(tickCx + 9.5, tickCy - 7.5);
  ctx.stroke();
  ctx.lineCap = 'butt';

  // ---- Location
  let contentBottom = lastHeadBase + Math.round(headSize * 0.18);
  let descBase: number;
  if (location) {
    const locBase = enquiryWithPhoto ? lastHeadBase + (head.lines.length > 1 ? 44 : 62) : Y(400);
    // Pin and place share one centre line: the pin tip sits on the text
    // baseline and the pin body is centred on the type.
    const px = m + 14;
    const py = locBase - 17;
    ctx.fillStyle = SC_INK;
    ctx.beginPath();
    ctx.moveTo(px, py + 18);
    ctx.bezierCurveTo(px - 14, py + 4, px - 14, py - 11, px, py - 11);
    ctx.bezierCurveTo(px + 14, py - 11, px + 14, py + 4, px, py + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SC_CREAM;
    ctx.beginPath();
    ctx.arc(px, py - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    const locSize = fitLine(ctx, location, innerW - 52, 34, 800, FONT);
    ctx.fillStyle = SC_INK;
    ctx.font = `800 ${locSize}px ${FONT}`;
    ctx.fillText(location, m + 42, locBase);
    contentBottom = Math.max(contentBottom, locBase + 12);
    descBase = enquiryWithPhoto ? locBase + (head.lines.length > 1 ? 48 : 86) : Y(486);
  } else {
    descBase = enquiryWithPhoto ? lastHeadBase + (head.lines.length > 1 ? 90 : 80) : Y(432);
  }

  // ---- Description: blue lead, then ink continuation
  // Skip the blue lead when it just repeats the headline.
  const leadText = plainText(lead);
  const showLead = !!lead && leadText.toLowerCase() !== headline.toLowerCase();
  let dy = descBase;
  if (showLead) {
    const leadSize = fitLine(ctx, lead, innerW, 32, 800, FONT);
    ctx.fillStyle = SC_BLUE;
    ctx.font = `800 ${leadSize}px ${FONT}`;
    ctx.fillText(lead, m, dy);
    contentBottom = Math.max(contentBottom, dy + 12);
    dy += enquiryWithPhoto && head.lines.length > 1 ? 44 : 54;
  }
  if (rest) {
    const restSize = fitLine(ctx, rest, innerW, 28, 600, FONT);
    ctx.fillStyle = SC_INK;
    ctx.font = `600 ${restSize}px ${FONT}`;
    ctx.fillText(rest, m, dy);
    contentBottom = Math.max(contentBottom, dy + 10);
  }

  // Enquiry cards with a preview image: lift the budget/deadline facts as high
  // as the text allows, and give the extra height to the photo band.
  if (enquiryWithPhoto) {
    const desiredFactsTop = Math.round(contentBottom + 28);
    factsShift = Math.max(-140, Math.min(0, desiredFactsTop - 606));
  }

  // ---- Facts row: budget, year, fuel/gearbox, deadline
  const facts: { icon: ShowcaseChip['icon']; label: string; value: string; red?: boolean }[] = [];
  const used = new Set<number>();
  if (figure && figure.value) facts.push({ icon: 'car', label: figure.label || "Buyer's Budget", value: figure.value });
  const yearIdx = chips.findIndex((c, i) => !used.has(i) && (c.icon === 'calendar' || /year/i.test(c.label)));
  if (yearIdx >= 0) {
    used.add(yearIdx);
    facts.push({ icon: 'calendar', label: chips[yearIdx].label || 'Model year', value: chips[yearIdx].value });
  }
  const fuelIdx = chips.findIndex((c, i) => !used.has(i) && (c.icon === 'fuel' || c.icon === 'gearbox' || /fuel|gearbox/i.test(c.label)));
  if (fuelIdx >= 0) {
    used.add(fuelIdx);
    facts.push({ icon: chips[fuelIdx].icon || 'fuel', label: chips[fuelIdx].label || 'Fuel · Gearbox', value: chips[fuelIdx].value });
  }
  for (let i = 0; i < chips.length && facts.length < 3; i++) {
    if (used.has(i)) continue;
    used.add(i);
    facts.push({ icon: chips[i].icon || 'category', label: chips[i].label, value: chips[i].value });
  }
  if (accent && accent.value) {
    facts.push({ icon: 'calendar', label: accent.label, value: accent.value, red: true });
  }
  const shown = facts.slice(0, 4);

  ctx.strokeStyle = SC_HAIR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(m, Y(606));
  ctx.lineTo(W - m, Y(606));
  ctx.stroke();

  if (shown.length) {
    // Shrink wrapped text to fit the column in at most maxLines lines.
    const fitWrapped = (text: string, maxWidth: number, start: number, weight: number, maxLines: number, min: number) => {
      let size = start;
      ctx.font = `${weight} ${size}px ${FONT}`;
      let lines = wrap(ctx, text, maxWidth);
      while (lines.length > maxLines && size > min) {
        size -= 1;
        ctx.font = `${weight} ${size}px ${FONT}`;
        lines = wrap(ctx, text, maxWidth);
      }
      return { size, lines: lines.slice(0, maxLines) };
    };

    // Give each column room for its own label and value, so long values like
    // "Open to discussion" never push into the next column.
    const desired = shown.map((f) => {
      ctx.font = `700 13px ${FONT}`;
      const labelW = (f.red ? 38 : 0) + ctx.measureText(f.label.toUpperCase()).width;
      ctx.font = `800 28px ${FONT}`;
      const valueW = ctx.measureText(f.value).width + (f.red ? 0 : 28);
      return Math.max(160, Math.min(400, Math.max(labelW + 22, valueW + 26)));
    });
    const totalDesired = desired.reduce((sum, d) => sum + d, 0);
    const usableW = innerW;
    let cx = m;
    shown.forEach((f, i) => {
      const colW = (usableW * desired[i]) / totalDesired;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(11,15,20,0.14)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 14, Y(622));
        ctx.lineTo(cx - 14, Y(802));
        ctx.stroke();
      }
      const textW = colW - 34;
      ctx.textAlign = 'left';
      // Hard clip per column: text can never touch its neighbour.
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 4, Y(612), colW - 18, Y(808) - Y(612));
      ctx.clip();
      if (f.red) {
        // Red clock + label, then the big red deadline.
        const clockCx = cx + 13;
        const clockCy = Y(664);
        ctx.strokeStyle = SC_RED;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(clockCx, clockCy, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(clockCx, clockCy - 6.5);
        ctx.lineTo(clockCx, clockCy);
        ctx.lineTo(clockCx + 5.5, clockCy + 3.5);
        ctx.stroke();
        const redLab = fitWrapped(f.label.toUpperCase(), textW - 36, 15, 700, 1, 9);
        ctx.fillStyle = SC_RED;
        ctx.font = `700 ${redLab.size}px ${FONT}`;
        ctx.letterSpacing = '1.2px';
        ctx.fillText(redLab.lines[0] || '', cx + 36, Y(668));
        ctx.letterSpacing = '0px';
        const redVal = fitWrapped(f.value, textW, 34, 800, 2, 15);
        ctx.font = `800 ${redVal.size}px ${FONT}`;
        let vy = Y(722);
        ctx.fillStyle = SC_RED;
        for (const line of redVal.lines) {
          ctx.fillText(line, cx, vy);
          vy += Math.round(redVal.size * 1.08);
        }
      } else {
        // Same icon size and line positions as the red deadline column, so
        // the budget and deadline labels and values line up horizontally.
        const iconCx = cx + 13;
        const iconCy = Y(664);
        ctx.beginPath();
        ctx.arc(iconCx, iconCy, 13, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(11,15,20,0.24)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.save();
        ctx.translate(iconCx, iconCy);
        ctx.scale(0.58, 0.58);
        chipGlyph(ctx, f.icon || 'category', 0, 0);
        ctx.restore();
        const lab = fitWrapped(f.label.toUpperCase(), textW - 36, 15, 700, 1, 9);
        ctx.fillStyle = '#5A6270';
        ctx.font = `700 ${lab.size}px ${FONT}`;
        ctx.letterSpacing = '1.2px';
        ctx.fillText(lab.lines[0] || '', cx + 36, Y(668));
        ctx.letterSpacing = '0px';
        const val = fitWrapped(f.value, textW, f.icon === 'car' ? 34 : 32, 800, 2, 14);
        ctx.fillStyle = SC_INK;
        ctx.font = `800 ${val.size}px ${FONT}`;
        let vy = Y(722);
        for (const line of val.lines) {
          ctx.fillText(line, cx, vy);
          vy += Math.round(val.size * 1.08);
        }
      }
      ctx.restore();
      cx += colW;
    });
  }

  // ---- Photo band (rounded top corners) down to the footer
  const footerTop = 1310;
  const photoTop = 830 + factsShift;
  const photoH = footerTop - photoTop;
  const radius = 48;
  // No preview picture — leave the cream page open and draw no image area.
  if (photo && photo.width && photo.height) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, photoTop + radius);
    ctx.quadraticCurveTo(0, photoTop, radius, photoTop);
    ctx.lineTo(W - radius, photoTop);
    ctx.quadraticCurveTo(W, photoTop, W, photoTop + radius);
    ctx.lineTo(W, footerTop);
    ctx.lineTo(0, footerTop);
    ctx.closePath();
    ctx.clip();
    const scale = Math.max(W / photo.width, photoH / photo.height);
    const pw = photo.width * scale;
    const ph = photo.height * scale;
    try {
      ctx.filter = 'contrast(1.1) saturate(0.96) brightness(0.98)';
    } catch {
      /* filter unsupported — draw ungraded */
    }
    ctx.drawImage(photo, (W - pw) / 2, photoTop + (photoH - ph) / 2, pw, ph);
    ctx.filter = 'none';
    const shade = ctx.createLinearGradient(0, photoTop, 0, footerTop);
    shade.addColorStop(0, 'rgba(247,245,240,0.16)');
    shade.addColorStop(0.22, 'rgba(247,245,240,0)');
    shade.addColorStop(1, 'rgba(11,15,20,0.12)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, photoTop, W, photoH);
    ctx.restore();
  }

  // ---- Footer bar: blue tick, CTA, wordmark
  ctx.fillStyle = SC_CREAM;
  ctx.fillRect(0, footerTop, W, H - footerTop);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  let cta = isListing
    ? 'INTERESTED? CONTACT NOW.'
    : wanted
      ? 'CAN YOU SUPPLY THIS? RESPOND HERE.'
      : (plainText(plainCta).toUpperCase() || 'CAN YOU SUPPLY THIS? RESPOND HERE.');
  cta = cta.replace(/[→\s]+$/g, '');
  if (!/[.!]$/.test(cta)) cta += '.';

  ctx.fillStyle = SC_BLUE;
  ctx.fillRect(m, 1362, 6, 30);

  ctx.textAlign = 'right';
  ctx.font = `800 32px ${FONT}`;
  const footInW = ctx.measureText('.in').width;
  ctx.fillStyle = SC_INK;
  ctx.fillText('enqir', W - m - footInW, 1392);
  ctx.fillStyle = SC_BLUE;
  ctx.fillText('.in', W - m, 1392);

  ctx.textAlign = 'left';
  const ctaMaxW = innerW - 170;
  const ctaSize = fitLine(ctx, cta, ctaMaxW, 20, 700, FONT);
  ctx.font = `700 ${ctaSize}px ${FONT}`;
  ctx.letterSpacing = '0.8px';
  ctx.fillStyle = SC_INK;
  ctx.fillText(cta, m + 17, 1390);
  ctx.letterSpacing = '0px';
}

/** Listing facts mapped into the Poster layout (For Sale / For Rent / …). */
function posterDataFromShowcase(showcase: ShowcaseData): WantedData {
  return {
    title: showcase.title,
    location: showcase.location,
    figure: showcase.posterFigure ?? showcase.badge,
    chips: (showcase.posterDetails?.length ? showcase.posterDetails : showcase.chips || []).slice(0, 6),
  };
}

/**
 * Poster facts for an enquiry that has no vehicle WantedData (mobiles, jobs,
 * property…). Pulls place, budget, deadline and spec lines out of the share
 * text so the Poster design looks the same on every enquiry.
 */
function posterDataFromShareText(title: string, kicker: string, details: string[]): WantedData {
  let location: string | undefined;
  let money: { label: string; value: string } | undefined;
  let needed: { label: string; value: string; icon: 'clock' } | undefined;
  const chips: ShowcaseChip[] = [];
  let brand: string | undefined;
  const specLabels: Record<string, string> = {
    '\u{1F697}': 'Vehicle',
    '\u{1F4F1}': 'Mobile',
    '\u{1F45F}': 'Sneakers',
    '\u{1F9F0}': 'Job',
    '\u{1F393}': 'Education',
    '\u{1F3E0}': 'Property',
    '\u{1F6CF}': 'Stay',
    '\u{1F527}': 'Service',
  };
  for (const raw of details) {
    for (const piece of raw.split('|')) {
      const part = piece.trim();
      if (!part) continue;
      if (part.includes('\u{1F4CD}')) {
        const place = plainText(part).replace(/^@\s*/, '');
        if (place) location = place;
      } else if (part.includes('\u{1F4B0}') || /\u20B9|discussion/i.test(part)) {
        const text = plainText(part);
        const idx = text.indexOf(':');
        if (idx > 0) money = { label: text.slice(0, idx).trim(), value: text.slice(idx + 1).trim() };
        else money = { label: "Buyer's Budget", value: text };
      } else if (part.includes('\u23F0')) {
        const text = plainText(part);
        const m = text.match(/^(Needed|Available)\s+(.+)$/i);
        if (m) needed = { label: m[1], value: sentenceCaseText(m[2]), icon: 'clock' };
        else if (text) needed = { label: 'Needed', value: sentenceCaseText(text), icon: 'clock' };
      } else {
        const emoji = Object.keys(specLabels).find((e) => part.includes(e));
        const value = plainText(part);
        if (emoji && value && chips.length < 3) {
          chips.push({ label: specLabels[emoji], value, icon: 'category' });
          if (!brand) brand = value.split('·')[0].trim() || undefined;
        }
      }
    }
  }
  // The kicker is "WANTED: title" — the title itself is the headline.
  const leadText = plainText(kicker).replace(/^[^:]*:\s*/, '').trim();
  const headline = plainText(title) || leadText;
  const lead = brand && brand !== headline ? brand : undefined;
  const rest = lead && location ? `${headline} wanted in ${location}` : location ? `${headline} wanted` : undefined;
  return {
    title: headline,
    location,
    lead,
    rest,
    figure: money,
    accent: needed,
    chips,
  };
}

function sentenceCaseText(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function drawCard(
  ctx: CanvasRenderingContext2D,
  style: CardStyle,
  title: string,
  kicker: string,
  details: string[],
  url: string,
  photo: HTMLImageElement | null = null,
  showcase: ShowcaseData | null = null,
  wanted: WantedData | null = null,
  regional: RegionalPosterData | null = null
) {
  if (style === 'regional' && regional) {
    drawRegionalPoster(ctx, regional, url, photo);
    return;
  }
  if (style === 'poster') {
    if (showcase && !wanted) {
      drawPoster(
        ctx,
        posterDataFromShowcase(showcase),
        url,
        photo,
        (showcase.dealLabel || 'For Sale').toUpperCase(),
        'INTERESTED? CONTACT NOW.',
        true
      );
    } else {
      drawPoster(ctx, wanted ?? posterDataFromShareText(title, kicker, details), url, photo);
    }
    return;
  }
  if (style === 'wanted' && wanted) {
    drawWanted(ctx, wanted, url, photo);
    return;
  }
  if (style === 'showcase' && showcase) {
    drawShowcase(ctx, showcase, url, photo);
    return;
  }
  if (style === 'post') {
    drawPost(ctx, title, kicker, details, url);
    return;
  }
  if (style === 'photo') {
    drawPhoto(ctx, title, kicker, details, url, photo);
    return;
  }
  if (style === 'paper') {
    drawPaper(ctx, title, kicker, details, url);
    return;
  }
  if (style === 'classic') {
    drawClassic(ctx, title, kicker, details, url);
    return;
  }
  if (style === 'red') {
    drawTicketRed(ctx, title, kicker, details, url, showcase, wanted, null);
    return;
  }
  if (style === 'igpost') {
    drawInstagramPost(ctx, title, kicker, details, url, photo, showcase, wanted);
    return;
  }
  if (style === 'banner') {
    drawBanner(ctx, title, kicker, details, url);
    return;
  }

  ctx.clearRect(0, 0, CARD_W, CARD_H);

  // Deep black backdrop with a soft lift at the top so the type sits in light.
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, '#111113');
  bg.addColorStop(0.45, '#0a0a0b');
  bg.addColorStop(1, '#000000');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const centered = style !== 'poster';
  const contentW = CARD_W - PAD * 2;
  const left = PAD;

  ctx.textAlign = centered ? 'center' : 'left';
  ctx.textBaseline = 'alphabetic';

  // Hairline frame for the framed style.
  if (style === 'framed') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, CARD_W - 112, CARD_H - 112);
  }

  // Wordmark
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.font = `600 30px ${FONT}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('ENQIR.IN', centered ? CARD_W / 2 : left, 208);
  ctx.letterSpacing = '0px';

  let y = style === 'poster' ? 470 : 430;

  // Headline size is needed before the kicker so the gap between them always
  // clears the headline's ascenders (a fixed gap overlapped on the big poster).
  const headlineSize = style === 'poster' ? 104 : title.length > 42 ? 76 : 88;

  // Kicker (short category line from the share text)
  if (kicker) {
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = `600 32px ${FONT}`;
    ctx.letterSpacing = '3px';
    const kickerLines = wrap(ctx, kicker.toUpperCase(), contentW);
    for (const line of kickerLines.slice(0, 2)) {
      ctx.fillText(line, centered ? CARD_W / 2 : left, y);
      y += 48;
    }
    ctx.letterSpacing = '0px';
    y += Math.round(headlineSize * 0.95);
  }

  // Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${headlineSize}px ${FONT}`;
  const titleLines = wrap(ctx, title, contentW).slice(0, 5);
  const headlineLead = Math.round(headlineSize * 1.16);
  for (const line of titleLines) {
    ctx.fillText(line, centered ? CARD_W / 2 : left, y);
    y += headlineLead;
  }

  y += 34;
  if (centered) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(CARD_W / 2 - 36, y, 72, 2);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(left, y, 72, 2);
  }
  y += 62;

  // Details
  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  ctx.font = `400 38px ${FONT}`;
  const detailLines: string[] = [];
  for (const raw of details) {
    detailLines.push(...wrap(ctx, raw, contentW));
  }
  for (const line of detailLines.slice(0, 12)) {
    ctx.fillText(line, centered ? CARD_W / 2 : left, y);
    y += 58;
  }

  // Foot: link + call to action
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText(url.replace(/^https?:\/\//, ''), centered ? CARD_W / 2 : left, CARD_H - 232);

  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.font = `500 26px ${FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('REPLY ON WHATSAPP', centered ? CARD_W / 2 : left, CARD_H - 168);
  ctx.letterSpacing = '0px';
}

function splitText(text: string, url: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && l !== url);
  const kicker = lines.length > 1 ? lines[0] : '';
  const details = lines.length > 1 ? lines.slice(1) : lines;
  return { kicker, details };
}

const cardFileName = (title: string) =>
  `enqir-status-${(title || 'post').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.png`;

/** Exact output size for each design — matches the target platform spec. */
function cardOutputSize(style: CardStyle) {
  return style === 'igpost' ? { w: CARD_W, h: POST_H } : { w: CARD_W, h: CARD_H };
}

/**
 * The card is drawn at 2× for crisp edges, then scaled down with high-quality
 * smoothing to the exact platform size (1080 × 1920 story, 1080 × 1440 post)
 * and encoded as a lossless PNG. This keeps text, lines and photos sharp and
 * avoids the extra recompression a double-size upload would get.
 */
function exportCanvasPng(source: HTMLCanvasElement, style: CardStyle): Promise<Blob | null> {
  const { w, h } = cardOutputSize(style);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  if (!octx) return Promise.resolve(null);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(source, 0, 0, w, h);
  return new Promise((resolve) => {
    out.toBlob((blob) => resolve(blob), 'image/png');
    // Never leave the button spinning if the encoder stalls on a slow phone.
    setTimeout(() => resolve(null), 12000);
  });
}

function loadCardImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export type StatusCardShareResult = 'shared' | 'saved' | 'cancelled' | 'failed';

/**
 * Renders the status card and hands it to the native share sheet, with a
 * download fallback. Used where the card must be shared without showing the
 * designer popup (i.e. on the live site).
 */
export async function shareStatusCard({
  title,
  text,
  url,
  imageUrl,
  style = 'classic',
  wanted = null,
  regional = null,
}: {
  title: string;
  text: string;
  url: string;
  imageUrl?: string;
  style?: CardStyle;
  wanted?: WantedData | null;
  regional?: RegionalPosterData | null;
}): Promise<StatusCardShareResult> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W * EXPORT_SCALE;
    canvas.height = (style === 'igpost' ? POST_H : CARD_H) * EXPORT_SCALE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'failed';

    const { kicker, details } = splitText(text, url);
    const photo =
      (style === 'photo' || style === 'showcase' || style === 'wanted' || style === 'poster' || style === 'regional' || style === 'igpost') && imageUrl
        ? await loadCardImage(imageUrl)
        : null;
    // Draw with the webfont in place, so the raster is not made from a
    // fallback face that would look rougher than the on-screen preview.
    try {
      await (document as any).fonts?.ready;
    } catch {
      /* fonts API unavailable — draw with whatever is loaded */
    }
    ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawCard(ctx, style, title, kicker, details, url, photo, null, wanted, regional);

    const blob = await exportCanvasPng(canvas, style);
    if (!blob) return 'failed';

    const file = new File([blob], cardFileName(title), { type: 'image/png' });
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `${title}\n${url}` });
      return 'shared';
    }

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    return 'saved';
  } catch (err: any) {
    return err?.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

export default function StatusCardStudio({ open, onClose, title, text, url, imageUrl, showcase, wanted, regional }: StatusCardStudioProps) {
  // Enquiries open on the Poster design; other flows keep their existing
  // Story / Classic defaults.
  const [style, setStyle] = useState<CardStyle>(wanted || imageUrl ? 'poster' : showcase ? 'showcase' : 'classic');
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  // The exported PNG is prepared ahead of time so the native share sheet can
  // be opened straight from the tap (a mobile browser drops the user gesture
  // if anything is awaited first).
  const [file, setFile] = useState<File | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const justOpenedRef = useRef(0);

  const { kicker, details } = useMemo(() => splitText(text, url), [text, url]);
  // The Photo design is only offered when there is a picture to show.
  const styles = useMemo(
    () =>
      STYLES.filter(
        (s) =>
          (s.id !== 'photo' || !!imageUrl) &&
          (s.id !== 'showcase' || !!showcase) &&
          (s.id !== 'wanted' || !!wanted) &&
          (s.id !== 'regional' || !!regional) &&
          (s.id !== 'paper' || !regional)
      ),
    [imageUrl, showcase, wanted, regional]
  );

  useEffect(() => {
    if (!imageUrl) {
      setPhoto(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setPhoto(img);
    };
    img.onerror = () => {
      if (!cancelled) setPhoto(null);
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  useEffect(() => {
    if (!open) return;
    // Every time the sheet opens, land on the default again rather than
    // whatever was picked last time.
    setStyle(wanted || imageUrl ? 'poster' : showcase ? 'showcase' : 'classic');
    if (!justOpenedRef.current) justOpenedRef.current = Date.now();
    // The first tap that opened the sheet must not immediately close it.
    const closeGuard = setTimeout(() => {
      justOpenedRef.current = 0;
    }, 400);
    return () => clearTimeout(closeGuard);
  }, [open, wanted, showcase, regional]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    // Same double-size raster as the export, drawn in design units.
    ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawCard(ctx, style, title, kicker, details, url, photo, showcase ?? null, wanted ?? null, regional ?? null);
    setFile(null);
    const timer = setTimeout(() => {
      exportCanvasPng(canvas, style).then((blob) => {
        if (!blob) return;
        const name = `enqir-status-${(title || 'post').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.png`;
        setFile(new File([blob], name, { type: 'image/png' }));
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [open, style, title, kicker, details, url, photo, showcase, wanted, regional]);

  if (!open) return null;

  const guardedClose = () => {
    if (justOpenedRef.current) return;
    onClose();
  };

  const toBlob = () => {
    const canvas = canvasRef.current;
    if (!canvas) return Promise.resolve(null);
    return exportCanvasPng(canvas, style);
  };

  const fileName = () => cardFileName(title);

  const saveImage = async (blob: Blob) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName();
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    toast({ title: 'Image saved', description: 'Attach this image to your WhatsApp Status.' });
  };

  const handleShare = async () => {
    if (sharing) return;
    // Share the already-prepared file straight from the tap. The share sheet is
    // the only way a website can hand an image to WhatsApp Status.
    const ready = file;
    if (ready && typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [ready] })) {
      setSharing(true);
      try {
        await navigator.share({ files: [ready], text: `${title}\n${url}` });
        onClose();
        return;
      } catch (err: any) {
        // Cancelling is not an error; anything else falls through to saving.
        if (err?.name === 'AbortError') {
          setSharing(false);
          return;
        }
      } finally {
        setSharing(false);
      }
    }

    setSharing(true);
    try {
      const blob = ready ? ready : await toBlob();
      if (!blob) throw new Error('no image');
      await saveImage(blob);
    } catch {
      toast({ title: 'Could not share', description: 'Download the image and post it manually.', variant: 'destructive' });
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = async () => {
    const blob = file ?? (await toBlob());
    if (blob) await saveImage(blob);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: 'Could not copy', variant: 'destructive' });
    }
  };

  return createPortal(
    <div
      className="backdrop-fade fixed inset-0 z-[10000] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) guardedClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share to WhatsApp Status"
        onClick={(e) => e.stopPropagation()}
        className="sheet-rise flex max-h-[calc(100dvh-24px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-white shadow-[0_-10px_40px_rgba(0,0,0,0.22)] sm:max-h-[88vh] sm:max-w-3xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 bg-white px-5 pb-1 pt-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-gray-900">Share to Status</h3>
            <p className="mt-0.5 text-[9px] leading-tight text-gray-500">
              {style === 'igpost'
                ? '1080 × 1440 — portrait size for an Instagram feed post'
                : '1080 × 1920 — the full-screen size WhatsApp Status & Instagram use'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 p-1 text-black"
          >
            <X className="h-4 w-4" strokeWidth={2.8} />
          </button>
        </div>

        <div className="grid min-h-0 gap-5 overflow-y-auto overscroll-contain px-5 pb-5 pt-3 sm:grid-cols-[240px_1fr] sm:items-start">
          <div className="mx-auto w-full max-w-[210px] sm:max-w-none">
            <div className="overflow-hidden rounded-2xl bg-black ring-1 ring-black/10">
              <canvas
                ref={canvasRef}
                width={CARD_W * EXPORT_SCALE}
                height={(style === 'igpost' ? POST_H : CARD_H) * EXPORT_SCALE}
                className="block h-auto w-full"
              />
            </div>
            <p className="mt-2 text-center text-[10px] font-medium tracking-wide text-gray-400">Live preview</p>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400">Design</p>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[9.5px] font-bold tabular-nums text-gray-500">
                  {Math.max(1, styles.findIndex((s) => s.id === style) + 1)}/{styles.length}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                {styles.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    aria-pressed={style === s.id}
                    className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-[10.5px] font-bold tracking-tight transition-colors sm:px-3.5 sm:text-[11px] ${
                      style === s.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-[#E2E8F2] bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${style === s.id ? 'bg-blue-500' : 'bg-slate-300'}`}
                    />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="hidden text-[11px] leading-relaxed text-gray-500 sm:block">
              Pick a layout, then share. The image saves to your gallery ready for Status, and the link is copied
              alongside it.
            </p>

            <div className="flex flex-col gap-2 sm:mt-auto">
              <button
                type="button"
                onClick={handleShare}
                disabled={sharing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-[12px] font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                <Share2 className="h-4 w-4" />
                {sharing ? 'Preparing image…' : 'Share image'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-[11px] font-semibold text-gray-800 transition-colors hover:bg-gray-50"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-[11px] font-semibold text-gray-800 transition-colors hover:bg-gray-50"
                >
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy text'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
