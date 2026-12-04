import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { createRequire } from "module";

// The website (src/) runs React 18 from the root node_modules, the phone app (mobile/) React 19 from
// mobile/node_modules. A test in tests/ that renders a mobile hook used to get root react-dom 18 plus its
// own JSX runtime from root while the hook's `react` came from mobile, so two React copies met and every
// hook call failed with "Cannot read properties of null (reading 'useState')". Tests and mobile code
// share the phone's single React copy; src/ keeps the root one.
const mobileRequire = createRequire(path.resolve(__dirname, "mobile/package.json"));
const PHONE_REACT = /^react(-dom)?(\/.*)?$/;
const phoneReact = {
  name: "phone-react-copy",
  enforce: "pre" as const,
  resolveId(source: string, importer?: string) {
    if (!importer || !PHONE_REACT.test(source) || importer.includes("node_modules")) return null;
    const rel = path.relative(__dirname, importer.split("?")[0]);
    if (!rel.startsWith("tests" + path.sep) && !rel.startsWith("mobile" + path.sep)) return null;
    return mobileRequire.resolve(source);
  },
};

export default defineConfig({
  plugins: [phoneReact, react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}", "tests/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
