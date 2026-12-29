import type {
  EnrichedActivity,
  Location,
  Organization,
  Session,
} from "@/types";

function compact<T extends Record<string, unknown>>(value: T): T {
  const next: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item !== null && item !== undefined && item !== "") next[key] = item;
  }
  return next as T;
}

/** Fields the browse cards and client filters actually read. */
function toClientSession(session: Session): Session {
  return compact({
    "Session ID": session["Session ID"],
    "Activity ID": session["Activity ID"],
    "Location ID": session["Location ID"],
    "Session Name": session["Session Name"],
    "Start Date": session["Start Date"],
    "End Date": session["End Date"],
    "Start Time": session["Start Time"],
    "End Time": session["End Time"],
    "Days of the Week": session["Days of the Week"],
    "Schedule Pattern": session["Schedule Pattern"],
    "Minimum Age Override": session["Minimum Age Override"],
    "Maximum Age Override": session["Maximum Age Override"],
    "Price Amount": session["Price Amount"],
    "Cost Structure": session["Cost Structure"],
    Frequency: session.Frequency,
    "Price Notes": session["Price Notes"],
    Availability: session.Availability,
    "Registration URL": session["Registration URL"],
    "Source URL": session["Source URL"],
    Notes: session.Notes,
    "Option Label": session["Option Label"],
  }) as Session;
}

function toClientOrganization(
  organization: Organization | undefined
): Organization | undefined {
  if (!organization) return undefined;
  return compact({
    "Organization ID": organization["Organization ID"],
    "Organization Name": organization["Organization Name"],
    "Organization Type": organization["Organization Type"],
    Description: organization.Description,
    Website: organization.Website,
    "Logo URL": organization["Logo URL"],
    Status: organization.Status,
    Notes: organization.Notes,
  }) as Organization;
}

function toClientLocation(location: Location | undefined): Location | undefined {
  if (!location) return undefined;
  return compact({
    "Location ID": location["Location ID"],
    "Location Name": location["Location Name"],
    "Organization ID": location["Organization ID"],
    "Venue Type": location["Venue Type"],
    Description: location.Description,
    "Street Address": location["Street Address"],
    "Cross Streets": location["Cross Streets"],
    Neighborhood: location.Neighborhood,
    Borough: location.Borough,
    "Zip Code": location["Zip Code"],
    Website: location.Website,
    Setting: location.Setting,
    "Minimum Age": location["Minimum Age"],
    "Maximum Age": location["Maximum Age"],
    "Amenities/Accessibility": location["Amenities/Accessibility"],
    "Kid Friendly Features": location["Kid Friendly Features"],
    "Image URL": location["Image URL"],
    Status: location.Status,
  }) as Location;
}

/** Shrink catalog props before they cross into a Client Component. */
export function toClientActivities(
  activities: EnrichedActivity[]
): EnrichedActivity[] {
  return activities.map((activity) => {
    const slim = compact({
      ...activity,
      organization: toClientOrganization(activity.organization),
      location: toClientLocation(activity.location),
      sessions: (activity.sessions ?? []).map(toClientSession),
    }) as EnrichedActivity;
    return slim;
  });
}
