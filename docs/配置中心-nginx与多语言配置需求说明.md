基于当前配置中心菜单配置能力，新增“在线 Nginx 配置”和“多语言字典配置”两个配置管理场景。两个场景都需要支持导入、在线编辑、预览、保存、导出和发布，并复用菜单配置发布到远程静态资源仓库的思路，同时扩展支持通过 SCP 发布到远程服务器目录。

**配置中心 Nginx 与多语言配置需求说明**

**1. 背景与目标**

当前配置中心已支持菜单配置按产品、版本维护，并具备 JSON 导入、在线维护、导出和发布到远程 `static-resource` 仓库的能力。

本次新增目标：

- 支持导入 Nginx 配置文件，在线编辑、校验、保存、导出和发布。
- 支持导入多语言配置文件，在线编辑、预览、保存、导出和发布。
- 发布时将配置文件推送到远程 `statics-resource/static-resource` 类静态资源仓库，发布流程参考 `backend/src/modules/config/menu-publish.service.ts`。
- 配置文件按产品项目、配置类型、环境和版本进行管理，避免不同业务线或环境的配置互相覆盖。
- 保留配置变更记录和发布记录，方便审计、回滚和问题排查。

**2. 功能范围**

本期范围包含：

- Nginx 配置文件导入。
- Nginx 配置在线代码编辑。
- Nginx 配置语法基础校验。
- Nginx 配置保存草稿。
- Nginx 配置导出。
- Nginx 配置发布到 Git 远程仓库或 SCP 远程目录。
- 多语言配置文件导入。
- 多语言字典在线表格化编辑。
- 多语言配置预览。
- 多语言配置保存草稿。
- 多语言配置导出。
- 多语言配置发布到 Git 远程仓库或 SCP 远程目录。
- 发布仓库、分支、目标路径和账号密码配置。
- 发布结果返回是否变更、提交哈希和目标文件路径。

暂不包含：

- 直接登录远程服务器执行 Nginx reload。
- 远程仓库 Merge Request 自动创建。
- 多语言自动翻译。
- 多语言运行时 CDN 缓存刷新。
- Nginx 完整语法解析 AST 可视化。

**3. 角色与使用场景**

主要角色：

- 配置管理员：维护配置文件、创建版本、执行发布。
- 前端开发：维护多语言 key、查看不同语言预览效果。
- 运维或后端开发：维护 Nginx server/location/upstream 配置。
- 审计人员：查看配置变更和发布记录。

典型场景：

- 新项目上线前，导入基础 Nginx 配置，按环境调整代理和静态资源路径后发布。
- 产品版本迭代时，补充多语言 key，导出给前端或发布到静态资源仓库。
- 线上配置出现问题时，通过历史版本导出或重新发布上一版本配置。

**4. 信息架构**

配置中心建议形成统一配置模型：

```txt
产品项目 Product
  └─ 配置分组 ConfigScope
       ├─ 菜单配置 MENU
       ├─ Nginx 配置 NGINX
       └─ 多语言配置 I18N
            └─ 配置版本 ConfigVersion
                 └─ 配置内容 ConfigContent
```

建议页面入口：

```txt
配置中心
  ├─ 菜单配置
  ├─ Nginx 配置
  └─ 多语言配置
```

三个配置页复用顶部产品、环境、版本选择器，以及导入、保存、导出、发布等操作布局。

**5. Nginx 配置需求**

**5.1 导入**

支持导入文件类型：

- `.conf`
- `.nginx`
- `.txt`

导入方式：

- 本地文件上传。
- 粘贴文本导入。

导入校验：

- 文件不能为空。
- 单文件大小建议默认限制为 2 MB，可通过后端配置调整。
- 内容必须是 UTF-8 文本。
- 禁止二进制文件。
- 可提示高风险指令，例如 `include /etc/*`、绝对路径覆盖、危险脚本片段等，首期可作为弱提示。

导入后处理：

- 保存原始文本内容。
- 计算内容 hash，用于判断是否变更。
- 自动生成草稿版本或覆盖当前草稿，具体以后端实现策略为准。

**5.2 在线编辑**

页面能力：

- 使用代码编辑器展示 Nginx 配置文本。
- 支持语法高亮。
- 支持查找、替换、格式保持。
- 支持编辑未保存提示。
- 支持恢复上次保存内容。
- 支持只读查看历史版本。

