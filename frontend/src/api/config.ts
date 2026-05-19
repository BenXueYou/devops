import http, { unwrapApiData } from "@/api/http";
import type { ConfigMenuItem } from "@/types/config";

export async function getMenuTree() {
  return http.get("/config/tree");
}

export async function getMenuList() {
  return http.get("/config/list");
}

export async function createMenu(payload: {
  title: string;
  path: string;
  icon?: string;
  sort?: number;
  parentId?: number;
}) {
  return http.post("/config/create", payload);
}

export async function updateMenu(payload: {
  id: number;
  title?: string;
  path?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
}) {
  return http.put("/config/update", payload);
}

export async function deleteMenu(id: number) {
  return http.delete("/config/delete", { data: { id } });
}

export async function exportMenuJson() {
  return http.get("/config/export/json", { responseType: "blob" });
}

export async function exportMenuExcel() {
  return http.get("/config/export/excel", { responseType: "blob" });
}

export async function getConfigMenus(): Promise<ConfigMenuItem[]> {
  const { data } = await http.get<ConfigMenuItem[] | { code: number; message: string; data: ConfigMenuItem[] }>(
    "/config/list",
  );
  return unwrapApiData(data);
}
