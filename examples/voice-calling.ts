/**
 * Voice calling example for Entangle Matrix SDK
 *
 * This example demonstrates:
 * - Initiating voice calls with different audio sample types
 * - Using HUMAN sample type for natural voice
 * - Using FIRE sample type for emergency/alert audio
 * - Using PERSON sample type for person-specific audio
 * - Configuring call timeouts and auto-hangup
 * - Error handling for voice calls
 */

import { EntangleMatrixClient, CallSampleType, EntangleMatrixError } from "../src";

// Configuration
const config = {
  baseUrl: process.env.ENTANGLE_API_URL || "http://localhost:8000",
  apiKey: process.env.ENTANGLE_API_KEY, // Optional
};

const ROOM_ID = process.env.MATRIX_ROOM_ID || "!example:matrix.org";
const TARGET_USER = process.env.MATRIX_TARGET_USER || "@user:example.com";

async function main() {
  const client = new EntangleMatrixClient(config);

  try {
    console.log("=== Entangle Matrix SDK - Voice Calling Example ===\n");

    // 1. Initiate call with HUMAN sample type
    console.log("1. Initiating voice call with HUMAN audio sample...");
    const humanCall = await client.initiateCall({
      roomId: ROOM_ID,
      targetUser: TARGET_USER,
      sampleType: CallSampleType.HUMAN,
      autoHangupAfter: 60, // Auto-hangup after 60 seconds
      callTimeout: 120000, // 2 minutes timeout
    });
    console.log("   ✓ Call initiated successfully");
    console.log("   Call ID:", humanCall.call_id);
    console.log("   Room ID:", humanCall.room_id);
    console.log("   Target User:", humanCall.target_user);
    console.log("   State:", humanCall.state);
    console.log("   Audio Source:", humanCall.audio_source);
    console.log("   Initiated At:", humanCall.initiated_at);
    console.log(
      "\n   This call uses natural human voice audio for a friendly conversation.\n"
    );

    // Wait a bit before next call
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // 2. Initiate emergency/alert call with FIRE sample type
    console.log("2. Initiating emergency call with FIRE audio sample...");
    const fireCall = await client.initiateCall({
      roomId: ROOM_ID,
      targetUser: TARGET_USER,
      sampleType: CallSampleType.FIRE,
      autoHangupAfter: 30, // Shorter timeout for emergency
      callTimeout: 60000, // 1 minute timeout
    });
    console.log("   ✓ Emergency call initiated");
    console.log("   Call ID:", fireCall.call_id);
    console.log("   State:", fireCall.state);
    console.log("   Audio Source:", fireCall.audio_source);
    console.log(
      "\n   This call uses emergency/alert audio for urgent notifications.\n"
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // 3. Initiate call with PERSON sample type
    console.log("3. Initiating call with PERSON audio sample...");
    const personCall = await client.initiateCall({
      roomId: ROOM_ID,
      targetUser: TARGET_USER,
      sampleType: CallSampleType.PERSON,
      autoHangupAfter: 90,
    });
    console.log("   ✓ Personalized call initiated");
    console.log("   Call ID:", personCall.call_id);
    console.log("   State:", personCall.state);
    console.log("   Audio Source:", personCall.audio_source);
    console.log(
      "\n   This call uses person-specific voice samples for personalized audio.\n"
    );

    // 4. Demonstrate call with default parameters
    console.log("4. Initiating call with default parameters...");
    const defaultCall = await client.initiateCall({
      roomId: ROOM_ID,
      targetUser: TARGET_USER,
      // Using defaults: HUMAN sample, 60s auto-hangup, 120s timeout
    });
    console.log("   ✓ Call initiated with defaults");
    console.log("   Call ID:", defaultCall.call_id);
    console.log("   Audio Source:", defaultCall.audio_source, "(default: human)");
    console.log();

    // 5. Call sample type comparison
    console.log("5. Audio Sample Type Guide:");
    console.log("   ────────────────────────────────");
    console.log("   HUMAN:");
    console.log("     - Natural human voice audio");
    console.log("     - Best for: Normal conversations, greetings, friendly calls");
    console.log();
    console.log("   FIRE:");
    console.log("     - Emergency/alert audio");
    console.log("     - Best for: Urgent notifications, alarms, critical alerts");
    console.log();
    console.log("   PERSON:");
    console.log("     - Person-specific voice samples");
    console.log("     - Best for: Personalized messages, known speakers");
    console.log();

    // 6. Call configuration guide
    console.log("6. Call Configuration Parameters:");
    console.log("   ────────────────────────────────");
    console.log("   roomId: Matrix room ID where call is initiated");
    console.log("   targetUser: User ID to call (@user:domain)");
    console.log("   sampleType: Audio sample type (HUMAN, FIRE, PERSON)");
    console.log("   autoHangupAfter: Auto-hangup timeout in seconds (default: 60)");
    console.log("   callTimeout: Call timeout in milliseconds (default: 120000)");
    console.log();

    console.log("=== Example completed successfully! ===");
  } catch (error) {
    if (error instanceof EntangleMatrixError) {
      console.error("\n❌ Entangle Matrix Error:");
      console.error("   Message:", error.message);
      console.error("   Status Code:", error.statusCode);

      if (error.statusCode === 404) {
        console.error(
          "\n   Note: Make sure the room and user exist and you have permission to call."
        );
        console.error("   Update MATRIX_ROOM_ID and MATRIX_TARGET_USER environment variables.");
      } else if (error.statusCode === 400) {
        console.error("\n   Note: Check that room ID and user ID formats are valid.");
        console.error("   Room ID should start with ! (e.g., !room:example.com)");
        console.error("   User ID should start with @ (e.g., @user:example.com)");
      }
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
  console.log("Voice Calling Example");
  console.log("Configure via environment variables:");
  console.log("  ENTANGLE_API_URL - API base URL (default: http://localhost:8000)");
  console.log("  ENTANGLE_API_KEY - Optional API key");
  console.log("  MATRIX_ROOM_ID - Target room ID");
  console.log("  MATRIX_TARGET_USER - Target user ID to call");
  console.log();

  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

export { main };
