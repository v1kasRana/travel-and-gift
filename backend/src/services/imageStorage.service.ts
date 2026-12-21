import path from 'node:path';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.middleware.js';
import { generateSecureToken } from '../utils/crypto.js';

export interface UploadedImageResult {
  url: string;
  storageKey: string;
}

/**
 * Replaceable storage contract so GitHub can be swapped to Cloudinary or Amazon S3
 * without modifying product controllers or database schemas.
 */
export interface ImageStorageProvider {
  uploadImage(file: { buffer: Buffer; originalname: string; mimetype: string }, folder: string): Promise<UploadedImageResult>;
  deleteImage(storageKey: string): Promise<void>;
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export class GitHubImageStorageProvider implements ImageStorageProvider {
  async uploadImage(
    file: { buffer: Buffer; originalname: string; mimetype: string },
    folder: string,
  ): Promise<UploadedImageResult> {
    const ext = MIME_EXT[file.mimetype];
    if (!ext) {
      throw new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are supported');
    }
    if (file.buffer.length > env.MAX_IMAGE_UPLOAD_BYTES) {
      throw new AppError(400, 'FILE_TOO_LARGE', 'Image exceeds maximum permitted size');
    }

    const safeBase = path
      .basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .slice(0, 40);
    const filename = `${safeBase || 'img'}-${generateSecureToken(6)}${ext}`;
    const storageKey = `${folder.replace(/^\/+|\/+$/g, '')}/${filename}`;

    if (!env.GITHUB_IMAGE_TOKEN || !env.GITHUB_IMAGE_REPO_OWNER || !env.GITHUB_IMAGE_REPO_NAME) {
      throw new AppError(
        503,
        'IMAGE_STORAGE_UNCONFIGURED',
        'Image storage credentials are not configured on the server',
      );
    }

    const apiUrl = `https://api.github.com/repos/${env.GITHUB_IMAGE_REPO_OWNER}/${env.GITHUB_IMAGE_REPO_NAME}/contents/${storageKey}`;
    const response = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${env.GITHUB_IMAGE_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'TravelAndGift-Backend',
      },
      body: JSON.stringify({
        message: `chore(media): upload ${storageKey}`,
        content: file.buffer.toString('base64'),
        branch: env.GITHUB_IMAGE_REPO_BRANCH,
      }),
    });

    if (!response.ok) {
      throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Failed to upload image to configured media storage');
    }

    const rawUrl = `https://raw.githubusercontent.com/${env.GITHUB_IMAGE_REPO_OWNER}/${env.GITHUB_IMAGE_REPO_NAME}/${env.GITHUB_IMAGE_REPO_BRANCH}/${storageKey}`;
    return { url: rawUrl, storageKey };
  }

  async deleteImage(_storageKey: string): Promise<void> {
    // Non-destructive by default for GitHub media repo; S3/Cloudinary adapters delete directly.
  }
}

export function getImageStorageProvider(): ImageStorageProvider {
  return new GitHubImageStorageProvider();
}