编辑器不应强制格式化 Nginx 配置，避免破坏注释、缩进和 include 结构。

**5.3 校验**

基础校验：

- 大括号成对。
- 引号成对。
- 每条普通指令以分号结尾。
- `http`、`server`、`location`、`upstream` 等块结构括号完整。
- 禁止空配置发布。

增强校验：

- 后端可选集成 `nginx -t` 校验，但该能力依赖运行环境是否安装 Nginx。
- 若启用 `nginx -t`，需要将用户配置写入临时目录，并限制 include 路径，避免读取宿主机敏感文件。

校验结果：

```ts
interface NginxValidateResult {
  valid: boolean;
  errors: Array<{
    line?: number;
    column?: number;
    message: string;
    severity: "error" | "warning";
  }>;
}
```

**5.4 保存**

保存内容：

- 产品项目。
- 环境，例如 `dev`、`test`、`staging`、`prod`。
- 版本号。
- 配置文件名。
- 配置文本。
- 备注。
- 内容 hash。

保存规则：

- 同一产品、环境、版本下可以存在多个 Nginx 配置文件。
- 文件路径必须是安全相对路径，不允许绝对路径和 `..`。
- 保存时记录操作人、操作时间和变更摘要。

**5.5 导出**

导出方式：

- 单文件导出为 `.conf`。
- 多文件打包导出为 `.zip`。

导出文件名建议：

```txt
nginx-{productCode}-{env}-{version}.conf
nginx-{productCode}-{env}-{version}.zip
```

**5.6 发布**

发布目标：

- Git 远程静态资源仓库。
- SCP 远程服务器目录。
- 指定目标文件路径或远程目录。

目标路径示例：

```txt
nginx/{productCode}/{env}/nginx.conf
nginx/{productCode}/{env}/conf.d/default.conf
```

SCP 远程目录示例：

```txt
/data/static-resource/nginx/{productCode}/{env}/
/usr/share/nginx/html/config/nginx/{productCode}/{env}/
```

发布规则：

- 发布前必须通过基础校验。
- Git 发布时，对比远程仓库目标文件内容，内容一致时不创建提交。
- Git 发布时，内容变化则提交并推送。
- SCP 发布时，将配置文件上传到远程服务器指定目录。
- SCP 发布前需要使用用户名密码或后续扩展的 SSH Key 进行连接校验。
- SCP 发布时应确保远程目录存在；若不存在，可按用户选择自动创建或阻止发布。
- SCP 发布不产生 commit hash，但需要记录远程主机、端口、目录和上传文件清单。
- commit message 默认格式：

```txt
chore(config): publish nginx config {productCode}/{env}/{version}
```

发布结果：

```ts
interface ConfigPublishResult {
  repoUrl: string;
  branch: string;
  filePath: string;
  changed: boolean;
  commitHash?: string;
}
```

**6. 多语言字典配置需求**

**6.1 文件格式**

首期明确采用“按语言拆分文件”的方式：

- 每种语言一个 JSON 文件。
- 文件名即语言编码，例如 `zh-CN.json`、`en-US.json`。
- 单个文件内只保存当前语言的 key/value 字典。

可选后续支持：

- YAML。
- Excel。
- CSV。

标准 JSON 结构：

```json
{
  "common.confirm": "确认",
  "common.cancel": "取消"
}
```

系统内部建议统一转换为表格模型：

```ts
interface I18nEntry {
  key: string;
  namespace?: string;
  module?: string;
  description?: string;
  values: Record<string, string>;
  enabled: boolean;
}
```

**6.2 导入**

导入方式：

- 上传单个语言 JSON 文件。
- 批量上传多个语言 JSON 文件。
- 粘贴 JSON 文本并手动指定语言编码。

导入识别：

- 上传文件时优先通过文件名识别语言，例如 `zh-CN.json`、`en-US.json`。
- 粘贴文本导入时必须手动指定语言编码。
- 支持用户手动指定语言编码。
- 不支持单文件内包含多语言对象，若检测到 value 为对象，应提示用户拆分为不同语言文件后再导入。

导入校验：

