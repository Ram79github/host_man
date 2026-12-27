"use server";

import {db }from "@/lib/db";
import axios, { AxiosRequestConfig } from "axios";
import { REST_METHOD } from "@prisma/client";

type CreateWebSocketPresetInput = {
  name: string;
  url: string;
  protocols?: any[];
  params?: any[];
  workspaceId: string;
};

type UpdateWebSocketPresetInput = {
  name: string;
  url: string;
  protocols?: any[];
  params?: any[];
};

type SaveWebSocketMessageInput = {
  presetId: string;
  connectionId: string;
  direction: any;
  payload: any;
  size: number;
  meta?: any;
};


export const getWebSocketPresets = async (workspaceId: string) => {
  return await db.webSocketPreset.findMany({
    where: { workspaceId },
    include: {
      websocketMessages: {
        orderBy: { timestamp: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
};


export const createWebSocketPreset = async (data: CreateWebSocketPresetInput) => {
  return await db.webSocketPreset.create({
    data: {
      name: data.name,
      url: data.url,
      protocols: data.protocols ?? [],
      params: data.params ?? [],
      workspaceId: data.workspaceId,
    },
  });
};

export const updateWebSocketPreset = async (
  presetId: string,
  data: UpdateWebSocketPresetInput
) => {
  return await db.webSocketPreset.update({
    where: { id: presetId },
    data:{
      name: data.name,
      url: data.url,
      protocols: data.protocols ?? [],
      params: data.params ?? [],
    },
  });
};


export const saveWebSocketMessage = async (data: SaveWebSocketMessageInput) => {
  return await db.websocketMessage.create({
    data: {
      presetId: data.presetId,
      connectionId: data.connectionId,
      direction: data.direction,
      payload: data.payload,
      size: data.size,
      meta: data.meta!,
    },
  });
};


export const getWebSocketMessages = async (presetId: string) => {
  return await db.websocketMessage.findMany({
    where: { presetId },
    orderBy: { timestamp: "asc" },
  });
};

export type RequestInput = {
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

export const addRequestToCollection = async (collectionId: string, value: RequestInput) => {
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
  return db.request.update({
    where: { id },
    data: {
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
  return db.request.findMany({
    where: { collectionId },
    orderBy: { updatedAt: "desc" },
  });
};

export async function sendRequest(requestData: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  body?: string;
}) {
  let body: unknown = requestData.body;
  if (requestData.body) {
    try { body = JSON.parse(requestData.body); } catch { body = requestData.body; }
  }

  const config: AxiosRequestConfig = {
    method: requestData.method,
    url: requestData.url,
    headers: requestData.headers,
    params: requestData.params,
    data: body,
    validateStatus: () => true,
  };

  const started = performance.now();
  try {
    const response = await axios(config);
    const duration = Math.round(performance.now() - started);
    const size = response.headers["content-length"]
      ? Number(response.headers["content-length"])
      : new TextEncoder().encode(JSON.stringify(response.data)).length;
    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(Object.entries(response.headers).map(([key, value]) => [key, String(value)])),
      data: response.data,
      duration,
      size,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Request failed",
      duration: Math.round(performance.now() - started),
    };
  }
}

export async function runDirect(requestData: {
  method: REST_METHOD;
  url: string;
  headers?: Record<string, string>;
  parameters?: Record<string, string>;
  body?: string;
}) {
  const result = await sendRequest({
    method: requestData.method,
    url: requestData.url,
    headers: requestData.headers,
    params: requestData.parameters,
    body: requestData.body,
  });
  return {
    success: !("error" in result),
    requestRun: {
      id: crypto.randomUUID(),
      status: "status" in result ? result.status : 0,
      statusText: "statusText" in result ? result.statusText : "Error",
      headers: "headers" in result ? result.headers : {},
      body: "data" in result
        ? typeof result.data === "string" ? result.data : JSON.stringify(result.data)
        : "error" in result ? result.error : null,
      durationMs: result.duration,
      createdAt: new Date().toISOString(),
    },
    result,
  };
}