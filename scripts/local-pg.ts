import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "path";
import fs from "fs";

async function main() {
  const dataDir = path.join(process.cwd(), ".pglite-data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const port = Number(process.env.PG_LOCAL_PORT || 5432);
  const server = new PGLiteSocketServer({
    db,
    port,
    host: "127.0.0.1",
  });

  await server.start();
  console.log(`PGlite PostgreSQL socket server ativo em postgresql://postgres:postgres@127.0.0.1:${port}/topacaiteria`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Erro ao iniciar PGlite:", err);
  process.exit(1);
});
