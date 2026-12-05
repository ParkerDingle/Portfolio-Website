/**
 * Portfolio ratings → Google Sheet + email.
 *
 * 1. Make a new Google Sheet (e.g. "Portfolio ratings").
 * 2. In it: Extensions → Apps Script. Delete what's there, paste this whole file, click Save.
 * 3. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone. Deploy.
 *    Google asks you to authorize: allow it (it only needs this sheet and to send you email).
 * 4. Copy the Web app URL (ends in /exec) into rating.formEndpoint in js/content.js.
 *
 * Every rating adds a row to the sheet and emails NOTIFY.
 */
const NOTIFY = 'parkerdingle2005@gmail.com';

function doPost(e) {
  let d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out('bad json'); }
  const stars = Math.max(0, Math.min(5, parseInt(d.rating, 10) || 0));
  if (!stars) return out('no rating');
  // keep cells as plain text (a leading = + - @ would otherwise be read as a formula)
  const clean = (s, n) => { s = String(s || '').slice(0, n); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  const label = clean(d.label, 40), comment = clean(d.comment, 600), from = clean(d.from, 80), page = clean(d.page, 200);

  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['When', 'Stars', 'Rating', 'Comment', 'From', 'Page']);
    sheet.setFrozenRows(1);
  }
  sheet.appendRow([new Date(), stars, label, comment, from, page]);

  const bar = '★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(0, 5 - stars);
  MailApp.sendEmail(NOTIFY, 'New portfolio rating: ' + stars + '/5',
    bar + '  ' + label + '\n\n' + (comment || '(no comment)') + '\n\nFrom: ' + (from || 'anonymous') +
    '\n\nAll ratings: ' + book.getUrl());
  return out('ok');
}

function out(text) { return ContentService.createTextOutput(text); }
