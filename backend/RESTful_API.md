# DevOps Studio Backend 接口文档（RESTful 风格）

## 1. 基础信息

- 服务地址：http://localhost:3000
- 全局前缀：/api
- 例外路径：/auth/gitlab/callback（不带 /api 前缀）
- 认证方式：Bearer Token（JWT）
- Content-Type：application/json

## 2. 通用响应结构

### 2.1 业务成功响应

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

字段说明：
- code：0 表示成功
- message：业务消息
- data：业务数据

### 2.2 认证失败（Nest 默认异常）

```json
{
  "statusCode": 401,
  "message": "Missing or invalid authorization header",
  "error": "Unauthorized"
}
```

### 2.3 参数校验失败（ValidationPipe）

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

公开接口（无需 Authorization）：
- POST /api/auth/login
- GET /api/auth/gitlab/authorize
- GET /auth/gitlab/callback
- GET /api/health

其余接口均需要请求头：
- Authorization: Bearer <token>

## 4. 枚举定义

### 4.1 RuntimeTaskStatus
- pending
- validated
- queued
- running
- success
- failed
- cancelled

### 4.2 RuntimeTaskProgress
- queued
- preparing
- cloning
- checkout
- completed
- failed

### 4.3 RuntimeWorkspaceStatus（任务内工作区状态）
- created
- active
- expired
- cleaned

### 4.4 RuntimeWorkspaceLifecycleStatus（工作区元数据状态）
- created
- active
- archived
- cleaned

## 5. 接口清单

---

## 5.1 Auth 模块

### 5.1.1 登录
- 方法：POST
- 路径：/api/auth/login
- 鉴权：否

请求体：
```json
{
  "username": "admin",
  "password": "admin123"
}
```

字段约束：
- username：string，必填，非空
- password：string，必填，最少 6 位

响应 data：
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

### 5.1.2 GitLab OAuth 授权跳转
- 方法：GET
- 路径：/api/auth/gitlab/authorize
- 鉴权：否

Query 参数：
- state：string，可选

响应：
- 302 Redirect 到 GitLab OAuth 授权地址

### 5.1.3 GitLab OAuth 回调
- 方法：GET
- 路径：/auth/gitlab/callback
- 鉴权：否

Query 参数：
- code：string，可选
- state：string，可选
- error：string，可选

响应：
- 302 Redirect 到前端回调地址
- 成功时会拼接 token、username、role、userId、authSource、state
- 失败时拼接 error（如 missing_code、oauth_login_failed）

---

## 5.2 Health 模块

### 5.2.1 健康检查
- 方法：GET
- 路径：/api/health
- 鉴权：否

响应 data：
```json
{
  "status": "up"
}
```

---

## 5.3 Config 菜单模块

### 5.3.1 获取菜单列表
- 方法：GET
- 路径：/api/config/list
- 鉴权：是

响应 data：MenuItem[]
```json
[
  {
    "id": 1,
    "parentId": 0,
    "title": "Dashboard",
    "path": "/dashboard",
    "icon": "dashboard",
    "sort": 1
  }
]
```

### 5.3.2 新增菜单
- 方法：POST
- 路径：/api/config/create
- 鉴权：是

请求体：
```json
{
  "title": "Dashboard",
  "path": "/dashboard",
  "icon": "dashboard",
  "sort": 1,
  "parentId": 0
}
```

字段约束：
- title：string，必填
- path：string，必填
- icon：string，可选
- sort：int，可选，最小 0
- parentId：int，可选，最小 0

响应 data：MenuItem

### 5.3.3 更新菜单
- 方法：PUT
- 路径：/api/config/update
- 鉴权：是

请求体：
```json
{
  "id": 1,
  "title": "概览",
  "path": "/overview",
  "icon": "home",
  "sort": 2,
  "parentId": 0
}
```

字段约束：
- id：int，必填，最小 1
- 其余字段可选（同 create）

响应 data：MenuItem

