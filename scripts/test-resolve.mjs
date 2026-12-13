// Lets `node --test` load our TypeScript the way Next.js does:
// "@/lib/x" means <project>/lib/x, and imports may leave off ".ts".
// Node runs the TypeScript itself (type stripping), so no packages are needed.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const inProject =
      !context.parentURL || !context.parentURL.includes("/node_modules/");
    let url = null;
    if (specifier.startsWith("@/")) url = new URL(specifier.slice(2), root);
    else if (inProject && specifier.startsWith(".") && context.parentURL)
      url = new URL(specifier, context.parentURL);

    if (url && !/\.[cm]?[jt]sx?$/.test(url.pathname)) {
      for (const ext of [".ts", "/index.ts"]) {
        const candidate = new URL(url.href + ext);
        if (existsSync(fileURLToPath(candidate)))
          return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(url ? url.href : specifier, context);
  },
});
