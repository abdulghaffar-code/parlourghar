export class AppError extends Error {
  status: number;
  body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown> | string) {
    const normalizedBody = typeof body === "string" ? { message: body } : body;
    super(typeof normalizedBody.message === "string" ? normalizedBody.message : "Error");
    this.status = status;
    this.body = normalizedBody;
  }
}

export class BadRequestError extends AppError {
  constructor(body: Record<string, unknown> | string) {
    super(400, body);
  }
}

export class UnauthorizedError extends AppError {
  constructor(body: Record<string, unknown> | string = "Unauthorized") {
    super(401, body);
  }
}

export class ForbiddenError extends AppError {
  constructor(body: Record<string, unknown> | string = "Forbidden") {
    super(403, body);
  }
}

export class NotFoundError extends AppError {
  constructor(body: Record<string, unknown> | string = "Not found") {
    super(404, body);
  }
}

export class ConflictError extends AppError {
  constructor(body: Record<string, unknown> | string) {
    super(409, body);
  }
}
