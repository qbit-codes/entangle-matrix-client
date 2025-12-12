/**
 * Main client for the Entangle Matrix SDK.
 */

import axios, { type AxiosInstance, type AxiosError, type AxiosRequestConfig } from "axios";
import FormData from "form-data";
import { readFile, stat } from "node:fs/promises";
import { basename } from "node:path";
import type { EntangleClientConfig, HealthResponse } from "./types";
import type {
  MatrixMessage,
  MatrixUpload,
  MatrixRoom,
  MatrixVoiceCall,
  SendMessageParams,
  SendImageParams,
  SendAudioParams,
  SendFileParams,
  InitiateCallParams,
  CreateRoomParams,
  APIResponse,
} from "./models";
import {
  MatrixMessageSchema,
  MatrixUploadSchema,
  MatrixRoomSchema,
  MatrixVoiceCallSchema,
  APIResponseSchema,
  CallSampleType,
} from "./models";
import {
  EntangleMatrixError,
  AuthenticationError,
  NetworkError,
  ValidationError,
  NotFoundError,
  RateLimitError,
  ServerError,
} from "./exceptions";
import {
  validateRoomId,
  validateUserId,
  validateFileSize,
  isImageFile,
  isAudioFile,
  getContentType,
} from "./utils";

/**
 * Async client for Entangle Matrix API.
 *
 * This client provides methods to interact with the Entangle Matrix API
 * for sending messages, uploading media, and managing rooms.
 *
 * @example
 * ```typescript
 * const client = new EntangleMatrixClient({
 *   baseUrl: "http://localhost:8000",
 *   apiKey: "your-api-key"
 * });
 *
 * try {
 *   // Send a message
 *   const message = await client.sendMessage({
 *     roomId: "!room:example.com",
 *     message: "Hello!"
 *   });
 *
 *   // Send an image
 *   const upload = await client.sendImage({
 *     roomId: "!room:example.com",
 *     imagePath: "/path/to/image.png"
 *   });
 *
 *   // List rooms
 *   const rooms = await client.listRooms();
 * } finally {
 *   await client.close();
 * }
 * ```
 */
