import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import fastifyStatic from "@fastify/static";
import { buildApp } from "./app";

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? "127.0.0.1";
const dataDir = process.env.DATA_DIR ?? fileURLToPath(new URL("../data", import.meta.url));
const webDist = fileURLToPath(new URL("../../web/dist", import.meta.url));

await mkdir(dataDir, { recursive: true });
const app = await buildApp({ dataDir });

if (existsSync(webDist)) {
  await app.register(fastifyStatic, { root: webDist });
  app.get("/board", (_request, reply) => reply.sendFile("board.html"));
}

const shutdown = async (): Promise<void> => {
  await app.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await app.listen({ port, host });
