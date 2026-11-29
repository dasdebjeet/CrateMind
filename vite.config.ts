import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const { version: packageVersion } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
) as { version: string };

function readGitValue(args: string[]): string {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return "";
  }
}

function resolveAppVersion(): string {
  const description = readGitValue([
    "describe", "--tags", "--match", "v[0-9]*", "--long", "--dirty"
  ]);
  const tagged = description.match(/^v?(\d+\.\d+\.\d+)-(\d+)-g([0-9a-f]+)(-dirty)?$/i);

  if (tagged) {
    const [, baseVersion, distance, sha, dirty] = tagged;
    const branch = process.env.GITHUB_REF_NAME || readGitValue(["branch", "--show-current"]);

    // Production is a release channel: routine commits and merges must not
    // change the public version until a new release tag is created.
    if (branch === "main") return baseVersion;
    if (distance === "0" && !dirty) return baseVersion;
    return `${baseVersion}-dev.${distance}+${sha}${dirty ? ".dirty" : ""}`;
  }

  const hash = readGitValue(["rev-parse", "--short=7", "HEAD"]);
  return hash ? `${packageVersion}-dev+${hash}` : packageVersion;
}

const appVersion = process.env.APP_VERSION?.trim() || resolveAppVersion();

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
