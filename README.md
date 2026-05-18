# DevOps Studio

DevOps Studio MVP（第一阶段）代码工作区。

## 当前状态

当前已完成：

- 前端真实工程：Vite + Vue3 + TypeScript + Element Plus + Monaco JSON 预览
- 后端真实工程：NestJS + JWT 鉴权 + Config 模块 CRUD 与导出
- 前后端已联调：登录、鉴权、Config 菜单管理、JSON/Excel 导出

## 目录说明

- frontend: Vue3 管理端
- backend: NestJS API
- docs: 研发过程文档
- workspace: 本地工作区生成目录
- exports: JSON/Excel 导出目录
- logs: 运行日志目录

## 快速开始

1. 安装依赖

```bash
cd frontend && npm install
cd ../backend && npm install
```

2. 启动后端开发服务（开发模式）

```bash
cd backend
npm run start:dev
```

3. 启动前端开发服务

```bash
cd frontend
npm run dev
```

4. 生产模式启动后端

```bash
cd backend
npm start
```

说明：npm start 已配置为先 build 再启动，可避免旧 dist 代码导致的运行偏差。

## 默认访问

- 前端: http://localhost:5173
- 后端: http://localhost:3000/api

## 默认登录账号

- 用户名: admin
- 密码: admin123

可通过环境变量覆盖：

- ADMIN_USERNAME
- ADMIN_PASSWORD
- JWT_SECRET

## 已实现功能

### Auth 模块

- POST /api/auth/login
- JWT 鉴权守卫（除 Public 接口外默认鉴权）
- 未携带 token 访问受保护接口返回 401

### Config 模块（后端）

- GET /api/config/list
- POST /api/config/create
- PUT /api/config/update
- DELETE /api/config/delete
- GET /api/config/tree
- GET /api/config/export/json
- GET /api/config/export/excel

当前 Config 数据为内存存储（MVP 阶段），重启后会清空。

### Config 页面（前端）

- 顶部操作栏：新增、导出 JSON、导出 Excel
- 左侧菜单树（el-tree）与右侧表格联动
- CRUD 弹窗（新增/编辑）与删除确认
- JSON Preview（Monaco）实时展示

页面入口：/config/menu

## 常见问题

### 1) 启动报错 EADDRINUSE:3000

原因：3000 端口被占用。

Windows 可执行：

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess
Stop-Process -Id <占用进程PID> -Force
```

### 2) 启动报数据库连接错误

若出现 TypeOrmModule 无法连接数据库，通常是旧编译产物导致。
请执行：

```bash
cd backend
npm run build
npm start
```

## 开发入口

1. 任务清单：任务清单.md
2. 前端代码：frontend/src
3. 后端代码：backend/src

## 统一返回格式约定

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

## 下一步

- Config 模块：Excel 导入能力
- GitLab 模块：真实 API 对接（项目/分支/搜索）
- Workspace 模块：多仓库 clone 与目录初始化
- 前后端联调验收：401、loading、error、导出字段正确性