- JSON 格式合法。
- key 不能为空。
- 同一语言下 key 不允许重复。
- 语言编码不能为空，建议遵循 `zh-CN`、`en-US`、`ja-JP` 等格式。
- value 必须是字符串，非字符串值需要明确提示或转换为字符串。

导入冲突处理：

- 覆盖当前配置。
- 合并到当前配置。
- 仅新增不存在的 key。

首期默认建议：用户在导入弹窗中选择冲突策略，默认“合并并覆盖同名 key”。

**6.3 在线编辑**

页面结构：

- 顶部产品、环境、版本、命名空间筛选。
- 左侧 key 或模块树。
- 右侧多语言表格。
- 底部或侧边预览面板。

表格列：

- key。
- 模块。
- 描述。
- 启用状态。
- 每种语言一列。
- 操作列。

编辑能力：

- 新增 key。
- 删除 key。
- 批量启用或停用。
- 批量查找缺失翻译。
- 按 key、模块、语言内容搜索。
- 支持复制某语言内容到其他语言。
- 支持标记待翻译。

**6.4 预览**

预览类型：

- 按语言预览 JSON。
- 按模块预览 JSON。
- 按最终发布文件结构预览。

预览示例：

```json
{
  "common": {
    "confirm": "确认",
    "cancel": "取消"
  }
}
```

预览规则：

- 可选择平铺 key 输出或嵌套对象输出。
- 嵌套对象输出时，`common.confirm` 转为 `{ "common": { "confirm": "确认" } }`。
- 禁用项默认不出现在发布结果中。
- 缺失翻译可选择输出空字符串、回退默认语言或不输出 key。
- 每次预览只展示一个语言文件的内容。

**6.5 保存**

保存内容：

- 产品项目。
- 环境。
- 版本号。
- 支持语言列表。
- 默认语言。
- 字典条目。
- 输出格式配置。
- 备注。

保存规则：

- key 在同一产品、环境、版本、命名空间下唯一。
- 删除语言前必须提示会删除该语言所有 value。
- 默认语言不能为空。
- 发布前必须检查默认语言缺失项。

**6.6 导出**

导出方式：

- 按语言导出单个 JSON 文件。
- 全量导出为 zip。
- 导出内部编辑表格为 Excel，供翻译人员线下编辑。

导出文件名建议：

```txt
i18n-{productCode}-{env}-{version}-{locale}.json
i18n-{productCode}-{env}-{version}.zip
i18n-{productCode}-{env}-{version}.xlsx
```

**6.7 发布**

发布目标路径示例：

```txt
i18n/{productCode}/{env}/zh-CN.json
i18n/{productCode}/{env}/en-US.json
```

发布规则：

- 发布前生成所有目标语言文件。
- 禁用 key 不发布。
- 缺失默认语言内容时阻止发布。
- 缺失非默认语言内容时可选择阻止发布或使用默认语言回退。
- 每个语言输出一个 JSON 文件，多语言文件应在同一次发布批次中完成；Git 发布对应同一次 commit，SCP 发布对应同一次上传任务。
- 若所有目标文件内容均未变化，则不创建提交。

commit message 默认格式：

```txt
chore(config): publish i18n config {productCode}/{env}/{version}
```

**7. 发布能力设计**

发布逻辑可参考 `backend/src/modules/config/menu-publish.service.ts`，抽象为通用配置发布服务。

发布通道建议支持两类：

| 发布通道 | 说明 | 适用场景 |
|---|---|---|
| `git` | 将配置文件提交并推送到远程静态资源仓库 | 需要版本追踪、审计和回滚的配置发布 |
| `scp` | 将配置文件直接上传到远程服务器目录 | 需要快速落盘到静态资源目录或 Nginx 目录的发布 |

现有菜单发布服务能力：

- 获取默认仓库、分支、目标文件路径和账号密码。
- 规范化目标文件路径。
- 克隆远程仓库到本地工作目录。
- 切换并拉取目标分支。
- 写入文件内容。
- 对比内容，无变化则跳过提交。
- 有变化则提交并推送。
- 返回提交结果。

建议抽象为：

