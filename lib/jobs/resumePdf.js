/**
 * Builds a real PDF of the resume tailored to one job, with pdf-lib. No browser, no print
 * dialog, no page chrome: the button downloads a finished file.
 * Every line of content comes from lib/jobs/resumeData.js, so nothing here can be invented.
 */
import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib';
import { CONTACT as CONTACT_DEFAULT, CONTACT_SAUDI, HEADLINES, EXPERIENCE, EDUCATION, EXPERIENCE_INTRO, SHORT, INDEPENDENT_IDS, ONE_PAGE_DEFAULT_ORDER, SHORT_SUMMARY, SKILLS_SHORT } from './resumeData.js';

const A4 = [595.28, 841.89];
const M = 42;            // page margin
const INK = rgb(0.07, 0.07, 0.07);
const GREY = rgb(0.33, 0.33, 0.33);
const RULE = rgb(0.62, 0.62, 0.62);

// pdf-lib's StandardFonts use WinAnsiEncoding (basically Latin-1): any character outside that
// throws at draw time, not at a safe/catchable point. The model that drafts resume_plan.summary
// sometimes writes typographic characters (non-breaking hyphen, en/em dash, smart quotes,
// ellipsis) that WinAnsi does not cover, which 500'd every PDF download for that job (caught
// 2026-10-02 on a Tamer Healthcare row whose summary had a U+2011 non-breaking hyphen in
// "e-invoicing"). Model-drafted text is the only text here that is not from resumeData.js, so
// it is the only text that needs this; sanitize it before it ever reaches drawText.
const cleanPdfText = s => String(s || '')
  .replace(/[‐-―]/g, '-')   // hyphen/dash variants, incl. the non-breaking hyphen
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/…/g, '...')
  .replace(/[  ]/g, ' ')    // non-breaking / narrow no-break space
  .replace(/[^\x00-\xFF]/g, '');      // anything else outside Latin-1: drop rather than crash

// First two sentences of a drafted summary, so a long tailored summary cannot push the page over.
const twoSentences = t => {
  // Split only where punctuation is followed by a space, so "Next.js" or "2.0" is not cut in half.
  const parts = String(t || '').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
  return parts.slice(0, 2).join(' ').trim();
};
// Drafted headlines sometimes stack four "|" segments; keep the role title plus one segment.
const shortHeadline = h => String(h || '').split('|').map(x => x.trim()).filter(Boolean).slice(0, 2).join('  |  ');

// ONE PAGE (2026-11-24): client work sits under the Convergent job, then independent work, skills,
// education. If a tailored plan would spill onto page 2, the last engagement is dropped until it fits.
export async function buildResumePdf(job) {
  const plan = job?.resume_plan || {};
  const asked = Array.isArray(plan.project_order) && plan.project_order.length ? plan.project_order : ONE_PAGE_DEFAULT_ORDER;
  const ids = asked.filter(id => SHORT[id]);
  for (const id of ONE_PAGE_DEFAULT_ORDER) if (ids.length < 6 && !ids.includes(id)) ids.push(id);
  let engagements = ids.filter(id => !INDEPENDENT_IDS.includes(id)).slice(0, 5);
  let independent = ids.filter(id => INDEPENDENT_IDS.includes(id)).slice(0, Math.min(2, Number(plan.independent_max) || 1));
  for (;;) {
    const pdf = await render(job, engagements, independent);
    if (pdf.getPageCount() === 1 || (engagements.length <= 3 && !independent.length)) return pdf.save();
    if (independent.length && engagements.length <= 4) independent = [];
    else engagements = engagements.slice(0, -1);
  }
}

