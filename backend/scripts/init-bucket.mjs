import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketCorsCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const endpoint = process.env.S3_INTERNAL_ENDPOINT || "http://rustfs:9000";
const region = process.env.S3_REGION || "us-east-1";
const bucketName = process.env.S3_BUCKET || "demo-uploads";
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

const s3 = new S3Client({
  region,
  endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || "rustfsadmin",
    secretAccessKey: process.env.S3_SECRET_KEY || "rustfsadmin",
  },
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const maxAttempts = 20;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      try {
        await s3.send(new HeadBucketCommand({ Bucket: bucketName }));
        console.log(`[rustfs-init] Bucket "${bucketName}" already exists.`);
      } catch {
        await s3.send(new CreateBucketCommand({ Bucket: bucketName }));
        console.log(`[rustfs-init] Created bucket "${bucketName}".`);
      }

      await s3.send(
        new PutBucketCorsCommand({
          Bucket: bucketName,
          CORSConfiguration: {
            CORSRules: [
              {
                AllowedOrigins: [frontendOrigin, "http://127.0.0.1:3000"],
                AllowedMethods: ["GET", "PUT", "HEAD", "DELETE"],
                AllowedHeaders: ["*"],
                ExposeHeaders: [
                  "ETag",
                  "Content-Range",
                  "Accept-Ranges",
                  "Content-Length",
                ],
                MaxAgeSeconds: 3600,
              },
            ],
          },
        })
      );

      console.log(
        `[rustfs-init] Bucket "${bucketName}" and CORS rules are ready on ${endpoint}.`
      );
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(
        `[rustfs-init] Waiting for RustFS (${attempt}/${maxAttempts}): ${msg}`
      );
      await sleep(1500);
    }
  }

  console.error("[rustfs-init] Failed to initialize RustFS bucket.");
  process.exit(1);
}

main();
