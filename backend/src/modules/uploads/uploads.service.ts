export function getFileUrl(filename: string): string {
  const apiUrl = process.env.API_URL ?? "http://localhost:3004";
  return `${apiUrl}/uploads/${filename}`;
}
