import request from "./request";

export function getWorkspaceList() {
  return request.get("/workspace/list");
}

export function createWorkspace(payload: {
  name: string;
  projects: Array<{ name: string; branch: string }>;
}) {
  return request.post("/workspace/create", payload);
}
