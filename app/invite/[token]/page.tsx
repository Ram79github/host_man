import { Suspense } from "react";

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

async function InviteContent({ params }: InvitePageProps) {
  const { token } = await params;

  return (
    <section className="w-full max-w-md rounded-xl border p-6">
      <h1 className="text-xl font-semibold">Workspace invitation</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Invitation: {token}
      </p>
    </section>
  );
}

export default function InvitePage({ params }: InvitePageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Suspense
        fallback={<div className="h-32 w-full max-w-md animate-pulse rounded-xl border" />}
      >
        <InviteContent params={params} />
      </Suspense>
    </main>
  );
}