```ts
type PublishMode = "git" | "scp";

interface PublishTarget {
  mode: PublishMode;
}

interface GitPublishTarget extends PublishTarget {
  mode: "git";
  repoUrl: string;
  branch: string;
  filePath?: string;
  username?: string;
  password?: string;
}

interface ScpPublishTarget extends PublishTarget {
  mode: "scp";
  host: string;
  port?: number;
  remoteDir: string;
  username: string;
  password: string;
}

interface PublishFile {
  filePath: string;
  content: string | Buffer;
}

interface PublishResult {
  mode: PublishMode;
  repoUrl?: string;
  branch?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
  files: Array<{
    filePath: string;
    changed: boolean;
  }>;
  changed: boolean;
  commitHash?: string;
}
```

服务建议：

```txt
ConfigPublishService
  ├─ resolveTarget()
  ├─ publishFile()
  ├─ publishFiles()
  ├─ publishToGit()
  ├─ publishToScp()
  ├─ verifyScpConnection()
  ├─ prepareBranch()
  ├─ normalizeFilePath()
  ├─ resolveSafeRepoPath()
  └─ normalizeRemoteDir()
```

环境变量建议：

```txt
CONFIG_PUBLISH_REPO_URL
CONFIG_PUBLISH_BRANCH
CONFIG_PUBLISH_GIT_USERNAME
CONFIG_PUBLISH_GIT_PASSWORD
CONFIG_PUBLISH_GIT_USER_NAME
CONFIG_PUBLISH_GIT_USER_EMAIL
CONFIG_PUBLISH_WORKDIR

CONFIG_PUBLISH_SCP_HOST
CONFIG_PUBLISH_SCP_PORT
CONFIG_PUBLISH_SCP_REMOTE_DIR
CONFIG_PUBLISH_SCP_USERNAME
CONFIG_PUBLISH_SCP_PASSWORD

NGINX_PUBLISH_FILE_PATH
I18N_PUBLISH_BASE_PATH
```

菜单发布可继续兼容原有 `MENU_PUBLISH_*` 环境变量，也可以迁移到通用配置发布服务后保留兼容映射。

SCP 发布实现建议：

- 后端使用成熟 SSH/SCP 客户端库，例如 `ssh2` 或基于 `ssh2` 的 `node-scp`。
- 发布前先执行连接校验，确认主机、端口、用户名和密码可用。
- 密码只用于本次发布或保存为加密配置，不允许明文返回前端。
- 上传时先写入临时文件，再移动为目标文件，降低半写入风险。
- 多文件发布时需要返回每个文件的上传结果；任一文件失败时整体标记为失败。
- 可选支持上传前备份远程同名文件，例如追加 `.bak-{timestamp}`。

**8. 后端接口草案**

Nginx 配置：

```txt
GET    /api/config/nginx
POST   /api/config/nginx/import
GET    /api/config/nginx/:id
PUT    /api/config/nginx/:id
POST   /api/config/nginx/:id/validate
GET    /api/config/nginx/:id/export
POST   /api/config/nginx/:id/publish
GET    /api/config/nginx/:id/publish-records
```

多语言配置：

```txt
GET    /api/config/i18n
POST   /api/config/i18n/import
GET    /api/config/i18n/:id
PUT    /api/config/i18n/:id
POST   /api/config/i18n/:id/preview
GET    /api/config/i18n/:id/export
POST   /api/config/i18n/:id/publish
GET    /api/config/i18n/:id/publish-records
```

发布默认配置：

```txt
GET    /api/config/publish/defaults?type=nginx
GET    /api/config/publish/defaults?type=i18n
```

若继续复用产品、版本上下文，接口也可设计为：

```txt
POST /api/config/products/:productId/versions/:versionId/nginx/import
POST /api/config/products/:productId/versions/:versionId/i18n/import
```

具体选择取决于配置版本是否要和菜单版本完全共用。

**9. 数据模型建议**

通用配置版本表：

```ts
interface ConfigArtifact {
  id: number;
  productId: number;
  type: "NGINX" | "I18N";
  env: string;
  version: string;
  name: string;
  status: "draft" | "published" | "deprecated";
  description?: string;
  createdAt: string;
  updatedAt: string;
}
```

配置文件表：

```ts
interface ConfigArtifactFile {
  id: number;
  artifactId: number;
  filePath: string;
  fileName: string;
  contentType: "text/nginx" | "application/json";
  content: string;
  contentHash: string;
  sort: number;
  createdAt: string;
  updatedAt: string;
}
```

