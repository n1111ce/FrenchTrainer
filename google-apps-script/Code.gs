/**
 * French Arcade — Google Apps Script Pure JSON Backend
 *
 * Tailored to the 8-tab "FrenchTest1" Google Sheet:
 *   Dashboard, Vocab_Bank, Topics_Roadmap, Queue_New, Queue_Review,
 *   Daily_Log, SRS_Config, Games_Config
 * and sibling Drive folders:
 *   - Image_Grids/   (PNG/JPG sprite sheets referenced in Sprite_Sheet)
 *   - Daily_Games/   (Daily AI-generated .html mini-games, e.g. 2026-12-06.html)
 *
 * Deployment:
 *   Deploy -> New deployment -> Web app
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Security (recommended):
 *   In Apps Script Project Settings -> Script Properties, add:
 *     API_KEY = your-strong-random-secret
 *   Then paste the same token into French Arcade -> Settings on your phone.
 */

const CONFIG = {
  SPREADSHEET_NAME: 'FrenchTest1',
  DASHBOARD_TAB: 'Dashboard',
  VOCAB_TAB: 'Vocab_Bank',
  QUEUE_NEW_TAB: 'Queue_New',
  QUEUE_REVIEW_TAB: 'Queue_Review',
  SRS_CONFIG_TAB: 'SRS_Config',
  DAILY_LOG_TAB: 'Daily_Log',
  IMAGE_GRIDS_FOLDER: 'Image_Grids',
  DAILY_GAMES_FOLDER: 'Daily_Games',
  MAX_NEW_PER_DAY: 10,
  MAX_REVIEW_PER_DAY: 25,
};

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function verifyApiKey(e) {
  const expectedKey = PropertiesService.getScriptProperties().getProperty('API_KEY');
  if (!expectedKey) return true; // No key configured -> open access
  const providedKey = (e && e.parameter && e.parameter.key) || '';
  return providedKey === expectedKey;
}

function getSpreadsheet() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  const files = DriveApp.getFilesByName(CONFIG.SPREADSHEET_NAME);
  if (files.hasNext()) {
    return SpreadsheetApp.open(files.next());
  }
  throw new Error('Could not find spreadsheet "' + CONFIG.SPREADSHEET_NAME + '"');
}

function getParentFolder(ss) {
  const file = DriveApp.getFileById(ss.getId());
  const parents = file.getParents();
  return parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
}

function findChildFolder(parent, name) {
  const folders = parent.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  const globalFolders = DriveApp.getFoldersByName(name);
  return globalFolders.hasNext() ? globalFolders.next() : null;
}

function readSheetAsObjects(sheet) {
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(function (h) {
    return String(h).trim();
  });
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(function (cell) { return cell === '' || cell === null; })) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      const key = headers[j];
      if (!key) continue;
      const val = row[j];
      obj[key] =
        val instanceof Date
          ? Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : val;
    }
    rows.push(obj);
  }
  return rows;
}

function normalizeVocabRow(row) {
  return {
    ID: String(row.ID || ''),
    Type: String(row.Type || 'Word'),
    Topic: String(row.Topic || 'General'),
    French: String(row.French || ''),
    English: String(row.English || ''),
    Sprite_Sheet: String(row.Sprite_Sheet || ''),
    Sprite_Coords: String(row.Sprite_Coords || ''),
    Example_FR: String(row.Example_FR || ''),
    Notes: String(row.Notes || ''),
    Date_Added: String(row.Date_Added || ''),
    SRS_Box: Number(row.SRS_Box || 0),
    Next_Review: String(row.Next_Review || ''),
    Miss_Count: Number(row.Miss_Count || 0),
  };
}

function loadSpritesForItems(parentFolder, items) {
  const sprites = {};
  const needed = {};
  items.forEach(function (item) {
    if (item.Sprite_Sheet) needed[item.Sprite_Sheet] = true;
  });

  const neededNames = Object.keys(needed);
  if (neededNames.length === 0) return sprites;

  const folder = findChildFolder(parentFolder, CONFIG.IMAGE_GRIDS_FOLDER);
  if (!folder) return sprites;

  neededNames.forEach(function (filename) {
    const files = folder.getFilesByName(filename);
    if (!files.hasNext()) return;
    const file = files.next();
    const blob = file.getBlob();
    const mime = blob.getContentType() || 'image/png';
    const b64 = Utilities.base64Encode(blob.getBytes());
    sprites[filename] = 'data:' + mime + ';base64,' + b64;
  });

  return sprites;
}

