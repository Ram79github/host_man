"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcceptWorkspaceInvite } from "@/modules/invites/hooks/invites";
import type { WorkspaceInvitePreview, WorkspaceInviteStatus } from "@/modules/invites";

const inviteMessages: Record<WorkspaceInviteStatus, string> = {
  invalid: "This invitation link is invalid or has already been used.",
  expired: "This invitation has expired. Ask a workspace admin for a new invite.",
  "already-member": "You're already a member of this workspace.",
  valid: "Review the invitation and accept to join the workspace.",
  accepted: "Invitation accepted. You can now access the workspace.",
};

export default function InviteConfirmation({
  token,
  preview,
}: {
  token: string;
  preview: WorkspaceInvitePreview;
}) {
  const router = useRouter();
  const acceptInvite = useAcceptWorkspaceInvite();
  const [status, setStatus] = useState<WorkspaceInviteStatus>(preview.status);
  const [workspaceName, setWorkspaceName] = useState(preview.workspaceName);
  const [actionError, setActionError] = useState("");

  const accept = async () => {
    setActionError("");
    try {
      const result = await acceptInvite.mutateAsync(token);
      setStatus(result.status);
      setWorkspaceName(result.workspaceName ?? workspaceName);
    } catch {
      setActionError("Could not accept this invitation. Please try again.");
    }
  };

  const signInToAccept = () => {
    const invitePath = `/invite/${encodeURIComponent(token)}`;
    router.push(`/sign-in?callbackURL=${encodeURIComponent(invitePath)}`);
  };

  return (
    <section className="w-full max-w-md rounded-xl border p-6">
      <h1 className="text-xl font-semibold">Workspace invitation</h1>
      {workspaceName && <p className="mt-2 text-sm">Workspace: {workspaceName}</p>}
      <p className="mt-3 text-sm text-muted-foreground">{inviteMessages[status]}</p>
      {actionError && <p role="alert" className="mt-3 text-sm text-red-400">{actionError}</p>}

      {status === "valid" && (
        preview.isAuthenticated
          ? (
            <Button className="mt-5" onClick={accept} disabled={acceptInvite.isPending}>
              {acceptInvite.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {acceptInvite.isPending ? "Accepting..." : "Accept invitation"}
            </Button>
          )
          : <Button className="mt-5" onClick={signInToAccept}>Sign in to accept</Button>
      )}
      {status === "accepted" && (
        <Button className="mt-5" onClick={() => router.push("/")}>Continue to Hostman</Button>
      )}
    </section>
  );
}
