"use server";

import {db }from "@/lib/db";
import { REST_METHOD } from "@prisma/client";
import { interpolateEnvironmentVariables } from "@/modules/environments/variables";
import type { EnvironmentValues } from "@/modules/environments/types";
import { NotFoundError } from "@/lib/error-handler/errors";
import { requireUser } from "@/modules/authentication/actions";
import { requireWorkspaceRole, type WorkspaceRole } from "@/modules/workspace/actions/access";
import { env } from "@/lib/env";
import { SafeHttpRequestError, safeHttpRequest } from "./safe-http";

export type RequestInput = {
  collectionId?: string;
  name: string;
  method: REST_METHOD;
  url: string;
  body?: string;
  headers?: string;
  parameters?: string;
};

const toJsonValue = (value?: string) => {
  if (!value) return undefined;
  try { return JSON.parse(value); } catch { return value; }
};

async function requireRequestRole(requestId: string, minRole: WorkspaceRole) {
  const request = await db.request.findUnique({
    where: { id: requestId },
    select: { collection: { select: { workspaceId: true } } },
  });
  if (!request) throw new NotFoundError("Request not found");
  await requireWorkspaceRole(request.collection.workspaceId, minRole);
}

async function requireCollectionRole(collectionId: string, minRole: WorkspaceRole) {
  const collection = await db.collection.findUnique({
    where: { id: collectionId },
    select: { workspaceId: true },
  });
  if (!collection) throw new NotFoundError("Collection not found");
  await requireWorkspaceRole(collection.workspaceId, minRole);
}

export const addRequestToCollection = async (collectionId: string, value: RequestInput) => {
  await requireCollectionRole(collectionId, "EDITOR");
  return db.request.create({
    data: {
      collectionId,
      name: value.name,
      method: value.method,
      url: value.url,
      body: toJsonValue(value.body),
      headers: value.headers ? JSON.parse(value.headers) : undefined,
      parameters: value.parameters ? JSON.parse(value.parameters) : undefined,
    },
  });
};

export const saveRequest = async (id: string, value: RequestInput) => {
  await requireRequestRole(id, "EDITOR");
  if (value.collectionId) {
    await requireCollectionRole(value.collectionId, "EDITOR");
  }

  return db.request.update({
    where: { id },
    data: {
      ...(value.collectionId ? { collectionId: value.collectionId } : {}),
      name: value.name,
      method: value.method,
      url: value.url,
      body: toJsonValue(value.body),
      headers: value.headers ? JSON.parse(value.headers) : undefined,
      parameters: value.parameters ? JSON.parse(value.parameters) : undefined,
    },
  });
};

export const getAllRequestFromCollection = async (collectionId: string) => {
  await requireCollectionRole(collectionId, "VIEWER");
  return db.request.findMany({
    where: { collectionId },
    orderBy: { updatedAt: "desc" },
  });
};

export async function getRequestHistory(workspaceId: string) {
  await requireWorkspaceRole(workspaceId, "VIEWER");
  const runs = await db.requestRun.findMany({
    where: { request: { collection: { workspaceId } } },
    include: {
      request: {
        select: {
          id: true,
          name: true,
          method: true,
          url: true,
          body: true,
          headers: true,
          parameters: true,
          collectionId: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return runs.map((run) => ({
    ...run,
    headers: run.headers && typeof run.headers === "object" && !Array.isArray(run.headers)
      ? Object.fromEntries(Object.entries(run.headers).map(([key, value]) => [key, String(value)]))
      : {},
  }));
}

async function sendRequest(requestData: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  params?: Record<string, string | string[]>;
  body?: string;
}) {
  const body = requestData.method.toUpperCase() === "GET" ? undefined : requestData.body;
  const headers = { ...(requestData.headers ?? {}) };
  if (body && !Object.keys(headers).some((key) => key.toLowerCase() === "content-type")) {
    try {
      JSON.parse(body);
      headers["content-type"] = "application/json";
    } catch {
      // Non-JSON request bodies keep the caller's selected content type.
    }
  }

  const started = performance.now();
  try {
    const response = await safeHttpRequest({
      method: requestData.method,
      url: requestData.url,
      headers,
      params: requestData.params,
      body,
    }, env.ALLOW_PRIVATE_NETWORK);
    const duration = Math.round(performance.now() - started);
    return {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      data: response.data,
      duration,
      size: response.size,
    };
  } catch (error) {
    return {
      error: error instanceof SafeHttpRequestError ? error.message : "The request failed.",
      duration: Math.round(performance.now() - started),
    };
  }
}

export async function runDirect(requestData: {
  method: REST_METHOD;
  url: string;
  headers?: Record<string, string>;
  parameters?: Record<string, string | string[]>;
  body?: string;
  requestId?: string;
  environmentValues?: EnvironmentValues;
}) {
  await requireUser();
  if (requestData.requestId) {
    await requireRequestRole(requestData.requestId, "EDITOR");
  }

  const missingVariables = new Set<string>();
  const interpolate = (value: string) => {
    const result = interpolateEnvironmentVariables(value, requestData.environmentValues);
    result.missing.forEach((name) => missingVariables.add(name));
    return result.value;
  };
  const url = interpolate(requestData.url);
  const headers = Object.fromEntries(
    Object.entries(requestData.headers ?? {}).map(([key, value]) => [interpolate(key), interpolate(value)]),
  );
  const parameters = Object.fromEntries(
    Object.entries(requestData.parameters ?? {}).map(([key, value]) => [
      interpolate(key),
      Array.isArray(value) ? value.map(interpolate) : interpolate(value),
    ]),
  );
  const body = requestData.body === undefined ? undefined : interpolate(requestData.body);
  const result = missingVariables.size > 0
    ? {
        error: `Environment variables not found: ${[...missingVariables].join(", ")}`,
        duration: 0,
      }
    : await sendRequest({
        method: requestData.method,
        url,
        headers,
        params: parameters,
        body,
      });
  const requestRun = {
    status: "status" in result ? result.status : 0,
    statusText: "statusText" in result ? result.statusText : "Error",
    headers: "headers" in result ? result.headers : {},
    body: "data" in result
      ? typeof result.data === "string" ? result.data : JSON.stringify(result.data)
      : "error" in result ? result.error : null,
    durationMs: result.duration,
  };
  const savedRun = requestData.requestId
    ? await db.requestRun.create({
        data: {
          requestId: requestData.requestId,
          status: requestRun.status ?? 0,
          statusText: requestRun.statusText,
          headers: requestRun.headers,
          body: requestRun.body,
          durationMs: requestRun.durationMs,
        },
      })
    : null;

  return {
    success: "status" in result && (result.status ?? 0) >= 200 && (result.status ?? 0) < 400,
    requestRun: {
      ...requestRun,
      id: savedRun?.id ?? crypto.randomUUID(),
      createdAt: savedRun?.createdAt.toISOString() ?? new Date().toISOString(),
    },
    result,
  };
}