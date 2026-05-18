import request from "./request";

export function getMenuTree() {
  return request.get("/config/tree");
}

export function getMenuList() {
  return request.get("/config/list");
}

export function createMenu(payload: {
  title: string;
  path: string;
  icon?: string;
  sort?: number;
  parentId?: number;
}) {
  return request.post("/config/create", payload);
}

export function updateMenu(payload: {
  id: number;
  title?: string;
  path?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
}) {
  return request.put("/config/update", payload);
}

export function deleteMenu(id: number) {
  return request.delete("/config/delete", { data: { id } });
}

export function exportMenuJson() {
  return request.get("/config/export/json", { responseType: "blob" });
}

export function exportMenuExcel() {
  return request.get("/config/export/excel", { responseType: "blob" });
}
