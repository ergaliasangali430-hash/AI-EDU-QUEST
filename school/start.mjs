import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
const out = new URL("../.sites-runtime/school.mjs", import.meta.url);
await mkdir(new URL(".", out), { recursive: true });
await build({
  entryPoints: [
    new URL("./server.mjs", import.meta.url).pathname.replace(
      /^\/(.:\/)/,
      "$1",
    ),
  ].map((p) => decodeURIComponent(p)),
  outfile: decodeURIComponent(out.pathname).replace(/^\/(.:\/)/, "$1"),
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  packages: "external",
});
await import(out.href);
