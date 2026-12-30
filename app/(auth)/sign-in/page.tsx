import { redirect } from "next/navigation";
import { currentUser } from "@/modules/authentication/actions";
import { getInternalReturnPath } from "@/lib/auth-redirect";
import SignInForm from "./sign-in-form";

type SignInPageProps = {
  searchParams: Promise<{ callbackURL?: string | string[] }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { callbackURL: requestedCallback } = await searchParams;
  const callbackURL = getInternalReturnPath(requestedCallback);
  if (await currentUser()) redirect(callbackURL);

  return <SignInForm callbackURL={callbackURL} />;
}
