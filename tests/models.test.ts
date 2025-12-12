/**
 * Tests for data models and Zod schemas.
 */

import { describe, it, expect } from "vitest";
import {
  MatrixMessageSchema,
  MatrixUploadSchema,
  MatrixRoomSchema,
  MatrixVoiceCallSchema,
  APIResponseSchema,
  CallSampleType,
} from "../src/models";

describe("MatrixMessageSchema", () => {
  it("should parse valid MatrixMessage data", () => {
    const data = {
      event_id: "$event123",
      room_id: "!room:example.com",
      timestamp: "2024-01-01T00:00:00Z",
      message: "Hello, world!",
      metadata: { key: "value" },
    };

    const result = MatrixMessageSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse MatrixMessage without optional metadata", () => {
    const data = {
      event_id: "$event123",
      room_id: "!room:example.com",
      timestamp: "2024-01-01T00:00:00Z",
      message: "Hello, world!",
    };

    const result = MatrixMessageSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should reject invalid MatrixMessage data", () => {
    const invalid = {
      event_id: "$event123",
      // missing room_id
      timestamp: "2024-01-01T00:00:00Z",
      message: "Hello",
    };

    expect(() => MatrixMessageSchema.parse(invalid)).toThrow();
  });
});

describe("MatrixUploadSchema", () => {
  it("should parse valid MatrixUpload data", () => {
    const data = {
      event_id: "$event123",
      room_id: "!room:example.com",
      mxc_uri: "mxc://example.com/abc123",
      file_name: "image.png",
      file_size: 1024,
      content_type: "image/png",
      metadata: { width: 800, height: 600 },
    };

    const result = MatrixUploadSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse MatrixUpload without optional metadata", () => {
    const data = {
      event_id: "$event123",
      room_id: "!room:example.com",
      mxc_uri: "mxc://example.com/abc123",
      file_name: "image.png",
      file_size: 1024,
      content_type: "image/png",
    };

    const result = MatrixUploadSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should reject invalid file_size type", () => {
    const invalid = {
      event_id: "$event123",
      room_id: "!room:example.com",
      mxc_uri: "mxc://example.com/abc123",
      file_name: "image.png",
      file_size: "1024", // should be number
      content_type: "image/png",
    };

    expect(() => MatrixUploadSchema.parse(invalid)).toThrow();
  });
});

describe("MatrixRoomSchema", () => {
  it("should parse valid MatrixRoom data", () => {
    const data = {
      room_id: "!room:example.com",
      name: "Test Room",
      topic: "Room for testing",
      avatar_url: "mxc://example.com/avatar",
      member_count: 5,
      is_encrypted: true,
      is_direct: false,
      metadata: { custom: "data" },
    };

    const result = MatrixRoomSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse MatrixRoom with null optional fields", () => {
    const data = {
      room_id: "!room:example.com",
      name: null,
      topic: null,
      avatar_url: null,
      member_count: 2,
      is_encrypted: false,
      is_direct: true,
    };

    const result = MatrixRoomSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse MatrixRoom without optional fields", () => {
    const data = {
      room_id: "!room:example.com",
      member_count: 10,
      is_encrypted: true,
      is_direct: false,
    };

    const result = MatrixRoomSchema.parse(data);
    expect(result.room_id).toBe("!room:example.com");
    expect(result.member_count).toBe(10);
  });

  it("should reject invalid boolean types", () => {
    const invalid = {
      room_id: "!room:example.com",
      member_count: 5,
      is_encrypted: "true", // should be boolean
      is_direct: false,
    };

    expect(() => MatrixRoomSchema.parse(invalid)).toThrow();
  });
});

describe("MatrixVoiceCallSchema", () => {
  it("should parse valid MatrixVoiceCall data with string timestamp", () => {
    const data = {
      call_id: "call123",
      room_id: "!room:example.com",
      target_user: "@user:example.com",
      state: "ringing",
      audio_source: "human",
      initiated_at: "2024-01-01T00:00:00Z",
    };

    const result = MatrixVoiceCallSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse MatrixVoiceCall data with Date timestamp", () => {
    const date = new Date();
    const data = {
      call_id: "call123",
      room_id: "!room:example.com",
      target_user: "@user:example.com",
      state: "connected",
      audio_source: "fire",
      initiated_at: date,
    };

    const result = MatrixVoiceCallSchema.parse(data);
    expect(result.initiated_at).toStrictEqual(date);
  });
});

describe("APIResponseSchema", () => {
  it("should parse successful API response", () => {
    const data = {
      success: true,
      message: "Operation succeeded",
      data: { result: "success" },
      error: null,
    };

    const result = APIResponseSchema.parse(data);
    expect(result).toEqual(data);
  });

  it("should parse error API response", () => {
    const data = {
      success: false,
      message: "Operation failed",
      data: undefined,
      error: "Error details here",
    };

    const result = APIResponseSchema.parse(data);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Error details here");
  });

  it("should parse minimal API response", () => {
    const data = {
      success: true,
      message: "OK",
    };

    const result = APIResponseSchema.parse(data);
    expect(result.success).toBe(true);
    expect(result.message).toBe("OK");
  });
});

describe("CallSampleType enum", () => {
  it("should have correct values", () => {
    expect(CallSampleType.HUMAN).toBe("human");
    expect(CallSampleType.FIRE).toBe("fire");
    expect(CallSampleType.PERSON).toBe("person");
  });

  it("should have all expected members", () => {
    const values = Object.values(CallSampleType);
    expect(values).toContain("human");
    expect(values).toContain("fire");
    expect(values).toContain("person");
    expect(values).toHaveLength(3);
  });
});
