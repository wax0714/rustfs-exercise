import { Injectable } from "@nestjs/common";

// ============================================================================
// Code-Along Starter — RustFS (S3-Compatible) Service
// ============================================================================
// Bucket creation & per-bucket CORS are already handled at startup by the
// `rustfs-init` service in `docker-compose.yml` (`backend/scripts/init-bucket.mjs`).
//
// We will implement RustFS object storage here step by step:
//   - [STEP 1] Dual S3Client setup (`s3Internal` for Docker network,
//              `s3Public` for browser-valid SigV4 presigned URLs)
//   - [STEP 2] Presigned PUT URL for direct browser-to-RustFS uploads
//   - [STEP 3] Shared object listing (`ListObjectsV2Command`)
//   - [STEP 4] Presigned GET URL for private downloads & direct 206 streaming
// ============================================================================

@Injectable()
export class S3Service {
  readonly serverName = process.env.SERVER_NAME || "Server";

  // TODO [STEP 1]: Initialize `bucketName`, `s3Internal` (http://rustfs:9000),
  // and `s3Public` (http://localhost:9000) with `forcePathStyle: true`.

  // TODO [STEP 2]: Implement `presignUpload(filename: string, contentType?: string)`
  // using `PutObjectCommand` (with `Metadata` + `Tagging`) + `getSignedUrl(this.s3Public, ...)`
  // with `unhoistableHeaders` so `x-amz-meta-*` & `x-amz-tagging` stay signed HTTP headers,
  // and return `{ server, key, uploadUrl, headers, expiresIn }`.

  // TODO [STEP 3]: Implement `listFiles()` using `ListObjectsV2Command`.

  // TODO [STEP 4]: Implement `presignDownload(key: string, forceDownload: boolean)`
  // using `GetObjectCommand` + `getSignedUrl(this.s3Public, ...)`
  // (use a short TTL like 60s for downloads and a longer TTL like 3600s for inline streaming).
}
