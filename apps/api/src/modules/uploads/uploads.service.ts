import { Injectable } from "@nestjs/common";

@Injectable()
export class UploadsService {
  getFileUrl(filename: string): string {
    const apiUrl = process.env.API_URL ?? "http://localhost:3001";
    return `${apiUrl}/uploads/${filename}`;
  }
}
