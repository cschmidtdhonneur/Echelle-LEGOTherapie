const SPREADSHEET_ID = "1N1fi4DCp3JtINcXWtKe7vbD4EbLU6Ty-67PqTAli2hc";

const SUMMARY_HEADERS = [
  "Date transmission", "ID transmission", "Mode", "Evaluations selectionnees",
  "Evaluateur prenom", "Evaluateur nom", "Evaluateur profession", "Evaluateur pays",
  "Code participant", "Patient naissance", "Patient age", "Patient sexe",
  "Groupe nom", "Groupe objectif", "Diagnostics", "Diagnostic autre", "Situation",
  "Temps presence", "Notes", "Score global export",
  "Eval 1 date", "Eval 1 score global", "Eval 2 date", "Eval 2 score global",
  "Eval 2 seances depuis precedente", "Eval 3 date", "Eval 3 score global",
  "Eval 3 seances depuis precedente", "Eval 4 date", "Eval 4 score global",
  "Eval 4 seances depuis precedente", "Eval 5 date", "Eval 5 score global",
  "Eval 5 seances depuis precedente", "Eval 6 date", "Eval 6 score global",
  "Eval 6 seances depuis precedente",
  "Eval 1 pre-construction %", "Eval 1 construction %", "Eval 1 langage receptif %",
  "Eval 1 langage expressif %", "Eval 1 competences sociales %",
  "Eval 2 pre-construction %", "Eval 2 construction %", "Eval 2 langage receptif %",
  "Eval 2 langage expressif %", "Eval 2 competences sociales %",
  "Eval 3 pre-construction %", "Eval 3 construction %", "Eval 3 langage receptif %",
  "Eval 3 langage expressif %", "Eval 3 competences sociales %",
  "Eval 4 pre-construction %", "Eval 4 construction %", "Eval 4 langage receptif %",
  "Eval 4 langage expressif %", "Eval 4 competences sociales %",
  "Eval 5 pre-construction %", "Eval 5 construction %", "Eval 5 langage receptif %",
  "Eval 5 langage expressif %", "Eval 5 competences sociales %",
  "Eval 6 pre-construction %", "Eval 6 construction %", "Eval 6 langage receptif %",
  "Eval 6 langage expressif %", "Eval 6 competences sociales %",
  "Nombre items transmis", "Scores evaluations JSON", "Items JSON", "Dossier complet JSON"
];

const ITEM_HEADERS = [
  "Date transmission", "ID transmission", "Code participant", "Mode",
  "Evaluation numero", "Date evaluation", "Seances depuis precedente", "Domaine",
  "Code item", "Item", "Score", "Aide", "Commentaire"
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  let payload = {};
  try {
    lock.waitLock(30000);
    if (!e || !e.postData || !e.postData.contents) throw new Error("Corps de requête manquant.");
    payload = JSON.parse(e.postData.contents);
    const transmissionId = String(payload.transmission_id || "").trim();
    if (!transmissionId) throw new Error("ID de transmission manquant.");
    if (!payload.code_participant) throw new Error("Code participant manquant.");

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const summarySheet = getOrCreateSheet_(spreadsheet, "Reponses");
    const itemSheet = getOrCreateSheet_(spreadsheet, "Items");
    ensureHeaders_(summarySheet, SUMMARY_HEADERS);
    ensureHeaders_(itemSheet, ITEM_HEADERS);

    const summaryHeaders = readHeaders_(summarySheet, SUMMARY_HEADERS.length);
    const summaryValues = buildSummaryRow_(payload, summaryHeaders);
    const summaryRow = findRowByValue_(summarySheet, 2, transmissionId);
    const writtenSummaryRow = summaryRow || summarySheet.getLastRow() + 1;
    ensureCapacity_(summarySheet, writtenSummaryRow, summaryHeaders.length);
    summarySheet.getRange(writtenSummaryRow, 1, 1, summaryValues.length).setValues([summaryValues]);

    const items = Array.isArray(payload.lignes_items) ? payload.lignes_items : [];
    const existingRows = readItemRowsForTransmission_(itemSheet, transmissionId);
    const existingByKey = new Map();
    existingRows.forEach(row => existingByKey.set(itemKey_(row.values), row.rowNumber));

    const rowsToAdd = [];
    items.forEach(item => {
      const row = buildItemRow_(payload, item);
      const key = itemKey_(row);
      const existingRow = existingByKey.get(key);
      if (existingRow) {
        itemSheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
      } else {
        rowsToAdd.push(row);
      }
    });
    appendRows_(itemSheet, rowsToAdd);

    SpreadsheetApp.flush();

    if (String(summarySheet.getRange(writtenSummaryRow, 2).getValue()) !== transmissionId) {
      throw new Error("La ligne de synthèse n’a pas été confirmée dans Reponses.");
    }
    const verifiedItemRows = readItemRowsForTransmission_(itemSheet, transmissionId);
    if (verifiedItemRows.length < items.length) {
      throw new Error("Toutes les lignes détaillées n’ont pas été confirmées dans Items.");
    }

    return jsonOutput_({
      ok: true,
      transmission_id: transmissionId,
      receipt_id: "R-" + transmissionId,
      summary_written: true,
      item_rows: verifiedItemRows.length
    });
  } catch (error) {
    return jsonOutput_({
      ok: false,
      transmission_id: String(payload.transmission_id || ""),
      error: String(error && error.message ? error.message : error)
    });
  } finally {
    try { if (lock.hasLock()) lock.releaseLock(); } catch (ignored) {}
  }
}

