/**
 * Entangle Matrix SDK for TypeScript/JavaScript
 *
 * A TypeScript/JavaScript client library for the Entangle Matrix API.
 *
 * @packageDocumentation
 */

// Export main client
export { EntangleMatrixClient } from "./client";

// Export types and interfaces
export type {
  MatrixMessage,
  MatrixUpload,
  MatrixRoom,
  MatrixVoiceCall,
  APIResponse,
  SendMessageParams,
  SendImageParams,
  SendAudioParams,
  SendFileParams,
  InitiateCallParams,
  CreateRoomParams,
  JoinRoomParams,
} from "./models";

export type { EntangleClientConfig, HealthResponse } from "./types";

// Export enums
export { CallSampleType } from "./models";

// Export exceptions
export {
  EntangleMatrixError,
  AuthenticationError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ServerError,
  NetworkError,
} from "./exceptions";

// Export utility functions (optional, for advanced usage)
export {
  validateRoomId,
  validateUserId,
  formatFileSize,
  getContentType,
  isImageFile,
  isAudioFile,
} from "./utils";
