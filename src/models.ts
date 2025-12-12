/**
 * Data models and schemas for the Entangle Matrix SDK.
 */

import { z } from "zod";

/**
 * Enum for voice call sample types.
 */
export enum CallSampleType {
  HUMAN = "human",
  FIRE = "fire",
  PERSON = "person",
}

/**
 * Zod schema for MatrixMessage response.
 */
export const MatrixMessageSchema = z.object({
  event_id: z.string(),
  room_id: z.string(),
  timestamp: z.string(),
  message: z.string(),
  metadata: z.record(z.any()).optional(),
});

/**
 * Type for Matrix message response.
 */
export type MatrixMessage = z.infer<typeof MatrixMessageSchema>;

/**
 * Zod schema for MatrixVoiceCall response.
 */
export const MatrixVoiceCallSchema = z.object({
  call_id: z.string(),
  room_id: z.string(),
  target_user: z.string(),
  state: z.string(),
  audio_source: z.string(),
  initiated_at: z.union([z.string(), z.date()]),
});

/**
 * Type for Matrix voice call response.
 */
export type MatrixVoiceCall = z.infer<typeof MatrixVoiceCallSchema>;

/**
 * Zod schema for MatrixUpload response.
 */
export const MatrixUploadSchema = z.object({
  event_id: z.string(),
  room_id: z.string(),
  mxc_uri: z.string(),
  file_name: z.string(),
  file_size: z.number(),
  content_type: z.string(),
  metadata: z.record(z.any()).optional(),
});

/**
 * Type for Matrix media upload response.
 */
export type MatrixUpload = z.infer<typeof MatrixUploadSchema>;

/**
 * Zod schema for MatrixRoom.
 */
export const MatrixRoomSchema = z.object({
  room_id: z.string(),
  name: z.string().nullable().optional(),
  topic: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
  member_count: z.number(),
  is_encrypted: z.boolean(),
  is_direct: z.boolean(),
  metadata: z.record(z.any()).optional(),
});

/**
 * Type for Matrix room.
 */
export type MatrixRoom = z.infer<typeof MatrixRoomSchema>;

/**
 * Zod schema for APIResponse wrapper.
 */
export const APIResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.any().optional(),
  error: z.string().nullable().optional(),
});

/**
 * Type for API response wrapper.
 */
export type APIResponse<T = unknown> = {
  success: boolean;
  message: string;
  data?: T;
  error?: string | null;
};

/**
 * Request parameters for sending a message.
 */
export interface SendMessageParams {
  roomId: string;
  message: string;
  formattedBody?: string;
  formatType?: string;
}

/**
 * Request parameters for uploading an image.
 */
export interface SendImageParams {
  roomId: string;
  imagePath: string;
  caption?: string;
}

/**
 * Request parameters for uploading audio.
 */
export interface SendAudioParams {
  roomId: string;
  audioPath: string;
  caption?: string;
}

/**
 * Request parameters for uploading a file.
 */
export interface SendFileParams {
  roomId: string;
  filePath: string;
  caption?: string;
}

/**
 * Request parameters for initiating a voice call.
 */
export interface InitiateCallParams {
  roomId: string;
  targetUser: string;
  sampleType?: CallSampleType;
  callTimeout?: number;
  autoHangupAfter?: number;
}

/**
 * Request parameters for creating a room.
 */
export interface CreateRoomParams {
  name: string;
  topic?: string;
  isPublic?: boolean;
  isDirect?: boolean;
  inviteUsers?: string[];
}

/**
 * Request parameters for joining a room.
 */
export interface JoinRoomParams {
  roomIdOrAlias: string;
}
