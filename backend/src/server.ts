import "dotenv/config";
import { app } from "./app";

const port = process.env.API_PORT ?? 3004;
app.listen(port, () => {
  console.log(`ParlourGhar API running on http://localhost:${port}`);
});
