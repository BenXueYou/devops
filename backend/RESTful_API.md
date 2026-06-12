# DevOps Studio Backend 接口文档

> 本文档按当前 `backend/src` 代码整理。
> 服务框架：NestJS + TypeORM + PostgreSQL。

## 1. 基础信息

- 服务地址：http://localhost:3000
- 全局前缀：`/api`
- 例外路径：`GET /auth/gitlab/callback` 不带 `/api` 前缀
- 认证方式：Bearer Token（JWT）
- 请求体格式：`application/json`
- 默认端口：`3000`

## 2. 通用响应结构

除文件下载、OAuth 重定向接口外，业务接口统一返回：

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

字段说明：

- `code`：`0` 表示成功
- `message`：业务消息，默认 `success`
- `data`：业务数据

认证失败示例：

```json
{
  "statusCode": 401,
  "message": "Missing or invalid authorization header",
  "error": "Unauthorized"
}
```

参数校验失败示例：

```json
{
  "statusCode": 400,
  "message": [
    "id must not be less than 1"
  ],
  "error": "Bad Request"
}
```

## 3. 鉴权规则

公开接口：

- `POST /api/auth/login`
- `GET /api/auth/gitlab/authorize`
- `GET /auth/gitlab/callback`
- `GET /api/health`

其他接口均需要请求头：

```http
Authorization: Bearer <token>
```

## 4. 枚举

### 4.1 MenuType

- `APP`：应用，只允许挂在根节点
- `DIR`：目录，只允许挂在 `APP` 或 `DIR` 下
- `MENU`：菜单，只允许挂在 `APP` 或 `DIR` 下
- `BUTTON`：按钮，只允许挂在 `MENU` 下

菜单最大层级：`10`。

### 4.2 MenuConfigVersionStatus

- `draft`
- `published`
- `deprecated`

只有 `draft` 版本允许编辑菜单。

### 4.3 GitRefType

- `branch`
- `tag`

### 4.4 CiBuildTaskStatus

- `pending`
- `running`
- `success`
- `failed`
- `partial`

子项目 pipeline 状态使用 GitLab pipeline 原始状态，例如 `pending`、`running`、`success`、`failed`、`canceled` 等。

### 4.5 RuntimeTaskStatus

- `pending`
- `validated`
- `queued`
- `running`
- `success`
- `failed`
- `cancelled`

### 4.6 RuntimeTaskProgress

- `queued`
- `preparing`
- `cloning`
- `checkout`
- `completed`
- `failed`

### 4.7 RuntimeWorkspaceStatus（任务内工作区状态）

- `created`
- `active`
- `expired`
- `cleaned`

### 4.8 RuntimeWorkspaceLifecycleStatus（工作区元数据状态）

- `created`
- `active`
- `archived`
- `cleaned`

## 5. Auth 模块

### 5.1 登录

- 方法：`POST`
- 路径：`/api/auth/login`
- 鉴权：否

请求体：

```json
{
  "username": "admin",
  "password": "admin123"
}
```

字段约束：

- `username`：string，必填，非空
- `password`：string，必填，最少 6 位

响应 `data`：

```json
{
  "token": "jwt-token",
  "expiresIn": "2h",
  "userInfo": {
    "userId": 1,
    "username": "admin",
    "role": "admin",
    "authSource": "local"
  }
}
```

说明：

- 默认本地账号来自环境变量 `ADMIN_USERNAME`、`ADMIN_PASSWORD`
- 未配置时默认账号为 `admin` / `admin123`

### 5.2 GitLab OAuth 授权跳转

- 方法：`GET`
- 路径：`/api/auth/gitlab/authorize`
- 鉴权：否

Query 参数：

- `state`：string，可选

响应：

- `302 Redirect` 到 GitLab OAuth 授权地址

说明：

- 需要 `GITLAB_AUTH_ENABLED=true`
- 需要配置 `GITLAB_BASE_URL`、`GITLAB_OAUTH_CLIENT_ID`、`GITLAB_OAUTH_CLIENT_SECRET`、`GITLAB_CALLBACK_URL`

### 5.3 GitLab OAuth 回调

- 方法：`GET`
- 路径：`/auth/gitlab/callback`
- 鉴权：否

Query 参数：

- `code`：string，可选
- `state`：string，可选
- `error`：string，可选

响应：

- `302 Redirect` 到前端回调地址
- 成功时拼接 `token`、`username`、`role`、`userId`、`authSource`、`state`
- 失败时拼接 `error`，例如 `missing_code`、`oauth_login_failed`

## 6. Health 模块

### 6.1 健康检查

- 方法：`GET`
- 路径：`/api/health`
- 鉴权：否

响应 `data`：

```json
{
  "status": "up"
}
```

## 7. Config 配置中心模块

### 7.1 产品管理

#### 7.1.1 获取产品列表

- 方法：`GET`
- 路径：`/api/config/products`
- 鉴权：是

响应 `data`：`ConfigProduct[]`