async function render(job, engagementIds, independentIds) {
  // Saudi roles get the Saudi contact line (brother's number, transferable visa): lane Gulf is Saudi only since 2026-10-11.
  const CONTACT = (job?.saudi || job?.lane === 'Gulf') ? CONTACT_SAUDI : CONTACT_DEFAULT;
  const variant = ['se', 'ai', 'data'].includes(job?.resume_variant) ? job.resume_variant : 'se';
  const plan = job?.resume_plan || {};
  const lead = Array.isArray(plan.skills_lead) ? plan.skills_lead : [];
  const summary = twoSentences(cleanPdfText(plan.summary)) || SHORT_SUMMARY;

  const pdf = await PDFDocument.create();
  pdf.setTitle(`${CONTACT.name} resume`);
  pdf.setAuthor(CONTACT.name);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  let page = pdf.addPage(A4);
  let y = A4[1] - M;
  const W = A4[0] - M * 2;
  const need = h => { if (y - h < M) { page = pdf.addPage(A4); y = A4[1] - M; } };

  const wrap = (text, font, size, width) => {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) > width && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  };
  const text = (str, { font = reg, size = 9.5, color = INK, gap = 12, x = M, width = W } = {}) => {
    for (const line of wrap(str, font, size, width)) {
      need(gap);
      page.drawText(line, { x, y: y - size, size, font, color });
      y -= gap;
    }
  };
  const bullet = str => {
    const lines = wrap(str, reg, 9.3, W - 12);
    lines.forEach((line, i) => {
      need(11.4);
      if (i === 0) page.drawText('•', { x: M, y: y - 9.3, size: 9.3, font: reg, color: INK });
      page.drawText(line, { x: M + 11, y: y - 9.3, size: 9.3, font: reg, color: INK });
      y -= 11.4;
    });
  };
  const heading = str => {
    need(24);
    y -= 7;
    page.drawText(str.toUpperCase(), { x: M, y: y - 10, size: 9.5, font: bold, color: INK });
    y -= 13;
    page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: RULE });
    y -= 6;
  };
  const rowRight = (left, right, { font = bold, size = 10 } = {}) => {
    need(13);
    page.drawText(left, { x: M, y: y - size, size, font, color: INK });
    const rw = reg.widthOfTextAtSize(right, 9);
    page.drawText(right, { x: M + W - rw, y: y - size, size: 9, font: reg, color: GREY });
    y -= 13;
  };
  // Engagement label in bold with its stack in grey italic on the same line.
  const label = (name, stack) => {
    need(14);
    y -= 3;
    page.drawText(name, { x: M, y: y - 9.6, size: 9.6, font: bold, color: INK });
    const nw = bold.widthOfTextAtSize(name, 9.6);
    const st = `  (${stack})`;
    if (M + nw + italic.widthOfTextAtSize(st, 8.8) <= M + W) page.drawText(st, { x: M + nw, y: y - 9.6, size: 8.8, font: italic, color: GREY });
    y -= 12;
  };

  // header
  need(30);
  page.drawText(CONTACT.name, { x: M, y: y - 20, size: 20, font: bold, color: INK });
  y -= 25;
  text(shortHeadline(cleanPdfText(plan.headline)) || HEADLINES[variant], { font: bold, size: 10.5, gap: 14 });
  // Contact line with real link annotations (2026-10-29: plain text links opened nothing).
  const addLink = (x, yBase, w, h, uri) => {
    const annot = pdf.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, yBase - 2, x + w, yBase + h], Border: [0, 0, 0],
      A: { Type: 'Action', S: 'URI', URI: PDFString.of(uri) } });
    page.node.addAnnot(pdf.context.register(annot));
  };
  const contactParts = [
    [CONTACT.email, `mailto:${CONTACT.email}`],
    [CONTACT.phone, null],
    [CONTACT.linkedin, `https://${CONTACT.linkedin}`],
    [CONTACT.site, `https://${CONTACT.site}`],
    [CONTACT.location, null],
    ...(CONTACT.visa ? [[CONTACT.visa, null]] : []),
  ];
  const cSize = 8.6;
  need(11);
  let cx = M;
  contactParts.forEach(([lab, uri], i) => {
    let sep = i ? '  |  ' : '';
    if (cx + reg.widthOfTextAtSize(sep + lab, cSize) > M + W && cx > M) { y -= 11; need(11); cx = M; sep = ''; }
    if (sep) { page.drawText(sep, { x: cx, y: y - cSize, size: cSize, font: reg, color: GREY }); cx += reg.widthOfTextAtSize(sep, cSize); }
    const lw = reg.widthOfTextAtSize(lab, cSize);
    page.drawText(lab, { x: cx, y: y - cSize, size: cSize, font: reg, color: GREY });
    if (uri) addLink(cx, y - cSize, lw, cSize, uri);
    cx += lw;
  });
  y -= 11;

  heading('Summary');
  text(summary, { gap: 12 });

  heading('Experience');
  rowRight(EXPERIENCE.company, EXPERIENCE.dates);
  text(EXPERIENCE.title, { font: italic, size: 9.2, color: GREY, gap: 12 });
  text(EXPERIENCE_INTRO, { size: 9.3, gap: 11.4 });
  for (const id of engagementIds) {
    const e = SHORT[id];
    label(e.label, e.stack);
    e.bullets.forEach(bullet);
  }

  if (independentIds.length) {
    heading('Independent work');
    for (const id of independentIds) {
      const e = SHORT[id];
      label(e.label.replace(/^Independent:\s*/, ''), e.stack);
      e.bullets.forEach(bullet);
    }
  }

  heading('Skills');
  for (const [group, items] of Object.entries(SKILLS_SHORT)) {
    const inLead = lead.filter(l => items.some(i => i.toLowerCase() === String(l).toLowerCase()));
    const rest = items.filter(i => !inLead.some(l => String(l).toLowerCase() === i.toLowerCase()));
    const ordered = [...inLead, ...rest];
    const labelW = bold.widthOfTextAtSize(`${group}: `, 9.3);
    const lines = wrap(ordered.join(', '), reg, 9.3, W - labelW);
    lines.forEach((line, i) => {
      need(11.6);
      if (i === 0) page.drawText(`${group}: `, { x: M, y: y - 9.3, size: 9.3, font: bold, color: INK });
      page.drawText(line, { x: i === 0 ? M + labelW : M, y: y - 9.3, size: 9.3, font: reg, color: INK });
      y -= 11.6;
    });
  }

  heading('Education');
  text(EDUCATION);

  return pdf;
}

export function resumeFileName(job) {
  const co = (job?.company || 'Resume').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 34);
  return `Anas_Qureshi_${co || 'Resume'}.pdf`;
}
