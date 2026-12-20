import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts", cli: "src/cli.ts" },
    format: "esm",
    dts: { entry: { index: "src/index.ts" } },
  },
  {
    // Separate build so the "use client" banner stays off the server-safe core
    entry: { react: "src/react.tsx", dom: "src/dom.tsx" },
    format: "esm",
    dts: true,
    banner: { js: '"use client";' },
  },
]);
