/**
 * Utility functions for the Entangle Matrix SDK.
 */

import { access, stat } from "node:fs/promises";
import { extname } from "node:path";
import { constants } from "node:fs";

/**
 * MIME type mappings for common file extensions.
 * Node.js doesn't have built-in MIME type detection, so we maintain a simple mapping.
 */
const MIME_TYPES: Record<string, string> = {
  // Images
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".ico": "image/x-icon",

  // Audio
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".flac": "audio/flac",
  ".aac": "audio/aac",

  // Video
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".avi": "video/x-msvideo",

  // Documents
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
  ".json": "application/json",
  ".xml": "application/xml",

  // Archives
  ".zip": "application/zip",
  ".tar": "application/x-tar",
  ".gz": "application/gzip",
};

/**
 * Get MIME type for a file based on its extension.
 *
 * @param filePath - Path to the file
 * @returns MIME type string, defaults to 'application/octet-stream'
 */
export function getContentType(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

/**
 * Validate Matrix room ID format.
 *
 * Matrix room IDs must start with '!' and contain a colon.
 * Example: !roomid:example.com
 *
 * @param roomId - Room ID to validate
 * @returns True if valid room ID format
 */
export function validateRoomId(roomId: string): boolean {
  return roomId.startsWith("!") && roomId.includes(":");
}

/**
 * Validate Matrix user ID format.
 *
 * Matrix user IDs must start with '@' and contain a colon.
 * Example: @user:example.com
 *
 * @param userId - User ID to validate
 * @returns True if valid user ID format
 */
export function validateUserId(userId: string): boolean {
  return userId.startsWith("@") && userId.includes(":");
}

/**
 * Validate file exists and size is within limits.
 *
 * @param filePath - Path to the file
 * @param maxSizeMB - Maximum size in megabytes (default: 10)
 * @returns True if file exists and size is within limits
 */
export async function validateFileSize(
  filePath: string,
  maxSizeMB = 10
): Promise<boolean> {
  try {
    // Check if file exists and is readable
    await access(filePath, constants.R_OK);

    // Get file stats
    const stats = await stat(filePath);

    // Check file size
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return stats.size <= maxSizeBytes;
  } catch {
    return false;
  }
}

/**
 * Check if file is an image based on MIME type.
 *
 * @param filePath - Path to the file
 * @returns True if file is an image
 */
export function isImageFile(filePath: string): boolean {
  const contentType = getContentType(filePath);
  return contentType.startsWith("image/");
}

/**
 * Check if file is an audio file based on MIME type.
 *
 * @param filePath - Path to the file
 * @returns True if file is an audio file
 */
export function isAudioFile(filePath: string): boolean {
  const contentType = getContentType(filePath);
  return contentType.startsWith("audio/");
}

/**
 * Format file size in human readable format.
 *
 * @param sizeBytes - File size in bytes
 * @returns Formatted file size string
 */
export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  if (sizeBytes < 1024 * 1024) {
    return `${(sizeBytes / 1024).toFixed(1)} KB`;
  }
  if (sizeBytes < 1024 * 1024 * 1024) {
    return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(sizeBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
