/**
 * ════════════════════════════════════════════════════════════════
 *  GOOGLE APPS SCRIPT — Πρόγραμμα Χώρων Σχολείου
 *  Αρχείο: google-apps-script.js
 * ════════════════════════════════════════════════════════════════
 *
 *  ΟΔΗΓΙΕΣ ΕΓΚΑΤΑΣΤΑΣΗΣ (διαβάστε με τη σειρά):
 *
 *  1. Πηγαίνετε στο https://sheets.google.com και δημιουργήστε
 *     ένα νέο κενό Spreadsheet. Ονομάστε το π.χ. "Κρατήσεις Χώρων".
 *
 *  2. Μέσα στο Spreadsheet, πηγαίνετε:
 *     Extensions → Apps Script
 *     (ή Tools → Script editor σε παλαιότερες εκδόσεις)
 *
 *  3. Διαγράψτε τον υπάρχοντα κώδικα στο αρχείο Code.gs και
 *     αντικαταστήστε τον με ΟΛΟ τον παρακάτω κώδικα.
 *
 *  4. Αλλάξτε τις δύο μεταβλητές παρακάτω (SCHOOL_EMAIL, SCHOOL_NAME).
 *
 *  5. Αποθηκεύστε (Ctrl+S).
 *
 *  6. Τρέξτε μία φορά τη συνάρτηση "setup":
 *     - Πατήστε το dropdown δίπλα στο ▶ Run
 *     - Επιλέξτε "setup" και πατήστε ▶ Run
 *     - Δώστε τα απαραίτητα permissions (Google θα σας ζητήσει)
 *
 *  7. Δημοσιεύστε ως Web App:
 *     Deploy → New deployment
 *     - Type: Web App
 *     - Execute as: Me (your Google account)
 *     - Who has access: Anyone
 *     → Πατήστε Deploy
 *     → Αντιγράψτε το Web App URL που εμφανίζεται
 *
 *  8. Ανοίξτε το αρχείο index.html και βάλτε το URL στη μεταβλητή:
 *     const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';
 *
 *  ΣΗΜΑΝΤΙΚΟ: Κάθε φορά που αλλάζετε τον κώδικα, κάντε
 *  "New deployment" (όχι "Manage deployments") για να ισχύσουν
 *  οι αλλαγές.
 * ════════════════════════════════════════════════════════════════
 */

// ── Ρυθμίσεις — αλλάξτε αυτές τις δύο τιμές ──────────────────
const SCHOOL_EMAIL = 'mail@15dimmytil.les.sch.gr'; // email σχολείου
const SCHOOL_NAME  = '15ο Δημοτικό Σχολείο Μυτιλήνης';
// ──────────────────────────────────────────────────────────────

const SHEET_NAME = 'Κρατήσεις';

/**
 * Κεντρικός χειριστής GET αιτημάτων.
 * Δέχεται ?action=get   → επιστρέφει όλες τις κρατήσεις ως JSON
 * Δέχεται ?action=add&… → αποθηκεύει νέα κράτηση και στέλνει email
 */
function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'get';

  try {
    if (action === 'add') {
      return addBooking(e.parameter);
    }
    return getBookings();
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

// ── Ανάγνωση όλων των κρατήσεων ───────────────────────────────
function getBookings() {
  const sheet   = getSheet();
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) return jsonResponse([]);

  const data     = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  const bookings = data
    .filter(row => row[0] !== '')
    .map(row => ({
      id:          row[0],
      responsible: row[1],
      space:       row[2],
      activity:    row[3],
      date:        row[4],
      startTime:   row[5],
      endTime:     row[6],
      notes:       row[7],
      createdAt:   row[8]
    }));

  return jsonResponse(bookings);
}

// ── Προσθήκη νέας κράτησης ─────────────────────────────────────
function addBooking(p) {
  const sheet = getSheet();
  const id    = Utilities.getUuid();
  const now   = new Date().toISOString();

  sheet.appendRow([
    id,
    p.responsible || '',
    p.space       || '',
    p.activity    || '',
    p.date        || '',
    p.startTime   || '',
    p.endTime     || '',
    p.notes       || '',
    now
  ]);

  sendEmail(p);

  return jsonResponse({ success: true, id: id });
}