export class EntangleMatrixClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeout: number;
  private readonly maxFileSizeMB: number;
  private readonly axiosInstance: AxiosInstance;

  /**
   * Initialize the Entangle Matrix client.
   *
   * @param config - Client configuration options
   */
  constructor(config: EntangleClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.timeout = config.timeout ?? 30000;
    this.maxFileSizeMB = config.maxFileSizeMB ?? 10;

    // Create axios instance with default configuration
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: this.timeout,
      headers,
    });
  }

  /**
   * Close the HTTP client (cleanup resources).
   * Currently a no-op but included for API consistency with Python client.
   */
  async close(): Promise<void> {
    // Axios doesn't require explicit cleanup like aiohttp
    // This method exists for API consistency with Python client
  }

  /**
   * Make an HTTP request to the API with error handling.
   *
   * @param config - Axios request configuration
   * @returns Response data
   * @throws {EntangleMatrixError} For API or network errors
   */
  private async request<T>(config: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.axiosInstance.request<APIResponse<T>>(config);

      // Parse and validate response
      const apiResponse = APIResponseSchema.parse(response.data);

      // Check if API request was successful
      if (!apiResponse.success) {
        throw new EntangleMatrixError(
          apiResponse.error || apiResponse.message || "Request failed"
        );
      }

      return apiResponse.data as T;
    } catch (error) {
      // Handle axios errors
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<APIResponse>;

        // Network errors (no response)
        if (!axiosError.response) {
          throw new NetworkError(`Network error: ${axiosError.message}`);
        }

        // HTTP status code errors
        const status = axiosError.response.status;
        const errorData = axiosError.response.data;
        const errorMsg =
          errorData?.error || errorData?.message || `HTTP ${status}`;

        if (status === 401) {
          throw new AuthenticationError(errorMsg);
        }
        if (status === 404) {
          throw new NotFoundError(errorMsg);
        }
        if (status === 400) {
          throw new ValidationError(errorMsg);
        }
        if (status === 429) {
          throw new RateLimitError(errorMsg);
        }
        if (status >= 500) {
          throw new ServerError(errorMsg);
        }

        throw new EntangleMatrixError(errorMsg, status);
      }

      // Re-throw EntangleMatrixError as-is
      if (error instanceof EntangleMatrixError) {
        throw error;
      }

      // Unknown error
      throw new EntangleMatrixError(
        `Unexpected error: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Check API health status.
   *
   * @returns Health status data
   * @throws {EntangleMatrixError} If health check fails
   *
   * @example
   * ```typescript
   * const health = await client.healthCheck();
   * console.log("API Status:", health.status);
   * ```
   */
  async healthCheck(): Promise<HealthResponse> {
    return this.request<HealthResponse>({
      method: "GET",
      url: "/api/health",
    });
  }

  /**
   * Send a text message to a Matrix room.
   *
   * @param params - Message parameters
   * @returns MatrixMessage object with event details
   * @throws {ValidationError} If room_id format is invalid or message is empty
   * @throws {EntangleMatrixError} If message sending fails
   *
   * @example
   * ```typescript
   * const message = await client.sendMessage({
   *   roomId: "!room:example.com",
   *   message: "Hello, Matrix!",
   *   formattedBody: "<strong>Hello</strong>, Matrix!",
   *   formatType: "org.matrix.custom.html"
   * });
   * ```
   */
  async sendMessage(params: SendMessageParams): Promise<MatrixMessage> {
    if (!validateRoomId(params.roomId)) {
      throw new ValidationError(`Invalid room ID format: ${params.roomId}`);
    }

    if (!params.message.trim()) {
      throw new ValidationError("Message cannot be empty");
    }

    const requestData: Record<string, string> = {
      room_id: params.roomId,
      message: params.message,
    };

    if (params.formattedBody) {
      requestData.formatted_body = params.formattedBody;
    }

    if (params.formatType) {
      requestData.format_type = params.formatType;
    }

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/send-message",
      data: requestData,
    });

    return MatrixMessageSchema.parse(data);
  }

  /**
   * Send an image to a Matrix room.
   *
   * @param params - Image upload parameters
   * @returns MatrixUpload object with upload details
   * @throws {ValidationError} If room_id format or file is invalid
   * @throws {EntangleMatrixError} If image sending fails
   *
   * @example
   * ```typescript
   * const upload = await client.sendImage({
   *   roomId: "!room:example.com",
   *   imagePath: "/path/to/image.png",
   *   caption: "Check out this image!"
   * });
   * ```
   */
  async sendImage(params: SendImageParams): Promise<MatrixUpload> {
    if (!validateRoomId(params.roomId)) {
      throw new ValidationError(`Invalid room ID format: ${params.roomId}`);
    }

    if (!isImageFile(params.imagePath)) {
      throw new ValidationError(`File is not an image: ${params.imagePath}`);
    }

    // Check file exists and size
    const stats = await stat(params.imagePath);
    if (!await validateFileSize(params.imagePath, this.maxFileSizeMB)) {
      throw new ValidationError(
        `File size exceeds ${this.maxFileSizeMB}MB limit: ${params.imagePath}`
      );
    }

    // Create form data
    const formData = new FormData();
    formData.append("room_id", params.roomId);

    if (params.caption) {
      formData.append("caption", params.caption);
    }

    // Read and append file
    const fileBuffer = await readFile(params.imagePath);
    formData.append("image_file", fileBuffer, {
      filename: basename(params.imagePath),
      contentType: getContentType(params.imagePath),
    });

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/send-image",
      data: formData,
      headers: formData.getHeaders(),
    });

    return MatrixUploadSchema.parse(data);
  }

  /**
   * Send an audio file to a Matrix room.
   *
   * @param params - Audio upload parameters
   * @returns MatrixUpload object with upload details
   * @throws {ValidationError} If room_id format or file is invalid
   * @throws {EntangleMatrixError} If audio sending fails
   *
   * @example
   * ```typescript
   * const upload = await client.sendAudio({
   *   roomId: "!room:example.com",
   *   audioPath: "/path/to/audio.mp3",
   *   caption: "Listen to this!"
   * });
   * ```
   */
  async sendAudio(params: SendAudioParams): Promise<MatrixUpload> {
    if (!validateRoomId(params.roomId)) {
      throw new ValidationError(`Invalid room ID format: ${params.roomId}`);
    }

    if (!isAudioFile(params.audioPath)) {
      throw new ValidationError(`File is not an audio file: ${params.audioPath}`);
    }

    if (!await validateFileSize(params.audioPath, this.maxFileSizeMB)) {
      throw new ValidationError(
        `File size exceeds ${this.maxFileSizeMB}MB limit: ${params.audioPath}`
      );
    }

    const formData = new FormData();
    formData.append("room_id", params.roomId);

    if (params.caption) {
      formData.append("caption", params.caption);
    }

    const fileBuffer = await readFile(params.audioPath);
    formData.append("audio_file", fileBuffer, {
      filename: basename(params.audioPath),
      contentType: getContentType(params.audioPath),
    });

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/send-audio",
      data: formData,
      headers: formData.getHeaders(),
    });

    return MatrixUploadSchema.parse(data);
  }

  /**
   * Send a file to a Matrix room.
   *
   * @param params - File upload parameters
   * @returns MatrixUpload object with upload details
   * @throws {ValidationError} If room_id format or file is invalid
   * @throws {EntangleMatrixError} If file sending fails
   *
   * @example
   * ```typescript
   * const upload = await client.sendFile({
   *   roomId: "!room:example.com",
   *   filePath: "/path/to/document.pdf",
   *   caption: "Important document"
   * });
   * ```
   */
  async sendFile(params: SendFileParams): Promise<MatrixUpload> {
    if (!validateRoomId(params.roomId)) {
      throw new ValidationError(`Invalid room ID format: ${params.roomId}`);
    }

    if (!await validateFileSize(params.filePath, this.maxFileSizeMB)) {
      throw new ValidationError(
        `File size exceeds ${this.maxFileSizeMB}MB limit: ${params.filePath}`
      );
    }

    const formData = new FormData();
    formData.append("room_id", params.roomId);

    if (params.caption) {
      formData.append("caption", params.caption);
    }

    const fileBuffer = await readFile(params.filePath);
    formData.append("file", fileBuffer, {
      filename: basename(params.filePath),
      contentType: getContentType(params.filePath),
    });

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/send-file",
      data: formData,
      headers: formData.getHeaders(),
    });

    return MatrixUploadSchema.parse(data);
  }

  /**
   * Initiate a voice call to a user in a Matrix room.
   *
   * @param params - Voice call parameters
   * @returns MatrixVoiceCall object with call initiation details
   * @throws {ValidationError} If room_id or target_user format is invalid
   * @throws {EntangleMatrixError} If call initiation fails
   *
   * @example
   * ```typescript
   * const call = await client.initiateCall({
   *   roomId: "!room:example.com",
   *   targetUser: "@user:example.com",
   *   sampleType: CallSampleType.HUMAN,
   *   autoHangupAfter: 60,
   *   callTimeout: 120000
   * });
   * ```
   */
  async initiateCall(params: InitiateCallParams): Promise<MatrixVoiceCall> {
    if (!validateRoomId(params.roomId)) {
      throw new ValidationError(`Invalid room ID format: ${params.roomId}`);
    }

    if (!validateUserId(params.targetUser)) {
      throw new ValidationError(`Invalid user ID format: ${params.targetUser}`);
    }

    const formData = new FormData();
    formData.append("room_id", params.roomId);
    formData.append("target_user", params.targetUser);
    formData.append("sample_type", params.sampleType || CallSampleType.HUMAN);
    formData.append("auto_hangup_after", String(params.autoHangupAfter || 60));
    formData.append("call_timeout", String(params.callTimeout || 120000));

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/voice-call/initiate",
      data: formData,
      headers: formData.getHeaders(),
    });

    return MatrixVoiceCallSchema.parse(data);
  }

  /**
   * Create a new Matrix room.
   *
   * @param params - Room creation parameters
   * @returns MatrixRoom object with room details
   * @throws {ValidationError} If name is empty
   * @throws {EntangleMatrixError} If room creation fails
   *
   * @example
   * ```typescript
   * const room = await client.createRoom({
   *   name: "My Room",
   *   topic: "Room for discussion",
   *   isPublic: false,
   *   inviteUsers: ["@user:example.com"]
   * });
   * ```
   */
  async createRoom(params: CreateRoomParams): Promise<MatrixRoom> {
    if (!params.name.trim()) {
      throw new ValidationError("Room name cannot be empty");
    }

    const requestData: Record<string, unknown> = {
      name: params.name.trim(),
      is_public: params.isPublic ?? false,
      is_direct: params.isDirect ?? false,
    };

    if (params.topic) {
      requestData.topic = params.topic;
    }

    if (params.inviteUsers) {
      requestData.invite_users = params.inviteUsers;
    }

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/create-room",
      data: requestData,
    });

    return MatrixRoomSchema.parse(data);
  }

  /**
   * Join a Matrix room.
   *
   * @param roomIdOrAlias - Room ID (e.g., !room:example.com) or alias (e.g., #alias:example.com)
   * @returns MatrixRoom object with room details
   * @throws {ValidationError} If room_id_or_alias is empty
   * @throws {EntangleMatrixError} If room joining fails
   *
   * @example
   * ```typescript
   * const room = await client.joinRoom("!room:example.com");
   * // or
   * const room = await client.joinRoom("#public-room:example.com");
   * ```
   */
  async joinRoom(roomIdOrAlias: string): Promise<MatrixRoom> {
    if (!roomIdOrAlias.trim()) {
      throw new ValidationError("Room ID or alias cannot be empty");
    }

    const data = await this.request<Record<string, unknown>>({
      method: "POST",
      url: "/api/v1/matrix/join-room",
      data: {
        room_id_or_alias: roomIdOrAlias.trim(),
      },
    });

    return MatrixRoomSchema.parse(data);
  }

  /**
   * Get list of joined Matrix rooms.
   *
   * @returns List of MatrixRoom objects
   * @throws {EntangleMatrixError} If room listing fails
   *
   * @example
   * ```typescript
   * const rooms = await client.listRooms();
   * console.log(`Joined ${rooms.length} rooms`);
   * ```
   */
  async listRooms(): Promise<MatrixRoom[]> {
    const data = await this.request<{ rooms: Record<string, unknown>[] }>({
      method: "GET",
      url: "/api/v1/matrix/rooms",
    });

    return data.rooms.map((room) => MatrixRoomSchema.parse(room));
  }

  /**
   * Get information about a specific Matrix room.
   *
   * @param roomId - Matrix room ID
   * @returns MatrixRoom object with room details
   * @throws {ValidationError} If room_id format is invalid
   * @throws {EntangleMatrixError} If room info retrieval fails
   *
   * @example
   * ```typescript
   * const room = await client.getRoomInfo("!room:example.com");
   * console.log(`Room: ${room.name} (${room.member_count} members)`);
   * ```
   */
  async getRoomInfo(roomId: string): Promise<MatrixRoom> {
    if (!validateRoomId(roomId)) {
      throw new ValidationError(`Invalid room ID format: ${roomId}`);
    }

    const data = await this.request<Record<string, unknown>>({
      method: "GET",
      url: `/api/v1/matrix/rooms/${roomId}`,
    });

    return MatrixRoomSchema.parse(data);
  }
}
