import { beforeEach, describe, expect, it, vi } from "vitest";
import { MEMBER_ROLE } from "@prisma/client";
import { db } from "@/lib/db";
import { AuthorizationError, NotFoundError } from "@/lib/error-handler/errors";
import { requireUser } from "@/modules/authentication/actions";
import { requireWorkspaceRole } from "./access";

vi.mock("@/lib/db", () => ({
  db: { workspace: { findUnique: vi.fn() } },
}));

vi.mock("@/modules/authentication/actions", () => ({
  requireUser: vi.fn(),
}));

const userId = "user-1";
const findWorkspace = vi.mocked(db.workspace.findUnique);
const mockRequireUser = vi.mocked(requireUser);

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireUser.mockResolvedValue({
    id: userId,
    email: "user@example.test",
    name: "Test User",
    image: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });
});

function mockWorkspace(ownerId: string, role?: MEMBER_ROLE) {
  findWorkspace.mockResolvedValue({
    ownerId,
    members: role ? [{ role }] : [],
  } as never);
}

describe("requireWorkspaceRole", () => {
  it("allows VIEWER to read but not edit", async () => {
    mockWorkspace("owner-1", MEMBER_ROLE.VIEWER);

    await expect(requireWorkspaceRole("workspace-1", "VIEWER")).resolves.toMatchObject({
      role: "VIEWER",
    });
    await expect(requireWorkspaceRole("workspace-1", "EDITOR")).rejects.toBeInstanceOf(
      AuthorizationError,
    );
  });

  it("allows EDITOR to edit but not administer", async () => {
    mockWorkspace("owner-1", MEMBER_ROLE.MEMBER);

    await expect(requireWorkspaceRole("workspace-1", "EDITOR")).resolves.toMatchObject({
      role: "EDITOR",
    });
    await expect(requireWorkspaceRole("workspace-1", "ADMIN")).rejects.toBeInstanceOf(
      AuthorizationError,
    );
  });

  it("treats the owner as ADMIN", async () => {
    mockWorkspace(userId);

    await expect(requireWorkspaceRole("workspace-1", "ADMIN")).resolves.toMatchObject({
      role: "ADMIN",
    });
  });

  it("does not grant access when the workspace or membership is missing", async () => {
    findWorkspace.mockResolvedValue(null);
    await expect(requireWorkspaceRole("missing", "VIEWER")).rejects.toBeInstanceOf(NotFoundError);

    mockWorkspace("owner-1");
    await expect(requireWorkspaceRole("workspace-1", "VIEWER")).rejects.toBeInstanceOf(NotFoundError);
  });
});
