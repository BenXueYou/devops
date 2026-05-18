import request from "./request";

export interface GitlabInstance {
  id: number;
  name: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface GitlabProject {
  id: number;
  name: string;
  pathWithNamespace: string;
  defaultBranch: string;
  webUrl: string;
  lastActivityAt?: string;
}

export interface GitlabBranch {
  name: string;
  merged: boolean;
  protected: boolean;
  default: boolean;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export function getInstances() {
  return request.get("/gitlab/instances");
}

export function createInstance(payload: { name: string; url: string; token: string }) {
  return request.post("/gitlab/instances", payload);
}

export function updateInstance(payload: { id: number; name?: string; url?: string; token?: string }) {
  return request.put("/gitlab/instances", payload);
}

export function deleteInstance(id: number) {
  return request.delete("/gitlab/instances", { data: { id } });
}

export function testInstanceConnection(instanceId: number) {
  return request.get("/gitlab/instances/test", { params: { instanceId } });
}

export function getProjects(params: {
  instanceId: number;
  keyword?: string;
  page: number;
  pageSize: number;
}) {
  return request.get("/gitlab/projects", { params });
}

export function getBranches(params: {
  instanceId: number;
  projectId: number;
  keyword?: string;
  page: number;
  pageSize: number;
}) {
  return request.get("/gitlab/branches", { params });
}
