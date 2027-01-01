import { spawnSync } from "node:child_process";

const result = spawnSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    GITHUB_PAGES: "true",
    VITE_BASE_PATH: "/Diary1.2/",
  },
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
