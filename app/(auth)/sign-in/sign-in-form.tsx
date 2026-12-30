"use client";

import Link from "next/link";
import { FaGithub, FaGoogle } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

export default function SignInForm({ callbackURL }: { callbackURL: string }) {
  return (
    <section className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-transparent">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-md">
        <Link href="/">
          <h1 className="text-2xl font-bold">Hostman</h1>
        </Link>
        <h2 className="mt-4 text-xl font-semibold">Sign in to Hostman</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back! Sign in to continue.
        </p>

        <div className="mt-6 grid gap-3">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signIn.social({ provider: "github", callbackURL })}
          >
            <FaGithub className="mr-2 h-4 w-4" />
            Sign in with GitHub
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signIn.social({ provider: "google", callbackURL })}
          >
            <FaGoogle className="mr-2 h-4 w-4" />
            Sign in with Google
          </Button>
        </div>
      </div>
    </section>
  );
}
