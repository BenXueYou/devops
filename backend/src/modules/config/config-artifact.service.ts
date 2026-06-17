import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { createHash } from "crypto";
import JSZip from "jszip";
import { Repository } from "typeorm";
import { ConfigArtifactEntity, ConfigArtifactType } from "./entities/config-artifact.entity";
import { ConfigArtifactFileEntity } from "./entities/config-artifact-file.entity";
import { ConfigI18nEntryEntity } from "./entities/config-i18n-entry.entity";
import { ConfigProductEntity } from "./entities/config-product.entity";
import { ConfigPublishRecordEntity } from "./entities/config-publish-record.entity";
import { ConfigPublishService, ConfigPublishTarget, PublishFile, PublishResult } from "./config-publish.service";

const DEFAULT_MAX_ARTIFACT_FILE_SIZE = 2 * 1024 * 1024;

export interface ImportNginxInput {
  productId: number;
  env: string;
  version: string;
  name?: string;
  description?: string;
  files: Array<{ filePath: string; content: string }>;
}

export interface UpdateNginxInput {
  name?: string;
  description?: string;
  files: Array<{ id?: number; filePath: string; content: string }>;
}

export interface ImportI18nInput {
  productId: number;
  env: string;
  version: string;
  name?: string;
  description?: string;
  defaultLocale?: string;
  outputFormat?: "flat" | "nested";
  conflictStrategy?: "replace" | "merge-overwrite" | "merge-new";
  files: Array<{ locale: string; content: string }>;
}

export interface UpdateI18nInput {
  name?: string;
  description?: string;
  defaultLocale?: string;
  outputFormat?: "flat" | "nested";
  entries: Array<{
    id?: number;
    key: string;
    namespace?: string;
    module?: string;
    description?: string;
    enabled?: boolean;
    values: Record<string, string>;
  }>;
}

@Injectable()
export class ConfigArtifactService {
  constructor(
    @InjectRepository(ConfigArtifactEntity)
    private readonly artifactRepository: Repository<ConfigArtifactEntity>,
    @InjectRepository(ConfigArtifactFileEntity)
    private readonly fileRepository: Repository<ConfigArtifactFileEntity>,
    @InjectRepository(ConfigI18nEntryEntity)
    private readonly i18nRepository: Repository<ConfigI18nEntryEntity>,
    @InjectRepository(ConfigProductEntity)
    private readonly productRepository: Repository<ConfigProductEntity>,
    @InjectRepository(ConfigPublishRecordEntity)
    private readonly publishRecordRepository: Repository<ConfigPublishRecordEntity>,
    private readonly publishService: ConfigPublishService,
  ) {}

  getPublishDefaults(type: ConfigArtifactType) {
    const defaults = { ...this.publishService.getDefaults(type) };
    delete defaults.password;
    return defaults;
  }

  async list(type: ConfigArtifactType, query: { productId?: number; env?: string; version?: string }) {
    const builder = this.artifactRepository.createQueryBuilder("artifact").where("artifact.type = :type", { type });
    if (query.productId) builder.andWhere("artifact.productId = :productId", { productId: query.productId });
    if (query.env) builder.andWhere("artifact.env = :env", { env: query.env });
    if (query.version) builder.andWhere("artifact.version = :version", { version: query.version });
    return builder.orderBy("artifact.updatedAt", "DESC").getMany();
  }

  async getNginx(id: number) {
    const artifact = await this.ensureArtifact(id, "NGINX");
    const files = await this.fileRepository.find({ where: { artifactId: id }, order: { sort: "ASC", id: "ASC" } });
    return { artifact, files };
  }