```json
[
  {
    "id": 1,
    "code": "default-product",
    "name": "默认产品项目",
    "description": "历史菜单配置自动迁移生成",
    "enabled": true,
    "createdAt": "2026-06-12T04:00:00.000Z",
    "updatedAt": "2026-06-12T04:00:00.000Z"
  }
]
```

说明：首次访问会自动创建默认产品和默认版本。

#### 7.1.2 新增产品

- 方法：`POST`
- 路径：`/api/config/products`
- 鉴权：是

请求体：

```json
{
  "code": "basic-platform",
  "name": "基础平台",
  "description": "基础平台菜单配置",
  "enabled": true
}
```

字段说明：

- `code`：string，必填，唯一
- `name`：string，必填
- `description`：string，可选
- `enabled`：boolean，可选，默认 `true`

响应 `data`：`ConfigProduct`

说明：创建产品时会自动创建默认菜单版本 `1.0.0`。

#### 7.1.3 更新产品

- 方法：`PUT`
- 路径：`/api/config/products/:id`
- 鉴权：是

Path 参数：

- `id`：number，必填

请求体：

```json
{
  "code": "basic-platform",
  "name": "基础平台",
  "description": "更新后的描述",
  "enabled": true
}
```

响应 `data`：`ConfigProduct`

#### 7.1.4 删除产品

- 方法：`DELETE`
- 路径：`/api/config/products/:id`
- 鉴权：是

Path 参数：

- `id`：number，必填

响应 `data`：

```json
{
  "deletedId": 1
}
```

说明：删除产品会同时删除该产品下的菜单版本和菜单数据。

### 7.2 菜单版本管理

#### 7.2.1 获取版本列表

- 方法：`GET`
- 路径：`/api/config/products/:productId/versions`
- 鉴权：是

Path 参数：

- `productId`：number，必填

响应 `data`：`ConfigMenuVersion[]`

```json
[
  {
    "id": 1,
    "productId": 1,
    "version": "1.0.0",
    "name": "默认菜单版本",
    "status": "draft",
    "baseVersionId": null,
    "isDefault": true,
    "publishedAt": null,
    "createdAt": "2026-06-12T04:00:00.000Z",
    "updatedAt": "2026-06-12T04:00:00.000Z"
  }
]
```

#### 7.2.2 新增版本

- 方法：`POST`
- 路径：`/api/config/products/:productId/versions`
- 鉴权：是

Path 参数：

- `productId`：number，必填

请求体：

```json
{
  "version": "1.1.0",
  "name": "菜单版本 1.1.0",
  "status": "draft",
  "baseVersionId": null,
  "isDefault": false
}
```

字段说明：

- `version`：string，必填，同产品下唯一
- `name`：string，必填，未传时使用 `version`
- `status`：`draft | published | deprecated`，可选，默认 `draft`
- `baseVersionId`：number，可选
- `isDefault`：boolean，可选，默认 `false`

响应 `data`：`ConfigMenuVersion`

说明：当 `isDefault=true` 时，会取消同产品下其他版本的默认状态。

#### 7.2.3 更新版本

- 方法：`PUT`
- 路径：`/api/config/versions/:versionId`
- 鉴权：是

Path 参数：

- `versionId`：number，必填

请求体：

```json
{
  "version": "1.1.1",
  "name": "菜单版本 1.1.1",
  "status": "draft"
}
```

响应 `data`：`ConfigMenuVersion`

#### 7.2.4 删除版本

- 方法：`DELETE`
- 路径：`/api/config/versions/:versionId`
- 鉴权：是

Path 参数：

- `versionId`：number，必填

响应 `data`：

```json
{
  "deletedId": 2
}
```

说明：默认版本不能删除。

#### 7.2.5 复制版本

- 方法：`POST`
- 路径：`/api/config/versions/:versionId/copy`
- 鉴权：是

Path 参数：

- `versionId`：number，必填，源版本 ID

请求体：

```json
{
  "version": "1.2.0",
  "name": "从 1.1.0 复制"
}
```

响应 `data`：新建的 `ConfigMenuVersion`

说明：会复制源版本下所有菜单，并保持父子关系。

#### 7.2.6 发布版本

- 方法：`POST`
- 路径：`/api/config/versions/:versionId/publish`
- 鉴权：是

响应 `data`：`ConfigMenuVersion`

说明：只有 `draft` 版本允许发布，发布后 `status=published`，并设置 `publishedAt`。

#### 7.2.7 设置默认版本

- 方法：`POST`
- 路径：`/api/config/versions/:versionId/set-default`
- 鉴权：是

响应 `data`：`ConfigMenuVersion`

说明：同产品下只会有一个默认版本。

#### 7.2.8 废弃版本

- 方法：`POST`
- 路径：`/api/config/versions/:versionId/deprecate`
- 鉴权：是

响应 `data`：`ConfigMenuVersion`

说明：默认版本不能废弃。

### 7.3 菜单管理（默认产品/默认版本）

不带 `productId` 和 `versionId` 的菜单接口会自动使用默认产品和默认版本。

