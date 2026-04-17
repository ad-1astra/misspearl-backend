import { NextResponse } from "next/server";
import {
  firestoreList,
  firestoreListSub,
  firestoreAdd,
  sendEmailBatch,
  APP_URL,
} from "@/lib/email-helpers";

/**
 * GET /api/cron/standup-reminder
 * Called at 9:30 AM and 4:30 PM (Mon–Sat, EAT UTC+3).
 * Sends personalized reminder emails to users who haven't posted today's standup.
 * Protected by a CRON_SECRET header to prevent public access.
 */
export async function GET(request) {
  // Verify cron secret
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET && process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get today's date in EAT (UTC+3)
    const now = new Date();
    const eat = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const dayOfWeek = eat.getUTCDay(); // 0=Sun, 6=Sat

    // Only Monday (1) through Saturday (6)
    if (dayOfWeek === 0) {
      return NextResponse.json({ skipped: true, reason: "Sunday — no reminders" });
    }

    const todayStr = `${eat.getUTCFullYear()}-${String(eat.getUTCMonth() + 1).padStart(2, "0")}-${String(eat.getUTCDate()).padStart(2, "0")}`;
    const hour = eat.getUTCHours();
    const reminderType = hour < 14 ? "morning" : "afternoon";

    // 1. Get all users
    const allUsers = await firestoreList("users");
    const approvedUsers = allUsers.filter(
      (u) => u.email && u.status !== "denied" && u.status !== "pending"
    );

    if (approvedUsers.length === 0) {
      return NextResponse.json({ skipped: true, reason: "No approved users" });
    }

    // 2. Get today's standups from both collections
    const postedUids = new Set();

    // Check dedicated standups collection
    const standups = await firestoreList("standups");
    for (const s of standups) {
      if (s.date === todayStr && s.uid) {
        postedUids.add(s.uid);
      }
    }

    // Check chat messages for standup posts
    const chatMessages = await firestoreListSub("channels/lab_chat/messages");
    for (const m of chatMessages) {
      if (m.postType === "standup" && m.uid && m.ts) {
        const msgDate =
          typeof m.ts === "string"
            ? m.ts.slice(0, 10)
            : "";
        if (msgDate === todayStr) {
          postedUids.add(m.uid);
        }
      }
    }

    // 3. Find users who haven't posted
    const usersToRemind = approvedUsers.filter((u) => !postedUids.has(u.id));

    if (usersToRemind.length === 0) {
      return NextResponse.json({
        success: true,
        message: "All users have posted today!",
        date: todayStr,
      });
    }

    // 4. Build and send personalized emails
    const subject =
      reminderType === "morning"
        ? "Good morning! Time for your daily standup"
        : "Friendly reminder: Your daily standup is still pending";

    const recipients = usersToRemind.map((u) => {
      const firstName = (u.name || "there").split(" ")[0];
      const greeting =
        reminderType === "morning"
          ? `Good morning, ${firstName}!`
          : `Hi ${firstName},`;
      const urgency =
        reminderType === "morning"
          ? "Please take a moment to share your daily standup with the team."
          : "The day is wrapping up and we noticed you haven't posted your daily standup yet. Please take a quick moment to share your update.";

      return {
        email: u.email,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;">
            <div style="text-align:center;margin-bottom:24px;">
              <img src="https://pearllabs-dashboard.web.app/pearl-logo.png" alt="Pearl Labs" style="width:60px;height:60px;margin:0 auto 8px;display:block;border-radius:12px;" />
              <h2 style="color:#E8772E;margin:0;">Pearl Labs</h2>
            </div>
            <div style="background:#f8f9fa;border-radius:12px;padding:24px;border-left:4px solid #E8772E;">
              <p style="color:#1a1a1a;font-size:16px;margin:0 0 12px 0;font-weight:600;">${greeting}</p>
              <p style="color:#444;line-height:1.6;margin:0 0 20px 0;">${urgency}</p>
              <div style="text-align:center;">
                <a href="${APP_URL}" 
                   style="display:inline-block;background:#E8772E;color:#ffffff;padding:12px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
                  Post Your Standup
                </a>
              </div>
            </div>
            <p style="color:#999;font-size:12px;text-align:center;margin-top:24px;">
              This is an automated reminder from Pearl Labs Dashboard.
            </p>
          </div>`,
      };
    });

    const { sent, failed } = await sendEmailBatch(recipients, subject);

    // 5. Log to Firestore
    await firestoreAdd("notification_logs", {
      type: "standup_reminder",
      reminderType,
      date: todayStr,
      recipientCount: usersToRemind.length,
      sent,
      failed,
      sentAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      date: todayStr,
      reminderType,
      reminded: usersToRemind.length,
      sent,
      failed,
    });
  } catch (err) {
    console.error("standup-reminder error:", err);
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
