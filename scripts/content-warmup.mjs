import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { contentHealth } from "./content-health.mjs";
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
// One isolated server. The caller must exclude every other writer from this volume.
export async function runContentWarmup({
  env = process.env, spawnImpl = spawn, checkHealth = contentHealth, sleep = delay,
  timeout = Number(env.PUBLIC_CONTENT_WARMUP_TIMEOUT_MS ?? 180000),
  shutdownTimeout = 5000, signal, report = entry => console.log(JSON.stringify(entry)),
} = {}) {
  if (!Number.isFinite(timeout) || timeout < 1000 || timeout > 600000) throw Error("Invalid warmup deadline");
  const instanceId = randomUUID(), startedAt = Date.now();
  const child = spawnImpl(process.execPath, ["server.js"], {
    env: { ...env, PUBLIC_CONTENT_INSTANCE_ID: instanceId, PUBLIC_CONTENT_SYNC: "enabled", HOSTNAME: "127.0.0.1", PORT: "3199" },
    stdio: "inherit", windowsHide: true,
  });
  let exitObserved = false, spawnFailed = false, exitStatus;
  const ended = new Promise(resolve => {
    child.once("exit", code => { exitStatus = code; exitObserved = true; resolve(); });
    child.once("error", () => { spawnFailed = true; resolve(); });
  });
  const alive = () => !exitObserved && !spawnFailed && child.exitCode === null && child.signalCode === null;
  let ready = false, reason = "deadline";
  const deadline = startedAt + timeout;
  try {
    while (Date.now() < deadline && alive() && !signal?.aborted) {
      await sleep(Math.min(1000, Math.max(0, deadline - Date.now())));
      if (!alive()) { reason = "child-exited"; break; }
      if (signal?.aborted) { reason = "cancelled"; break; }
      const health = await checkHealth(env, true, { instanceId, processId: child.pid, notBefore: startedAt });
      if (!alive()) { reason = "child-exited"; break; }
      if (signal?.aborted) { reason = "cancelled"; break; }
      // Defense in depth: injected checkers and stale files cannot bypass child identity.
      if (health.ready && health.instanceId === instanceId && health.processId === child.pid &&
          health.startedAt >= startedAt && health.checkedAt >= startedAt && Date.now() < deadline) {
        ready = true; reason = "ready"; break;
      }
    }
    if (!alive()) { ready = false; reason = "child-exited"; }
    if (signal?.aborted) { ready = false; reason = "cancelled"; }
  } catch { ready = false; reason = "health-check-failed"; }
  finally {
    if (alive()) {
      async function waitForExit() {
        let timer;
        try { return await Promise.race([ended.then(() => true), new Promise(resolve => { timer = setTimeout(() => resolve(false), shutdownTimeout); })]); }
        finally { clearTimeout(timer); }
      }
      try {
        const stopping = child.kill("SIGTERM");
        if (!stopping || !await waitForExit()) {
          ready = false; reason = "shutdown-forced";
          child.kill("SIGKILL");
          if (!await waitForExit()) reason = "shutdown-unconfirmed";
        }
      } catch { ready = false; reason = "shutdown-unconfirmed"; }
    }
    if (!exitObserved) { ready = false; reason = "shutdown-unconfirmed"; }
    else if (typeof exitStatus === "number" && exitStatus !== 0) { ready = false; reason = "child-failed"; }
  }
  const result = { event: "public_content_warmup", ready, reason };
  report(result);
  return result;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  process.once("SIGTERM", cancel); process.once("SIGINT", cancel);
  try { process.exitCode = (await runContentWarmup({ signal: controller.signal })).ready ? 0 : 1; }
  finally { process.removeListener("SIGTERM", cancel); process.removeListener("SIGINT", cancel); }
}
