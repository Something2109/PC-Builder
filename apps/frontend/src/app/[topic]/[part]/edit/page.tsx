import { Payload } from "@pc-builder/shared/API";
import { Summary } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import { notFound, redirect } from "next/navigation";

import { verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";
import { loginHref } from "@/utils/redirect";

export default async function PartTopicEditPage({
  params,
}: {
  params: Promise<{ topic: string; part: string }>;
}) {
  const { topic, part } = await params;

  // Protect the route first - verify role
  const user = await verifyToken();
  if (!user || !EditorRoles.includes(user.role)) {
    redirect(loginHref(`/${topic}/${part}/edit`));
  }

  // Fetch articles matching the topic and part
  const query = new URLSearchParams({ topic, part });
  const response = await fetch(getBackendUrl(`/api/article?${query}`), {
    cache: "no-store",
  });

  if (!response.ok) return notFound();

  const { list: articleSummaries } = (await response.json()) as Payload<Summary>;

  if (articleSummaries.length > 0) {
    // If article(s) exist, redirect to editing the first one found
    const targetArticle = articleSummaries[0];
    redirect(`/article/${targetArticle.id}/edit`);
  } else {
    // If no article exists, redirect to creation page with pre-filled parameters
    redirect(`/article/new?topic=${encodeURIComponent(topic)}&part=${encodeURIComponent(part)}`);
  }
}
