"use client";

import { Unplug } from "lucide-react";
import SearchBar from "./search-btn";
import UserButton from "@/modules/authentication/components/user-button";
import InviteMember from "./invite-member";
import WorkSpace from "./workspace";
import type { UserProps, WorkspaceProps } from "../types";

interface Props {
  user: UserProps | null;
  workspace: WorkspaceProps | null;
}

const Header = ({ user, workspace }: Props) => {
  return (
    <header className="grid grid-cols-5 grid-rows-1 gap-2 overflow-x-auto overflow-hidden border-b border-zinc-800 bg-zinc-950 p-2 text-zinc-100">
      <div className="col-span-2 flex items-center justify-between space-x-2 hover:cursor-pointer hover:opacity-80 ml-4">
        <Unplug size={28} className="text-indigo-400" />
      </div>

      <div className="col-span-1 flex items-center justify-between space-x-2">
        <div
          className="border-animation relative p-px rounded flex-1 self-stretch overflow-hidden flex items-center justify-center"
          aria-hidden="true"
        >
          <SearchBar />
        </div>
      </div>

      <div className="col-span-2 flex items-center justify-end space-x-2 hover:cursor-pointer hover:opacity-80">
        <InviteMember />
        {user && <WorkSpace workspace={workspace} />}
        <UserButton user={user} />
      </div>
    </header>
  );
};

export default Header;
