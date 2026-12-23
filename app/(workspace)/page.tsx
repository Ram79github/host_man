import { Suspense } from "react";
import { currentUser } from "@/modules/authentication/actions";
import UserButton from "@/modules/authentication/components/user-button";

async function HomeContent() {
  const user = await currentUser();
  return <UserButton user={user} />;
}

export default function WorkspacePage() {
  return (
    <main className="flex min-h-screen items-center justify-between p-24">
      <Suspense
        fallback={
          <div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
        }
      >
        <HomeContent />
      </Suspense>
    </main>
  );
}
