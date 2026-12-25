# 通用数据库与后端接口规范 · Generic Backend & Database Spec

本仓库默认提供**纯前端静态模式**（零后端即可部署使用，适合 1 对 1 给亲友传贺卡）。  
如果你希望开启**多人共享同一棵星树**（全员累计编号 `N° 01`、`N° 02`…、星环 36 颗星光后台分页轮替、跨设备同步「回赠星光」），可以用任意语言和任意关系型数据库（SQLite / PostgreSQL / MySQL / MariaDB 等）实现下面 2 张表与 3 个 REST 接口，并在构建前端时传入 `VITE_API_BASE` 即可无缝接入。

This repository works out of the box in **pure static mode** (zero backend needed for 1-to-1 gifting via URL payload).  
To enable a **shared multi-user tree** (global monotonic numbering `N° 01`, `N° 02`…, behind-the-tree pagination past 36 stars, and cross-device star echoes), implement the 2 tables and 3 REST endpoints below on any stack & relational database (SQLite / PostgreSQL / MySQL / etc.), then build the frontend with `VITE_API_BASE`.

---

## 1. 通用数据表设计 · Standard SQL Schema

只需两张表：`tree_counters` 保证并发写入时每颗星光拿到**严格递增、绝不重复的编号**；`wishes` 存储祝福正文、隐私密钥与回赠记录。

```sql
-- 1) 原子递增计数器表 / Atomic monotonic counter per tree
CREATE TABLE IF NOT EXISTS tree_counters (
  tree_id    TEXT PRIMARY KEY,
  next_seq   INTEGER NOT NULL DEFAULT 0,
  updated_at BIGINT NOT NULL
);

-- 2) 祝福星光表 / Wishes & echoes
CREATE TABLE IF NOT EXISTS wishes (
  id           TEXT PRIMARY KEY,
  tree_id      TEXT NOT NULL,
  seq_number   INTEGER NOT NULL,
  recipient    TEXT NOT NULL,              -- "to"
  sender       TEXT NOT NULL,              -- "from"
  content      TEXT NOT NULL,
  is_private   INTEGER NOT NULL DEFAULT 0, -- 0 = public orbit, 1 = private whisper
  secret_key   TEXT,                       -- required to unlock private whispers
  magic        TEXT NOT NULL DEFAULT 'default',
  color        TEXT NOT NULL DEFAULT '#f4d794',
  echoes_json  TEXT NOT NULL DEFAULT '[]', -- JSON array: [{ "at": 1735000000000, "by": "friend" }]
  is_hidden    INTEGER NOT NULL DEFAULT 0, -- soft-hide moderation flag
  created_at   BIGINT NOT NULL,
  UNIQUE(tree_id, seq_number)
);

CREATE INDEX IF NOT EXISTS idx_wishes_tree_public
  ON wishes (tree_id, is_hidden, is_private, seq_number DESC);
```

> **并发计数要点 / Atomic Numbering**:  
> 写入新祝福时，请在同一数据库事务（或 `INSERT ... ON CONFLICT DO UPDATE SET next_seq = next_seq + 1 RETURNING next_seq`）中先分配 `seq_number`，再插入 `wishes`，即可在高并发下确保每张贺卡编号唯一且连续。

---

## 2. REST 接口规范 · REST API Contract

前端 `RemoteApiTreeStorage`（见 `src/services/storage.ts`）会根据 `VITE_API_BASE` 自动请求以下路径：
- 若设置 `VITE_API_BASE=/api`（同域反代或边缘路由），请求 `/api/trees/...`
- 若设置 `VITE_API_BASE=https://api.example.com`，请求 `https://api.example.com/api/trees/...`

### ① 读取星树与分页祝福 · `GET /api/trees/:treeId`

