import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Afterschool browse redirects to the activities calendar with type filter. */
export default async function AfterschoolPage({ searchParams }: Props) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      for (const v of value) qs.append(key, v);
    } else {
      qs.set(key, value);
    }
  }
  if (!qs.has("type")) {
    qs.set("type", "Afterschool Program");
  }
  qs.set("looking", qs.get("looking") ?? "activities");
  const query = qs.toString();
  redirect(
    query
      ? `/activities?${query}`
      : "/activities?type=Afterschool%20Program&looking=activities"
  );
}