### 5.3.4 删除菜单（含子节点）
- 方法：DELETE
- 路径：/api/config/delete
- 鉴权：是

请求体：
```json
{
  "id": 1
}
```

响应 data：
```json
{
  "deletedIds": [1, 3, 8]
}
```

### 5.3.5 获取菜单树
- 方法：GET
- 路径：/api/config/tree
- 鉴权：是

响应 data：MenuTreeItem[]（含 children）

### 5.3.6 导出菜单 JSON
- 方法：GET
- 路径：/api/config/export/json
- 鉴权：是

响应：
- Content-Type: application/json; charset=utf-8
- 附件下载文件名：menu.json

### 5.3.7 导出菜单 Excel
- 方法：GET
- 路径：/api/config/export/excel
- 鉴权：是

响应：
- Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
- 附件下载文件名：menu.xlsx

---

## 5.4 GitLab 实例与仓库模块

说明：实际生效的是 src/modules/git 里的 GitlabController，对应路径前缀 /api/gitlab。

### 5.4.1 获取 GitLab 实例列表
- 方法：GET
- 路径：/api/gitlab/instances
- 鉴权：是

响应 data：GitInstanceView[]
```json
[
  {
    "id": 1,
    "name": "gitlab-main",
    "url": "http://gitlab.local",
    "createdAt": "2026-05-19T10:00:00.000Z",
    "updatedAt": "2026-05-19T10:00:00.000Z"
  }
]
```

### 5.4.2 新增 GitLab 实例
- 方法：POST
- 路径：/api/gitlab/instances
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
- name：string，必填
- url：string，必填，URL 格式
- token：string，必填

响应 data：GitInstanceView

### 5.4.3 更新 GitLab 实例
- 方法：PUT
- 路径：/api/gitlab/instances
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
- id：int，必填，最小 1
- name/url/token：可选

响应 data：GitInstanceView

### 5.4.4 删除 GitLab 实例
- 方法：DELETE
- 路径：/api/gitlab/instances
- 鉴权：是

请求体：
```json
{
  "id": 1
}
```

响应 data：
```json
{
  "id": 1
}
```

### 5.4.5 测试实例连接
- 方法：GET
- 路径：/api/gitlab/instances/test
- 鉴权：是

Query 参数：
- instanceId：int，必填，最小 1

响应 data：
```json
{
  "ok": true,
  "message": "connected"
}
```

### 5.4.6 获取项目列表
- 方法：GET
- 路径：/api/gitlab/projects
- 鉴权：是

Query 参数：
- instanceId：int，必填，最小 1
- keyword：string，可选
- page：int，可选，默认 1，最小 1
- pageSize：int，可选，默认 20，最小 1

响应 data：GitProjectsResult
```json
{
  "items": [
    {
      "id": 100,
      "name": "devops-backend",
      "pathWithNamespace": "group/devops-backend",
      "defaultBranch": "main",
      "webUrl": "http://gitlab.local/group/devops-backend",
      "lastActivityAt": "2026-05-19T08:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 5.4.7 获取分支列表
- 方法：GET
- 路径：/api/gitlab/branches
- 鉴权：是

Query 参数：
- instanceId：int，必填，最小 1
- projectId：int，必填，最小 1
- keyword：string，可选
- page：int，可选，默认 1，最小 1
- pageSize：int，可选，默认 20，最小 1

响应 data：GitBranchesResult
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

---

## 5.5 Workspace 蓝图模块

### 5.5.1 获取蓝图列表
- 方法：GET
- 路径：/api/workspace/blueprints
- 鉴权：是

响应 data：WorkspaceBlueprintView[]
```json
[
  {
    "id": 1,
    "name": "研发工作台",
    "description": "后端+前端",
    "gitInstanceId": 1,
    "createdAt": "2026-05-19T10:00:00.000Z",
    "updatedAt": "2026-05-19T10:00:00.000Z",
    "projects": [
      {
        "id": 11,
        "projectId": 101,
        "projectName": "backend",
        "branch": "main",
        "order": 1
      }
    ]
  }
]
```

### 5.5.2 新增蓝图
- 方法：POST
- 路径：/api/workspace/blueprints
- 鉴权：是

请求体：
```json
{
  "name": "研发工作台",
  "description": "后端+前端",
  "gitInstanceId": 1,
  "projects": [
    {
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "order": 1
    }
  ]
}
```

字段约束：
- name：string，必填
- description：string，可选
- gitInstanceId：int，必填，最小 1
- projects：数组，必填，最少 1 项
- projects[].projectId：int，最小 1
- projects[].projectName：string，必填
- projects[].branch：string，必填
- projects[].order：int，最小 1

响应 data：WorkspaceBlueprintView

### 5.5.3 更新蓝图
- 方法：PUT
- 路径：/api/workspace/blueprints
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
      "branch": "main",
      "order": 1
    }
  ]
}
```

