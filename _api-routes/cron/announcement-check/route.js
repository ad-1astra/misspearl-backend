import { NextResponse } from "next/server";
import {
  firestoreList,
  firestoreAdd,
  firestorePatch,
  sendEmailBatch,
  APP_URL,
} from "@/lib/email-helpers";

/**
 * GET /api/cron/announcement-check
 * Checks for announcements that users haven't seen in the app.
 * Sends email notifications to those users.
 * Runs periodically (e.g., every 30 minutes).
 */
export async function GET(request) {
  // Verify cron secret
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET && process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 1. Get all announcements that haven't been fully emailed
    const announcements = await firestoreList("announcements");
    const pending = announcements.filter((a) => !a.emailsSent);

    if (pending.length === 0) {
      return NextResponse.json({ skipped: true, reason: "No pending announcements" });
    }

    // 2. Get all users
    const allUsers = await firestoreList("users");
    const approvedUsers = allUsers.filter(
      (u) => u.email && u.status !== "denied" && u.status !== "pending"
    );

    let totalSent = 0;
    let totalFailed = 0;

    for (const ann of pending) {
      const seenBy = Array.isArray(ann.seenBy) ? ann.seenBy : [];
      const emailedTo = Array.isArray(ann.emailedTo) ? ann.emailedTo : [];

      // Users who haven't seen it in-app AND haven't been emailed yet
      const usersToEmail = approvedUsers.filter(
        (u) => !seenBy.includes(u.id) && !emailedTo.includes(u.id)
      );

      if (usersToEmail.length === 0) {
        // Mark as fully processed
        await firestorePatch(`announcements/${ann.id}`, { emailsSent: true });
        continue;
      }

      // Build personalized emails
      const recipients = usersToEmail.map((u) => {
        const firstName = (u.name || "there").split(" ")[0];
        return {
          email: u.email,
          html: `
            <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;">
              <div style="text-align:center;margin-bottom:24px;">
                <img src="https://pearllabs-dashboard.web.app/pearl-logo.png" alt="Pearl Labs" style="width:60px;height:60px;margin:0 auto 8px;display:block;border-radius:12px;" />
                <h2 style="color:#E8772E;margin:0;">Pearl Labs</h2>
              </div>
              <div style="background:#f8f9fa;border-radius:12px;padding:24px;border-left:4px solid #E8772E;">
                <p style="color:#1a1a1a;font-size:16px;margin:0 0 8px 0;font-weight:600;">Hi ${firstName},</p>
                <p style="color:#444;line-height:1.6;margin:0 0 12px 0;">You have a new announcement from Pearl Labs:</p>
                <div style="background:#fff;border-radius:8px;padding:16px;border:1px solid #e0e0e0;margin-bottom:20px;">
                  <h3 style="margin:0 0 8px 0;color:#1a1a1a;">${ann.subject || "Announcement"}</h3>
                  <div style="color:#444;line-height:1.6;white-space:pre-wrap;">${ann.message || ""}</div>
                </div>
                <div style="text-align:center;">
                  <a href="${APP_URL}"
                     style="display:inline-block;background:#1B6BD4;color:#ffffff;padding:12px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
                    View in App
                  </a>
                </div>
              </div>
              <p style="color:#999;font-size:12px;text-align:center;margin-top:24px;">
                This notification was sent from the Pearl Labs Dashboard.
              </p>
            </div>`,
        };
      });

      const subject = `Pearl Labs: ${ann.subject || "New Announcement"}`;
      const { sent, failed } = await sendEmailBatch(recipients, subject);
      totalSent += sent;
      totalFailed += failed;

      // Update announcement: mark emailed users and set emailsSent if all done
      const newEmailedTo = [...emailedTo, ...usersToEmail.map((u) => u.id)];
      const allNotified =
        approvedUsers.every(
          (u) => seenBy.includes(u.id) || newEmailedTo.includes(u.id)
        );

      await firestorePatch(`announcements/${ann.id}`, {
        emailedTo: newEmailedTo,
        emailsSent: allNotified,
      });
    }

    return NextResponse.json({
      success: true,
      processed: pending.length,
      sent: totalSent,
      failed: totalFailed,
    });
  } catch (err) {
    console.error("announcement-check error:", err);
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
