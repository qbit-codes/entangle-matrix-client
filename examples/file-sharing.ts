/**
 * File sharing example for Entangle Matrix SDK
 *
 * This example demonstrates:
 * - Uploading images to Matrix rooms
 * - Uploading audio files
 * - Uploading generic files
 * - Adding captions to media
 * - Error handling for file operations
 */

import { EntangleMatrixClient, EntangleMatrixError, ValidationError } from "../src";
import { writeFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

// Configuration
const config = {
  baseUrl: process.env.ENTANGLE_API_URL || "http://localhost:8000",
  apiKey: process.env.ENTANGLE_API_KEY, // Optional
};

const ROOM_ID = process.env.MATRIX_ROOM_ID || "!example:matrix.org";

// Create temporary test files
async function createTestFiles(tempDir: string) {
  await mkdir(tempDir, { recursive: true });

  // Create a small test image (1x1 PNG)
  const pngData = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  await writeFile(join(tempDir, "test-image.png"), pngData);

  // Create a small test audio file (minimal WAV)
  const wavData = Buffer.from(
    "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=",
    "base64"
  );
  await writeFile(join(tempDir, "test-audio.wav"), wavData);

  // Create a test text file
  const textData = "This is a test document for file sharing.";
  await writeFile(join(tempDir, "test-document.txt"), textData);

  console.log("✓ Created temporary test files\n");
}

async function main() {
  const client = new EntangleMatrixClient(config);
  const tempDir = join(__dirname, "temp");

  try {
    console.log("=== Entangle Matrix SDK - File Sharing Example ===\n");

    // Create test files
    console.log("Creating test files...");
    await createTestFiles(tempDir);

    // 1. Upload an image
    console.log("1. Uploading image...");
    const imageUpload = await client.sendImage({
      roomId: ROOM_ID,
      imagePath: join(tempDir, "test-image.png"),
      caption: "Test image from TypeScript SDK",
    });
    console.log("   ✓ Image uploaded successfully");
    console.log("   Event ID:", imageUpload.event_id);
    console.log("   MXC URI:", imageUpload.mxc_uri);
    console.log("   File name:", imageUpload.file_name);
    console.log("   File size:", imageUpload.file_size, "bytes");
    console.log("   Content type:", imageUpload.content_type);
    console.log();

    // 2. Upload audio
    console.log("2. Uploading audio file...");
    const audioUpload = await client.sendAudio({
      roomId: ROOM_ID,
      audioPath: join(tempDir, "test-audio.wav"),
      caption: "Test audio from TypeScript SDK",
    });
    console.log("   ✓ Audio uploaded successfully");
    console.log("   Event ID:", audioUpload.event_id);
    console.log("   MXC URI:", audioUpload.mxc_uri);
    console.log("   File name:", audioUpload.file_name);
    console.log("   File size:", audioUpload.file_size, "bytes");
    console.log();

    // 3. Upload a generic file
    console.log("3. Uploading generic file...");
    const fileUpload = await client.sendFile({
      roomId: ROOM_ID,
      filePath: join(tempDir, "test-document.txt"),
      caption: "Test document from TypeScript SDK",
    });
    console.log("   ✓ File uploaded successfully");
    console.log("   Event ID:", fileUpload.event_id);
    console.log("   MXC URI:", fileUpload.mxc_uri);
    console.log("   File name:", fileUpload.file_name);
    console.log();

    // 4. Demonstrate error handling
    console.log("4. Testing error handling...");
    try {
      await client.sendImage({
        roomId: ROOM_ID,
        imagePath: "/nonexistent/file.png",
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        console.log("   ✓ Correctly caught validation error for nonexistent file");
      } else {
        throw error;
      }
    }

    try {
      await client.sendImage({
        roomId: "invalid-room-id",
        imagePath: join(tempDir, "test-image.png"),
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        console.log("   ✓ Correctly caught validation error for invalid room ID");
      } else {
        throw error;
      }
    }
    console.log();

    console.log("=== Example completed successfully! ===");
  } catch (error) {
    if (error instanceof EntangleMatrixError) {
      console.error("\n❌ Entangle Matrix Error:");
      console.error("   Message:", error.message);
      console.error("   Status Code:", error.statusCode);
    } else {
      console.error("\n❌ Unexpected error:", error);
    }
    process.exit(1);
  } finally {
    // Clean up
    await rm(tempDir, { recursive: true, force: true });
    console.log("\n✓ Cleaned up temporary files");
    await client.close();
  }
}

// Run the example
if (require.main === module) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

export { main };
