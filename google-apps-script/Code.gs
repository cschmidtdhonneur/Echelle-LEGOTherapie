function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const spreadsheet = SpreadsheetApp.openById("1N1fi4DCp3JtINcXWtKe7vbD4EbLU6Ty-67PqTAli2hc");
    const payload = JSON.parse(e.postData.contents || "{}");
    const transmissionId = String(payload.transmission_id || "").trim();
    if (!transmissionId) throw new Error("transmission_id is required");

    const summarySheet = getOrCreateSheet_(spreadsheet, "Reponses");
    const itemSheet = getOrCreateSheet_(spreadsheet, "Items");

    const summaryHeaders = [
      "Date transmission","ID transmission","Mode","Evaluations selectionnees",
      "Evaluateur prenom","Evaluateur nom","Evaluateur profession","Evaluateur pays",
      "Code participant","Patient naissance","Patient age","Patient sexe","Groupe nom",
      "Groupe objectif","Diagnostics","Diagnostic autre","Situation","Temps presence",
      "Notes","Score global export","Eval 1 date","Eval 1 score global","Eval 2 date",
      "Eval 2 score global","Eval 2 seances depuis precedente","Eval 3 date",
      "Eval 3 score global","Eval 3 seances depuis precedente","Eval 4 date",
      "Eval 4 score global","Eval 4 seances depuis precedente","Eval 5 date",
      "Eval 5 score global","Eval 5 seances depuis precedente","Eval 6 date",
      "Eval 6 score global","Eval 6 seances depuis precedente","Eval 1 pre-construction %",
      "Eval 1 construction %","Eval 1 langage receptif %","Eval 1 langage expressif %",
      "Eval 1 competences sociales %","Eval 2 pre-construction %","Eval 2 construction %",
      "Eval 2 langage receptif %","Eval 2 langage expressif %","Eval 2 competences sociales %",
      "Eval 3 pre-construction %","Eval 3 construction %","Eval 3 langage receptif %",
      "Eval 3 langage expressif %","Eval 3 competences sociales %","Eval 4 pre-construction %",
      "Eval 4 construction %","Eval 4 langage receptif %","Eval 4 langage expressif %",
      "Eval 4 competences sociales %","Eval 5 pre-construction %","Eval 5 construction %",
      "Eval 5 langage receptif %","Eval 5 langage expressif %","Eval 5 competences sociales %",
      "Eval 6 pre-construction %","Eval 6 construction %","Eval 6 langage receptif %",
      "Eval 6 langage expressif %","Eval 6 competences sociales %","Nombre items transmis",
      "Scores evaluations JSON","Items JSON","Dossier complet JSON"
    ];

    const itemHeaders = [
      "Date transmission","ID transmission","Code participant","Mode","Evaluation numero",
      "Date evaluation","Seances depuis precedente","Domaine","Code item","Item",
      "Score","Aide","Commentaire"
    ];

    ensureHeaders_(summarySheet, summaryHeaders);
    ensureHeaders_(itemSheet, itemHeaders);

    const receiptId = "R-" + transmissionId;
    const existingRow = findTransmissionRow_(summarySheet, transmissionId);
    if (existingRow) {
      const expectedItems = payload.lignes_items || [];
      const actualItems = countItemsForTransmission_(itemSheet, transmissionId);
      if (actualItems !== expectedItems.length) {
        removeItemsForTransmission_(itemSheet, transmissionId);
        appendItemRows_(itemSheet, itemHeaders, payload, transmissionId);
      }
      return receipt_({
        ok: true,
        transmission_id: transmissionId,
        receipt_id: receiptId,
        duplicate: true,
        repaired_items: actualItems !== expectedItems.length
      });
    }

    summarySheet.appendRow([
      payload.date_transmission || "",
      transmissionId,
      payload.mode || "",
      payload.evaluations_selectionnees || "",
      payload.evaluateur_prenom || "",
      payload.evaluateur_nom || "",
      payload.evaluateur_profession || "",
      payload.evaluateur_pays || "",
      payload.code_participant || payload.patient_nom || "",
      payload.patient_naissance || "",
      payload.patient_age || "",
      payload.patient_sexe || "",
      payload.groupe_nom || "",
      payload.groupe_objectif || "",
      payload.diagnostics || "",
      payload.diagnostic_autre || "",
      payload.situation || "",
      payload.temps_presence || "",
      payload.notes || "",
      payload.score_global || "",
      payload.eval_1_date || "",
      payload.eval_1_score_global || "",
      payload.eval_2_date || "",
      payload.eval_2_score_global || "",
      payload.eval_2_seances_depuis_precedente || "",
      payload.eval_3_date || "",
      payload.eval_3_score_global || "",
      payload.eval_3_seances_depuis_precedente || "",
      payload.eval_4_date || "",
      payload.eval_4_score_global || "",
      payload.eval_4_seances_depuis_precedente || "",
      payload.eval_5_date || "",
      payload.eval_5_score_global || "",
      payload.eval_5_seances_depuis_precedente || "",
      payload.eval_6_date || "",
      payload.eval_6_score_global || "",
      payload.eval_6_seances_depuis_precedente || "",
      payload.eval_1_pre_construction_pct || "",
      payload.eval_1_construction_pct || "",
      payload.eval_1_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_1_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_1_competences_sociales_pct || "",
      payload.eval_2_pre_construction_pct || "",
      payload.eval_2_construction_pct || "",
      payload.eval_2_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_2_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_2_competences_sociales_pct || "",
      payload.eval_3_pre_construction_pct || "",
      payload.eval_3_construction_pct || "",
      payload.eval_3_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_3_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_3_competences_sociales_pct || "",
      payload.eval_4_pre_construction_pct || "",
      payload.eval_4_construction_pct || "",
      payload.eval_4_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_4_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_4_competences_sociales_pct || "",
      payload.eval_5_pre_construction_pct || "",
      payload.eval_5_construction_pct || "",
      payload.eval_5_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_5_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_5_competences_sociales_pct || "",
      payload.eval_6_pre_construction_pct || "",
      payload.eval_6_construction_pct || "",
      payload.eval_6_langage_et_vocabulaire_receptif_pct || "",
      payload.eval_6_langage_et_vocabulaire_expressif_pct || "",
      payload.eval_6_competences_sociales_pct || "",
      (payload.lignes_items || []).length,
      payload.scores_evaluations_json || "",
      JSON.stringify(payload.lignes_items || []),
      payload.dossier_complet_json || ""
    ]);

    appendItemRows_(itemSheet, itemHeaders, payload, transmissionId);

    return receipt_({
      ok: true,
      transmission_id: transmissionId,
      receipt_id: receiptId,
      duplicate: false
    });
  } finally {
    lock.releaseLock();
  }
}

function receipt_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function appendItemRows_(sheet, headers, payload, transmissionId) {
  const itemRows = (payload.lignes_items || []).map(item => [
    payload.date_transmission || "",
    transmissionId,
    payload.code_participant || payload.patient_nom || "",
    payload.mode || "",
    item.evaluation_numero || "",
    item.date_evaluation || "",
    item.nombre_seances_depuis_precedente || "",
    item.domaine || "",
    item.code_item || "",
    item.item || "",
    item.score || "",
    item.aide || "",
    item.commentaire || ""
  ]);
  if (itemRows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, itemRows.length, headers.length).setValues(itemRows);
  }
}

function countItemsForTransmission_(sheet, transmissionId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  return sheet.getRange(2, 2, lastRow - 1, 1).getValues()
    .filter(row => String(row[0] || "") === transmissionId).length;
}

function removeItemsForTransmission_(sheet, transmissionId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0] || "") === transmissionId) sheet.deleteRow(i + 2);
  }
}

function findTransmissionRow_(sheet, transmissionId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || "") === transmissionId) return i + 2;
  }
  return 0;
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureHeaders_(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
}