多语言条目表：

```ts
interface ConfigI18nEntry {
  id: number;
  artifactId: number;
  key: string;
  namespace?: string;
  module?: string;
  description?: string;
  enabled: boolean;
  values: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}
```

发布记录表：

```ts
interface ConfigPublishRecord {
  id: number;
  artifactId: number;
  type: "NGINX" | "I18N" | "MENU";
  mode: "git" | "scp";
  repoUrl?: string;
  branch?: string;
  host?: string;
  port?: number;
  remoteDir?: string;
  filePaths: string[];
  changed: boolean;
  commitHash?: string;
  status: "success" | "failed";
  errorMessage?: string;
  createdBy?: string;
  createdAt: string;
}
```

**10. 前端页面要求**

Nginx 配置页：

- 顶部筛选：产品、环境、版本。
- 左侧文件列表。
- 中间代码编辑器。
- 右侧发布配置或校验结果。
- 操作：导入、保存、校验、导出、发布。

多语言配置页：

- 顶部筛选：产品、环境、版本、命名空间、语言。
- 主区域：多语言字典表格。
- 预览区域：按语言展示运行时 JSON。
- 操作：导入、新增 key、保存、预览、导出、发布。

统一交互要求：

- 未保存离开提示。
- 保存成功和发布成功反馈。
- 发布前二次确认，展示仓库、分支和目标路径。
- 发布失败展示后端错误信息。
- 历史已发布版本默认只读，复制后可编辑。

**11. 权限与安全**

权限建议：

- `config:nginx:view`
- `config:nginx:edit`
- `config:nginx:publish`
- `config:i18n:view`
- `config:i18n:edit`
- `config:i18n:publish`

安全要求：

- 发布目标文件路径必须是安全相对路径。
- SCP 远程目录必须是受控目录，建议通过白名单前缀限制，例如 `/data/static-resource`。
- SCP 上传文件名和相对路径不允许包含 `..`、绝对路径跳转或控制字符。
- SCP 用户名密码校验只验证连接和目录权限，不在日志中输出密码。
- 仓库账号密码不返回给前端。
- 日志中不能打印密码、token 等敏感信息。
- 上传文件大小和类型必须限制。
- Nginx 校验临时文件必须写入受控目录。
- 不允许用户通过 `include` 或目标路径逃逸到系统敏感目录。

**12. 验收标准**

Nginx 配置：

- 可以上传 `.conf` 文件并展示原始内容。
- 可以在线编辑并保存。
- 配置基础语法错误时可以提示错误，不允许发布。
- 可以导出保存后的配置文件。
- 可以发布到指定 Git 远程仓库分支和路径，或 SCP 远程服务器目录。
- 内容未变化时发布返回 `changed=false`，不产生新 commit。
- 内容变化时发布返回 `changed=true` 和 commit hash。

多语言配置：

- 可以导入按语言拆分的 JSON 配置文件。
- 可以表格化编辑 key 和各语言 value。
- 可以预览指定语言的运行时 JSON。
- 可以导出单语言 JSON 和全量 zip。
- 可以发布多语言文件到指定 Git 远程仓库路径，或 SCP 远程服务器目录。
- 默认语言缺失内容时阻止发布。
- 发布记录可查询。

通用发布：

- 支持选择 Git 仓库发布或 SCP 目录发布。
- Git 发布时，仓库地址、分支、目标路径可配置。
- Git 发布支持 HTTP/HTTPS 仓库账号密码。
- SCP 发布时，远程主机、端口、目录、用户名和密码可配置。
- SCP 发布前可以校验用户名密码和远程目录写入权限。
- 发布失败能返回明确错误信息。
- 密码不会在接口响应和日志中明文出现。

**13. 实施建议**

建议分三期实现：

- 第一期：实现 Nginx 单文件导入、编辑、保存、导出、发布；抽象通用发布服务。
- 第二期：实现多语言 JSON 导入、表格编辑、预览、导出、发布。
- 第三期：补充发布记录、版本复制、差异对比、Excel 导入导出和更强校验。

优先复用现有能力：

- 复用配置中心产品和版本选择体验。
- 复用菜单发布服务中的 git 发布流程。
- 复用现有接口响应包装 `ok()`。
- 复用前端 API 分层和配置中心页面布局。
