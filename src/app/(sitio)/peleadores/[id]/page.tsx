import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProfileView, profileMetadata } from "@/components/site/profile-view";
import { getPublicProfile } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/peleadores/[id]">): Promise<Metadata> {
  const p = await getPublicProfile((await params).id);
  return profileMetadata(p?.is_fighter ? p : null, "fighter");
}

export default function FighterPage({ params }: PageProps<"/peleadores/[id]">) {
  return (
    <>
      <Link href="/peleadores" className="text-sm text-muted hover:text-fg">
        ← Peleadores
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <FighterDetail params={params} />
      </Suspense>
    </>
  );
}

async function FighterDetail({ params }: { params: PageProps<"/peleadores/[id]">["params"] }) {
  const p = await getPublicProfile((await params).id);
  if (!p?.is_fighter) notFound();
  return <ProfileView profile={p} />;
}
