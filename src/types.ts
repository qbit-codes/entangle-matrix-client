/**
 * Shared types and interfaces for the Entangle Matrix SDK.
 */

/**
 * Configuration options for EntangleMatrixClient.
 */
export interface EntangleClientConfig {
  /**
   * Base URL of the Entangle API (e.g., "http://localhost:8000")
   */
  baseUrl: string;

  /**
   * Optional API key for authentication.
   * If provided, will be sent as Bearer token in Authorization header.
   */
  apiKey?: string;

  /**
   * Request timeout in milliseconds.
   * @default 30000 (30 seconds)
   */
  timeout?: number;

  /**
   * Maximum file size for uploads in megabytes.
   * @default 10
   */
  maxFileSizeMB?: number;
}

/**
 * Health check response.
 */
export interface HealthResponse {
  status: string;
  [key: string]: unknown;
}