**Query Parameters**：
- `giftId` *(optional)*：收件人打开专属链接时携带的祝福 ID
- `secretKey` *(optional)*：拆开「仅 TA 可见」私密祝福时的解锁密钥
- `offset` *(optional, default `0`)*：分页偏移量（星光超过 36 颗后前端按批轮替拉取）
- `limit` *(optional, default `64`)*：单页最大返回条数

**Response `200 OK`**：
```json
{
  "treeId": "aurora-2026",
  "festival": "christmas_aurora_2026",
  "totalCount": 42,
  "sealed": false,
  "createdAt": 1735000000000,
  "wishes": [
    {
      "id": "a7k9m2x4",
      "treeId": "aurora-2026",
      "seqNumber": 42,
      "to": "Starlight",
      "from": "Aurora",
      "content": "圣诞快乐！愿新岁闪耀出众，奔赴高光时刻！",
      "isPrivate": false,
      "magic": "joy",
      "color": "#f4d794",
      "echoes": [],
      "createdAt": 1735080000000
    }
  ]
}
```

> **隐私边界 / Privacy Rule**:  
> 公开列表中**绝不返回** `is_private = 1` 的记录，也不要向陌生人暴露任何 `secretKey`。只有当请求的 `giftId` 命中某条私密祝福、且 `secretKey` 恒定时间比对一致时，才把该条祝福一并包含在返回数组中。

---

### ② 点亮新星光 · `POST /api/trees/:treeId/wishes`

**Request Body**：
```json
{
  "to": "Starlight",
  "from": "Aurora",
  "content": "圣诞快乐！愿新岁闪耀出众，奔赴高光时刻！",
  "isPrivate": false
}
```

**Response `201 Created`**：
```json
{
  "wish": {
    "id": "a7k9m2x4",
    "treeId": "aurora-2026",
    "seqNumber": 43,
    "to": "Starlight",
    "from": "Aurora",
    "content": "圣诞快乐！愿新岁闪耀出众，奔赴高光时刻！",
    "isPrivate": false,
    "secretKey": null,
    "magic": "joy",
    "color": "#f4d794",
    "echoes": [],
    "createdAt": 1735081000000
  },
  "totalCount": 43
}
```

> 若 `isPrivate: true`，服务端生成一个随机 6–12 位 `secretKey` 存库，并仅在此次创建响应中返回给发件人，供其生成专属私密分享链接（`?t=...&g=...&k=...`）。

---

### ③ 回赠星光 · `POST /api/trees/:treeId/wishes/:wishId/echo`

**Request Body**：
```json
{
  "by": "Starlight"
}
```

**Response `200 OK`**：返回更新后的单条 `WishItem` JSON（`echoes` 数组追加 `{ "at": <timestamp>, "by": "<optional>" }`，建议服务端限制单条祝福最多保存 100 条回赠以防滥用）。

---

### ④ （可选）隐藏违规祝福 · `POST /api/trees/:treeId/admin/hide`

- **Header**: `X-Admin-Token: <your-secret-admin-token>`
- **Request Body**: `{ "wishId": "a7k9m2x4" }`
- 将对应记录标记为 `is_hidden = 1` 并返回 `200 OK`。

---

## 3. 自托管安全建议 · Self-Hosting Security Checklist

1. **请求体限制**：限制 `POST` 请求体不超过 16 KB，字段长度与前端一致（昵称 ≤ 16 字，祝福正文 ≤ 1500 字）。
2. **频控与防刷**：按客户端 IP 做写入限流（例如每分钟 5–10 条），并接入适合你所在地区的文本内容安全审核。
3. **CORS 隔离**：仅放行你自己的前端站点域名，不要长期开放通配符写权限。
4. **私密祝福校验**：使用恒定时间字符串比对验证 `secretKey` 与 `X-Admin-Token`，防止时序探测。
5. **可选活动封存**：若想在节后自动锁定星树为只读纪念态，可在前端构建时配置 `VITE_DEADLINE_ISO`（例如 `2026-12-26T12:00:00.000Z`），同时在服务端写入接口返回 `403` / `{ "error": "SEALED" }`。
