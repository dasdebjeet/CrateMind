import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const { version: packageVersion } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
) as { version: string };

function resolveAppVersion(): string {
  let description = "";
  try {
    description = execFileSync(
      "git",
      ["describe", "--tags", "--match", "v[0-9]*", "--long", "--dirty"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
  } catch {
    // A repository without release tags uses its commit SHA below.
  }

  const tagged = description.match(/^v?(\d+\.\d+\.\d+)-(\d+)-g([0-9a-f]+)(-dirty)?$/i);
  if (tagged) {
    const [, baseVersion, distance, sha, dirty] = tagged;
    if (distance === "0" && !dirty) return baseVersion;
    return `${baseVersion}-dev.${distance}+${sha}${dirty ? ".dirty" : ""}`;
  }

  try {
    const hash = execFileSync("git", ["rev-parse", "--short=7", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    return `${packageVersion}-dev+${hash}`;
  } catch {
    return packageVersion;
  }
}

const appVersion = resolveAppVersion();

export default defineConfig({
  base: "/CrateMind/",
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("@react-three") || id.includes("/three/")) return "three";
          if (id.includes("recharts") || id.includes("d3-")) return "charts";
          if (id.includes("lucide-react")) return "icons";
          if (id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler")) return "react";
        },
      },
    },
  },
});
