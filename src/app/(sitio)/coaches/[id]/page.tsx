import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProfileView, profileMetadata } from "@/components/site/profile-view";
import { getPublicProfile } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/coaches/[id]">): Promise<Metadata> {
  const p = await getPublicProfile((await params).id);
  return profileMetadata(p?.is_coach ? p : null, "coach");
}

export default function CoachPage({ params }: PageProps<"/coaches/[id]">) {
  return (
    <>
      <Link href="/coaches" className="text-sm text-muted hover:text-fg">
        ← Coaches
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <CoachDetail params={params} />
      </Suspense>
    </>
  );
}

async function CoachDetail({ params }: { params: PageProps<"/coaches/[id]">["params"] }) {
  const p = await getPublicProfile((await params).id);
  if (!p?.is_coach) notFound();
  return <ProfileView profile={p} />;
}
