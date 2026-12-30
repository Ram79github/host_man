"use server";

import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/error-handler/errors";
import { requireWorkspaceRole, type WorkspaceRole } from "@/modules/workspace/actions/access";
import type { EnvironmentRecord, EnvironmentValues } from "./types";

function normalizeValues(value: unknown): EnvironmentValues {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Environment values must be key-value pairs");
  }

  const entries = Object.entries(value);
  if (entries.length > 200) throw new Error("An environment can contain at most 200 variables");

  const normalized: EnvironmentValues = {};
  for (const [rawKey, rawValue] of entries) {
    const key = rawKey.trim();
    if (
      !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(key) ||
      ["__proto__", "prototype", "constructor"].includes(key)
    ) {
      throw new Error(`Invalid environment variable name: ${rawKey}`);
    }
    if (typeof rawValue !== "string" || rawValue.length > 8192) {
      throw new Error(`Value for ${key} must be a string of at most 8192 characters`);
    }
    if (Object.hasOwn(normalized, key)) throw new Error(`Environment variable "${key}" is duplicated`);
    normalized[key] = rawValue;
  }
  return normalized;
}

function normalizeName(name: string) {
  const normalized = name.trim();
  if (!normalized) throw new Error("Environment name is required");
  if (normalized.length > 80) throw new Error("Environment name must be 80 characters or fewer");
  return normalized;
}

function toEnvironmentRecord(environment: {
  id: string;
  name: string;
  workspaceId: string;
  values: unknown;
}): EnvironmentRecord {
  return {
    id: environment.id,
    name: environment.name,
    workspaceId: environment.workspaceId,
    values: normalizeValues(environment.values),
  };
}

async function requireEnvironmentRole(
  environmentId: string,
  minRole: WorkspaceRole,
) {
  const environment = await db.environment.findUnique({
    where: { id: environmentId },
    select: { workspaceId: true },
  });
  if (!environment) throw new NotFoundError("Environment not found");
  await requireWorkspaceRole(environment.workspaceId, minRole);
}

export async function getEnvironments(workspaceId: string) {
  await requireWorkspaceRole(workspaceId, "VIEWER");
  const environments = await db.environment.findMany({
    where: { workspaceId },
    orderBy: { name: "asc" },
  });
  return environments.map(toEnvironmentRecord);
}

export async function createEnvironment(
  workspaceId: string,
  name: string,
  values: EnvironmentValues = {},
) {
  await requireWorkspaceRole(workspaceId, "EDITOR");
  const environment = await db.environment.create({
    data: {
      workspaceId,
      name: normalizeName(name),
      values: normalizeValues(values),
    },
  });
  return toEnvironmentRecord(environment);
}

export async function updateEnvironment(
  environmentId: string,
  name: string,
  values: EnvironmentValues,
) {
  await requireEnvironmentRole(environmentId, "EDITOR");
  const environment = await db.environment.update({
    where: { id: environmentId },
    data: {
      name: normalizeName(name),
      values: normalizeValues(values),
    },
  });
  return toEnvironmentRecord(environment);
}

export async function deleteEnvironment(environmentId: string) {
  await requireEnvironmentRole(environmentId, "ADMIN");
  return db.environment.delete({ where: { id: environmentId } });
}
