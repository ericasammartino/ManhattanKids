/**
 * Google Sheets Import Script (API Key auth — no service account needed)
 *
 * Setup:
 *   1. Open your Google Sheet
 *   2. Click Share → General access → "Anyone with the link" → Viewer → Done
 *   3. Go to Google Cloud → APIs & Services → Credentials
 *      → + Create Credentials → API Key → copy the key
 *   4. Add two GitHub secrets:
 *        GOOGLE_SHEETS_ID  = the ID from your Sheets URL (between /d/ and /edit)
 *        GOOGLE_API_KEY    = the API key you just copied
 *
 * Usage:
 *   GOOGLE_SHEETS_ID=xxx GOOGLE_API_KEY=xxx npx tsx scripts/import-from-sheets.ts
 *
 * Manual Entry data wins over Sheets sync:
 *   - Afterschool Manual Entry rows (Activity Type = "Afterschool Program")
 *   - Manual Entry Session / Incoming rows that exist only in local JSON
 *     (not in the Sheets Activities tab), e.g. Class / Camp / Open Play
 *     imports for Kidville, Dazzling Discoveries, Broadway TaeKwonDo, …
 * Both are preserved and merged when Sheets sync would otherwise wipe them.
 */

import * as fs from "fs";
import * as path from "path";
import * as https from "https";

const SHEET_NAMES: Record<string, string> = {
  Organizations: "organizations",
  Locations: "locations",
  Activities: "activities",
  Sessions: "sessions",
  "Incoming Data": "incoming",
};

const AFTERSCHOOL_TYPE = "Afterschool Program";

type Row = Record<string, string | null>;

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve(data));
      })
      .on("error", reject);
  });
}

