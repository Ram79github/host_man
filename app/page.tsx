import { Suspense } from "react";
import { currentUser } from "./modules/authentication/actions/components/actions";
import UserButton from "./modules/components/user-button";

async function HomeContent() {
  const user = await currentUser();
  return <UserButton user={user} />;
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-between p-24">
      <Suspense
        fallback={
          <div
            className="h-10 w-10 animate-pulse rounded-full bg-muted"
            aria-hidden="true"
          />
        }
      >
        <HomeContent />
      </Suspense>
    </div>
  );
}
