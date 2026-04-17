export async function register() {
  // Only run cron on the server side
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const cron = (await import("node-cron")).default;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const cronSecret = process.env.CRON_SECRET || "";

    const headers = {
      "x-cron-secret": cronSecret,
    };

    // ─── Standup reminder at 9:30 AM EAT (6:30 UTC) Mon–Sat ───
    cron.schedule("30 6 * * 1-6", async () => {
      console.log("[CRON] 9:30 AM EAT — Sending morning standup reminders...");
      try {
        const res = await fetch(`${baseUrl}/api/cron/standup-reminder`, { headers });
        const data = await res.json();
        console.log("[CRON] Morning reminder result:", data);
      } catch (err) {
        console.error("[CRON] Morning reminder failed:", err.message);
      }
    });

    // ─── Standup reminder at 4:30 PM EAT (13:30 UTC) Mon–Sat ───
    cron.schedule("30 13 * * 1-6", async () => {
      console.log("[CRON] 4:30 PM EAT — Sending afternoon standup reminders...");
      try {
        const res = await fetch(`${baseUrl}/api/cron/standup-reminder`, { headers });
        const data = await res.json();
        console.log("[CRON] Afternoon reminder result:", data);
      } catch (err) {
        console.error("[CRON] Afternoon reminder failed:", err.message);
      }
    });

    console.log("[CRON] Scheduled: Standup reminders (9:30 AM & 4:30 PM EAT, Mon–Sat)");
  }
}
