import fs from "node:fs";
import path from "node:path";
import { Injectable, NotFoundException } from "@nestjs/common";

export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve("uploads");

export function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || `file-${Date.now()}`;
}

@Injectable()
export class LocalService {
  readonly serverName = process.env.SERVER_NAME || "Server";

  constructor() {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  listFiles() {
    const entries = fs.readdirSync(UPLOAD_DIR, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const fullPath = path.join(UPLOAD_DIR, entry.name);
        const stats = fs.statSync(fullPath);
        return {
          name: entry.name,
          size: stats.size,
          lastModified: stats.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.lastModified.localeCompare(a.lastModified));

    return {
      server: this.serverName,
      storage: "local",
      uploadDir: UPLOAD_DIR,
      files,
    };
  }

  resolveExistingFilePath(filename: string): string {
    const safeName = path.basename(filename);
    const fullPath = path.join(UPLOAD_DIR, safeName);

    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException({
        error: `File "${safeName}" does not exist on ${this.serverName}'s local disk`,
        server: this.serverName,
      });
    }

    return fullPath;
  }

  deleteFile(filename: string) {
    const safeName = path.basename(filename);
    const fullPath = this.resolveExistingFilePath(safeName);
    fs.unlinkSync(fullPath);
    return { deleted: safeName, server: this.serverName };
  }
}
