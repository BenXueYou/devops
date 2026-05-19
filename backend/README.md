# Backend（NestJS）

当前为 MVP 后端骨架目录。

## 环境变量

- `DB_HOST` PostgreSQL 主机
- `DB_PORT` PostgreSQL 端口
- `DB_USER` PostgreSQL 用户名
- `DB_PASSWORD` PostgreSQL 密码
- `DB_NAME` PostgreSQL 数据库名
- `TOKEN_ENCRYPTION_KEY` Git Token AES 加密密钥，要求 32 字节

## Migration

- `npm run migration:generate`
- `npm run migration:run`
- `npm run migration:revert`

## 计划模块

- `auth`
- `config`
- `gitlab`
- `workspace`
- `common`

## 目录

- `src/modules`: 业务模块
- `src/shared`: 共享能力
- `src/utils`: 工具方法
- `src/config`: 配置项
