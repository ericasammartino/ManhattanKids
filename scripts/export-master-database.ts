/**
 * Export all live JSON data in src/data/ into a single master Excel workbook
 * (`data/master-database.xlsx`) so every organization, profile, location,
 * activity, session, and incoming item powering the site can be reviewed in
 * Excel or Google Sheets.
 *
 * Usage:
 *   npm run export-master
 *   npx tsx scripts/export-master-database.ts --out path/to/master-database.xlsx
 */

import * as fs from "fs";
import * as path from "path";
import * as XLSX from "xlsx";
import { getEnrichedActivities } from "../src/lib/data";
import { isSessionPast } from "../src/lib/session-display";
import type { Session } from "../src/lib/types";

type JsonRecord = Record<string, unknown>;

function parseArgs(argv: string[]) {
  const outIdx = argv.indexOf("--out");
  const dataIdx = argv.indexOf("--data-dir");
  return {
    out:
      outIdx !== -1 && argv[outIdx + 1]
        ? argv[outIdx + 1]
        : path.join("data", "master-database.xlsx"),
    dataDir: dataIdx !== -1 && argv[dataIdx + 1] ? argv[dataIdx + 1] : "src/data",
  };
}

function readJsonArray(filePath: string): JsonRecord[] {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as JsonRecord[];
}

function formatCell(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value
      .map((item) => (item === null || item === undefined ? "" : String(item).trim()))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function buildWorksheet(
  headers: string[],
  rows: Record<string, unknown>[]
): XLSX.WorkSheet {
  const matrix: (string | number | boolean)[][] = [
    headers,
    ...rows.map((row) => headers.map((h) => formatCell(row[h]))),
  ];

  const ws = XLSX.utils.aoa_to_sheet(matrix);

  // Set sensible column widths based on header + sample of rows
  const sampleSize = Math.min(rows.length, 250);
  ws["!cols"] = headers.map((header, colIdx) => {
    let maxLen = header.length;
    for (let r = 1; r <= sampleSize; r++) {
      const val = matrix[r]?.[colIdx];
      if (val === undefined || val === null) continue;
      const str = String(val);
      const firstLine = str.split(/\r?\n/)[0] ?? str;
      if (firstLine.length > maxLen) maxLen = firstLine.length;
    }
    return { wch: Math.max(10, Math.min(maxLen + 3, 52)) };
  });

  if (rows.length > 0 && headers.length > 0) {
    const lastCol = XLSX.utils.encode_col(headers.length - 1);
    ws["!autofilter"] = { ref: `A1:${lastCol}${rows.length + 1}` };
  }

  return ws;
}

function collectKeys(rows: JsonRecord[], preferred: string[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const key of preferred) {
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  }
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        ordered.push(key);
      }
    }
  }
  return ordered;
}

