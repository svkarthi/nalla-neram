import i18n, { type Lang } from '@core/i18n';
import { ROOM_BY_ID } from '../data/rooms';
import { ZONE_BY_ID } from '../data/zones';
import { gradeFor, type Analysis } from './scoring';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const VERDICT_COLOR = { ideal: '#2E7D32', acceptable: '#8A5A00', neutral: '#8D7B68', avoid: '#C62828' };

/** Printable report; always light-themed for legibility regardless of app dark mode (N8). */
export function buildReportHtml(analysis: Analysis, lang: Lang, date: string, propertyName?: string): string {
  const t = i18n.getFixedT(lang, 'vastu');
  const score = analysis.score;

  const missingNames = analysis.keyRoomsMissing.map((id) => escapeHtml(ROOM_BY_ID[id].name[lang])).join(', ');
  const coverageLine =
    analysis.coverage === 'single'
      ? `${escapeHtml(t('report.coverageSingle'))} — ${escapeHtml(t('report.coverageSingleNote'))}`
      : analysis.coverage === 'partial'
        ? escapeHtml(
            t('report.coveragePartial', {
              count: analysis.assessedCount,
              keyDone: analysis.keyRoomsAssessed,
              keyTotal: analysis.keyRoomsTotal,
            }),
          )
        : analysis.coverage === 'complete'
          ? escapeHtml(
              t('report.coverageComplete', {
                count: analysis.assessedCount,
                total: analysis.totalRooms,
                keyTotal: analysis.keyRoomsTotal,
              }),
            )
          : '';

  const rows = analysis.findings
    .map((f) => {
      const room = ROOM_BY_ID[f.roomId];
      const zone = ZONE_BY_ID[f.zone];
      const color = VERDICT_COLOR[f.verdict];
      const remedy =
        f.verdict === 'avoid' || f.verdict === 'neutral'
          ? escapeHtml(room.remedy[lang])
          : '—';
      return `<tr>
        <td>${escapeHtml(room.name[lang])}</td>
        <td>${escapeHtml(zone.name[lang])}</td>
        <td style="color:${color};font-weight:bold">${escapeHtml(t(`report.verdict.${f.verdict}`))}</td>
        <td>${f.score}</td>
        <td class="tip">${remedy}</td>
      </tr>`;
    })
    .join('');

  const unplaced = analysis.unplaced.map((id) => escapeHtml(ROOM_BY_ID[id].name[lang])).join(', ');
  const singleFinding = analysis.coverage === 'single' ? analysis.findings[0] : null;

  return `<!doctype html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { font-family: -apple-system, 'Noto Sans Tamil', 'Tamil Sangam MN', sans-serif; color: #2B1B10; background: #FFFFFF; padding: 24px; }
  h1 { color: #7A1F1F; margin-bottom: 4px; }
  .score { font-size: 44px; font-weight: bold; color: #B4410B; }
  .coverage { background: #FFF3E0; border: 1px solid #EBDDC8; border-radius: 8px; padding: 10px 12px; margin: 12px 0; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; margin-top: 16px; }
  th, td { border: 1px solid #EBDDC8; padding: 8px; text-align: left; vertical-align: top; font-size: 14px; }
  th { background: #FFF3E0; }
  .tip { font-weight: normal; color: #7B6A5A; font-size: 12px; }
  .note { margin-top: 24px; font-size: 12px; color: #7B6A5A; }
</style></head><body>
<h1>${escapeHtml(t('report.pdfHeading'))}${propertyName ? ` — ${escapeHtml(propertyName)}` : ''}</h1>
<div>${escapeHtml(t('report.generatedOn', { date }))}</div>
${
  singleFinding
    ? `<p><b>${escapeHtml(ROOM_BY_ID[singleFinding.roomId].name[lang])}</b> (${escapeHtml(ZONE_BY_ID[singleFinding.zone].name[lang])}): <span style="color:${VERDICT_COLOR[singleFinding.verdict]};font-weight:bold">${escapeHtml(t(`report.verdict.${singleFinding.verdict}`))}</span></p>`
    : `<p>${escapeHtml(t('report.score'))}: <span class="score">${score ?? '—'}</span>${
        score === null ? '' : ` — ${escapeHtml(t(`report.grade.${gradeFor(score)}`))}${analysis.isProvisional ? ' *' : ''}`
      }</p>`
}
${coverageLine ? `<div class="coverage">${coverageLine}${analysis.coverage === 'partial' && missingNames ? `<br/><b>${escapeHtml(t('report.coverageMissingKeys', { rooms: missingNames }))}</b>` : ''}</div>` : ''}
<table>
  <tr><th>${escapeHtml(t('guide.rooms'))}</th><th>${escapeHtml(t('report.zoneHeading'))}</th><th>${escapeHtml(t('report.verdictHeading'))}</th><th>${escapeHtml(t('report.score'))}</th><th>${escapeHtml(t('guide.remedy'))}</th></tr>
  ${rows}
</table>
${unplaced ? `<p><b>${escapeHtml(t('report.unplaced'))}:</b> ${unplaced}</p>` : ''}
<p class="note">${escapeHtml(t('report.disclaimer'))}</p>
</body></html>`;
}