async function fetchSheet(
  sheetsId: string,
  apiKey: string,
  sheetName: string
): Promise<Row[]> {
  const encodedName = encodeURIComponent(sheetName);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetsId}/values/${encodedName}?key=${apiKey}`;

  const raw = await httpsGet(url);
  const json = JSON.parse(raw);

  if (json.error) {
    throw new Error(`Sheets API error on "${sheetName}": ${json.error.message}`);
  }

  const rows: string[][] = json.values ?? [];
  if (rows.length < 2) return [];

  const headers = rows[0];
  return rows
    .slice(1)
    .filter((row) => row[0] !== undefined && row[0] !== "")
    .map((row) => {
      const record: Row = {};
      headers.forEach((header, i) => {
        if (header) {
          record[header] = row[i] ?? null;
        }
      });
      return record;
    });
}

function readExistingJson(filePath: string): Row[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? (parsed as Row[]) : [];
  } catch {
    return [];
  }
}

function isAfterschoolActivity(row: Row): boolean {
  return (row["Activity Type"] ?? "").trim() === AFTERSCHOOL_TYPE;
}

function collectIds(rows: Row[], key: string): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = (row[key] ?? "").trim();
    if (id) ids.add(id);
  }
  return ids;
}

/**
 * Prefer Manual Entry over a Sheets wipe: keep afterschool rows and any
 * local-only Session/Incoming activities (Class / Camp / Open Play / …)
 * that are not present in the Sheets Activities tab, plus their
 * orgs/locations/sessions. Then layer any non-conflicting Sheets rows on top.
 */
function mergePreservingManualEntry(args: {
  outputDir: string;
  incoming: Record<string, Row[]>;
}): Record<string, Row[]> {
  const { outputDir, incoming } = args;
  const existingActivities = readExistingJson(
    path.join(outputDir, "activities.json")
  );
  const existingSessions = readExistingJson(
    path.join(outputDir, "sessions.json")
  );
  const existingOrgs = readExistingJson(
    path.join(outputDir, "organizations.json")
  );
  const existingLocs = readExistingJson(path.join(outputDir, "locations.json"));

  const sheetActivityIdsAll = collectIds(
    incoming.activities ?? [],
    "Activity ID"
  );

  const preservedActivities = existingActivities.filter((row) => {
    if (isAfterschoolActivity(row)) return true;
    // Manual Entry Session / Incoming (and other local-only) rows never live
    // in the Sheets Activities tab — keep them when sync would otherwise drop them.
    const id = (row["Activity ID"] ?? "").trim();
    return Boolean(id) && !sheetActivityIdsAll.has(id);
  });
  if (preservedActivities.length === 0) {
    return incoming;
  }

  const preservedActivityIds = collectIds(preservedActivities, "Activity ID");
  const preservedSessions = existingSessions.filter((session) =>
    preservedActivityIds.has((session["Activity ID"] ?? "").trim())
  );
  const preservedOrgIds = collectIds(preservedActivities, "Organization ID");
  const preservedLocIds = new Set<string>([
    ...collectIds(preservedActivities, "Default Location ID"),
    ...collectIds(preservedSessions, "Location ID"),
  ]);

  const preservedOrgs = existingOrgs.filter((org) =>
    preservedOrgIds.has((org["Organization ID"] ?? "").trim())
  );
  const preservedLocs = existingLocs.filter((loc) =>
    preservedLocIds.has((loc["Location ID"] ?? "").trim())
  );

  const sheetActivities = (incoming.activities ?? []).filter(
    (row) => !isAfterschoolActivity(row)
  );
  const sheetActivityIds = collectIds(sheetActivities, "Activity ID");
  // Only keep Sheets sessions that belong to the non-afterschool activities
  // we are actually writing (drops wiped Manual Entry ids and shifted rows).
  const sheetSessions = (incoming.sessions ?? []).filter((session) => {
    const activityId = (session["Activity ID"] ?? "").trim();
    if (!activityId) return false;
    if (preservedActivityIds.has(activityId)) return false;
    return sheetActivityIds.has(activityId);
  });

  const orgIds = new Set(preservedOrgIds);
  const mergedOrgs = [...preservedOrgs];
  for (const org of incoming.organizations ?? []) {
    const id = (org["Organization ID"] ?? "").trim();
    if (!id || orgIds.has(id)) continue;
    orgIds.add(id);
    mergedOrgs.push(org);
  }

  const locIds = new Set(preservedLocIds);
  const mergedLocs = [...preservedLocs];
  for (const loc of incoming.locations ?? []) {
    const id = (loc["Location ID"] ?? "").trim();
    if (!id || locIds.has(id)) continue;
    locIds.add(id);
    mergedLocs.push(loc);
  }

  const activityIds = new Set(preservedActivityIds);
  const mergedActivities = [...preservedActivities];
  for (const activity of sheetActivities) {
    const id = (activity["Activity ID"] ?? "").trim();
    if (!id || activityIds.has(id)) continue;
    activityIds.add(id);
    mergedActivities.push(activity);
  }

  const sessionIds = collectIds(preservedSessions, "Session ID");
  const mergedSessions = [...preservedSessions];
  for (const session of sheetSessions) {
    const id = (session["Session ID"] ?? "").trim();
    if (!id || sessionIds.has(id)) continue;
    sessionIds.add(id);
    mergedSessions.push(session);
  }

  const afterschoolCount = preservedActivities.filter(isAfterschoolActivity).length;
  const incomingOnlyCount = preservedActivities.length - afterschoolCount;
  console.log(
    `🛡️  Preserved ${preservedActivities.length} Manual Entry activities ` +
      `(${afterschoolCount} afterschool / ${incomingOnlyCount} incoming-only) / ` +
      `${preservedSessions.length} sessions.`
  );

  return {
    ...incoming,
    organizations: mergedOrgs,
    locations: mergedLocs,
    activities: mergedActivities,
    sessions: mergedSessions,
  };
}

async function main() {
  const sheetsId = process.env.GOOGLE_SHEETS_ID;
  const apiKey = process.env.GOOGLE_API_KEY;

  if (!sheetsId || !apiKey) {
    console.error(
      "Missing environment variables.\n" +
        "Required: GOOGLE_SHEETS_ID and GOOGLE_API_KEY\n\n" +
        "Run as:\n" +
        "  GOOGLE_SHEETS_ID=xxx GOOGLE_API_KEY=xxx npx tsx scripts/import-from-sheets.ts"
    );
    process.exit(1);
  }

  const outputDir = "src/data";
  fs.mkdirSync(outputDir, { recursive: true });

  const incoming: Record<string, Row[]> = {};

  for (const [sheetName, outputName] of Object.entries(SHEET_NAMES)) {
    try {
      console.log(`📡 Fetching sheet: ${sheetName}…`);
      const records = await fetchSheet(sheetsId, apiKey, sheetName);
      incoming[outputName] = records;
      console.log(`✅ ${sheetName} fetched (${records.length} records)`);
    } catch (err) {
      console.error(`❌ Failed to fetch "${sheetName}":`, err);
    }
  }

  const merged = mergePreservingManualEntry({ outputDir, incoming });

  for (const [outputName, records] of Object.entries(merged)) {
    const outputPath = path.join(outputDir, `${outputName}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(records, null, 2) + "\n");
    console.log(`✅ wrote ${outputPath} (${records.length} records)`);
  }

  console.log("\n🎉 Sync complete! Run `npm run build` to publish the updates.");
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