  async importNginx(input: ImportNginxInput) {
    await this.ensureProduct(input.productId);
    this.assertScope(input.env, input.version);
    if (!input.files?.length) throw new BadRequestException("Nginx 配置文件不能为空");
    const files = input.files.map((file, index) => this.normalizeNginxFile(file, index));
    files.forEach((file) => this.validateText(file.content, "Nginx 配置内容"));

    const artifactId = await this.artifactRepository.manager.transaction(async (manager) => {
      const artifact = await manager.save(ConfigArtifactEntity, {
        productId: input.productId,
        type: "NGINX",
        env: input.env.trim(),
        version: input.version.trim(),
        name: input.name?.trim() || "Nginx 配置",
        description: input.description?.trim() || "",
        status: "draft",
        outputFormat: "flat",
      });
      await manager.save(
        ConfigArtifactFileEntity,
        files.map((file) => ({
          artifactId: artifact.id,
          filePath: file.filePath,
          fileName: this.fileName(file.filePath),
          contentType: "text/nginx",
          content: file.content,
          contentHash: this.hash(file.content),
          sort: file.sort,
        })),
      );
      return artifact.id;
    });
    return this.getNginx(artifactId);
  }

  async updateNginx(id: number, input: UpdateNginxInput) {
    const artifact = await this.ensureArtifact(id, "NGINX");
    this.assertDraft(artifact);
    if (!input.files?.length) throw new BadRequestException("Nginx 配置文件不能为空");
    const files = input.files.map((file, index) => this.normalizeNginxFile(file, index));
    files.forEach((file) => this.validateText(file.content, "Nginx 配置内容"));
    await this.artifactRepository.manager.transaction(async (manager) => {
      await manager.update(ConfigArtifactEntity, id, {
        name: input.name?.trim() || artifact.name,
        description: input.description?.trim() ?? artifact.description,
      });
      await manager.delete(ConfigArtifactFileEntity, { artifactId: id });
      await manager.save(
        ConfigArtifactFileEntity,
        files.map((file) => ({
          artifactId: id,
          filePath: file.filePath,
          fileName: this.fileName(file.filePath),
          contentType: "text/nginx",
          content: file.content,
          contentHash: this.hash(file.content),
          sort: file.sort,
        })),
      );
    });
    return this.getNginx(id);
  }

  async validateNginx(id: number) {
    const { files } = await this.getNginx(id);
    const errors = files.flatMap((file) =>
      this.validateNginxContent(file.content).map((error) => ({ ...error, filePath: file.filePath })),
    );
    return { valid: !errors.some((error) => error.severity === "error"), errors };
  }

  async exportNginx(id: number) {
    const { artifact, files } = await this.getNginx(id);
    if (files.length === 1) {
      return {
        buffer: Buffer.from(files[0].content, "utf8"),
        contentType: "text/plain; charset=utf-8",
        fileName: files[0].fileName || `nginx-${artifact.env}-${artifact.version}.conf`,
      };
    }
    const zip = new JSZip();
    files.forEach((file) => zip.file(file.filePath, file.content));
    return {
      buffer: await zip.generateAsync({ type: "nodebuffer" }),
      contentType: "application/zip",
      fileName: `nginx-${artifact.env}-${artifact.version}.zip`,
    };
  }

  async publishNginx(id: number, target: Partial<ConfigPublishTarget>) {
    const { artifact, files } = await this.getNginx(id);
    const validation = await this.validateNginx(id);
    if (!validation.valid) throw new BadRequestException("Nginx 配置校验未通过，不允许发布");
    const publishFiles = files.map((file) => ({ filePath: file.filePath, content: file.content }));
    const result = await this.publishWithRecord(
      artifact,
      target,
      publishFiles,
      `chore(config): publish nginx config ${artifact.env}/${artifact.version}`,
    );
    await this.artifactRepository.save({ ...artifact, status: "published", publishedAt: new Date() });
    return result;
  }

  async getI18n(id: number) {
    const artifact = await this.ensureArtifact(id, "I18N");
    const entries = await this.i18nRepository.find({ where: { artifactId: id }, order: { key: "ASC" } });
    const locales = this.collectLocales(entries);
    return { artifact, entries, locales };
  }

