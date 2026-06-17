import http, { unwrapApiData } from "@/api/http";
import type { ConfigMenuItem } from "@/types/config";
import type { ApiEnvelope, ConfigProduct, MenuConfigVersion, MenuType } from "@/views/config/types";

type MenuContext = {
  productId?: number | null;
  versionId?: number | null;
};

export interface PublishMenuDefaults {
  repoUrl: string;
  branch: string;
  filePath: string;
  username?: string;
}

export interface PublishMenuVersionPayload {
  repoUrl?: string;
  branch?: string;
  filePath?: string;
  username?: string;
  password?: string;
}

function contextPath(context?: MenuContext) {
  if (context?.productId && context?.versionId) {
    return `/config/products/${context.productId}/versions/${context.versionId}`;
  }
  return "/config";
}

export async function getProducts() {
  return http.get<{ code: number; message: string; data: ConfigProduct[] }>("/config/products");
}

export async function createProduct(payload: { code: string; name: string; description?: string; enabled?: boolean }) {
  return http.post("/config/products", payload);
}

export async function updateProduct(
  id: number,
  payload: { code?: string; name?: string; description?: string; enabled?: boolean },
) {
  return http.put(`/config/products/${id}`, payload);
}

export async function deleteProduct(id: number) {
  return http.delete(`/config/products/${id}`);
}

export async function getVersions(productId: number) {
  return http.get<{ code: number; message: string; data: MenuConfigVersion[] }>(`/config/products/${productId}/versions`);
}

export async function createVersion(
  productId: number,
  payload: { version: string; name: string; isDefault?: boolean },
) {
  return http.post(`/config/products/${productId}/versions`, payload);
}

export async function updateVersion(
  versionId: number,
  payload: { version?: string; name?: string; status?: MenuConfigVersion["status"] },
) {
  return http.put(`/config/versions/${versionId}`, payload);
}

export async function deleteVersion(versionId: number) {
  return http.delete(`/config/versions/${versionId}`);
}

export async function copyVersion(versionId: number, payload: { version: string; name: string }) {
  return http.post(`/config/versions/${versionId}/copy`, payload);
}

export async function getPublishDefaults() {
  return http.get<ApiEnvelope<PublishMenuDefaults>>("/config/publish/defaults");
}

export async function publishVersion(versionId: number, payload: PublishMenuVersionPayload) {
  return http.post(`/config/versions/${versionId}/publish`, payload);
}

export async function setDefaultVersion(versionId: number) {
  return http.post(`/config/versions/${versionId}/set-default`);
}

export async function deprecateVersion(versionId: number) {
  return http.post(`/config/versions/${versionId}/deprecate`);
}

export async function getMenuTree(context?: MenuContext) {
  return http.get(`${contextPath(context)}/tree`);
}

export async function getMenuList(context?: MenuContext) {
  return http.get(`${contextPath(context)}/list`);
}

export async function createMenu(payload: {
  title: string;
  type: MenuType;
  appId?: string;
  appName?: string;
  path?: string;
  permissionCode?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
  enabled?: boolean;
}, context?: MenuContext) {
  return http.post(`${contextPath(context)}/create`, payload);
}

export async function updateMenu(payload: {
  id: number;
  title?: string;
  type?: MenuType;
  appId?: string;
  appName?: string;
  path?: string;
  permissionCode?: string;
  icon?: string;
  sort?: number;
  parentId?: number;
  enabled?: boolean;
}, context?: MenuContext) {
  return http.put(`${contextPath(context)}/update`, payload);
}

export async function deleteMenu(id: number, context?: MenuContext) {
  return http.delete(`${contextPath(context)}/delete`, { data: { id } });
}

export async function exportMenuJson(context?: MenuContext) {
  return http.get(`${contextPath(context)}/export/json`, { responseType: "blob" });
}

export async function importMenuJson(payload: unknown, context?: MenuContext) {
  return http.post(`${contextPath(context)}/import/json`, payload);
}

export async function exportMenuExcel(context?: MenuContext) {
  return http.get(`${contextPath(context)}/export/excel`, { responseType: "blob" });
}

export async function getConfigMenus(): Promise<ConfigMenuItem[]> {
  const { data } = await http.get<ConfigMenuItem[] | { code: number; message: string; data: ConfigMenuItem[] }>(
    "/config/list",
  );
  return unwrapApiData(data);
}
