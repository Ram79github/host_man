export type AppErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "NETWORK"
  | "TIMEOUT"
  | "DATABASE"
  | "EXTERNAL_SERVICE"
  | "INTERNAL";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: AppErrorCode = "INTERNAL",
    public readonly status = 500,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Check the information you entered and try again.") {
    super(message, "VALIDATION", 400);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Please sign in to continue.") {
    super(message, "UNAUTHENTICATED", 401);
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You don't have permission to do that.") {
    super(message, "FORBIDDEN", 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "We couldn't find what you were looking for.") {
    super(message, "NOT_FOUND", 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "This item already exists or has changed. Refresh and try again.") {
    super(message, "CONFLICT", 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "There have been too many attempts. Wait a moment and try again.") {
    super(message, "RATE_LIMITED", 429);
  }
}

export class NetworkError extends AppError {
  constructor(message = "We couldn't connect. Check your internet connection and try again.") {
    super(message, "NETWORK", 503);
  }
}

export class RequestTimeoutError extends AppError {
  constructor(message = "The request took too long. Try again.") {
    super(message, "TIMEOUT", 408);
  }
}

export class DatabaseError extends AppError {
  constructor(message = "Your data couldn't be loaded right now. Please try again shortly.") {
    super(message, "DATABASE", 503);
  }
}

export class ExternalServiceError extends AppError {
  constructor(message = "A connected service is temporarily unavailable. Please try again shortly.") {
    super(message, "EXTERNAL_SERVICE", 502);
  }
}

export class InternalError extends AppError {
  constructor(message = "Something unexpected happened. Please try again.") {
    super(message, "INTERNAL", 500);
  }
}

const prismaErrorFactories: Record<string, () => AppError> = {
  P2002: () => new ConflictError(),
  P2003: () =>
    new ValidationError("This change can't be completed because related data is in use."),
  P2025: () => new NotFoundError(),
  P1001: () =>
    new DatabaseError(
      "Hostman can't reach its database right now. Check that your Neon project is active and that DATABASE_URL is correct, then try again.",
    ),
  P1002: () => new DatabaseError(),
  P1008: () =>
    new RequestTimeoutError("The data service took too long to respond. Try again."),
  P1017: () => new DatabaseError(),
};

function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }

  return typeof error.code === "string" ? error.code : undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : "";
  }

  return typeof error === "string" ? error : "";
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const code = getErrorCode(error);
  if (code && prismaErrorFactories[code]) {
    return prismaErrorFactories[code]();
  }

  const message = getErrorMessage(error);

  if (
    /P1001|can't reach database server|cannot reach database server|database server.*unavailable/i.test(
      message,
    )
  ) {
    return new DatabaseError(
      "Hostman can't reach its database right now. Check that your Neon project is active and that DATABASE_URL is correct, then try again.",
    );
  }

  if (
    (error instanceof Error && error.name === "AbortError") ||
    /P1008|timed? out/i.test(message)
  ) {
    return new RequestTimeoutError();
  }

  if (
    (error instanceof TypeError && /fetch|network|connection/i.test(message)) ||
    /ECONNREFUSED|ENOTFOUND|ECONNRESET|network error/i.test(message)
  ) {
    return new NetworkError();
  }

  return new InternalError();
}

export function getErrorPresentation(error: unknown) {
  const appError = toAppError(error);
  const titles: Record<AppErrorCode, string> = {
    VALIDATION: "Check your information",
    UNAUTHENTICATED: "Sign in required",
    FORBIDDEN: "Access unavailable",
    NOT_FOUND: "Item not found",
    CONFLICT: "This item has changed",
    RATE_LIMITED: "Please wait a moment",
    NETWORK: "Connection problem",
    TIMEOUT: "Request timed out",
    DATABASE: "Data temporarily unavailable",
    EXTERNAL_SERVICE: "Service temporarily unavailable",
    INTERNAL: "Something went wrong",
  };

  return {
    title: titles[appError.code],
    message: appError.message,
    code: appError.code,
    status: appError.status,
  };
}

export function logAppError(error: unknown, digest?: string) {
  const appError = toAppError(error);
  console.error("Application error", {
    name: appError.name,
    code: appError.code,
    status: appError.status,
    digest,
  });
}
