"use client";

import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

const InviteMember = () => (
  <Button
    aria-label="Invite member"
    className="border border-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20 text-emerald-400"
  >
    <UserPlus className="size-4" />
  </Button>
);

export default InviteMember;
