export class WardenApiError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'WardenApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class WardenNetworkError extends Error {
  public cause?: Error;

  constructor(message: string, cause?: Error) {
    super(message);
    this.name = 'WardenNetworkError';
    this.cause = cause;
  }
}

export class WardenAuthError extends Error {
  constructor(message = 'Authentication failed') {
    super(message);
    this.name = 'WardenAuthError';
  }
}

export class WardenPermissionError extends Error {
  public resource: string;
  public action: string;
  public reason: string;

  constructor(resource: string, action: string, reason: string) {
    super(`Permission denied for ${resource}:${action} — ${reason}`);
    this.name = 'WardenPermissionError';
    this.resource = resource;
    this.action = action;
    this.reason = reason;
  }
}