function loadLatestDailyGame(parentFolder) {
  const folder = findChildFolder(parentFolder, CONFIG.DAILY_GAMES_FOLDER);
  if (!folder) return { dailyGameName: '', dailyGameHtml: '' };

  const todayName =
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd') + '.html';

  const exactFiles = folder.getFilesByName(todayName);
  if (exactFiles.hasNext()) {
    const f = exactFiles.next();
    return {
      dailyGameName: f.getName(),
      dailyGameHtml: f.getBlob().getDataAsString('UTF-8'),
    };
  }

  let latestFile = null;
  const iter = folder.getFiles();
  while (iter.hasNext()) {
    const file = iter.next();
    if (!file.getName().toLowerCase().endsWith('.html')) continue;
    if (!latestFile || file.getLastUpdated().getTime() > latestFile.getLastUpdated().getTime()) {
      latestFile = file;
    }
  }

  if (!latestFile) return { dailyGameName: '', dailyGameHtml: '' };
  return {
    dailyGameName: latestFile.getName(),
    dailyGameHtml: latestFile.getBlob().getDataAsString('UTF-8'),
  };
}

function doGet(e) {
  try {
    if (!verifyApiKey(e)) {
      return jsonResponse({ error: 'Unauthorized: invalid API key' });
    }

    const ss = getSpreadsheet();
    const parentFolder = getParentFolder(ss);
    const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

    const dashboard = readSheetAsObjects(ss.getSheetByName(CONFIG.DASHBOARD_TAB));
    const srsConfig = readSheetAsObjects(ss.getSheetByName(CONFIG.SRS_CONFIG_TAB)).map(function (r) {
      return {
        SRS_Box: Number(r.SRS_Box || 0),
        Interval_Days: Number(r.Interval_Days || 1),
        Meaning: String(r.Meaning || ''),
      };
    });

    const allVocab = readSheetAsObjects(ss.getSheetByName(CONFIG.VOCAB_TAB))
      .map(normalizeVocabRow)
      .filter(function (v) { return v.ID && v.French; });

    // Prefer dedicated Queue_New and Queue_Review tabs; fall back to Vocab_Bank filtering if empty
    let queueNew = readSheetAsObjects(ss.getSheetByName(CONFIG.QUEUE_NEW_TAB))
      .map(normalizeVocabRow)
      .filter(function (v) { return v.ID && v.French; });

    if (queueNew.length === 0) {
      queueNew = allVocab
        .filter(function (v) { return v.SRS_Box === 0; })
        .slice(0, CONFIG.MAX_NEW_PER_DAY);
    }

    let queueReview = readSheetAsObjects(ss.getSheetByName(CONFIG.QUEUE_REVIEW_TAB))
      .map(normalizeVocabRow)
      .filter(function (v) { return v.ID && v.French; });

    if (queueReview.length === 0) {
      const newIdSet = {};
      queueNew.forEach(function (item) { newIdSet[item.ID] = true; });
      queueReview = allVocab
        .filter(function (v) {
          return !newIdSet[v.ID] && v.SRS_Box > 0 && (!v.Next_Review || v.Next_Review <= todayStr);
        })
        .sort(function (a, b) {
          if (a.SRS_Box !== b.SRS_Box) return a.SRS_Box - b.SRS_Box;
          return b.Miss_Count - a.Miss_Count;
        })
        .slice(0, CONFIG.MAX_REVIEW_PER_DAY);

      // If nothing is strictly due today, include lowest-box non-new items so 5x5 Refill Match stays full
      if (queueReview.length === 0) {
        queueReview = allVocab
          .filter(function (v) { return !newIdSet[v.ID]; })
          .sort(function (a, b) {
            if (a.SRS_Box !== b.SRS_Box) return a.SRS_Box - b.SRS_Box;
            return b.Miss_Count - a.Miss_Count;
          })
          .slice(0, CONFIG.MAX_REVIEW_PER_DAY);
      }
    }

    const sprites = loadSpritesForItems(parentFolder, queueNew.concat(queueReview));
    const daily = loadLatestDailyGame(parentFolder);

    return jsonResponse({
      dashboard: dashboard,
      queueNew: queueNew,
      queueReview: queueReview,
      srsConfig: srsConfig,
      sprites: sprites,
      dailyGameName: daily.dailyGameName,
      dailyGameHtml: daily.dailyGameHtml,
    });
  } catch (err) {
    return jsonResponse({ error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    if (!verifyApiKey(e)) {
      return jsonResponse({ ok: false, error: 'Unauthorized: invalid API key' });
    }

    const rawBody = (e && e.postData && e.postData.contents) || '{}';
    const payload = JSON.parse(rawBody);

    const gameName = String(payload.gameName || 'Unknown Game');
    const accuracy = Number(payload.accuracy || 0);
    const struggledIds = Array.isArray(payload.struggledIds) ? payload.struggledIds : [];
    const completedIds = Array.isArray(payload.completedIds) ? payload.completedIds : [];
    const newCount = Number(payload.newCount || 0);

    const ss = getSpreadsheet();
    const tz = Session.getScriptTimeZone();
    const now = new Date();
    const todayStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');

    // Read Active_Topic from Dashboard for Daily_Log
    let activeTopic = 'General';
    const dashboardRows = readSheetAsObjects(ss.getSheetByName(CONFIG.DASHBOARD_TAB));
    dashboardRows.forEach(function (r) {
      if (String(r.Metric || '').toLowerCase() === 'active_topic' && r.Value) {
        activeTopic = String(r.Value);
      }
    });

    // Build SRS interval lookup
    const intervalMap = { 0: 0, 1: 1, 2: 3, 3: 7, 4: 14, 5: 30, 6: 90 };
    const srsRows = readSheetAsObjects(ss.getSheetByName(CONFIG.SRS_CONFIG_TAB));
    srsRows.forEach(function (r) {
      const box = Number(r.SRS_Box);
      const days = Number(r.Interval_Days);
      if (!isNaN(box) && !isNaN(days)) intervalMap[box] = days;
    });

    // Update Vocab_Bank Leitner SRS columns
    const vocabSheet = ss.getSheetByName(CONFIG.VOCAB_TAB);
    let updatedCount = 0;
    if (vocabSheet) {
      const range = vocabSheet.getDataRange();
      const values = range.getValues();
      if (values.length >= 2) {
        const headers = values[0].map(function (h) { return String(h).trim(); });
        const idCol = headers.indexOf('ID');
        const boxCol = headers.indexOf('SRS_Box');
        const nextCol = headers.indexOf('Next_Review');
        const missCol = headers.indexOf('Miss_Count');

        const struggledSet = {};
        struggledIds.forEach(function (id) { struggledSet[String(id)] = true; });
        const completedSet = {};
        completedIds.forEach(function (id) { completedSet[String(id)] = true; });

        if (idCol !== -1 && boxCol !== -1 && nextCol !== -1) {
          for (let r = 1; r < values.length; r++) {
            const id = String(values[r][idCol] || '');
            if (!completedSet[id] && !struggledSet[id]) continue;

            const currentBox = Number(values[r][boxCol] || 0);
            let nextBox = currentBox;

            if (struggledSet[id]) {
              nextBox = 1;
              if (missCol !== -1) {
                values[r][missCol] = Number(values[r][missCol] || 0) + 1;
              }
            } else {
              nextBox = Math.min(6, currentBox + 1);
            }

            const days = intervalMap[nextBox] != null ? intervalMap[nextBox] : 1;
            const nextDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
            values[r][boxCol] = nextBox;
            values[r][nextCol] = Utilities.formatDate(nextDate, tz, 'yyyy-MM-dd');
            updatedCount++;
          }
          if (updatedCount > 0) {
            range.setValues(values);
          }
        }
      }
    }

    // Append to Daily_Log matching its 7-column schema:
    // Date | Topic | New_Items_Added | Reviews_Completed | Accuracy_Pct | Struggled_IDs | Notes
    let logSheet = ss.getSheetByName(CONFIG.DAILY_LOG_TAB);
    if (!logSheet) {
      logSheet = ss.insertSheet(CONFIG.DAILY_LOG_TAB);
      logSheet.appendRow([
        'Date',
        'Topic',
        'New_Items_Added',
        'Reviews_Completed',
        'Accuracy_Pct',
        'Struggled_IDs',
        'Notes',
      ]);
    }

    logSheet.appendRow([
      todayStr,
      activeTopic,
      newCount,
      Math.max(0, completedIds.length - newCount),
      accuracy + '%',
      struggledIds.length > 0 ? struggledIds.join(', ') : 'None',
      'Played: ' + gameName,
    ]);

    return jsonResponse({
      ok: true,
      updatedCount: updatedCount,
      loggedAt: now.toISOString(),
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
}
