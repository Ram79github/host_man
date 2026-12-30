CREATE TYPE "DIRECTION" AS ENUM ('INCOMING', 'OUTGOING');

CREATE TABLE "WebSocketPreset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "protocols" JSONB,
    "params" JSONB,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebSocketPreset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsocketMessage" (
    "id" TEXT NOT NULL,
    "presetId" TEXT,
    "connectionId" TEXT,
    "direction" "DIRECTION" NOT NULL DEFAULT 'INCOMING',
    "payload" TEXT,
    "size" INTEGER,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "meta" JSONB,

    CONSTRAINT "WebsocketMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WebSocketPreset_workspaceId_createdAt_idx" ON "WebSocketPreset"("workspaceId", "createdAt");
CREATE INDEX "WebsocketMessage_presetId_timestamp_idx" ON "WebsocketMessage"("presetId", "timestamp");
CREATE INDEX "WebsocketMessage_connectionId_idx" ON "WebsocketMessage"("connectionId");

ALTER TABLE "WebSocketPreset"
ADD CONSTRAINT "WebSocketPreset_workspaceId_fkey"
FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebsocketMessage"
ADD CONSTRAINT "WebsocketMessage_presetId_fkey"
FOREIGN KEY ("presetId") REFERENCES "WebSocketPreset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
