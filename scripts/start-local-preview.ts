import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

async function main() {
  const dataDir = path.join(process.cwd(), ".pglite-data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const pgPort = 5432;
  const pgServer = new PGLiteSocketServer({ db, port: pgPort, host: "127.0.0.1" });
  await pgServer.start();
  console.log(`PostgreSQL local ativo na porta ${pgPort}.`);

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const nextProc = spawn(process.execPath, [nextBin, "start", "-p", "3000", "-H", "127.0.0.1"], {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${pgPort}/postgres?sslmode=disable&connection_limit=1&pgbouncer=true`,
    },
  });

  const shutdown = async () => {
    nextProc.kill();
    await pgServer.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
