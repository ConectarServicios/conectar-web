export async function register() {
  // Builds explicitly override this flag. Development and tests are opt-in only.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.PUBLIC_CONTENT_SYNC === "enabled" &&
    process.env.NEXT_PHASE !== "phase-production-build") {
    const { startPublicContent } = await import("./lib/supabase/public-content-runtime");
    await startPublicContent();
  }
}
