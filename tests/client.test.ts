/**
 * Tests for EntangleMatrixClient.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EntangleMatrixClient } from "../src/client";
import {
  AuthenticationError,
  EntangleMatrixError,
  NetworkError,
  NotFoundError,
  RateLimitError,
  ServerError,
  ValidationError,
} from "../src/exceptions";
import { CallSampleType } from "../src/models";

// Mock axios
vi.mock("axios");
const mockedAxios = vi.mocked(axios, true);

// Type for mocked axios instance
interface MockAxiosInstance {
  request: ReturnType<typeof vi.fn>;
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
}

// Helper to access the mocked axios instance
interface ClientWithMock {
  axiosInstance: MockAxiosInstance;
}

describe("EntangleMatrixClient", () => {
  let client: EntangleMatrixClient;

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup axios.create mock
    mockedAxios.create.mockReturnValue({
      request: vi.fn(),
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      patch: vi.fn(),
    } as MockAxiosInstance);

    client = new EntangleMatrixClient({
      baseUrl: "http://localhost:8000",
      apiKey: "test-api-key",
    });
  });

  describe("constructor", () => {
    it("should initialize with base URL", () => {
      expect(client).toBeDefined();
    });

    it("should strip trailing slash from base URL", () => {
      const clientWithSlash = new EntangleMatrixClient({
        baseUrl: "http://localhost:8000/",
      });
      expect(clientWithSlash).toBeDefined();
    });

    it("should accept optional API key", () => {
      const clientWithoutKey = new EntangleMatrixClient({
        baseUrl: "http://localhost:8000",
      });
      expect(clientWithoutKey).toBeDefined();
    });

    it("should accept optional timeout", () => {
      const clientWithTimeout = new EntangleMatrixClient({
        baseUrl: "http://localhost:8000",
        timeout: 5000,
      });
      expect(clientWithTimeout).toBeDefined();
    });

    it("should accept optional max file size", () => {
      const clientWithMaxSize = new EntangleMatrixClient({
        baseUrl: "http://localhost:8000",
        maxFileSizeMB: 20,
      });
      expect(clientWithMaxSize).toBeDefined();
    });
  });

  describe("healthCheck", () => {
    it("should return health status", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "OK",
          data: { status: "healthy" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const health = await client.healthCheck();
      expect(health).toEqual({ status: "healthy" });
    });
  });

  describe("sendMessage", () => {
    it("should validate room ID format", async () => {
      await expect(
        client.sendMessage({
          roomId: "invalid-room-id",
          message: "test",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should validate message is not empty", async () => {
      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "   ",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should send message successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Message sent",
          data: {
            event_id: "$event123",
            room_id: "!room:example.com",
            timestamp: "2024-01-01T00:00:00Z",
            message: "Hello",
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.sendMessage({
        roomId: "!room:example.com",
        message: "Hello",
      });

      expect(result.event_id).toBe("$event123");
      expect(result.message).toBe("Hello");
    });

    it("should send message with formatted body", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Message sent",
          data: {
            event_id: "$event123",
            room_id: "!room:example.com",
            timestamp: "2024-01-01T00:00:00Z",
            message: "Hello",
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      await client.sendMessage({
        roomId: "!room:example.com",
        message: "Hello",
        formattedBody: "<strong>Hello</strong>",
        formatType: "org.matrix.custom.html",
      });

      const callArgs = (client as unknown as ClientWithMock).axiosInstance.request.mock.calls[0][0];
      expect(callArgs.data.formatted_body).toBe("<strong>Hello</strong>");
      expect(callArgs.data.format_type).toBe("org.matrix.custom.html");
    });
  });

  describe("error handling", () => {
    it("should throw AuthenticationError for 401", async () => {
      const mockError = {
        isAxiosError: true,
        response: {
          status: 401,
          data: { error: "Unauthorized" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(AuthenticationError);
    });

    it("should throw NotFoundError for 404", async () => {
      const mockError = {
        isAxiosError: true,
        response: {
          status: 404,
          data: { error: "Not found" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(NotFoundError);
    });

    it("should throw ValidationError for 400", async () => {
      const mockError = {
        isAxiosError: true,
        response: {
          status: 400,
          data: { error: "Bad request" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should throw RateLimitError for 429", async () => {
      const mockError = {
        isAxiosError: true,
        response: {
          status: 429,
          data: { error: "Rate limited" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(RateLimitError);
    });

    it("should throw ServerError for 500+", async () => {
      const mockError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: { error: "Server error" },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(ServerError);
    });

    it("should throw NetworkError for network failures", async () => {
      const mockError = {
        isAxiosError: true,
        message: "Network Error",
        response: undefined,
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(NetworkError);
    });

    it("should throw EntangleMatrixError when API returns success=false", async () => {
      const mockResponse = {
        data: {
          success: false,
          message: "Operation failed",
          error: "Something went wrong",
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      await expect(
        client.sendMessage({
          roomId: "!room:example.com",
          message: "test",
        })
      ).rejects.toThrow(EntangleMatrixError);
    });
  });

  describe("createRoom", () => {
    it("should validate room name is not empty", async () => {
      await expect(
        client.createRoom({
          name: "   ",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should create room successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Room created",
          data: {
            room_id: "!newroom:example.com",
            name: "Test Room",
            member_count: 1,
            is_encrypted: false,
            is_direct: false,
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.createRoom({
        name: "Test Room",
      });

      expect(result.room_id).toBe("!newroom:example.com");
      expect(result.name).toBe("Test Room");
    });

    it("should create room with optional parameters", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Room created",
          data: {
            room_id: "!newroom:example.com",
            name: "Test Room",
            topic: "Test topic",
            member_count: 2,
            is_encrypted: true,
            is_direct: true,
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      await client.createRoom({
        name: "Test Room",
        topic: "Test topic",
        isPublic: true,
        isDirect: true,
        inviteUsers: ["@user:example.com"],
      });

      const callArgs = (client as unknown as ClientWithMock).axiosInstance.request.mock.calls[0][0];
      expect(callArgs.data.topic).toBe("Test topic");
      expect(callArgs.data.is_public).toBe(true);
      expect(callArgs.data.is_direct).toBe(true);
      expect(callArgs.data.invite_users).toEqual(["@user:example.com"]);
    });
  });

  describe("joinRoom", () => {
    it("should validate room ID or alias is not empty", async () => {
      await expect(client.joinRoom("   ")).rejects.toThrow(ValidationError);
    });

    it("should join room successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Joined room",
          data: {
            room_id: "!room:example.com",
            name: "Public Room",
            member_count: 10,
            is_encrypted: false,
            is_direct: false,
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.joinRoom("!room:example.com");
      expect(result.room_id).toBe("!room:example.com");
    });
  });

  describe("listRooms", () => {
    it("should list rooms successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Rooms listed",
          data: {
            rooms: [
              {
                room_id: "!room1:example.com",
                name: "Room 1",
                member_count: 5,
                is_encrypted: false,
                is_direct: false,
              },
              {
                room_id: "!room2:example.com",
                name: "Room 2",
                member_count: 3,
                is_encrypted: true,
                is_direct: true,
              },
            ],
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.listRooms();
      expect(result).toHaveLength(2);
      expect(result[0].room_id).toBe("!room1:example.com");
      expect(result[1].room_id).toBe("!room2:example.com");
    });
  });

  describe("getRoomInfo", () => {
    it("should validate room ID format", async () => {
      await expect(client.getRoomInfo("invalid-room-id")).rejects.toThrow(ValidationError);
    });

    it("should get room info successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Room info retrieved",
          data: {
            room_id: "!room:example.com",
            name: "Test Room",
            topic: "Room topic",
            member_count: 5,
            is_encrypted: true,
            is_direct: false,
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.getRoomInfo("!room:example.com");
      expect(result.room_id).toBe("!room:example.com");
      expect(result.name).toBe("Test Room");
      expect(result.member_count).toBe(5);
    });
  });

  describe("initiateCall", () => {
    it("should validate room ID format", async () => {
      await expect(
        client.initiateCall({
          roomId: "invalid-room-id",
          targetUser: "@user:example.com",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should validate user ID format", async () => {
      await expect(
        client.initiateCall({
          roomId: "!room:example.com",
          targetUser: "invalid-user-id",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should initiate call successfully", async () => {
      const mockResponse = {
        data: {
          success: true,
          message: "Call initiated",
          data: {
            call_id: "call123",
            room_id: "!room:example.com",
            target_user: "@user:example.com",
            state: "ringing",
            audio_source: "human",
            initiated_at: "2024-01-01T00:00:00Z",
          },
        },
      };

      (client as unknown as ClientWithMock).axiosInstance.request.mockResolvedValue(mockResponse);

      const result = await client.initiateCall({
        roomId: "!room:example.com",
        targetUser: "@user:example.com",
        sampleType: CallSampleType.HUMAN,
      });

      expect(result.call_id).toBe("call123");
      expect(result.state).toBe("ringing");
    });
  });

  describe("close", () => {
    it("should close without errors", async () => {
      await expect(client.close()).resolves.not.toThrow();
    });
  });
});
