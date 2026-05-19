# 微服务脚本使用说明

本文档说明 `tool` 目录下 4 个脚本的用途与使用方法：
- `init-microapps.ps1`
- `build-microapps.ps1`
- `start-microapps-dev.ps1`
- `bootstrap-microapps.ps1`

## 1. 前置条件

请先确认以下命令可用：
- `git`
- `pnpm`
- `powershell`
- `wt`（仅启动脚本需要，用于一个窗口多 tab）

建议先进入脚本目录执行命令：

```powershell
cd .\tool
```

## 2. 脚本一览

### init-microapps.ps1

作用：
- 按脚本内置仓库地址和分支，初始化 5 个微服务项目。
- 若目录不存在：执行 `git clone`。
- 若目录已存在且是 git 仓库：执行 `git fetch` + `git checkout` + `git pull`。
- 最后执行 `pnpm install` 安装依赖。

命令：

```powershell
powershell -ExecutionPolicy Bypass -File .\init-microapps.ps1
```

预演（不实际执行 clone/pull/install）：

```powershell
powershell -ExecutionPolicy Bypass -File .\init-microapps.ps1 -DryRun
```

参数：
- `-DryRun`：仅打印将要执行的命令。

### build-microapps.ps1

作用：
- 依次执行 5 个项目的 `pnpm run build`。
- 将各项目 `dist` 输出同步到 `html/<项目名>` 目录。

命令：

```powershell
powershell -ExecutionPolicy Bypass -File .\build-microapps.ps1
```

说明：
- 当前版本无 `-DryRun` 参数。

### start-microapps-dev.ps1

作用：
- 启动所有微服务开发环境。
- 通过 Windows Terminal (`wt`) 在一个窗口中打开多个 tab。
- 每个 tab 进入一个项目目录并执行 `pnpm run dev`。

命令：

```powershell
powershell -ExecutionPolicy Bypass -File .\start-microapps-dev.ps1
```

预演（不实际启动）：

```powershell
powershell -ExecutionPolicy Bypass -File .\start-microapps-dev.ps1 -DryRun
```

参数：
- `-DryRun`：仅输出将要启动的 `wt` 命令和 tab 列表。

### bootstrap-microapps.ps1

作用：
- 一条命令串行执行三步：
1. 初始化（`init-microapps.ps1`）
2. 构建（`build-microapps.ps1`）
3. 启动（`start-microapps-dev.ps1`）

命令：

```powershell
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1
```

预演：

```powershell
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1 -DryRun
```

参数：
- `-DryRun`：
  - 会透传到 `init-microapps.ps1` 和 `start-microapps-dev.ps1`。
  - 构建步骤会被跳过（因为 `build-microapps.ps1` 当前无 DryRun 模式）。

## 3. 推荐执行顺序

首次初始化或拉取最新代码：
1. `init-microapps.ps1`
2. `build-microapps.ps1`
3. `start-microapps-dev.ps1`

可直接使用一键总控：
- `bootstrap-microapps.ps1`

## 4. 常见问题

### Q1: 提示 `pnpm is not installed or not in PATH`
处理：
- 安装 pnpm，或确认命令行能直接执行 `pnpm -v`。

### Q2: 提示 `Windows Terminal (wt) is not installed or not in PATH`
处理：
- 安装 Windows Terminal。
- 确认命令行能执行 `wt`。

### Q3: 某个项目目录存在但不是 git 仓库
处理：
- 手动检查该目录来源。
- 可删除该目录后重新执行 `init-microapps.ps1`。

### Q4: 构建后没有 `dist` 目录
处理：
- 检查对应项目 `pnpm run build` 输出日志。
- 确认项目构建脚本和环境变量配置正确。

## 5. 常用命令速查

```powershell
# 进入脚本目录
cd .\tool

# 仅预演完整流程
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1 -DryRun

# 执行完整流程
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1
```
