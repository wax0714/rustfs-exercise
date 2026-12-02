# RustFS Code-Along Exercises

Welcome! This repository includes the working **Phase 0** setup (Docker Compose with `rustfs`, `rustfs-init`, `server-a`, `server-b`, and the minimal frontend), sample files (`sample.jpg`, `sample.mp4`), and clean `TODO` markers for the RustFS exercises.

You only need to edit **3 files** during the exercises:
1. `backend/src/s3/s3.service.ts`
2. `backend/src/s3/s3.controller.ts`
3. `frontend/app.js` *(refresh the browser after edits—nginx disables caching)*

Until each frontend action and backend endpoint is implemented, the browser displays a clear hint telling you which step is missing.

## Setup

```bash
cp .env.example .env
docker compose up -d --build
```

Open http://localhost:3000 (app) and http://localhost:9001 (RustFS Console — `rustfsadmin` / `rustfsadmin`).

---

## Exercises

### Phase 0 — Observe the Local Storage Problem
1. Upload `sample.jpg` to **Server A** (`http://localhost:4001`).
2. Click **Check on Server B** (`http://localhost:4002`) and observe the `404 Not Found`.

### Step 1 — Connect NestJS to RustFS (`backend/src/s3/s3.service.ts`)
- Configure `s3Internal` (`http://rustfs:9000`) and `s3Public` (`http://localhost:9000`) with `forcePathStyle: true`.
- *(The `demo-uploads` bucket and CORS rules are already provisioned at startup by `rustfs-init` in `docker-compose.yml`.)*

### Step 2 — Presigned URL Direct Upload (`PUT`) with Signed Metadata & Tags
- Implement `presignUpload(filename, contentType)` in `backend/src/s3/s3.service.ts` using `PutObjectCommand` (including `Metadata` and `Tagging`) + `getSignedUrl(this.s3Public, ...)` with `unhoistableHeaders` so `x-amz-meta-*` and `x-amz-tagging` are signed as HTTP headers, and return the signed `headers` alongside `uploadUrl`.
- Expose `POST /api/s3/presign-upload` (`@HttpCode(200)`) in `backend/src/s3/s3.controller.ts`.
- Implement `s3Actions.uploadFile(serverId, file)` in `frontend/app.js` (request `{ uploadUrl, headers }`, then `PUT` the file directly to RustFS with those signed `headers`) and refresh the browser.
- Upload `sample.mp4` via **Server A** and watch DevTools Network tab to confirm bytes go directly to `http://localhost:9000` (and verify the object's **Metadata** and **Tags** in the RustFS Console at `:9001`).

### Step 3 — Shared Object Listing Across Server A & Server B
- Implement `listFiles()` in `backend/src/s3/s3.service.ts` using `ListObjectsV2Command`.
- Expose `GET /api/s3/files` in `backend/src/s3/s3.controller.ts`.
- Implement `s3Actions.listFiles(serverId)` in `frontend/app.js` and refresh the browser.
- Click **Refresh** on both Server A and Server B to confirm both servers see `sample.mp4`.

### Step 4 — Presigned URL Download & Direct Media Streaming (`GET` + `206 Partial Content`)
- Implement `presignDownload(key, forceDownload)` in `backend/src/s3/s3.service.ts` using `GetObjectCommand` (`ResponseContentDisposition: attachment` vs. `inline`) + `getSignedUrl(this.s3Public, ...)` with a short TTL (`60s`) for downloads and a longer TTL (`3600s`) for inline streaming so follow-up HTTP `206` range requests/seeks don't expire mid-playback.
- Expose `GET /api/s3/presign-download` in `backend/src/s3/s3.controller.ts`.
- Implement `s3Actions.downloadFile(serverId, key)` and `s3Actions.streamMedia(serverId, key)` in `frontend/app.js` (using the provided `openMediaPlayer` helper) and refresh the browser.
- On **Server B**, click **Download (Presigned)** and **Stream** on `sample.mp4`—scrub the video timeline and inspect RustFS's native **`206 Partial Content`** byte-range responses in DevTools!
