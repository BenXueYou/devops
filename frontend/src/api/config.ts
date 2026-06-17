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

export type ConfigArtifactStatus = "draft" | "published" | "deprecated";
export type ConfigPublishMode = "git" | "scp";

export interface ConfigArtifact {
  id: number;
  productId: number;
  type: "NGINX" | "I18N";
  env: string;
  version: string;
  name: string;
  status: ConfigArtifactStatus;
  description: string;
  defaultLocale?: string | null;
  outputFormat: "flat" | "nested";
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConfigArtifactFile {
  id: number;
  artifactId: number;
  filePath: string;
  fileName: string;
  contentType: string;
  content: string;
  contentHash: string;
  sort: number;
}

export interface ConfigI18nEntry {
  id?: number;
  artifactId?: number;
  key: string;
  namespace?: string;
  module?: string;
  description?: string;
  enabled: boolean;
  values: Record<string, string>;
}

export interface PublishTargetPayload {
  mode: ConfigPublishMode;
  repoUrl?: string;
  branch?: string;
  filePath?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
  username?: string;
  password?: string;
  fallbackToDefault?: boolean;
}

export interface PublishDefaults {
  mode?: ConfigPublishMode;
  repoUrl?: string;
  branch?: string;
  filePath?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
  username?: string;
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

export async function getConfigPublishDefaults(type: "nginx" | "i18n") {
  return http.get<ApiEnvelope<PublishDefaults>>(`/config/publish/defaults?type=${type}`);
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

export async function getNginxArtifacts(params?: { productId?: number | null; env?: string; version?: string }) {
  return http.get<ApiEnvelope<ConfigArtifact[]>>("/config/nginx", { params });
}

export async function importNginxArtifact(payload: {
  productId: number;
  env: string;
  version: string;
  name?: string;
  description?: string;
  files: Array<{ filePath: string; content: string }>;
}) {
  return http.post<ApiEnvelope<{ artifact: ConfigArtifact; files: ConfigArtifactFile[] }>>("/config/nginx/import", payload);
}

export async function getNginxArtifact(id: number) {
  return http.get<ApiEnvelope<{ artifact: ConfigArtifact; files: ConfigArtifactFile[] }>>(`/config/nginx/${id}`);
}

export async function updateNginxArtifact(
  id: number,
  payload: { name?: string; description?: string; files: Array<{ id?: number; filePath: string; content: string }> },
) {
  return http.put<ApiEnvelope<{ artifact: ConfigArtifact; files: ConfigArtifactFile[] }>>(`/config/nginx/${id}`, payload);
}

export async function validateNginxArtifact(id: number) {
  return http.post<ApiEnvelope<{ valid: boolean; errors: Array<{ filePath?: string; line?: number; column?: number; message: string; severity: "error" | "warning" }> }>>(`/config/nginx/${id}/validate`);
}

export async function exportNginxArtifact(id: number) {
  return http.get(`/config/nginx/${id}/export`, { responseType: "blob" });
}

export async function publishNginxArtifact(id: number, payload: PublishTargetPayload) {
  return http.post(`/config/nginx/${id}/publish`, payload);
}

export async function getI18nArtifacts(params?: { productId?: number | null; env?: string; version?: string }) {
  return http.get<ApiEnvelope<ConfigArtifact[]>>("/config/i18n", { params });
}

export async function importI18nArtifact(payload: {
  productId: number;
  env: string;
  version: string;
  name?: string;
  description?: string;
  defaultLocale?: string;
  outputFormat?: "flat" | "nested";
  files: Array<{ locale: string; content: string }>;
}) {
  return http.post<ApiEnvelope<{ artifact: ConfigArtifact; entries: ConfigI18nEntry[]; locales: string[] }>>("/config/i18n/import", payload);
}

export async function getI18nArtifact(id: number) {
  return http.get<ApiEnvelope<{ artifact: ConfigArtifact; entries: ConfigI18nEntry[]; locales: string[] }>>(`/config/i18n/${id}`);
}

export async function updateI18nArtifact(id: number, payload: {
  name?: string;
  description?: string;
  defaultLocale?: string;
  outputFormat?: "flat" | "nested";
  entries: ConfigI18nEntry[];
}) {
  return http.put<ApiEnvelope<{ artifact: ConfigArtifact; entries: ConfigI18nEntry[]; locales: string[] }>>(`/config/i18n/${id}`, payload);
}

export async function previewI18nArtifact(id: number, payload: { locale?: string; outputFormat?: "flat" | "nested"; fallbackToDefault?: boolean }) {
  return http.post<ApiEnvelope<{ locale: string; content: unknown; jsonText: string }>>(`/config/i18n/${id}/preview`, payload);
}

export async function exportI18nArtifact(id: number, params?: { locale?: string; format?: "json" | "zip" | "excel" }) {
  return http.get(`/config/i18n/${id}/export`, { params, responseType: "blob" });
}

export async function publishI18nArtifact(id: number, payload: PublishTargetPayload) {
  return http.post(`/config/i18n/${id}/publish`, payload);
}
