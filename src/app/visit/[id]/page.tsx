import { notFound, redirect } from "next/navigation";
import { activityDetailLayout } from "@/lib/activity-detail";
import { getActivityById, getEnrichedActivities } from "@/lib/data";
import { ActivityDetailView } from "@/app/activities/[id]/page";

interface Props {
  params: Promise<{ id: string }>;
}

export const revalidate = 3600;

export async function generateStaticParams() {
  return getEnrichedActivities()
    .filter((activity) => activityDetailLayout(activity) === "drop-in")
    .map((activity) => ({ id: activity["Activity ID"] }));
}

export default async function VisitDetailPage({ params }: Props) {
  const { id } = await params;
  const activity = getActivityById(id);
  if (!activity) notFound();
  if (activityDetailLayout(activity) !== "drop-in") {
    redirect(`/activities/${id}`);
  }
  return ActivityDetailView({ params });
}
