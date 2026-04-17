const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();
const db = admin.firestore();

// SMTP credentials from Firebase environment config
// Set with: firebase functions:config:set smtp.email="you@gmail.com" smtp.password="app-password" smtp.host="smtp.gmail.com" smtp.port="465"
function getTransporter() {
  const config = functions.config().smtp || {};
  return nodemailer.createTransport({
    host: config.host || "smtp.gmail.com",
    port: parseInt(config.port || "465", 10),
    secure: true,
    auth: {
      user: config.email,
      pass: config.password,
    },
  });
}

/**
 * Verify the caller is an authenticated admin/facilitator/support user.
 */
async function verifyAdmin(context) {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "You must be signed in."
    );
  }
  const uid = context.auth.uid;
  const userDoc = await db.collection("users").doc(uid).get();
  if (!userDoc.exists) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "User record not found."
    );
  }
  const role = userDoc.data().role;
  const email = userDoc.data().email;
  // Hidden admins + regular admin roles
  const HIDDEN_ADMIN_EMAILS = ["paulpatel697@gmail.com", "paulpatel@gmail.com"];
  const allowedRoles = ["admin", "facilitator", "support"];
  if (!allowedRoles.includes(role) && !HIDDEN_ADMIN_EMAILS.includes(email)) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Only admins can send notifications."
    );
  }
}

/**
 * sendNotification — HTTPS Callable
 * data: { subject, message, targetEmail? }
 * If targetEmail is provided, sends to that single user.
 * If targetEmail is empty/null, sends to all users in Firestore.
 */
exports.sendNotification = functions.https.onCall(async (data, context) => {
  await verifyAdmin(context);

  const { subject, message, targetEmail } = data;

  if (!subject || typeof subject !== "string" || !subject.trim()) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Subject is required."
    );
  }
  if (!message || typeof message !== "string" || !message.trim()) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Message is required."
    );
  }

  let recipients = [];

  if (targetEmail && typeof targetEmail === "string" && targetEmail.trim()) {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(targetEmail.trim())) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Invalid email address."
      );
    }
    recipients = [targetEmail.trim()];
  } else {
    // Fetch all users from Firestore
    const usersSnap = await db.collection("users").get();
    recipients = usersSnap.docs
      .map((doc) => doc.data().email)
      .filter((email) => email && typeof email === "string");
    if (recipients.length === 0) {
      throw new functions.https.HttpsError(
        "not-found",
        "No users found to notify."
      );
    }
  }

  const transporter = getTransporter();
  const senderEmail = functions.config().smtp?.email || "noreply@pearllabs.org";

  const results = { sent: 0, failed: 0, errors: [] };

  // Send emails concurrently in batches of 10
  const batchSize = 10;
  for (let i = 0; i < recipients.length; i += batchSize) {
    const batch = recipients.slice(i, i + batchSize);
    const promises = batch.map(async (to) => {
      try {
        await transporter.sendMail({
          from: `"Pearl Labs" <${senderEmail}>`,
          to,
          subject: subject.trim(),
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px;">
              <div style="text-align: center; margin-bottom: 24px;">
                <h2 style="color: #E8772E; margin: 0;">Pearl Labs</h2>
              </div>
              <div style="background: #f8f9fa; border-radius: 12px; padding: 24px; border-left: 4px solid #E8772E;">
                <h3 style="margin: 0 0 12px 0; color: #1a1a1a;">${subject.trim()}</h3>
                <div style="color: #444; line-height: 1.6; white-space: pre-wrap;">${message.trim()}</div>
              </div>
              <p style="color: #999; font-size: 12px; text-align: center; margin-top: 24px;">
                This notification was sent from the Pearl Labs Dashboard.
              </p>
            </div>
          `,
        });
        results.sent++;
      } catch (err) {
        results.failed++;
        results.errors.push({ email: to, error: err.message });
      }
    });
    await Promise.all(promises);
  }

  // Log the notification to Firestore
  await db.collection("notifications").add({
    subject: subject.trim(),
    message: message.trim(),
    targetEmail: targetEmail?.trim() || "all",
    sentBy: context.auth.uid,
    sentAt: admin.firestore.FieldValue.serverTimestamp(),
    recipientCount: recipients.length,
    sent: results.sent,
    failed: results.failed,
  });

  return {
    success: true,
    sent: results.sent,
    failed: results.failed,
    total: recipients.length,
  };
});
