# DevOps Studio
## Dashboard / Workspace 模块重构方案

---

# 一、当前系统状态评估

当前系统已经完成：

## Runtime 基础能力

- GitLab Instance 管理
- Project / Branch 获取
- Workspace Template（Blueprint）
- Runtime Plan
- Runtime Validation
- Runtime Task
- Clone / Checkout
- Retry Strategy
- Workspace Isolation
- Workspace Cleanup
- Workspace Productivity

当前最大问题：

不是 Runtime。

而是：

# 产品信息架构（IA）与页面结构开始混乱。

尤其：

- Dashboard 缺失
- Workspace 页面职责过重
- Runtime / Blueprint / Workspace 混在一个页面
- Menu 导航缺少产品化结构
- 页面缺少“研发平台感”

因此：

当前阶段核心目标：

# Workspace Product UX 重构。

---

# 二、Dashboard 模块设计（重点）

当前问题：

登录后没有真正的首页。

用户不知道：

- 当前有多少 Workspace
- 最近执行了什么
- 哪些模板最常用
- Runtime 是否正常
- GitLab 是否连通

因此需要：

# Workspace Dashboard

---

## Dashboard 页面目标

定位：

# 研发工作区控制台

用于：

- 查看研发环境状态
- 快速恢复 Workspace
- 查看最近任务
- 快速进入工作区
- 查看 Runtime 状态

---

## 推荐 Dashboard 路由

```txt
/dashboard
```

---

## Dashboard 页面布局

```txt
┌──────────────────────────────┐
│ 顶部统计区                    │
├──────────────────────────────┤
│ 最近 Workspace                │
├──────────────────────────────┤
│ 最近 Runtime Task             │
├──────────────────────────────┤
│ 收藏模板（Blueprint）         │
├──────────────────────────────┤
│ GitLab 实例状态               │
└──────────────────────────────┘
```

---

## 1. 顶部统计区（P0）

建议使用：

- el-card
- CSS Grid

统计项：

| 指标 | 说明 |
|---|---|
| Workspace 数量 | 当前有效工作区 |
| Blueprint 数量 | 工作区模板数量 |
| Runtime Task 数量 | 历史执行次数 |
| GitLab 实例数量 | 已连接实例 |
| 最近失败任务数 | 最近24小时 |

推荐接口：

```txt
GET /api/dashboard/summary
```

返回：

```json
{
  "workspaceCount": 12,
  "blueprintCount": 8,
  "runtimeTaskCount": 102,
  "gitlabInstanceCount": 2,
  "failedTaskCount": 1
}
```

---

## 2. 最近 Workspace（P0）

展示：

- workspaceName
- rootDir
- lastUsedAt
- status

操作：

- Open VSCode
- Open Terminal
- Sync
- Cleanup

推荐组件：

```txt
el-table
```

接口：

```txt
GET /api/runtime/workspaces/recent
```

---

## 3. 最近 Runtime Task（P0）

展示：

- taskId
- workspaceName
- status
- progress
- createdAt

操作：

- 查看详情
- 查看日志

推荐：

状态 Badge + Progress Step。

---

## 4. 收藏模板（Blueprint）（P1）

展示：

- 模板名称
- 项目数量
- 最近使用时间

操作：

- 一键生成 Workspace
- 编辑模板
- Duplicate

接口：

```txt
GET /api/workspace/templates/favorite
```

---

## 5. GitLab 实例状态（P1）

展示：

- GitLab 名称
- URL
- 连接状态
- Token 是否有效

接口：

```txt
GET /api/gitlab/health
```

---

# 三、Workspace 模块重构（重点）

当前问题：

现在页面：

```txt
Workspace =
Blueprint + Plan + Runtime Task
```

全部混在一个页面。

这是错误的信息架构。

---

# 正确结构

Workspace 模块应该拆分。

---

# 推荐路由结构（重要）

```txt
/workspace
/workspace/templates
/workspace/templates/create
/workspace/templates/:id/edit
/workspace/runtime
/workspace/runtime/tasks
/workspace/runtime/tasks/:id
/workspace/runtime/workspaces
```

---

# 四、推荐模块职责（重要）

---

## 1. 工作区模板（Blueprint）

路由：

```txt
/workspace/templates
```

职责：

仅管理：

- 模板 CRUD
- 项目选择
- 分支绑定
- 收藏
- Duplicate
- Import/Export

不要：

- Runtime
- Task
- Progress
- Execute

---

## 2. 创建工作区（Runtime Create）

路由：

```txt
/workspace/runtime/create
```

职责：

- 选择 Blueprint
- Preview Plan
- Validate
- Execute

这是：

# Runtime 入口。

---

## 3. Runtime Task 页面

路由：

```txt
/workspace/runtime/tasks
```

职责：

- 查看任务历史
- 查看日志
- 查看进度
- Retry
- Cleanup

---

## 4. Workspace 页面

路由：

```txt
/workspace/runtime/workspaces
```

职责：

- Workspace 管理
- Open VSCode
- Open Terminal
- Sync
- Favorite
- Archive

---

# 五、Menu 重构（重要）

当前问题：

Menu：

不是产品化导航。

缺少：

- 分组
- 图标
- 状态
- 可扩展结构

---

# 推荐使用

```txt
Element Plus el-menu
```

---

# 推荐菜单结构（重点）

```txt
工作台
  Dashboard

工作区
  工作区模板
  创建工作区
  Workspace 列表
  Runtime 任务

配置中心
  菜单配置

GitLab
  实例管理
  项目浏览

系统
  系统日志
  设置
```

---

# 推荐 Menu 路由

```txt
/dashboard
/workspace/templates
/workspace/runtime/create
/workspace/runtime/workspaces
/workspace/runtime/tasks
/config/menu
/gitlab/instances
/gitlab/projects
/system/settings
```

---

# 推荐 Menu Icon

| 菜单 | Icon |
|---|---|
| Dashboard | House |
| 工作区模板 | Files |
| 创建工作区 | Plus |
| Workspace | Folder |
| Runtime Task | Monitor |
| GitLab | Connection |
| 配置中心 | Setting |

---

# 推荐 Layout 结构

```txt
src/layouts/
  BasicLayout.vue
  SidebarMenu.vue
  HeaderBar.vue
```

---

# 六、前端目录结构优化（推荐）

```txt
src/
├── layouts/
├── router/
├── stores/
├── api/
├── components/
├── views/
│   ├── dashboard/
│   ├── workspace/
│   │   ├── templates/
│   │   ├── runtime/
│   │   └── workspaces/
│   ├── gitlab/
│   ├── config/
│   └── system/
```

---

# 七、当前产品最终定位（重要）

当前产品正确定位：

# Local Workspace Orchestrator

核心价值：

- 快速拉起研发环境
- 统一 Workspace 管理
- 提升研发效率
- GitLab Workspace 编排

不要继续：

- DevOps 平台化
- Runtime 内核化
- 微服务化
- 分布式化

当前阶段最重要：

# 用户体验（UX）与研发效率（Productivity）
