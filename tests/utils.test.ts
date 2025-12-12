/**
 * Tests for utility functions.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { writeFile, unlink, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  validateRoomId,
  validateUserId,
  validateFileSize,
  isImageFile,
  isAudioFile,
  getContentType,
  formatFileSize,
} from "../src/utils";

describe("validateRoomId", () => {
  it("should return true for valid room IDs", () => {
    expect(validateRoomId("!room:example.com")).toBe(true);
    expect(validateRoomId("!abc123:matrix.org")).toBe(true);
    expect(validateRoomId("!test:localhost")).toBe(true);
  });

  it("should return false for invalid room IDs", () => {
    expect(validateRoomId("room:example.com")).toBe(false); // Missing !
    expect(validateRoomId("!room")).toBe(false); // Missing :
    expect(validateRoomId("!")).toBe(false); // Only !
    expect(validateRoomId("")).toBe(false); // Empty
    expect(validateRoomId("invalid")).toBe(false); // No special chars
  });
});

describe("validateUserId", () => {
  it("should return true for valid user IDs", () => {
    expect(validateUserId("@user:example.com")).toBe(true);
    expect(validateUserId("@alice:matrix.org")).toBe(true);
    expect(validateUserId("@bot:localhost")).toBe(true);
  });

  it("should return false for invalid user IDs", () => {
    expect(validateUserId("user:example.com")).toBe(false); // Missing @
    expect(validateUserId("@user")).toBe(false); // Missing :
    expect(validateUserId("@")).toBe(false); // Only @
    expect(validateUserId("")).toBe(false); // Empty
    expect(validateUserId("invalid")).toBe(false); // No special chars
  });
});

describe("validateFileSize", () => {
  const testDir = join(__dirname, "temp-files");
  const testFile = join(testDir, "test.txt");

  beforeEach(async () => {
    await mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it("should return true for files within size limit", async () => {
    // Create 1KB file (well under 10MB limit)
    const content = "x".repeat(1024);
    await writeFile(testFile, content);
    expect(await validateFileSize(testFile, 10)).toBe(true);
  });

  it("should return false for files exceeding size limit", async () => {
    // Create 2KB file with 1KB limit
    const content = "x".repeat(2048);
    await writeFile(testFile, content);
    expect(await validateFileSize(testFile, 0.001)).toBe(false);
  });

  it("should return false for non-existent files", async () => {
    expect(await validateFileSize("/path/to/nonexistent.txt", 10)).toBe(false);
  });
});

describe("isImageFile", () => {
  it("should return true for image files", () => {
    expect(isImageFile("/path/to/image.jpg")).toBe(true);
    expect(isImageFile("/path/to/photo.png")).toBe(true);
    expect(isImageFile("/path/to/graphic.gif")).toBe(true);
    expect(isImageFile("/path/to/picture.webp")).toBe(true);
  });

  it("should return false for non-image files", () => {
    expect(isImageFile("/path/to/document.pdf")).toBe(false);
    expect(isImageFile("/path/to/audio.mp3")).toBe(false);
    expect(isImageFile("/path/to/video.mp4")).toBe(false);
    expect(isImageFile("/path/to/file.txt")).toBe(false);
  });
});

describe("isAudioFile", () => {
  it("should return true for audio files", () => {
    expect(isAudioFile("/path/to/song.mp3")).toBe(true);
    expect(isAudioFile("/path/to/audio.wav")).toBe(true);
    expect(isAudioFile("/path/to/music.ogg")).toBe(true);
    expect(isAudioFile("/path/to/sound.flac")).toBe(true);
  });

  it("should return false for non-audio files", () => {
    expect(isAudioFile("/path/to/image.jpg")).toBe(false);
    expect(isAudioFile("/path/to/document.pdf")).toBe(false);
    expect(isAudioFile("/path/to/video.mp4")).toBe(false);
    expect(isAudioFile("/path/to/file.txt")).toBe(false);
  });
});

describe("getContentType", () => {
  it("should return correct MIME types for known extensions", () => {
    expect(getContentType("/path/to/file.jpg")).toBe("image/jpeg");
    expect(getContentType("/path/to/file.png")).toBe("image/png");
    expect(getContentType("/path/to/file.gif")).toBe("image/gif");
    expect(getContentType("/path/to/file.mp3")).toBe("audio/mpeg");
    expect(getContentType("/path/to/file.mp4")).toBe("video/mp4");
    expect(getContentType("/path/to/file.pdf")).toBe("application/pdf");
  });

  it("should return default MIME type for unknown extensions", () => {
    expect(getContentType("/path/to/file.unknown")).toBe("application/octet-stream");
    expect(getContentType("/path/to/file")).toBe("application/octet-stream");
  });

  it("should be case-insensitive", () => {
    expect(getContentType("/path/to/FILE.JPG")).toBe("image/jpeg");
    expect(getContentType("/path/to/FILE.PNG")).toBe("image/png");
  });
});

describe("formatFileSize", () => {
  it("should format bytes correctly", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(1023)).toBe("1023 B");
  });

  it("should format kilobytes correctly", () => {
    expect(formatFileSize(1024)).toBe("1.0 KB");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(10240)).toBe("10.0 KB");
  });

  it("should format megabytes correctly", () => {
    expect(formatFileSize(1024 * 1024)).toBe("1.0 MB");
    expect(formatFileSize(1024 * 1024 * 5.5)).toBe("5.5 MB");
    expect(formatFileSize(1024 * 1024 * 100)).toBe("100.0 MB");
  });

  it("should format gigabytes correctly", () => {
    expect(formatFileSize(1024 * 1024 * 1024)).toBe("1.0 GB");
    expect(formatFileSize(1024 * 1024 * 1024 * 2.5)).toBe("2.5 GB");
  });
});
