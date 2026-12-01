/**
 * Application error hierarchy. Services throw these; the server-action kit
 * maps them to user-safe ActionResult errors. Anything that is not an AppError
 * is treated as an internal error and never exposed to the client.
 */
export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_TRANSITION"
  | "BUSINESS_RULE"
  | "INTERNAL";

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super("VALIDATION", message, fieldErrors);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = "Please sign in to continue.") {
    super("UNAUTHENTICATED", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super("FORBIDDEN", message);
  }
}

export class NotFoundError extends AppError {
  constructor(entity = "Record") {
    super("NOT_FOUND", `${entity} not found.`);
  }
}

export class ConflictError extends AppError {
  constructor(message = "This record was changed by someone else. Refresh and try again.") {
    super("CONFLICT", message);
  }
}

export class InvalidTransitionError extends AppError {
  constructor(from: string, action: string) {
    super("INVALID_TRANSITION", `Cannot ${action.toLowerCase().replace(/_/g, " ")} when status is ${from.replace(/_/g, " ")}.`);
  }
}

export class BusinessRuleError extends AppError {
  constructor(message: string) {
    super("BUSINESS_RULE", message);
  }
}
