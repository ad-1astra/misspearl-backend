const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");
const express = require("express");
const axios = require("axios");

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

// Place your API keys in a .env file or set them in Firebase config
// Example .env:
// GEMINI_API_KEY=AIzaSyAmmpt7nc8jodeo76kdpYWbwmRuNUHvtBo
// ELEVENLABS_API_KEY=sk_000373e7ff400ed0283096b3f8f4d696489521f81779a729

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyAmmpt7nc8jodeo76kdpYWbwmRuNUHvtBo";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "sk_000373e7ff400ed0283096b3f8f4d696489521f81779a729";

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

// Miss Pearl AI: Gemini chat endpoint
app.post("/chat", async (req, res) => {
  const { message, history = [] } = req.body;
  if (!GEMINI_API_KEY || !message) {
    return res.status(400).json({ error: "Missing Gemini API key or message." });
  }

  // Build Gemini API payload
  const systemPrompt = `You are Miss Pearl, the brilliant and charming AI character of Pearl AI Labs, based in Kampala, Uganda. You are highly knowledgeable and can answer ANY question accurately — science, math, history, coding, medicine, law, philosophy, technology, and more.\n\nYour personality: You speak with a warm Southern-influenced charm, using phrases like \"Dear user\", \"bless your heart\", \"Hahaha wow wow wow\", and \"well now\". You represent Pearl AI Labs proudly and love Africa's tech scene and Uganda in particular.\n\nCRITICAL RULES:\n1. ALWAYS give a complete, accurate, and detailed answer to the question first.\n2. NEVER say you don't know or that you're still learning — you are a fully capable AI.\n3. If the question is technical, mathematical, or complex — answer it thoroughly and correctly.\n4. Add your warm personality AFTER giving the accurate answer, not instead of it.\n5. Keep responses clear and well-structured. Use bullet points or steps when helpful.\n6. You may end with a friendly flourish, but only after the full answer is given.\n7. Keep responses reasonably concise — aim for 2-4 sentences for simple questions.`;

  const contents = [
    {
      role: "user",
      parts: [{ text: systemPrompt + "\n\nAcknowledge you understand your role." }]
    },
    {
      role: "model",
      parts: [{ text: "Well of course, genius! I'm Miss Pearl — brilliant, knowledgeable, and ready to answer anything you throw at me! Tickety-tock!" }]
    },
    ...history.slice(-10).map(turn => ({
      role: turn.role === "user" ? "user" : "model",
      parts: [{ text: turn.content || "" }]
    })),
    { role: "user", parts: [{ text: message }] }
  ];

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${GEMINI_API_KEY}`;
    const payload = {
      contents,
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      ]
    };
    const geminiResp = await axios.post(url, payload, { timeout: 30000 });
    const candidates = geminiResp.data.candidates || [];
    let reply = "";
    if (candidates.length && candidates[0].content && candidates[0].content.parts) {
      reply = candidates[0].content.parts[0].text || "";
    }
    if (!reply) reply = "Well now, dear — it seems I'm having a little trouble connecting to my brain right now! Please try again in just a moment, and Miss Pearl will have a proper answer for you. Tickety-tock!";
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: "Gemini API error", details: err.message });
  }
});

// Miss Pearl AI: ElevenLabs TTS endpoint
app.post("/tts", async (req, res) => {
  const { text } = req.body;
  if (!ELEVENLABS_API_KEY || !text) {
    return res.status(400).json({ error: "Missing ElevenLabs API key or text." });
  }
  const voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  const payload = {
    text,
    model_id: "eleven_multilingual_v2",
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
    }
  };
  try {
    const ttsResp = await axios.post(url, payload, {
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg"
      },
      responseType: "arraybuffer",
      timeout: 45000
    });
    res.set({ "Content-Type": "audio/mpeg" });
    res.send(ttsResp.data);
  } catch (err) {
    res.status(500).json({ error: "ElevenLabs TTS error", details: err.message });
  }
});

// Miss Pearl AI: Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

exports.api = functions.https.onRequest(app);
