import { defineConfig } from "vite-plus";

export default defineConfig({
  lint: {
    options: { typeAware: true, typeCheck: true },
    plugins: ["typescript", "oxc", "unicorn"],
  },
  build: { modulePreload: false },
});
