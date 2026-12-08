import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export default defineConfig({
  testDir: "tests/browser",
  timeout: 60000,
  workers: 1,
  outputDir: "outputs/browser",
  use: {
    baseURL: process.env.QUEST_TEST_URL || "http://127.0.0.1:4173",
    viewport: { width: 1280, height: 900 },
    launchOptions: {
      executablePath:
        process.env.QUEST_BROWSER || (existsSync(edge) ? edge : undefined),
    },
  },
});
