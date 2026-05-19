# vmicro-app 微服务架构

## 创建了产品目录

### 1、新增产品目录

### 2、输入产品项目名称与仓库链接以及分支

vmicro-app-main: http://192.168.1.100:8090/basic/frontend/vmicro-app-main.git    分支：feature/2.1.0/basic
vmicro-app-base-ctrl: http://192.168.1.100:8090/basic/frontend/vmicro-app-base-ctrl.git    分支：feature/2.1.0/basic
vmicro-app-system: http://192.168.1.100:8090/basic/frontend/vmicro-app-system.git    分支：feature/2.1.0/basic
vmicro-app-login: http://192.168.1.100:8090/basic/frontend/vmicro-app-login.git    分支：feature/2.1.0/basic
vmicro-app-resource: http://192.168.1.100:8090/basic/frontend/vmicro-app-fly-config.git    分支：feature/2.1.0/basic

### 3、初始化git clone 输入的仓库链接与分支

```bash
powershell -ExecutionPolicy Bypass -File .\init-microapps.ps1
```

### 4、进入初始化仓库目录，安装依赖

已包含在 `init-microapps.ps1` 中，会自动执行 `pnpm install`。

### 5、启动项目调用脚本

#### 构建所有微服务

```bash
powershell -ExecutionPolicy Bypass -File .\build-microapps.ps1
```

### 6、调用项目构建脚本

#### 启动所有微服务

```bash
powershell -ExecutionPolicy Bypass -File .\tool\start-microapps-dev.ps1
```

### 一键串行执行三步（初始化 + 构建 + 启动）

```bash
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1
```

### 一键流程预演（不实际执行构建和启动）

```bash
powershell -ExecutionPolicy Bypass -File .\bootstrap-microapps.ps1 -DryRun
```