function main() {
  const { out, dataDir } = parseArgs(process.argv.slice(2));

  const orgProfiles = readJsonArray(path.join(dataDir, "organization-profiles.json"));
  const organizations = readJsonArray(path.join(dataDir, "organizations.json"));
  const locations = readJsonArray(path.join(dataDir, "locations.json"));
  const activities = readJsonArray(path.join(dataDir, "activities.json"));
  const sessions = readJsonArray(path.join(dataDir, "sessions.json"));
  const incoming = readJsonArray(path.join(dataDir, "incoming.json"));

  const orgNameById = new Map<string, string>();
  for (const org of organizations) {
    const id = String(org["Organization ID"] ?? "").trim();
    const name = String(org["Organization Name"] ?? "").trim();
    if (id && name) orgNameById.set(id, name);
  }
  for (const prof of orgProfiles) {
    const id = String(prof.organizationId ?? "").trim();
    const name = String(prof.name ?? "").trim();
    if (id && name && !orgNameById.has(id)) orgNameById.set(id, name);
  }

  const locationById = new Map<string, JsonRecord>();
  for (const loc of locations) {
    const id = String(loc["Location ID"] ?? "").trim();
    if (id) locationById.set(id, loc);
  }

  const activityById = new Map<string, JsonRecord>();
  for (const act of activities) {
    const id = String(act["Activity ID"] ?? "").trim();
    if (id) activityById.set(id, act);
  }

  const sessionCountByActivity = new Map<string, number>();
  for (const s of sessions) {
    const actId = String(s["Activity ID"] ?? "").trim();
    if (actId) {
      sessionCountByActivity.set(actId, (sessionCountByActivity.get(actId) ?? 0) + 1);
    }
  }

  const liveActivityIds = new Set(
    getEnrichedActivities().map((a) => a["Activity ID"])
  );

  // 1. Organization Profiles tab (powers /organizations/[slug] pages)
  const profileRows = orgProfiles.map((p) => ({
    "Slug": p.slug,
    "Live Path": p.slug ? `/organizations/${p.slug}` : "",
    "Organization ID": p.organizationId,
    "Name": p.name,
    "Status": p.status,
    "Organization Type": p.organizationType,
    "Venue Type": p.venueType,
    "Setting": p.setting,
    "Categories": p.categories,
    "Subcategories": p.subcategories,
    "Activity Types": p.activityTypes,
    "Location ID": p.locationId,
    "Location Name": p.locationName,
    "Address": p.address,
    "Cross Streets": p.crossStreets,
    "Neighborhood": p.neighborhood,
    "Borough": p.borough,
    "Zip Code": p.zipCode,
    "Latitude": p.latitude,
    "Longitude": p.longitude,
    "Minimum Age": p.minimumAge,
    "Maximum Age": p.maximumAge,
    "Admission": p.admission,
    "Admission Notes": p.admissionNotes,
    "Cost Structure": p.costStructure,
    "Reservation Required": p.reservationRequired,
    "Days Open": p.daysOpen,
    "Hours of Operation": p.hoursOfOperation,
    "Hours Notes": p.hoursNotes,
    "Hours URL": p.hoursUrl,
    "Amenities & Accessibility": p.amenities,
    "Kid-Friendly Features": p.kidFriendlyFeatures,
    "Seasonal Tags": p.seasonalTags,
    "Description": p.description,
    "Location Notes": p.locationNotes,
    "Notes": p.notes,
    "Website": p.website,
    "Contact Email": p.contactEmail,
    "Phone": p.phone,
    "Instagram URL": p.instagramUrl,
    "Facebook URL": p.facebookUrl,
    "Featured Image": p.featuredImage,
    "Featured Image Alt": p.featuredImageAlt,
    "Logo URL": p.logoUrl,
    "Logo Alt": p.logoAlt,
    "Logo Caption": p.logoCaption,
    "Source URLs": p.sourceUrls,
    "Last Verified": p.lastVerified,
  }));
  const profileHeaders = Object.keys(profileRows[0] ?? {});

  // 2. Organizations tab (powers org links, logos, metadata)
  const orgRows = organizations.map((org) => {
    const cleaned: JsonRecord = {};
    for (const [k, v] of Object.entries(org)) {
      const normalizedKey = k === "Neighborhoood" ? "Neighborhood" : k;
      cleaned[normalizedKey] = v;
    }
    return cleaned;
  });
  const orgHeaders = collectKeys(orgRows, [
    "Organization ID",
    "Organization Name",
    "Status",
    "Organization Type",
    "Venue Type",
    "Setting",
    "Description",
    "Address",
    "Cross Streets",
    "Neighborhood",
    "Borough",
    "Zip Code",
    "Website",
    "Contact Email",
    "Phone",
    "Instagram URL",
    "Facebook URL",
    "Logo URL",
    "Featured Image URL",
    "Days Open",
    "Hours of Operation",
    "Hours Notes",
    "Hours URL",
    "Amenities/Accessibility",
    "Kid-Friendly Features",
    "Location ID",
    "Location Name",
    "Latitude",
    "Longitude",
    "Location Notes",
    "Source URL",
    "Last Verified",
    "Notes",
    "External ID",
  ]);

  // 3. Locations tab
  const locationRows = locations.map((loc) => ({
    "Location ID": loc["Location ID"],
    "Location Name": loc["Location Name"],
    "Organization ID": loc["Organization ID"],
    "Organization Name": orgNameById.get(String(loc["Organization ID"] ?? "").trim()) ?? "",
    ...loc,
  }));
  const locationHeaders = collectKeys(locationRows, [
    "Location ID",
    "Location Name",
    "Organization ID",
    "Organization Name",
    "Status",
    "Venue Type",
    "Setting",
    "Street Address",
    "Address Line 2",
    "Cross Streets",
    "Neighborhood",
    "Borough",
    "Zip Code",
    "Latitude",
    "Longitude",
    "Opening Hours",
    "Admission Price",
    "Admission Notes",
    "Minimum Age",
    "Maximum Age",
    "Amenities/Accessibility",
    "Kid Friendly Features",
    "Description",
    "Website",
    "Phone",
    "Image URL",
    "Public Listing",
    "Source URL",
    "Last Verified",
    "Notes",
  ]);

  // 4. Activities tab (enriched with Org Name, Neighborhood, Live on Site flag)
  const activityRows = activities.map((act) => {
    const id = String(act["Activity ID"] ?? "").trim();
    const orgId = String(act["Organization ID"] ?? "").trim();
    const locId = String(act["Default Location ID"] ?? "").trim();
    const loc = locationById.get(locId);
    const isLive = liveActivityIds.has(id);
    return {
      "Activity ID": id,
      "Live Path": id ? `/activities/${id}` : "",
      "Live on Site": isLive ? "Yes" : "No (Past or Inactive)",
      "Activity Name": act["Activity Name"],
      "Organization ID": orgId,
      "Organization Name": orgNameById.get(orgId) ?? "",
      "Default Location ID": locId,
      "Default Location Name":
        act["Default Location Name"] ?? loc?.["Location Name"] ?? "",
      "Neighborhood": loc?.["Neighborhood"] ?? "",
      "Session Count": sessionCountByActivity.get(id) ?? 0,
      ...act,
    };
  });
  const activityHeaders = collectKeys(activityRows, [
    "Activity ID",
    "Live Path",
    "Live on Site",
    "Activity Name",
    "Organization ID",
    "Organization Name",
    "Primary Category",
    "Subcategory",
    "Secondary Categories",
    "Activity Type",
    "Setting",
    "Age Minimum",
    "Age Maximum",
    "Grade Minimum",
    "Grade Maximum",
    "Drop-Off Allowed",
    "Adult Required",
    "Schedule Pattern",
    "Price Minimum",
    "Price Maximum",
    "Registration Requirement",
    "Registration URL",
    "Session Count",
    "Default Location ID",
    "Default Location Name",
    "Neighborhood",
    "Description",
    "Seasonal Tags",
    "Image URL",
    "Source URL",
    "Status",
    "Last Verified",
    "Notes",
  ]);

  // 5. Sessions tab (enriched with Activity Name, Org Name, Past flag)
  let liveSessionCount = 0;
  const sessionRows = sessions.map((s) => {
    const actId = String(s["Activity ID"] ?? "").trim();
    const act = activityById.get(actId);
    const orgId = String(act?.["Organization ID"] ?? "").trim();
    const past = isSessionPast(s as unknown as Session);
    if (!past) liveSessionCount++;
    return {
      "Session ID": s["Session ID"],
      "Activity ID": actId,
      "Activity Name": act?.["Activity Name"] ?? "",
      "Organization Name": orgNameById.get(orgId) ?? "",
      "Primary Category": act?.["Primary Category"] ?? "",
      "Past Session": past ? "Yes" : "No",
      ...s,
    };
  });
  const sessionHeaders = collectKeys(sessionRows, [
    "Session ID",
    "Activity ID",
    "Activity Name",
    "Organization Name",
    "Primary Category",
    "Past Session",
    "Session Name",
    "Location ID",
    "Schedule Pattern",
    "Start Date",
    "End Date",
    "Days of the Week",
    "Start Time",
    "End Time",
    "Minimum Age Override",
    "Maximum Age Override",
    "Price Amount",
    "Cost Structure",
    "Frequency",
    "Price Notes",
    "Availability",
    "Registration Opens",
    "Registration Closes",
    "Registration URL",
    "Description",
    "Status",
    "Source URL",
    "Last Verified",
    "Notes",
  ]);

  // 6. Incoming tab
  const incomingHeaders = collectKeys(incoming, [
    "Import ID",
    "Date Discovered",
    "Organization",
    "Activity Name",
    "Activity Type",
    "Category",
    "Description",
    "Minimum Age",
    "Maximum Age",
    "Date",
    "Start Time",
    "End Time",
    "Price",
    "Source URL",
    "Existing Activity ID",
    "Review Status",
    "Notes",
  ]);

  // Overview tab
  const exportedDate = new Date().toISOString().slice(0, 10);
  const overviewHeaders = [
    "Tab Name",
    "Source File",
    "Total Rows",
    "Live on Site",
    "What It Powers",
  ];
  const overviewRows = [
    {
      "Tab Name": "Organization Profiles",
      "Source File": "src/data/organization-profiles.json",
      "Total Rows": orgProfiles.length,
      "Live on Site": orgProfiles.length,
      "What It Powers":
        "Full place/organization pages (/organizations/[slug]) — hours, admission, amenities, kid-friendly features, hero photos, logos, descriptions.",
    },
    {
      "Tab Name": "Organizations",
      "Source File": "src/data/organizations.json",
      "Total Rows": organizations.length,
      "Live on Site": organizations.filter(
        (o) => String(o["Status"] ?? "Active").toLowerCase() !== "inactive"
      ).length,
      "What It Powers":
        "Master organization directory linked to activities and locations (websites, logos, contact info, org IDs).",
    },
    {
      "Tab Name": "Locations",
      "Source File": "src/data/locations.json",
      "Total Rows": locations.length,
      "Live on Site": locations.length,
      "What It Powers":
        "Physical venues, street addresses, cross streets, neighborhoods, map pins, and location-level details.",
    },
    {
      "Tab Name": "Activities",
      "Source File": "src/data/activities.json",
      "Total Rows": activities.length,
      "Live on Site": liveActivityIds.size,
      "What It Powers":
        "Classes, camps, drop-ins, events, and ongoing attractions (/activities/[id]). Past one-off/ended activities are automatically hidden on the site.",
    },
    {
      "Tab Name": "Sessions",
      "Source File": "src/data/sessions.json",
      "Total Rows": sessions.length,
      "Live on Site": liveSessionCount,
      "What It Powers":
        "Individual schedules, dates, times, and pricing attached to each activity.",
    },
    {
      "Tab Name": "Incoming",
      "Source File": "src/data/incoming.json",
      "Total Rows": incoming.length,
      "Live on Site": incoming.length,
      "What It Powers":
        "Staged/discovered events and incoming items pending or after review.",
    },
    {
      "Tab Name": "Exported On",
      "Source File": exportedDate,
      "Total Rows": "",
      "Live on Site": "",
      "What It Powers":
        "Generated directly from src/data/*.json via `npm run export-master`.",
    },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildWorksheet(overviewHeaders, overviewRows), "Overview");
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(profileHeaders, profileRows),
    "Organization Profiles"
  );
  XLSX.utils.book_append_sheet(wb, buildWorksheet(orgHeaders, orgRows), "Organizations");
  XLSX.utils.book_append_sheet(wb, buildWorksheet(locationHeaders, locationRows), "Locations");
  XLSX.utils.book_append_sheet(wb, buildWorksheet(activityHeaders, activityRows), "Activities");
  XLSX.utils.book_append_sheet(wb, buildWorksheet(sessionHeaders, sessionRows), "Sessions");
  XLSX.utils.book_append_sheet(wb, buildWorksheet(incomingHeaders, incoming), "Incoming");

  fs.mkdirSync(path.dirname(out), { recursive: true });
  XLSX.writeFile(wb, out, { compression: true });

  const stats = fs.statSync(out);
  console.log(`Exported master workbook -> ${out} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`  Organization Profiles: ${orgProfiles.length}`);
  console.log(`  Organizations:         ${organizations.length}`);
  console.log(`  Locations:             ${locations.length}`);
  console.log(`  Activities:            ${activities.length} (${liveActivityIds.size} live)`);
  console.log(`  Sessions:              ${sessions.length} (${liveSessionCount} live)`);
  console.log(`  Incoming:              ${incoming.length}`);
}

main();