#### 7.3.1 获取菜单列表

- 方法：`GET`
- 路径：`/api/config/list`
- 鉴权：是

响应 `data`：`MenuItem[]`

```json
[
  {
    "id": 1,
    "uuid": "1",
    "__id": "1",
    "_id": "1",
    "productId": 1,
    "versionId": 1,
    "parentId": 0,
    "title": "基础平台",
    "name": "基础平台",
    "type": "APP",
    "appId": "basic",
    "appName": "基础平台",
    "path": "",
    "permission": "",
    "permissionCode": "",
    "__appId": "basic",
    "menuId": null,
    "buttonId": null,
    "dirId": null,
    "icon": "Grid",
    "sort": 1,
    "enabled": true,
    "effectiveEnabled": true
  }
]
```

#### 7.3.2 新增菜单

- 方法：`POST`
- 路径：`/api/config/create`
- 鉴权：是

请求体：

```json
{
  "title": "系统管理",
  "type": "MENU",
  "appId": "basic",
  "appName": "",
  "path": "/system",
  "permission": "",
  "permissionCode": "",
  "icon": "Setting",
  "sort": 1,
  "parentId": 1,
  "enabled": true
}
```

字段约束：

- `title`：string，必填
- `type`：`APP | DIR | MENU | BUTTON`，必填
- `appId`：string，可选；`APP` 类型必填
- `appName`：string，可选；`APP` 类型必填，未传时使用 `title`
- `path`：string，可选；`MENU` 类型必填
- `permission`：string，可选；兼容旧字段
- `permissionCode`：string，可选；`BUTTON` 类型必填
- `icon`：string，可选
- `sort`：number，可选，最小 `0`
- `parentId`：number，可选，最小 `0`，默认 `0`
- `enabled`：boolean，可选，默认 `true`

响应 `data`：`MenuItem`

#### 7.3.3 更新菜单

- 方法：`PUT`
- 路径：`/api/config/update`
- 鉴权：是

请求体：

```json
{
  "id": 1,
  "title": "系统管理",
  "type": "MENU",
  "path": "/system",
  "permissionCode": "",
  "icon": "Setting",
  "sort": 2,
  "parentId": 1,
  "enabled": true
}
```

字段约束：

- `id`：number，必填，最小 `1`
- 其余字段可选，约束同新增菜单

响应 `data`：`MenuItem`

#### 7.3.4 删除菜单

- 方法：`DELETE`
- 路径：`/api/config/delete`
- 鉴权：是

请求体：

```json
{
  "id": 1
}
```

响应 `data`：

```json
{
  "deletedIds": [1, 3, 8]
}
```

说明：会同时删除子节点。

#### 7.3.5 获取菜单树

- 方法：`GET`
- 路径：`/api/config/tree`
- 鉴权：是

响应 `data`：`MenuTreeItem[]`，比 `MenuItem` 多 `children` 字段。

#### 7.3.6 导入菜单 JSON

- 方法：`POST`
- 路径：`/api/config/import/json`
- 鉴权：是

请求体支持三种格式：

```json
[
  {
    "title": "基础平台",
    "type": "APP",
    "appId": "basic",
    "appName": "基础平台",
    "children": []
  }
]
```

或：

```json
{
  "menus": []
}
```

或：

```json
{
  "data": []
}
```

响应 `data`：

```json
{
  "imported": 10
}
```

说明：导入前会清空当前上下文中的菜单，只允许导入到 `draft` 版本。

#### 7.3.7 导出菜单 JSON

- 方法：`GET`
- 路径：`/api/config/export/json`
- 鉴权：是

响应：

- `Content-Type: application/json; charset=utf-8`
- 附件下载文件名：`menu-data.json`

#### 7.3.8 导出菜单 Excel

- 方法：`GET`
- 路径：`/api/config/export/excel`
- 鉴权：是

响应：

- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- 附件下载文件名：`menu.xlsx`

### 7.4 菜单管理（指定产品/版本）

以下接口与默认菜单接口行为一致，只是显式指定产品和版本：

- `GET /api/config/products/:productId/versions/:versionId/list`
- `POST /api/config/products/:productId/versions/:versionId/create`
- `PUT /api/config/products/:productId/versions/:versionId/update`
- `DELETE /api/config/products/:productId/versions/:versionId/delete`
- `GET /api/config/products/:productId/versions/:versionId/tree`
- `POST /api/config/products/:productId/versions/:versionId/import/json`
- `GET /api/config/products/:productId/versions/:versionId/export/json`
- `GET /api/config/products/:productId/versions/:versionId/export/excel`

Path 参数：

- `productId`：number，必填
- `versionId`：number，必填

说明：

- `productId` 必须存在且产品未停用
- `versionId` 必须属于当前产品
- 新增、更新、删除、导入只允许操作 `draft` 版本

## 8. GitLab 模块

### 8.1 获取 GitLab 实例列表

- 方法：`GET`
- 路径：`/api/gitlab/instances`
- 鉴权：是

响应 `data`：`GitInstanceView[]`

