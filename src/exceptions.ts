/**
 * Custom exceptions for the Entangle Matrix SDK.
 */

/**
 * Base exception for all Entangle Matrix SDK errors.
 */
export class EntangleMatrixError extends Error {
  public readonly statusCode?: number;
  public readonly details?: unknown;

  constructor(message: string, statusCode?: number, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;

    // Maintain proper stack trace for where error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Raised when authentication fails (HTTP 401).
 */
export class AuthenticationError extends EntangleMatrixError {
  constructor(message = "Authentication failed") {
    super(message, 401);
  }
}

/**
 * Raised when a network error occurs (connection/timeout issues).
 */
export class NetworkError extends EntangleMatrixError {
  constructor(message = "Network error occurred") {
    super(message, 503);
  }
}

/**
 * Raised when request validation fails (HTTP 400).
 */
export class ValidationError extends EntangleMatrixError {
  constructor(message = "Validation error") {
    super(message, 400);
  }
}

/**
 * Raised when a resource is not found (HTTP 404).
 */
export class NotFoundError extends EntangleMatrixError {
  constructor(message = "Resource not found") {
    super(message, 404);
  }
}

/**
 * Raised when rate limit is exceeded (HTTP 429).
 */
export class RateLimitError extends EntangleMatrixError {
  constructor(message = "Rate limit exceeded") {
    super(message, 429);
  }
}

/**
 * Raised when server error occurs (HTTP 500+).
 */
export class ServerError extends EntangleMatrixError {
  constructor(message = "Internal server error") {
    super(message, 500);
  }
}