// ── Αποστολή email ─────────────────────────────────────────────
function sendEmail(p) {
  const dateGR  = p.date ? p.date.split('-').reverse().join('/') : '—';
  const subject = `[${SCHOOL_NAME}] Νέα Κράτηση: ${p.space} — ${dateGR}`;

  const plain = [
    `Νέα κράτηση χώρου — ${SCHOOL_NAME}`,
    '─'.repeat(45),
    `Υπεύθυνος:     ${p.responsible || '—'}`,
    `Χώρος:         ${p.space       || '—'}`,
    `Δραστηριότητα: ${p.activity    || '—'}`,
    `Ημερομηνία:    ${dateGR}`,
    `Ώρα:           ${p.startTime   || '—'} – ${p.endTime || '—'}`,
    `Σχόλια:        ${p.notes       || '—'}`,
    '',
    `Καταχωρήθηκε:  ${new Date().toLocaleString('el-GR')}`
  ].join('\n');

  const html = `
<div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto">
  <div style="background:#1a56db;color:#fff;padding:18px 22px;border-radius:8px 8px 0 0">
    <h2 style="margin:0;font-size:17px">📅 Νέα Κράτηση Χώρου</h2>
    <p  style="margin:4px 0 0;opacity:.85;font-size:13px">${SCHOOL_NAME}</p>
  </div>
  <div style="background:#fff;border:1px solid #e5e7eb;border-top:none;padding:22px;border-radius:0 0 8px 8px">
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:7px 0;color:#6b7280;width:140px">Υπεύθυνος</td>
          <td style="padding:7px 0;font-weight:700">${esc(p.responsible)}</td></tr>
      <tr style="background:#f9fafb">
          <td style="padding:7px 6px;color:#6b7280">Χώρος</td>
          <td style="padding:7px 6px;font-weight:700">${esc(p.space)}</td></tr>
      <tr><td style="padding:7px 0;color:#6b7280">Δραστηριότητα</td>
          <td style="padding:7px 0;font-weight:700">${esc(p.activity)}</td></tr>
      <tr style="background:#f9fafb">
          <td style="padding:7px 6px;color:#6b7280">Ημερομηνία</td>
          <td style="padding:7px 6px;font-weight:700">${dateGR}</td></tr>
      <tr><td style="padding:7px 0;color:#6b7280">Ώρα</td>
          <td style="padding:7px 0;font-weight:700">${esc(p.startTime)} – ${esc(p.endTime)}</td></tr>
      ${p.notes ? `<tr style="background:#f9fafb">
          <td style="padding:7px 6px;color:#6b7280">Σχόλια</td>
          <td style="padding:7px 6px">${esc(p.notes)}</td></tr>` : ''}
    </table>
    <p style="color:#9ca3af;font-size:11px;margin-top:16px">
      Καταχωρήθηκε: ${new Date().toLocaleString('el-GR')}
    </p>
  </div>
</div>`;

  try {
    GmailApp.sendEmail(SCHOOL_EMAIL, subject, plain, { htmlBody: html, name: SCHOOL_NAME });
  } catch (err) {
    Logger.log('Email error: ' + err.message);
  }
}

// ── Βοηθητικές συναρτήσεις ────────────────────────────────────
function getSheet() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    const headers = ['ID','Υπεύθυνος','Χώρος','Δραστηριότητα',
                     'Ημερομηνία','Ώρα Έναρξης','Ώρα Λήξης','Σχόλια','Καταχωρήθηκε'];
    sheet.appendRow(headers);
    const hdr = sheet.getRange(1, 1, 1, headers.length);
    hdr.setBackground('#1a56db');
    hdr.setFontColor('#ffffff');
    hdr.setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 60);
    sheet.setColumnWidth(4, 220);
  }

  return sheet;
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function esc(s) {
  return String(s || '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Τρέξτε αυτή τη συνάρτηση ΜΙΑ ΦΟΡΑ χειροκίνητα για να
 * δημιουργηθεί το φύλλο και να δοθούν τα permissions.
 */
function setup() {
  getSheet();
  Logger.log('✅ Η εγκατάσταση ολοκληρώθηκε! Το φύλλο "' + SHEET_NAME + '" είναι έτοιμο.');
}