  async importI18n(input: ImportI18nInput) {
    await this.ensureProduct(input.productId);
    this.assertScope(input.env, input.version);
    if (!input.files?.length) throw new BadRequestException("多语言配置文件不能为空");
    const imported = input.files.map((file) => this.parseLocaleFile(file.locale, file.content));
    const defaultLocale = input.defaultLocale?.trim() || imported[0].locale;
    const entryMap = new Map<string, ConfigI18nEntryEntity>();
    for (const file of imported) {
      for (const [key, value] of Object.entries(file.values)) {
        const entry = entryMap.get(key) ?? this.i18nRepository.create({ key, namespace: this.namespaceFromKey(key), module: "", description: "", enabled: true, values: {} });
        entry.values = { ...entry.values, [file.locale]: value };
        entryMap.set(key, entry);
      }
    }

    const artifactId = await this.artifactRepository.manager.transaction(async (manager) => {
      const artifact = await manager.save(ConfigArtifactEntity, {
        productId: input.productId,
        type: "I18N",
        env: input.env.trim(),
        version: input.version.trim(),
        name: input.name?.trim() || "多语言配置",
        description: input.description?.trim() || "",
        status: "draft",
        defaultLocale,
        outputFormat: input.outputFormat ?? "flat",
      });
      await manager.save(
        ConfigI18nEntryEntity,
        [...entryMap.values()].map((entry) => ({ ...entry, artifactId: artifact.id })),
      );
      return artifact.id;
    });
    return this.getI18n(artifactId);
  }

  async updateI18n(id: number, input: UpdateI18nInput) {
    const artifact = await this.ensureArtifact(id, "I18N");
    this.assertDraft(artifact);
    if (!input.entries?.length) throw new BadRequestException("多语言配置条目不能为空");
    const keys = new Set<string>();
    const entries = input.entries.map((entry) => {
      const key = String(entry.key ?? "").trim();
      if (!key) throw new BadRequestException("多语言 key 不能为空");
      if (keys.has(key)) throw new BadRequestException(`多语言 key 重复：${key}`);
      keys.add(key);
      return {
        artifactId: id,
        key,
        namespace: entry.namespace?.trim() || this.namespaceFromKey(key),
        module: entry.module?.trim() || "",
        description: entry.description?.trim() || "",
        enabled: entry.enabled ?? true,
        values: this.normalizeValues(entry.values),
      };
    });

    await this.artifactRepository.manager.transaction(async (manager) => {
      await manager.update(ConfigArtifactEntity, id, {
        name: input.name?.trim() || artifact.name,
        description: input.description?.trim() ?? artifact.description,
        defaultLocale: input.defaultLocale?.trim() || artifact.defaultLocale,
        outputFormat: input.outputFormat ?? artifact.outputFormat,
      });
      await manager.delete(ConfigI18nEntryEntity, { artifactId: id });
      await manager.save(ConfigI18nEntryEntity, entries);
    });
    return this.getI18n(id);
  }

  async previewI18n(id: number, input: { locale?: string; outputFormat?: "flat" | "nested"; fallbackToDefault?: boolean }) {
    const { artifact, entries, locales } = await this.getI18n(id);
    const locale = input.locale || artifact.defaultLocale || locales[0];
    if (!locale) throw new BadRequestException("缺少预览语言");
    const output = this.buildI18nObject(entries, locale, {
      outputFormat: input.outputFormat ?? artifact.outputFormat,
      defaultLocale: artifact.defaultLocale ?? undefined,
      fallbackToDefault: input.fallbackToDefault ?? false,
    });
    return { locale, content: output, jsonText: JSON.stringify(output, null, 2) };
  }

