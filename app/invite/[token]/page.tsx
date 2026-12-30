import { getWorkspaceInvitePreview } from "@/modules/invites/actions";
import InviteConfirmation from "./invite-confirmation";

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;
  const preview = await getWorkspaceInvitePreview(token);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <InviteConfirmation token={token} preview={preview} />
    </main>
  );
}