```json
[
  {
    "id": 1,
    "name": "gitlab-main",
    "url": "http://gitlab.local",
    "createdAt": "2026-06-12T04:00:00.000Z",
    "updatedAt": "2026-06-12T04:00:00.000Z"
  }
]
```

说明：响应不会返回 token。

### 8.2 新增 GitLab 实例

- 方法：`POST`
- 路径：`/api/gitlab/instances`
- 鉴权：是

请求体：

```json
{
  "name": "gitlab-main",
  "url": "http://gitlab.local",
  "token": "glpat-xxxx"
}
```

字段约束：

- `name`：string，必填，非空
- `url`：string，必填，URL 格式，允许内网域名/IP
- `token`：string，必填，非空

响应 `data`：`GitInstanceView`

### 8.3 更新 GitLab 实例

- 方法：`PUT`
- 路径：`/api/gitlab/instances`
- 鉴权：是

请求体：

```json
{
  "id": 1,
  "name": "gitlab-main-updated",
  "url": "http://gitlab.local",
  "token": "glpat-yyyy"
}
```

字段约束：

- `id`：number，必填，最小 `1`
- `name`、`url`、`token`：可选

响应 `data`：`GitInstanceView`

### 8.4 删除 GitLab 实例

- 方法：`DELETE`
- 路径：`/api/gitlab/instances`
- 鉴权：是

请求体：

```json
{
  "id": 1
}
```

响应 `data`：

```json
{
  "id": 1
}
```

### 8.5 测试实例连接

- 方法：`GET`
- 路径：`/api/gitlab/instances/test`
- 鉴权：是

Query 参数：

- `instanceId`：number，必填，最小 `1`

响应 `data`：

```json
{
  "ok": true,
  "message": "connected"
}
```

### 8.6 获取项目列表

- 方法：`GET`
- 路径：`/api/gitlab/projects`
- 鉴权：是

Query 参数：

- `instanceId`：number，必填，最小 `1`
- `keyword`：string，可选
- `page`：number，可选，默认 `1`，最小 `1`
- `pageSize`：number，可选，默认 `20`，最小 `1`

响应 `data`：`GitProjectsResult`

