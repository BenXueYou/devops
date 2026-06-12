# DevOps Studio 部署脚本说明

`tool` 目录可以作为可复制的部署工具包使用。迁移到新服务器时，可以把整个 `tool` 目录上传到目标目录，例如 `/opt/dev-ops`，然后执行 `deploy/install.sh`。

## 本地刷新发布包

在项目根目录执行：

```bash
bash tool/deploy/pack-local.sh
```

脚本会构建前后端，并刷新：

```text
tool/backend/packages/dist.zip
tool/backend/packages/package.json
tool/backend/packages/package-lock.json
tool/frontend/packages/dist.zip
```

## 迁移到新服务器

把 `tool` 目录复制到目标服务器并命名为 `/opt/dev-ops`：

```bash
ssh root@<server-ip> "mkdir -p /opt/dev-ops"
scp -r tool/* root@<server-ip>:/opt/dev-ops/
```

在服务器执行：

```bash
cd /opt/dev-ops
bash deploy/install.sh
```

如需使用其他安装目录：

```bash
DEVOPS_BASE_DIR=/data/dev-ops bash deploy/install.sh
```

## 常用命令

| 脚本 | 用途 |
| --- | --- |
| `deploy/install.sh` | 首次初始化、解包并启动全部服务 |
| `deploy/deploy-backend.sh` | 发布后端版本，默认使用 `backend/packages/dist.zip` |
| `deploy/deploy-frontend.sh` | 发布前端版本，默认使用 `frontend/packages/dist.zip` |
| `deploy/restart.sh backend` | 重新创建后端容器，读取最新 `backend.env` |
| `deploy/restart.sh frontend` | 重启前端容器 |
| `deploy/env-reload-backend.sh` | 修改 `backend.env` 后重新创建后端并打印关键环境变量 |
| `deploy/healthcheck.sh` | 检查容器、前端、后端、代理和数据库 |
| `deploy/backup.sh` | 备份数据库、配置和 Compose 文件 |
| `deploy/rollback.sh backend` | 回滚后端到上一版本 |
| `deploy/rollback.sh frontend` | 回滚前端到上一版本 |
| `deploy/update.sh` | 更新基础镜像并启动服务 |

## 修改配置后生效

修改后端配置：

```bash
vi /opt/dev-ops/config/backend.env
cd /opt/dev-ops
bash deploy/env-reload-backend.sh
```

不要只执行 `docker compose restart backend`。普通 restart 不会重新读取 `env_file` 中的新值。

修改 Nginx 配置：

```bash
vi /opt/dev-ops/config/nginx.conf
cd /opt/dev-ops
bash deploy/restart.sh frontend
```

## 离线镜像

如果服务器无法访问 Docker Hub，可以在本地导出镜像后放到：

```text
/opt/dev-ops/images/*.tar
```

`install.sh` 和 `update.sh` 会自动执行 `docker load -i`。