字段约束：
- id：int，必填，最小 1
- 其余字段均可选

响应 data：WorkspaceBlueprintView

### 5.5.4 删除蓝图
- 方法：DELETE
- 路径：/api/workspace/blueprints
- 鉴权：是

请求体：
```json
{
  "id": 1
}
```

响应 data：
```json
{
  "id": 1
}
```

### 5.5.5 导出蓝图 JSON
- 方法：GET
- 路径：/api/workspace/blueprints/export/json
- 鉴权：是

Query 参数：
- id：number，必填

响应 data：
```json
{
  "workspaceName": "研发工作台",
  "gitInstanceId": 1,
  "description": "后端+前端",
  "projects": [
    {
      "projectId": 101,
      "name": "backend",
      "branch": "main"
    }
  ]
}
```

### 5.5.6 导入蓝图 JSON
- 方法：POST
- 路径：/api/workspace/blueprints/import/json
- 鉴权：是

请求体：
```json
{
  "workspaceName": "研发工作台",
  "description": "后端+前端",
  "gitInstanceId": 1,
  "projects": [
    {
      "projectId": 101,
      "name": "backend",
      "branch": "main"
    }
  ]
}
```

字段约束：
- workspaceName：string，必填
- description：string，可选
- gitInstanceId：int，必填，最小 1
- projects：数组，必填，最少 1
- projects[].projectId：int，最小 1
- projects[].name：string，必填
- projects[].branch：string，必填

响应 data：WorkspaceBlueprintView

---

## 5.6 Runtime 运行时模块

### 5.6.1 生成执行计划
- 方法：POST
- 路径：/api/runtime/plan
- 鉴权：是

请求体：
```json
{
  "blueprintId": 1
}
```

响应 data：RuntimePlan
```json
{
  "workspaceName": "研发工作台",
  "rootDir": "C:/workspace/devops_studio/1_研发工作台",
  "actions": [
    {
      "type": "clone",
      "projectId": 101,
      "projectName": "backend",
      "branch": "main",
      "targetDir": "C:/workspace/devops_studio/1_研发工作台/backend"
    }
  ]
}
```

### 5.6.2 校验执行计划
- 方法：POST
- 路径：/api/runtime/validate
- 鉴权：是

请求体：
```json
{
  "blueprintId": 1
}
```

响应 data：RuntimeValidationResult
```json
{
  "valid": true,
  "errors": [],
  "warnings": [],
  "infos": []
}
```

### 5.6.3 创建运行任务
- 方法：POST
- 路径：/api/runtime/tasks
- 鉴权：是

请求体：
```json
{
  "blueprintId": 1
}
```

响应 data：
```json
{
  "taskId": 10,
  "status": "validated"
}
```

### 5.6.4 查询任务列表
- 方法：GET
- 路径：/api/runtime/tasks
- 鉴权：是

响应 data：RuntimeTaskSummary[] 或 RuntimeTask[]（由仓储实现返回）

### 5.6.5 查询任务详情
- 方法：GET
- 路径：/api/runtime/tasks/:id
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeTask

