import "express";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        sub: string;
        role: string;
        email: string;
      };
    }
  }
}