  async exportI18n(id: number, query: { locale?: string; format?: "json" | "zip" | "excel" }) {
    const { artifact, entries, locales } = await this.getI18n(id);
    const format = query.format ?? (query.locale ? "json" : "zip");
    if (format === "json") {
      const locale = query.locale || artifact.defaultLocale || locales[0];
      if (!locale) throw new BadRequestException("缺少导出语言");
      const content = this.buildI18nObject(entries, locale, { outputFormat: artifact.outputFormat, defaultLocale: artifact.defaultLocale ?? undefined });
      return {
        buffer: Buffer.from(`${JSON.stringify(content, null, 2)}\n`, "utf8"),
        contentType: "application/json; charset=utf-8",
        fileName: `i18n-${artifact.env}-${artifact.version}-${locale}.json`,
      };
    }
    const zip = new JSZip();
    locales.forEach((locale) => {
      const content = this.buildI18nObject(entries, locale, { outputFormat: artifact.outputFormat, defaultLocale: artifact.defaultLocale ?? undefined });
      zip.file(`${locale}.json`, `${JSON.stringify(content, null, 2)}\n`);
    });
    return {
      buffer: await zip.generateAsync({ type: "nodebuffer" }),
      contentType: "application/zip",
      fileName: `i18n-${artifact.env}-${artifact.version}.zip`,
    };
  }

  async publishI18n(id: number, target: Partial<ConfigPublishTarget> & { fallbackToDefault?: boolean }) {
    const { artifact, entries, locales } = await this.getI18n(id);
    this.assertI18nPublishable(artifact, entries);
    const publishFiles = locales.map((locale) => {
      const content = this.buildI18nObject(entries, locale, {
        outputFormat: artifact.outputFormat,
        defaultLocale: artifact.defaultLocale ?? undefined,
        fallbackToDefault: target.fallbackToDefault ?? true,
      });
      return { filePath: `i18n/${artifact.productId}/${artifact.env}/${locale}.json`, content: `${JSON.stringify(content, null, 2)}\n` };
    });
    const result = await this.publishWithRecord(
      artifact,
      target,
      publishFiles,
      `chore(config): publish i18n config ${artifact.env}/${artifact.version}`,
    );
    await this.artifactRepository.save({ ...artifact, status: "published", publishedAt: new Date() });
    return result;
  }

  async publishRecords(id: number) {
    return this.publishRecordRepository.find({ where: { artifactId: id }, order: { createdAt: "DESC" } });
  }