function buildSummaryRow_(p, headers) {
  const values = {
    "Date transmission": p.date_transmission || "",
    "ID transmission": p.transmission_id || "",
    "Mode": p.mode || "",
    "Evaluations selectionnees": p.evaluations_selectionnees || "",
    "Evaluateur prenom": p.evaluateur_prenom || "",
    "Evaluateur nom": p.evaluateur_nom || "",
    "Evaluateur profession": p.evaluateur_profession || "",
    "Evaluateur pays": p.evaluateur_pays || "",
    "Code participant": p.code_participant || p.patient_nom || "",
    "Patient nom": p.code_participant || p.patient_nom || "",
    "Patient naissance": p.patient_naissance || "",
    "Patient age": p.patient_age || "",
    "Patient sexe": p.patient_sexe || "",
    "Groupe nom": p.groupe_nom || "",
    "Groupe objectif": p.groupe_objectif || "",
    "Diagnostics": p.diagnostics || "",
    "Diagnostic autre": p.diagnostic_autre || "",
    "Situation": p.situation || "",
    "Temps presence": p.temps_presence || "",
    "Notes": p.notes || "",
    "Score global export": p.score_global || "",
    "Nombre items transmis": Array.isArray(p.lignes_items) ? p.lignes_items.length : 0,
    "Scores evaluations JSON": p.scores_evaluations_json || "",
    "Items JSON": JSON.stringify(p.lignes_items || []),
    "Dossier complet JSON": p.dossier_complet_json || p.research_payload_json || JSON.stringify(p.researchPayload || {})
  };

  for (let n = 1; n <= 6; n++) {
    values["Eval " + n + " date"] = p["eval_" + n + "_date"] || "";
    values["Eval " + n + " score global"] = p["eval_" + n + "_score_global"] || "";
    if (n > 1) values["Eval " + n + " seances depuis precedente"] = p["eval_" + n + "_seances_depuis_precedente"] || "";
  }

  const domainKeys = {
    "pre-construction": "pre_construction",
    "construction": "construction",
    "langage receptif": "langage_et_vocabulaire_receptif",
    "langage expressif": "langage_et_vocabulaire_expressif",
    "competences sociales": "competences_sociales"
  };
  headers.forEach(header => {
    const match = String(header).match(/^Eval (\\d+) (.+) %$/);
    if (!match) return;
    const field = domainKeys[match[2]];
    if (field) values[header] = p["eval_" + match[1] + "_" + field + "_pct"] || "";
  });

  return headers.map(header => values[header] === undefined ? "" : values[header]);
}

function buildItemRow_(p, item) {
  return [
    p.date_transmission || "",
    p.transmission_id || "",
    p.code_participant || p.patient_nom || "",
    p.mode || "",
    item.evaluation_numero || "",
    item.date_evaluation || "",
    item.nombre_seances_depuis_precedente || "",
    item.domaine || "",
    item.code_item || "",
    item.item || "",
    item.score === undefined ? "" : item.score,
    item.aide || "",
    item.commentaire || ""
  ];
}

function itemKey_(row) {
  return [row[4], row[7], row[8]].map(String).join("|");
}

function readItemRowsForTransmission_(sheet, transmissionId) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const values = sheet.getRange(2, 1, last - 1, ITEM_HEADERS.length).getValues();
  const result = [];
  values.forEach((row, i) => {
    if (String(row[1]) === transmissionId) result.push({rowNumber: i + 2, values: row});
  });
  return result;
}

function findRowByValue_(sheet, column, value) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const found = sheet.getRange(2, column, last - 1, 1)
    .createTextFinder(String(value))
    .matchEntireCell(true)
    .findNext();
  return found ? found.getRow() : 0;
}

function readHeaders_(sheet, count) {
  const width = Math.max(count, sheet.getLastColumn());
  return sheet.getRange(1, 1, 1, width).getDisplayValues()[0].slice(0, count);
}

function ensureHeaders_(sheet, headers) {
  const first = sheet.getRange(1, 1).getDisplayValue();
  if (!first) {
    ensureCapacity_(sheet, 1, headers.length);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  sheet.setFrozenRows(1);
}

function ensureCapacity_(sheet, row, column) {
  const maxRows = sheet.getMaxRows();
  const maxColumns = sheet.getMaxColumns();
  if (row > maxRows) sheet.insertRowsAfter(maxRows, row - maxRows);
  if (column > maxColumns) sheet.insertColumnsAfter(maxColumns, column - maxColumns);
}

function appendRows_(sheet, rows) {
  if (!rows.length) return;
  const start = sheet.getLastRow() + 1;
  ensureCapacity_(sheet, start + rows.length - 1, rows[0].length);
  sheet.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function jsonOutput_(object) {
  return ContentService.createTextOutput(JSON.stringify(object))
    .setMimeType(ContentService.MimeType.JSON);
}
