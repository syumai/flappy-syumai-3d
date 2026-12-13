import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "flappy-syumai-3d",
    compatibilityDate: "2026-12-13",
    workersDev: false,
    domains: ["flappy3d.syum.ai"],
  },
});
