/**
 * Room management example for Entangle Matrix SDK
 *
 * This example demonstrates:
 * - Creating new Matrix rooms
 * - Setting room properties (name, topic, encryption, etc.)
 * - Inviting users to rooms
 * - Joining existing rooms
 * - Listing joined rooms
 * - Getting room information
 */

import { EntangleMatrixClient, EntangleMatrixError } from "../src";

// Configuration
const config = {
  baseUrl: process.env.ENTANGLE_API_URL || "http://localhost:8000",
  apiKey: process.env.ENTANGLE_API_KEY, // Optional
};

async function main() {
  const client = new EntangleMatrixClient(config);

  try {
    console.log("=== Entangle Matrix SDK - Room Management Example ===\n");

    // 1. Create a simple room
    console.log("1. Creating a simple room...");
    const simpleRoom = await client.createRoom({
      name: "TypeScript SDK Test Room",
    });
    console.log("   ✓ Room created successfully");
    console.log("   Room ID:", simpleRoom.room_id);
    console.log("   Name:", simpleRoom.name);
    console.log("   Members:", simpleRoom.member_count);
    console.log();

    // 2. Create a room with all options
    console.log("2. Creating a room with custom options...");
    const customRoom = await client.createRoom({
      name: "Private Discussion",
      topic: "A private room for team discussions",
      isPublic: false,
      isDirect: false,
      // inviteUsers: ["@user:example.com"], // Uncomment to invite users
    });
    console.log("   ✓ Custom room created");
    console.log("   Room ID:", customRoom.room_id);
    console.log("   Name:", customRoom.name);
    console.log("   Topic:", customRoom.topic);
    console.log("   Public:", !customRoom.is_direct);
    console.log("   Direct:", customRoom.is_direct);
    console.log();

    // 3. Create a direct message room
    console.log("3. Creating a direct message room...");
    const dmRoom = await client.createRoom({
      name: "DM with SDK",
      isDirect: true,
      isPublic: false,
    });
    console.log("   ✓ Direct message room created");
    console.log("   Room ID:", dmRoom.room_id);
    console.log("   Is Direct:", dmRoom.is_direct);
    console.log();

    // 4. Join an existing room (using room ID or alias)
    console.log("4. Joining an existing room...");
    const roomToJoin = process.env.MATRIX_ROOM_TO_JOIN || simpleRoom.room_id;
    try {
      const joinedRoom = await client.joinRoom(roomToJoin);
      console.log("   ✓ Successfully joined room");
      console.log("   Room ID:", joinedRoom.room_id);
      console.log("   Name:", joinedRoom.name || "Unnamed");
      console.log("   Members:", joinedRoom.member_count);
    } catch (error) {
      if (error instanceof EntangleMatrixError) {
        console.log("   Note: Already in room or room doesn't exist");
      } else {
        throw error;
      }
    }
    console.log();

    // 5. List all joined rooms
    console.log("5. Listing all joined rooms...");
    const allRooms = await client.listRooms();
    console.log(`   ✓ Found ${allRooms.length} room(s)\n`);

    if (allRooms.length > 0) {
      console.log("   Joined Rooms:");
      for (const room of allRooms.slice(0, 10)) {
        // Show first 10
        const roomType = room.is_direct ? "[DM]" : room.is_encrypted ? "[🔒]" : "";
        console.log(
          `   ${roomType} ${room.name || "Unnamed"}`
        );
        console.log(`       ID: ${room.room_id}`);
        console.log(`       Members: ${room.member_count}`);
        if (room.topic) {
          console.log(`       Topic: ${room.topic}`);
        }
        console.log();
      }

      if (allRooms.length > 10) {
        console.log(`   ... and ${allRooms.length - 10} more rooms`);
      }
    }

    // 6. Get detailed information about a specific room
    console.log("\n6. Getting detailed room information...");
    const roomDetails = await client.getRoomInfo(simpleRoom.room_id);
    console.log("   ✓ Room details retrieved");
    console.log("\n   Room Details:");
    console.log("   ────────────────────────────────");
    console.log("   ID:", roomDetails.room_id);
    console.log("   Name:", roomDetails.name || "No name set");
    console.log("   Topic:", roomDetails.topic || "No topic set");
    console.log("   Avatar:", roomDetails.avatar_url || "No avatar");
    console.log("   Members:", roomDetails.member_count);
    console.log("   Encrypted:", roomDetails.is_encrypted ? "Yes" : "No");
    console.log("   Direct Message:", roomDetails.is_direct ? "Yes" : "No");
    console.log();

    // 7. Room statistics
    console.log("7. Room Statistics:");
    console.log("   ────────────────────────────────");
    const totalMembers = allRooms.reduce((sum, room) => sum + room.member_count, 0);
    const encryptedRooms = allRooms.filter((r) => r.is_encrypted).length;
    const directRooms = allRooms.filter((r) => r.is_direct).length;
    console.log("   Total rooms:", allRooms.length);
    console.log("   Total members across all rooms:", totalMembers);
    console.log("   Encrypted rooms:", encryptedRooms);
    console.log("   Direct message rooms:", directRooms);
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
