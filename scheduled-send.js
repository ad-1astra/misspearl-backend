const nodemailer = require("nodemailer");

const APP_URL = "https://pearllabs-dashboard.web.app";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user: "pearllabsug@gmail.com", pass: "wkom skjn ivjv wzbv" },
});

const recipients = [
  { email: "katsdavid72@gmail.com", name: "David" },
  { email: "paulpatel697@gmail.com", name: "Paul" },
];

const subject = "Friendly reminder: Your daily standup is still pending";

async function sendEmails() {
  console.log("[" + new Date().toISOString() + "] Sending standup reminder emails...");
  for (const r of recipients) {
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;">
        <div style="text-align:center;margin-bottom:24px;">
          <h2 style="color:#E8772E;margin:0;">Pearl Labs</h2>
        </div>
        <div style="background:#f8f9fa;border-radius:12px;padding:24px;border-left:4px solid #E8772E;">
          <p style="color:#1a1a1a;font-size:16px;margin:0 0 12px 0;font-weight:600;">Hi ${r.name},</p>
          <p style="color:#444;line-height:1.6;margin:0 0 20px 0;">The day is wrapping up and we noticed you haven't posted your daily standup yet. Please take a quick moment to share your update.</p>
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
      </div>`;

    try {
      await transporter.sendMail({
        from: '"Pearl Labs" <pearllabsug@gmail.com>',
        to: r.email,
        subject,
        html,
      });
      console.log("  ✓ Sent to " + r.email);
    } catch (e) {
      console.error("  ✗ Failed " + r.email + ": " + e.message);
    }
  }
  console.log("Done! Cleaning up...");
  process.exit(0);
}

// Calculate delay to 6:03 PM EAT (UTC+3) = 15:03 UTC
const now = new Date();
const target = new Date(now);
target.setUTCHours(15, 3, 0, 0);
if (target <= now) target.setUTCDate(target.getUTCDate() + 1);

const delay = target.getTime() - now.getTime();
const mins = Math.round(delay / 60000);
console.log(`[${now.toISOString()}] Scheduled to send at 6:03 PM EAT (${target.toISOString()})`);
console.log(`  Waiting ${mins} minutes...`);

setTimeout(sendEmails, delay);
