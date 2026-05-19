# DevOps Studio
## 部署文档

---

# 一、部署方案（重点）

推荐：

# Docker Compose 单机部署

当前阶段：

不要 Kubernetes。

---

# 二、推荐部署结构

```txt
server/
├── docker-compose.yml
├── backend/
├── frontend/
├── postgres/
├── workspace/
└── logs/
```

---

# 三、部署环境要求

| 环境 | 版本 |
|---|---|
| Docker | >= 24 |
| Docker Compose | >= v2 |
| Node.js | >= 18 |
| PostgreSQL | >= 14 |

---

# 四、Docker Compose（推荐）

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:14
    restart: always
    environment:
      POSTGRES_USER: devops
      POSTGRES_PASSWORD: devops123
      POSTGRES_DB: devops_studio
    ports:
      - "5432:5432"
    volumes:
      - ./postgres:/var/lib/postgresql/data

  backend:
    build: ./backend
    restart: always
    ports:
      - "3000:3000"
    environment:
      DB_HOST: postgres
      DB_PORT: 5432
      DB_USERNAME: devops
      DB_PASSWORD: devops123
      DB_DATABASE: devops_studio
      JWT_SECRET: devops-secret
    depends_on:
      - postgres
    volumes:
      - ./workspace:/app/workspace
      - ./logs:/app/logs

  frontend:
    build: ./frontend
    restart: always
    ports:
      - "8080:80"
    depends_on:
      - backend
```

---

# 五、后端部署步骤

## 1. 安装依赖

```bash
cd backend
npm install
```

---

## 2. 配置环境变量

创建：

```txt
.env
```

内容：

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=devops
DB_PASSWORD=devops123
DB_DATABASE=devops_studio

JWT_SECRET=devops-secret
```

---

## 3. 执行 migration

```bash
npm run migration:run
```

---

## 4. 启动后端

```bash
npm run start:prod
```

---

# 六、前端部署步骤

## 1. 安装依赖

```bash
cd frontend
npm install
```

---

## 2. 构建

```bash
npm run build
```

输出：

```txt
frontend/dist
```

---

## 3. 使用 nginx 部署

推荐 nginx 配置：

```nginx
server {
    listen 80;

    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://backend:3000;
    }
}
```

---

# 七、生产环境目录（推荐）

```txt
/app/devops-studio/
├── frontend/
├── backend/
├── workspace/
├── logs/
├── postgres/
└── docker-compose.yml
```

---

# 八、生产环境建议（重要）

## 推荐保留

- workspace/runtime
- logs
- postgres volume

---

## 不建议

- 自动 cleanup 所有 workspace
- 自动 archive

因为：

当前用户更需要：

# Workspace 可复用。
