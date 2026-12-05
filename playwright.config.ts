import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4318";

export default defineConfig({
  testDir: "./tests/browser",
  use: { baseURL, channel: "chrome" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 4318",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
