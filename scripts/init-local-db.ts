import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../prisma/seed";

function runCommandAsync(cmd: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", env, shell: true });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Comando ${cmd} ${args.join(" ")} falhou com código ${code}`));
    });
  });
}

async function main() {
  const dataDir = path.join(process.cwd(), ".pglite-data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const port = Number(process.env.PG_LOCAL_PORT || 5432);
  const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1" });
  await server.start();

  const dbUrl = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;

  try {
    await runCommandAsync("npx.cmd", ["prisma", "db", "push", "--skip-generate"], {
      ...process.env,
      DATABASE_URL: dbUrl,
    });

    const prisma = new PrismaClient({
      datasources: { db: { url: dbUrl } },
    });
    await seedDatabase(prisma);
    await prisma.$disconnect();
  } finally {
    await server.stop();
    await db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