  private async publishWithRecord(
    artifact: ConfigArtifactEntity,
    target: Partial<ConfigPublishTarget>,
    files: PublishFile[],
    commitMessage: string,
  ): Promise<PublishResult> {
    try {
      const result = await this.publishService.publishFiles(target, files, commitMessage, artifact.type);
      await this.publishRecordRepository.save(this.recordFromResult(artifact, result, "success"));
      return result;
    } catch (error) {
      await this.publishRecordRepository.save({
        artifactId: artifact.id,
        type: artifact.type,
        mode: (target.mode ?? "git") as "git" | "scp",
        filePaths: files.map((file) => file.filePath),
        changed: false,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  private recordFromResult(artifact: ConfigArtifactEntity, result: PublishResult, status: "success" | "failed") {
    return {
      artifactId: artifact.id,
      type: artifact.type,
      mode: result.mode,
      repoUrl: result.repoUrl ?? null,
      branch: result.branch ?? null,
      host: result.host ?? null,
      port: result.port ?? null,
      remoteDir: result.remoteDir ?? null,
      filePaths: result.files.map((file) => file.filePath),
      changed: result.changed,
      commitHash: result.commitHash ?? null,
      status,
      errorMessage: null,
    };
  }

  private async ensureArtifact(id: number, type: ConfigArtifactType) {
    const artifact = await this.artifactRepository.findOneBy({ id, type });
    if (!artifact) throw new NotFoundException("配置不存在");
    return artifact;
  }

  private async ensureProduct(id: number) {
    const product = await this.productRepository.findOneBy({ id });
    if (!product) throw new BadRequestException("产品项目不存在");
    return product;
  }

  private assertScope(env: string, version: string) {
    if (!env?.trim()) throw new BadRequestException("环境不能为空");
    if (!version?.trim()) throw new BadRequestException("版本不能为空");
  }

  private assertDraft(artifact: ConfigArtifactEntity) {
    if (artifact.status !== "draft") throw new BadRequestException("只有草稿配置允许编辑");
  }

  private normalizeNginxFile(file: { filePath: string; content: string }, sort: number) {
    const filePath = this.normalizeRelativePath(file.filePath || `nginx-${sort + 1}.conf`);
    return { filePath, content: String(file.content ?? ""), sort };
  }

  private normalizeRelativePath(filePath: string) {
    const normalized = filePath.replace(/\\/g, "/").replace(/^\/+/, "").trim();
    if (!normalized || normalized.split("/").includes("..") || /[\u0000-\u001f]/.test(normalized)) {
      throw new BadRequestException("文件路径必须是安全的相对路径");
    }
    return normalized;
  }

  private validateText(content: string, label: string) {
    if (!content.trim()) throw new BadRequestException(`${label}不能为空`);
    if (content.includes("\u0000")) throw new BadRequestException(`${label}必须是 UTF-8 文本，不能包含二进制内容`);
    const maxSize = Number(process.env.CONFIG_ARTIFACT_MAX_FILE_SIZE ?? DEFAULT_MAX_ARTIFACT_FILE_SIZE);
    if (Buffer.byteLength(content, "utf8") > maxSize) {
      throw new BadRequestException(`${label}超过大小限制，单文件最大 ${this.formatBytes(maxSize)}`);
    }
  }

  private formatBytes(size: number) {
    if (size >= 1024 * 1024) return `${Math.floor(size / 1024 / 1024)} MB`;
    if (size >= 1024) return `${Math.floor(size / 1024)} KB`;
    return `${size} B`;
  }

  private validateNginxContent(content: string) {
    const errors: Array<{ line?: number; column?: number; message: string; severity: "error" | "warning" }> = [];
    if (!content.trim()) {
      errors.push({ message: "配置不能为空", severity: "error" });
      return errors;
    }
    const stack: Array<{ char: string; line: number; column: number }> = [];
    let quoteOpen = false;
    let quoteChar = "";
    let quoteLine = 0;
    let quoteColumn = 0;
    let statementOpen = false;
    let statementLine = 0;
    let statementColumn = 0;
    let line = 1;
    let column = 1;

    for (let i = 0; i < content.length; i += 1) {
      const char = content[i];
      const prev = content[i - 1];

      if (!quoteOpen && char === "#") {
        while (i < content.length && content[i] !== "\n") {
          i += 1;
          column += 1;
        }
        if (i >= content.length) break;
        line += 1;
        column = 1;
        continue;
      }

      if ((char === "\"" || char === "'") && prev !== "\\") {
        if (quoteOpen && quoteChar === char) {
          quoteOpen = false;
          quoteChar = "";
        } else if (!quoteOpen) {
          quoteOpen = true;
          quoteChar = char;
          quoteLine = line;
          quoteColumn = column;
        }
      }

      if (!quoteOpen) {
        if (char === "{") {
          stack.push({ char, line, column });
          statementOpen = false;
          statementLine = 0;
          statementColumn = 0;
        } else if (char === "}") {
          if (!stack.pop()) errors.push({ line, column, message: "存在多余的右大括号", severity: "error" });
          statementOpen = false;
          statementLine = 0;
          statementColumn = 0;
        } else if (char === ";") {
          statementOpen = false;
          statementLine = 0;
          statementColumn = 0;
        } else if (!/\s/.test(char) && !statementOpen) {
          statementOpen = true;
          statementLine = line;
          statementColumn = column;
        }
      }

      if (char === "\n") {
        line += 1;
        column = 1;
      } else {
        column += 1;
      }
    }

    content.split(/\r?\n/).forEach((rawLine, index) => {
      const code = rawLine.replace(/#.*/, "").trim();
      if (/include\s+\/etc\//.test(code)) {
        errors.push({ line: index + 1, message: "include /etc/* 可能读取宿主机敏感配置", severity: "warning" });
      }
    });
    if (quoteOpen) errors.push({ line: quoteLine, column: quoteColumn, message: "引号未闭合", severity: "error" });
    if (statementOpen) errors.push({ line: statementLine, column: statementColumn, message: "普通指令应以分号结尾", severity: "error" });
    stack.forEach((item) => errors.push({ line: item.line, column: item.column, message: "左大括号未闭合", severity: "error" }));
    return errors;
  }

  private parseLocaleFile(localeInput: string, content: string) {
    const locale = localeInput.trim();
    if (!/^[a-z]{2,3}(-[A-Z]{2})?$/.test(locale)) throw new BadRequestException(`语言编码格式无效：${locale}`);
    this.validateText(content, `${locale} 多语言内容`);
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new BadRequestException(`${locale} JSON 格式无效`);
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new BadRequestException(`${locale} 必须是 JSON 对象`);
    const values: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!key.trim()) throw new BadRequestException(`${locale} 存在空 key`);
      if (value && typeof value === "object") throw new BadRequestException(`${locale} 不支持单文件内包含多语言对象，请拆分文件`);
      values[key] = typeof value === "string" ? value : String(value ?? "");
    }
    return { locale, values };
  }

  private normalizeValues(values: Record<string, string>) {
    return Object.fromEntries(Object.entries(values ?? {}).map(([locale, value]) => [locale.trim(), String(value ?? "")]).filter(([locale]) => locale));
  }

  private collectLocales(entries: ConfigI18nEntryEntity[]) {
    return [...new Set(entries.flatMap((entry) => Object.keys(entry.values ?? {})))].sort();
  }

  private assertI18nPublishable(artifact: ConfigArtifactEntity, entries: ConfigI18nEntryEntity[]) {
    if (!artifact.defaultLocale) throw new BadRequestException("默认语言不能为空");
    const missing = entries.filter((entry) => entry.enabled && !String(entry.values?.[artifact.defaultLocale!] ?? "").trim());
    if (missing.length) throw new BadRequestException(`默认语言存在缺失项：${missing.slice(0, 5).map((entry) => entry.key).join(", ")}`);
  }

  private buildI18nObject(
    entries: ConfigI18nEntryEntity[],
    locale: string,
    options: { outputFormat: "flat" | "nested"; defaultLocale?: string; fallbackToDefault?: boolean },
  ) {
    const flat: Record<string, string> = {};
    entries
      .filter((entry) => entry.enabled)
      .forEach((entry) => {
        const value = entry.values?.[locale] || (options.fallbackToDefault && options.defaultLocale ? entry.values?.[options.defaultLocale] : "");
        if (value !== undefined) flat[entry.key] = value;
      });
    if (options.outputFormat === "flat") return flat;
    const nested: Record<string, unknown> = {};
    Object.entries(flat).forEach(([key, value]) => {
      const parts = key.split(".");
      let cursor = nested;
      parts.forEach((part, index) => {
        if (index === parts.length - 1) {
          cursor[part] = value;
        } else {
          cursor[part] = (cursor[part] as Record<string, unknown>) ?? {};
          cursor = cursor[part] as Record<string, unknown>;
        }
      });
    });
    return nested;
  }

  private namespaceFromKey(key: string) {
    return key.includes(".") ? key.split(".")[0] : "";
  }

  private hash(content: string) {
    return createHash("sha256").update(content).digest("hex");
  }

  private fileName(filePath: string) {
    return filePath.split("/").pop() || filePath;
  }
}
