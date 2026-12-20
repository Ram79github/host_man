import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../lib/auth";

type Props = {
  children: ReactNode;
};

async function AuthGuard({ children }: Props) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/");
  }

  return children;
}

export default function AuthLayout({ children }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AuthGuard>{children}</AuthGuard>
    </Suspense>
  );
}