### 5.6.6 查询任务事件
- 方法：GET
- 路径：/api/runtime/tasks/:id/events
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeTaskEvent[]

### 5.6.7 查询任务日志
- 方法：GET
- 路径：/api/runtime/tasks/:id/logs
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeTaskLog[]

### 5.6.8 执行任务
- 方法：POST
- 路径：/api/runtime/tasks/:id/execute
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data（执行器结果，示例）：
```json
{
  "status": "success",
  "message": "task executed"
}
```

说明：实际返回由执行器实现决定；失败时可能抛出 400（环境不满足）或其他错误。

### 5.6.9 清理任务工作区
- 方法：POST
- 路径：/api/runtime/tasks/:id/cleanup
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：
```json
{
  "taskId": 10,
  "workspaceStatus": "cleaned"
}
```

### 5.6.10 查询工作区列表
- 方法：GET
- 路径：/api/runtime/workspaces
- 鉴权：是

响应 data：RuntimeWorkspace[]

### 5.6.11 查询工作区详情
- 方法：GET
- 路径：/api/runtime/workspaces/:id
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeWorkspace

### 5.6.12 重新打开工作区（更新最近使用时间）
- 方法：POST
- 路径：/api/runtime/workspaces/:id/reopen
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeWorkspace

### 5.6.13 归档工作区
- 方法：POST
- 路径：/api/runtime/workspaces/:id/archive
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeWorkspace（status=archived）

### 5.6.14 收藏/取消收藏工作区
- 方法：POST
- 路径：/api/runtime/workspaces/:id/favorite
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

请求体：
```json
{
  "favorite": true
}
```

响应 data：RuntimeWorkspace

### 5.6.15 在 VS Code 打开工作区
- 方法：POST
- 路径：/api/runtime/workspaces/:id/open
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeWorkspace

### 5.6.16 打开工作区终端
- 方法：POST
- 路径：/api/runtime/workspaces/:id/open-terminal
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

响应 data：RuntimeWorkspace

### 5.6.17 同步工作区代码
- 方法：POST
- 路径：/api/runtime/workspaces/:id/sync
- 鉴权：是

Path 参数：
- id：int，必填，最小 1

行为说明：
- 依次执行 git fetch -> git checkout 当前分支 -> git pull origin 当前分支

响应 data：RuntimeWorkspace（会更新 currentBranch、lastSyncAt、lastUsedAt）

---

## 6. 数据结构附录

### 6.1 MenuItem
```json
{
  "id": 1,
  "parentId": 0,
  "title": "string",
  "path": "string",
  "icon": "string",
  "sort": 0
}
```

### 6.2 GitInstanceView
```json
{
  "id": 1,
  "name": "string",
  "url": "string",
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date"
}
```

### 6.3 RuntimeTask
```json
{
  "id": 10,
  "blueprintId": 1,
  "workspaceName": "string",
  "status": "pending",
  "plan": {
    "workspaceName": "string",
    "rootDir": "string",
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
  "progressMessage": "string",
  "workspaceStatus": "created"
}
```

### 6.4 RuntimeWorkspace
```json
{
  "id": 1,
  "taskId": 10,
  "workspaceName": "string",
  "rootDir": "string",
  "gitInstanceId": 1,
  "favorite": false,
  "status": "active",
  "currentBranch": "main",
  "lastSyncAt": null,
  "createdAt": "ISO Date",
  "updatedAt": "ISO Date",
  "lastUsedAt": "ISO Date"
}
```

## 7. 说明与注意事项

- 控制器路径采用“动作型命名”（如 /create、/update、/delete），文档已按现状给出。
- 如需严格 REST 资源化，可后续改造为：
  - POST /config/menus
  - PUT /config/menus/:id
  - DELETE /config/menus/:id
  - 其他模块同理。
- src/modules/gitlab 下的简化 GitlabController 未在 AppModule 注册，不属于当前生效 API。
