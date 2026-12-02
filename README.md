# RustFS Web App Demo & Code-Along Exercise

A minimal Dockerized web app with **2 NestJS (TypeScript) backend servers** (`Server A` and `Server B`) and **1 RustFS S3-compatible object storage server** to practice migrating from local disk storage to object storage—covering shared listing, presigned upload/download URLs, and HTTP Range media streaming.

## Architecture & Ports

| Service | Container | Host URL | Notes |
| :--- | :--- | :--- | :--- |
| Frontend (Minimal UI) | `rustfs-demo-frontend` | http://localhost:3000 | Plain HTML/CSS/JS served via Nginx (no caching) |
| Backend Server A | `rustfs-demo-server-a` | http://localhost:4001 | NestJS (`nest start --watch`), isolated volume `server-a-uploads` |
| Backend Server B | `rustfs-demo-server-b` | http://localhost:4002 | NestJS (`nest start --watch`), isolated volume `server-b-uploads` |
| RustFS S3 API | `rustfs-demo-storage` | http://localhost:9000 | S3-compatible object storage (`rustfs/rustfs:latest`) |
| RustFS Web Console | `rustfs-demo-storage` | http://localhost:9001 | Login: `rustfsadmin` / `rustfsadmin` |

## Quick Start

```bash
# 1. Create your local environment file from the template
cp .env.example .env

# 2. Start all services (builds backend images on first run)
docker compose up -d --build

# 3. (Optional) Watch hot-reload logs for both NestJS servers while coding
docker compose logs -f server-a server-b
```

Open http://localhost:3000 in your browser. Sample test files (`sample.jpg` and `sample.mp4`) are included in the repository root.

*(For IDE TypeScript IntelliSense on your host machine, you can also run `cd backend && npm install`.)*

## Reset Local Data & Buckets

To wipe all uploaded local files and RustFS buckets and start fresh:

```bash
docker compose down -v
docker compose up -d
```

## Code-Along Exercises

Follow [CODE_ALONG.md](./CODE_ALONG.md) for the step-by-step exercises (`Phase 0` through `Step 4`).
