import { spawnSync } from "node:child_process";

const task = process.argv[2];
const args = task === "test"
  ? ["node_modules/vitest/vitest.mjs", "run", "--maxWorkers=1", "--execArgv=--liftoff-only"]
  : ["node_modules/next/dist/bin/next", task];
const result = spawnSync(process.execPath, ["--max-old-space-size=1536", ...args], {
  stdio: "inherit",
  env: { ...process.env, SELOO_LOW: "1", RAYON_NUM_THREADS: "2" },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