```json
{
  "items": [
    {
      "id": 100,
      "name": "devops-backend",
      "pathWithNamespace": "group/devops-backend",
      "defaultBranch": "main",
      "webUrl": "http://gitlab.local/group/devops-backend",
      "lastActivityAt": "2026-06-12T04:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 8.7 获取分支列表

- 方法：`GET`
- 路径：`/api/gitlab/branches`
- 鉴权：是

Query 参数：

- `instanceId`：number，必填，最小 `1`
- `projectId`：number，必填，最小 `1`
- `keyword`：string，可选
- `page`：number，可选，默认 `1`，最小 `1`
- `pageSize`：number，可选，默认 `20`，最小 `1`

响应 `data`：`GitBranchesResult`

```json
{
  "items": [
    {
      "name": "main",
      "merged": false,
      "protected": true,
      "default": true
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 8.8 获取标签列表

- 方法：`GET`
- 路径：`/api/gitlab/tags`
- 鉴权：是

Query 参数：

- `instanceId`：number，必填，最小 `1`
- `projectId`：number，必填，最小 `1`
- `keyword`：string，可选
- `page`：number，可选，默认 `1`，最小 `1`
- `pageSize`：number，可选，默认 `20`，最小 `1`

响应 `data`：`GitTagsResult`

```json
{
  "items": [
    {
      "name": "v1.0.0"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 8.9 获取命名空间列表

- 方法：`GET`
- 路径：`/api/gitlab/namespaces`
- 鉴权：是

Query 参数：

- `instanceId`：number，必填，最小 `1`
- `keyword`：string，可选
- `page`：number，可选，默认 `1`，最小 `1`
- `pageSize`：number，可选，默认 `20`，最小 `1`

响应 `data`：`GitNamespacesResult`

```json
{
  "items": [
    {
      "id": 10,
      "name": "platform",
      "fullPath": "group/platform"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 8.10 查询 CI/CD 打包任务列表

- 方法：`GET`
- 路径：`/api/gitlab/ci/tasks`
- 鉴权：是

Query 参数：

- `instanceId`：number，可选，最小 `1`
- `page`：number，可选，默认 `1`，最小 `1`
- `pageSize`：number，可选，默认 `20`，最小 `1`

响应 `data`：

```json
{
  "items": [
    {
      "id": 1,
      "gitInstanceId": 1,
      "productName": "基础平台",
      "taskName": "基础平台提测包",
      "version": "2.1.0",
      "description": "本次提测构建",
      "status": "running",
      "triggeredBy": null,
      "errorMessage": null,
      "startedAt": "2026-06-12T04:00:00.000Z",
      "finishedAt": null,
      "createdAt": "2026-06-12T04:00:00.000Z",
      "updatedAt": "2026-06-12T04:00:00.000Z",
      "projectCount": 2,
      "successCount": 1,
      "failedCount": 0,
      "runningCount": 1,
      "projects": []
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 8.11 查询 CI/CD 打包任务详情

- 方法：`GET`
- 路径：`/api/gitlab/ci/tasks/:id`
- 鉴权：是

响应 `data`：`GitCiBuildTask`

### 8.12 触发 CI/CD 打包任务

- 方法：`POST`
- 路径：`/api/gitlab/ci/tasks`
- 鉴权：是

请求体：

```json
{
  "instanceId": 1,
  "productName": "基础平台提测包",
  "taskName": "基础平台提测包",
  "version": "2.1.0",
  "description": "本次提测构建",
  "triggeredBy": "admin",
  "projects": [
    {
      "projectId": 101,
      "projectName": "backend",
      "pathWithNamespace": "group/backend",
      "ref": "main"
    },
    {
      "projectId": 102,
      "projectName": "frontend",
      "pathWithNamespace": "group/frontend",
      "ref": "release-1.0"
    }
  ]
}
```

字段约束：

- `instanceId`：number，必填，最小 `1`
- `productName`：string，必填，兼容字段，当前可与任务名称保持一致
- `taskName`：string，可选，任务名称；未传时使用 `productName`
- `version`：string，可选，产品/发布版本；当前页面必填
- `description`：string，可选，任务描述
- `triggeredBy`：string，可选
- `projects`：数组，必填，至少 1 项
- `projects[].projectId`：number，必填，最小 `1`
- `projects[].projectName`：string，必填
- `projects[].pathWithNamespace`：string，可选
- `projects[].ref`：string，必填，分支或 tag 名称

响应 `data`：`GitCiBuildTask`

说明：

- 后端会逐个调用 GitLab `POST /projects/:id/pipeline`
- 会向 pipeline 传入变量 `PRODUCT_NAME`、`PRODUCT_VERSION` 和 `DEVOPS_BUILD_TASK_ID`
- 单个仓库触发失败不会中断其他仓库，任务会聚合为 `failed` 或 `partial`

### 8.13 刷新 CI/CD 打包任务状态

- 方法：`POST`
- 路径：`/api/gitlab/ci/tasks/:id/refresh`
- 鉴权：是

响应 `data`：`GitCiBuildTask`

说明：会查询各子项目 pipeline 状态，并刷新任务聚合状态。

### 8.14 重新打包

- 方法：`POST`
- 路径：`/api/gitlab/ci/tasks/:id/rebuild`
- 鉴权：是

响应 `data`：新的 `GitCiBuildTask`

说明：会基于历史任务中的产品名称、仓库和分支，创建并触发一条新的打包任务。

## 9. Workspace 蓝图模块

### 9.1 获取蓝图列表

- 方法：`GET`
- 路径：`/api/workspace/blueprints`
- 鉴权：是

响应 `data`：`WorkspaceBlueprintView[]`

```json
[
  {
    "id": 1,
    "name": "研发工作台",
    "description": "后端 + 前端",
    "gitInstanceId": 1,
    "createdAt": "2026-06-12T04:00:00.000Z",
    "updatedAt": "2026-06-12T04:00:00.000Z",
    "projects": [
      {
        "id": 11,
        "projectId": 101,
        "projectName": "backend",
        "branch": "main",
        "refType": "branch",
        "order": 1
      }
    ]
  }
]
```

### 9.2 新增蓝图

- 方法：`POST`
- 路径：`/api/workspace/blueprints`
- 鉴权：是

请求体：

```json
{
  "name": "研发工作台",
  "description": "后端 + 前端",
  "gitInstanceId": 1,
  "projects": [
    {
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "refType": "branch",
      "order": 1
    }
  ]
}
```

字段约束：

- `name`：string，必填
- `description`：string，可选
- `gitInstanceId`：number，必填，最小 `1`
- `projects`：数组，必填，至少 1 项
- `projects[].projectId`：number，必填，最小 `1`
- `projects[].projectName`：string，必填
- `projects[].branch`：string，必填；当 `refType=tag` 时表示 tag 名
- `projects[].refType`：`branch | tag`，可选，默认 `branch`
- `projects[].order`：number，必填，最小 `1`

响应 `data`：`WorkspaceBlueprintView`

### 9.3 更新蓝图

- 方法：`PUT`
- 路径：`/api/workspace/blueprints`
- 鉴权：是

请求体：

```json
{
  "id": 1,
  "name": "研发工作台-v2",
  "description": "升级后的蓝图",
  "gitInstanceId": 1,
  "projects": [
    {
      "projectId": 101,
      "projectName": "backend",
      "branch": "release-1.0",
      "refType": "branch",
      "order": 1
    }
  ]
}
```

字段约束：

- `id`：number，必填，最小 `1`
- 其余字段均可选
- 如果传 `projects`，必须至少 1 项

响应 `data`：`WorkspaceBlueprintView`

### 9.4 删除蓝图

- 方法：`DELETE`
- 路径：`/api/workspace/blueprints`
- 鉴权：是

请求体：

```json
{
  "id": 1
}
```

响应 `data`：

```json
{
  "id": 1
}
```

说明：如果蓝图已经被运行任务引用，会返回 `409 Conflict`。

### 9.5 导出蓝图 JSON

- 方法：`GET`
- 路径：`/api/workspace/blueprints/export/json`
- 鉴权：是

Query 参数：

- `id`：number，必填

响应 `data`：

```json
{
  "workspaceName": "研发工作台",
  "gitInstanceId": 1,
  "description": "后端 + 前端",
  "projects": [
    {
      "projectId": 101,
      "name": "backend",
      "branch": "main",
      "refType": "branch"
    }
  ]
}
```

### 9.6 导入蓝图 JSON

- 方法：`POST`
- 路径：`/api/workspace/blueprints/import/json`
- 鉴权：是

请求体：

```json
{
  "workspaceName": "研发工作台",
  "description": "后端 + 前端",
  "gitInstanceId": 1,
  "projects": [
    {
      "projectId": 101,
      "name": "backend",
      "branch": "main",
      "refType": "branch"
    }
  ]
}
```

字段约束：

- `workspaceName`：string，必填
- `description`：string，可选
- `gitInstanceId`：number，必填，最小 `1`
- `projects`：数组，必填，至少 1 项
- `projects[].projectId`：number，必填，最小 `1`
- `projects[].name`：string，必填
- `projects[].branch`：string，必填
- `projects[].refType`：`branch | tag`，可选，默认 `branch`

响应 `data`：`WorkspaceBlueprintView`

## 10. Runtime 运行时模块

### 10.1 生成执行计划

- 方法：`POST`
- 路径：`/api/runtime/plan`
- 鉴权：是

请求体：

```json
{
  "blueprintId": 1
}
```

字段约束：

- `blueprintId`：number，必填，最小 `1`

响应 `data`：`RuntimePlan`

```json
{
  "workspaceName": "研发工作台",
  "workspaceSlug": "yan-fa-gong-zuo-tai",
  "rootDir": "C:\\WORKCODE\\工具开发\\dev-ops\\workspace\\runtime\\task-0\\yan-fa-gong-zuo-tai",
  "actions": [
    {
      "type": "clone",
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "refType": "branch",
      "targetDir": "backend"
    }
  ]
}
```

说明：

- 该接口只生成预览计划，`rootDir` 中的任务号为 `task-0`
- 实际创建任务时会使用真实任务 ID 重新生成计划
- `targetDir` 是相对工作区根目录的子目录名

### 10.2 校验执行计划

- 方法：`POST`
- 路径：`/api/runtime/validate`
- 鉴权：是

请求体：

```json
{
  "blueprintId": 1
}
```

响应 `data`：`RuntimeValidationResult`

```json
{
  "valid": true,
  "errors": [],
  "warnings": [],
  "infos": []
}
```

### 10.3 创建运行任务

- 方法：`POST`
- 路径：`/api/runtime/tasks`
- 鉴权：是

请求体：

```json
{
  "blueprintId": 1
}
```

响应 `data`：

```json
{
  "taskId": 10,
  "status": "validated"
}
```

说明：

- 创建任务后会生成真实计划快照
- 校验通过时状态为 `validated`
- 校验失败时状态为 `failed`

### 10.4 查询任务列表

- 方法：`GET`
- 路径：`/api/runtime/tasks`
- 鉴权：是

响应 `data`：`RuntimeTaskSummary[]`

```json
[
  {
    "id": 10,
    "workspaceName": "研发工作台",
    "status": "validated",
    "progress": "queued",
    "progressMessage": "task created",
    "workspaceStatus": "created",
    "createdAt": "2026-06-12T04:00:00.000Z"
  }
]
```

### 10.5 查询任务详情

- 方法：`GET`
- 路径：`/api/runtime/tasks/:id`
- 鉴权：是

Path 参数：

- `id`：number，必填，最小 `1`

响应 `data`：`RuntimeTask`

### 10.6 查询任务事件

- 方法：`GET`
- 路径：`/api/runtime/tasks/:id/events`
- 鉴权：是

响应 `data`：`RuntimeTaskEvent[]`

```json
[
  {
    "id": 1,
    "taskId": 10,
    "eventType": "TASK_CREATED",
    "progress": "queued",
    "message": "runtime task created",
    "payloadJson": {
      "blueprintId": 1
    },
    "createdAt": "2026-06-12T04:00:00.000Z"
  }
]
```

### 10.7 查询任务日志

- 方法：`GET`
- 路径：`/api/runtime/tasks/:id/logs`
- 鉴权：是

响应 `data`：`RuntimeTaskLog[]`

```json
[
  {
    "id": 1,
    "taskId": 10,
    "level": "INFO",
    "progress": "cloning",
    "message": "cloning backend -> C:\\workspace\\runtime\\task-10\\backend",
    "createdAt": "2026-06-12T04:00:00.000Z"
  }
]
```

### 10.8 执行任务

- 方法：`POST`
- 路径：`/api/runtime/tasks/:id/execute`
- 鉴权：是

Path 参数：

- `id`：number，必填，最小 `1`

响应 `data`：

```json
{
  "taskId": 10,
  "status": "success"
}
```

说明：

- 执行前会校验运行环境
- 执行器会按计划 clone GitLab 项目
- 成功后会创建 `RuntimeWorkspace` 元数据
- 执行失败时 `status` 可能为 `failed`，并写入事件和日志

### 10.9 清理任务工作区

- 方法：`POST`
- 路径：`/api/runtime/tasks/:id/cleanup`
- 鉴权：是

响应 `data`：

```json
{
  "taskId": 10,
  "workspaceStatus": "cleaned"
}
```

说明：运行中的任务不能清理。

### 10.10 删除任务

- 方法：`DELETE`
- 路径：`/api/runtime/tasks/:id`
- 鉴权：是

响应 `data`：

```json
{
  "taskId": 10
}
```

说明：运行中的任务不能删除。

### 10.11 查询工作区列表

- 方法：`GET`
- 路径：`/api/runtime/workspaces`
- 鉴权：是

响应 `data`：`RuntimeWorkspace[]`

```json
[
  {
    "id": 1,
    "taskId": 10,
    "workspaceName": "研发工作台",
    "rootDir": "C:\\WORKCODE\\工具开发\\dev-ops\\workspace\\runtime\\task-10\\yan-fa-gong-zuo-tai",
    "gitInstanceId": 1,
    "favorite": false,
    "status": "active",
    "currentBranch": "main",
    "lastSyncAt": null,
    "createdAt": "2026-06-12T04:00:00.000Z",
    "updatedAt": "2026-06-12T04:00:00.000Z",
    "lastUsedAt": "2026-06-12T04:00:00.000Z",
    "isArchived": false,
    "archivedFileName": null
  }
]
```

### 10.12 查询工作区详情

- 方法：`GET`
- 路径：`/api/runtime/workspaces/:id`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

### 10.13 重新打开工作区

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/reopen`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

说明：会更新最近使用时间，并写入事件和日志。

### 10.14 归档工作区

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/archive`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

说明：

- 会将工作区打包到 `exports/runtime`
- 包内包含 workspace 内容；如果存在 `tool` 目录，也会一并拷贝
- 返回数据中 `isArchived=true`，`archivedFileName` 为 zip 文件名

### 10.15 收藏/取消收藏工作区

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/favorite`
- 鉴权：是

请求体：

```json
{
  "favorite": true
}
```

响应 `data`：`RuntimeWorkspace`

### 10.16 在 VS Code 打开工作区

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/open`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

说明：

- Windows 下执行 `cmd /c code .`
- macOS 下执行 `open -a Visual Studio Code <rootDir>`
- Linux 下执行 `code .`

### 10.17 打开工作区终端

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/open-terminal`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

说明：

- Windows 下打开 PowerShell
- macOS 下打开 Terminal
- Linux 下优先使用 `gnome-terminal`，否则使用 `x-terminal-emulator`

### 10.18 同步工作区代码

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/sync`
- 鉴权：是

响应 `data`：`RuntimeWorkspace`

行为说明：

- 执行 `git fetch`
- 切换到当前分支
- 执行 `git pull origin <currentBranch>`
- 移除嵌套子仓库 `.git` 目录
- 更新 `currentBranch`、`lastSyncAt`、`lastUsedAt`

### 10.19 推送工作区到 GitLab

- 方法：`POST`
- 路径：`/api/runtime/workspaces/:id/push`
- 鉴权：是

请求体：

```json
{
  "projectName": "研发工作台",
  "projectPath": "devops-workspace",
  "branch": "main",
  "namespaceId": 10
}
```

字段说明：

- `projectName`：string，可选，远程项目名称，默认使用 `workspaceName`
- `projectPath`：string，可选，远程项目 path，默认根据 `workspaceName` 生成
- `branch`：string，可选，默认使用工作区当前分支，仍为空时使用 `main`
- `namespaceId`：number，可选，GitLab 命名空间 ID

响应 `data`：

```json
{
  "workspaceId": 1,
  "projectId": 200,
  "projectWebUrl": "http://gitlab.local/group/devops-workspace",
  "remoteUrl": "http://gitlab.local/group/devops-workspace.git",
  "branch": "main"
}
```

说明：

- 如果远程项目不存在，会尝试创建私有项目
- 如果工作区还不是 Git 仓库，会初始化仓库并提交快照
- 如果已有修改，会自动提交 `chore: update workspace snapshot`
- 推送使用临时 remote 名称 `runtime-origin`

### 10.20 下载归档工作区

- 方法：`GET`
- 路径：`/api/runtime/workspaces/:id/download`
- 鉴权：是

响应：

- `Content-Type: application/zip`
- `Content-Disposition: attachment; filename*=UTF-8''<workspaceName>-<id>.zip`

说明：

- 下载前必须先调用归档接口
- 如果尚未归档，会返回 `400 Bad Request`

## 11. 数据结构附录

### 11.1 ConfigProduct

```json
{
  "id": 1,
  "code": "basic-platform",
  "name": "基础平台",
  "description": "基础平台菜单配置",
  "enabled": true,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date"
}
```

### 11.2 ConfigMenuVersion

```json
{
  "id": 1,
  "productId": 1,
  "version": "1.0.0",
  "name": "默认菜单版本",
  "status": "draft",
  "baseVersionId": null,
  "isDefault": true,
  "publishedAt": null,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date"
}
```

### 11.3 MenuItem

```json
{
  "id": 1,
  "uuid": "1",
  "__id": "1",
  "_id": "1",
  "productId": 1,
  "versionId": 1,
  "parentId": 0,
  "title": "系统管理",
  "name": "系统管理",
  "type": "MENU",
  "appId": "",
  "appName": "",
  "path": "/system",
  "permission": "",
  "permissionCode": "",
  "__appId": "basic",
  "menuId": 1,
  "buttonId": null,
  "dirId": null,
  "icon": "Setting",
  "sort": 1,
  "enabled": true,
  "effectiveEnabled": true
}
```

### 11.4 GitInstanceView

```json
{
  "id": 1,
  "name": "gitlab-main",
  "url": "http://gitlab.local",
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date"
}
```

### 11.5 WorkspaceBlueprintView

```json
{
  "id": 1,
  "name": "研发工作台",
  "description": "后端 + 前端",
  "gitInstanceId": 1,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date",
  "projects": [
    {
      "id": 11,
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "refType": "branch",
      "order": 1
    }
  ]
}
```

### 11.6 GitCiBuildTask

```json
{
  "id": 1,
  "gitInstanceId": 1,
  "productName": "基础平台",
  "taskName": "基础平台提测包",
  "version": "2.1.0",
  "description": "本次提测构建",
  "status": "running",
  "triggeredBy": null,
  "errorMessage": null,
  "startedAt": "ISO Date",
  "finishedAt": null,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date",
  "projectCount": 2,
  "successCount": 1,
  "failedCount": 0,
  "runningCount": 1,
  "projects": [
    {
      "id": 1,
      "taskId": 1,
      "projectId": 101,
      "projectName": "backend",
      "pathWithNamespace": "group/backend",
      "ref": "main",
      "pipelineId": 9001,
      "status": "running",
      "webUrl": "http://gitlab.local/group/backend/-/pipelines/9001",
      "errorMessage": null,
      "triggeredAt": "ISO Date",
      "finishedAt": null,
      "createdAt": "ISO Date",
      "updatedAt": "ISO Date"
    }
  ]
}
```

### 11.7 RuntimePlan

```json
{
  "workspaceName": "研发工作台",
  "workspaceSlug": "yan-fa-gong-zuo-tai",
  "rootDir": "absolute path",
  "actions": [
    {
      "type": "clone",
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "refType": "branch",
      "targetDir": "backend"
    }
  ]
}
```

### 11.8 RuntimeValidationResult

```json
{
  "valid": false,
  "errors": [
    {
      "level": "ERROR",
      "code": "GIT_INSTANCE_NOT_FOUND",
      "message": "Git instance not found",
      "meta": {}
    }
  ],
  "warnings": [],
  "infos": []
}
```

### 11.9 RuntimeTask

```json
{
  "id": 10,
  "blueprintId": 1,
  "workspaceName": "研发工作台",
  "status": "validated",
  "plan": {
    "workspaceName": "研发工作台",
    "workspaceSlug": "yan-fa-gong-zuo-tai",
    "rootDir": "absolute path",
    "actions": []
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": [],
    "infos": []
  },
  "createdAt": "ISO Date",
  "startedAt": null,
  "finishedAt": null,
  "errorMessage": null,
  "progress": "queued",
  "progressMessage": "task created",
  "workspaceStatus": "created"
}
```

### 11.10 RuntimeWorkspace

```json
{
  "id": 1,
  "taskId": 10,
  "workspaceName": "研发工作台",
  "rootDir": "absolute path",
  "gitInstanceId": 1,
  "favorite": false,
  "status": "active",
  "currentBranch": "main",
  "lastSyncAt": null,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date",
  "lastUsedAt": "ISO Date",
  "isArchived": false,
  "archivedFileName": null
}
```

## 12. 注意事项

- 全局 `ValidationPipe` 开启了 `whitelist`、`transform`、`forbidNonWhitelisted`。
- 带 DTO 的接口会拒绝未声明字段。
- 配置中心的产品/版本接口使用手动校验，允许传入对象，但只会使用服务中读取的字段。
- GitLab token 会加密保存，实例查询接口不会返回 token。
- GitLab 查询项目、分支、标签、命名空间有短期内存缓存，缓存时间约 20 秒。
- Runtime 删除目录有安全校验，只允许删除 `workspace/runtime/task-<id>` 下面的内容。
- `open`、`open-terminal` 接口会在服务端机器上打开 VS Code 或终端。
- 工作区归档文件存放在 `exports/runtime`。
