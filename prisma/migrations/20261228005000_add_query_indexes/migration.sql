CREATE INDEX "WorkspaceMember_workspaceId_userId_idx"
ON "WorkspaceMember"("workspaceId", "userId");

CREATE INDEX "Collection_workspaceId_createdAt_idx"
ON "Collection"("workspaceId", "createdAt");

CREATE INDEX "Request_collectionId_updatedAt_idx"
ON "Request"("collectionId", "updatedAt");

CREATE INDEX "RequestRun_requestId_createdAt_idx"
ON "RequestRun"("requestId", "createdAt");

CREATE INDEX "Environment_workspaceId_name_idx"
ON "Environment"("workspaceId", "name");
