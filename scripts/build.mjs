import { spawn } from "node:child_process";
// Never contact the configured backend during compilation/static generation.
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build", ...process.argv.slice(2)], {
  env: { ...process.env, PUBLIC_CONTENT_SYNC: "disabled" }, stdio: "inherit", windowsHide: true,
});
child.on("error", () => { process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 1; });
