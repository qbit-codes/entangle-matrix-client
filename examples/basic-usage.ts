/**
 * Basic usage example for Entangle Matrix SDK
 *
 * This example demonstrates:
 * - Client initialization
 * - Health check
 * - Sending text messages
 * - Listing rooms
 * - Getting room information
 * - Error handling
 */

import { EntangleMatrixClient, EntangleMatrixError } from "../src";

// Configuration
const config = {
  baseUrl: process.env.ENTANGLE_API_URL || "http://localhost:8000",
  apiKey: process.env.ENTANGLE_API_KEY, // Optional
};

const ROOM_ID = process.env.MATRIX_ROOM_ID || "!example:matrix.org";

async function main() {
  // Initialize client
  const client = new EntangleMatrixClient(config);

  try {
    console.log("=== Entangle Matrix SDK - Basic Usage Example ===\n");

    // 1. Health check
    console.log("1. Checking API health...");
    const health = await client.healthCheck();
    console.log("   API Status:", health);
    console.log("   ✓ API is healthy\n");

    // 2. Send a simple text message
    console.log("2. Sending text message...");
    const message = await client.sendMessage({
      roomId: ROOM_ID,
      message: "Hello from Entangle Matrix TypeScript SDK!",
    });
    console.log("   ✓ Message sent successfully");
    console.log("   Event ID:", message.event_id);
    console.log("   Timestamp:", message.timestamp);
    console.log();

    // 3. Send a message with HTML formatting
    console.log("3. Sending formatted message...");
    const formattedMessage = await client.sendMessage({
      roomId: ROOM_ID,
      message: "This is bold text",
      formattedBody: "This is <strong>bold</strong> text",
      formatType: "org.matrix.custom.html",
    });
    console.log("   ✓ Formatted message sent");
    console.log("   Event ID:", formattedMessage.event_id);
    console.log();

    // 4. List all joined rooms
    console.log("4. Listing joined rooms...");
    const rooms = await client.listRooms();
    console.log(`   ✓ Found ${rooms.length} room(s)`);

    if (rooms.length > 0) {
      console.log("\n   Rooms:");
      for (const room of rooms.slice(0, 5)) {
        // Show first 5
        console.log(
          `   - ${room.name || "Unnamed"} (${room.room_id}): ${room.member_count} member(s)`
        );
      }

      if (rooms.length > 5) {
        console.log(`   ... and ${rooms.length - 5} more`);
      }
    }
    console.log();

    // 5. Get information about a specific room
    console.log("5. Getting room information...");
    const roomInfo = await client.getRoomInfo(ROOM_ID);
    console.log("   ✓ Room information retrieved");
    console.log("   Room ID:", roomInfo.room_id);
    console.log("   Name:", roomInfo.name || "No name");
    console.log("   Topic:", roomInfo.topic || "No topic");
    console.log("   Members:", roomInfo.member_count);
    console.log("   Encrypted:", roomInfo.is_encrypted);
    console.log("   Direct:", roomInfo.is_direct);
    console.log();

    console.log("=== Example completed successfully! ===");
  } catch (error) {
    if (error instanceof EntangleMatrixError) {
      console.error("\n❌ Entangle Matrix Error:");
      console.error("   Message:", error.message);
      console.error("   Status Code:", error.statusCode);

      if (error.statusCode === 404) {
        console.error(
          "\n   Note: Make sure the room ID exists and you have joined it."
        );
      } else if (error.statusCode === 401) {
        console.error("\n   Note: Check your API key configuration.");
      }
    } else {
      console.error("\n❌ Unexpected error:", error);
    }
    process.exit(1);
  } finally {
    // Clean up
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
