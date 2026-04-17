import nodemailer from "nodemailer";

export const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
export const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
export const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://pearllabs-dashboard.web.app";

export function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "465", 10),
    secure: true,
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });
}

export function getSenderInfo() {
  return {
    fromName: process.env.SMTP_FROM_NAME || "Pearl Labs",
    fromEmail: process.env.SMTP_EMAIL,
  };
}

/** Read a single Firestore document via REST */
export async function firestoreGet(collection, docId) {
  const res = await fetch(`${FIRESTORE_BASE}/${collection}/${docId}`);
  if (!res.ok) return null;
  const doc = await res.json();
  return { id: docId, ...parseFirestoreFields(doc.fields || {}) };
}

/** List all documents in a Firestore collection via REST */
export async function firestoreList(collection) {
  const docs = [];
  let pageToken = "";
  do {
    const url = `${FIRESTORE_BASE}/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) break;
    const data = await res.json();
    if (data.documents) {
      for (const d of data.documents) {
        const id = d.name.split("/").pop();
        docs.push({ id, ...parseFirestoreFields(d.fields || {}) });
      }
    }
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  return docs;
}

/** List documents in a subcollection via REST */
export async function firestoreListSub(parentPath) {
  const docs = [];
  let pageToken = "";
  do {
    const url = `${FIRESTORE_BASE}/${parentPath}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) break;
    const data = await res.json();
    if (data.documents) {
      for (const d of data.documents) {
        const id = d.name.split("/").pop();
        docs.push({ id, ...parseFirestoreFields(d.fields || {}) });
      }
    }
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  return docs;
}

/** Create a document in a Firestore collection via REST */
export async function firestoreAdd(collection, fields) {
  const res = await fetch(`${FIRESTORE_BASE}/${collection}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFirestoreFields(fields) }),
  });
  return res.ok;
}

/** Update (patch) a specific Firestore document via REST */
export async function firestorePatch(docPath, fields) {
  const fieldPaths = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const res = await fetch(`${FIRESTORE_BASE}/${docPath}?${fieldPaths}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFirestoreFields(fields) }),
  });
  return res.ok;
}

/** Convert Firestore REST field format to plain JS object */
export function parseFirestoreFields(fields) {
  const obj = {};
  for (const [key, val] of Object.entries(fields)) {
    if ("stringValue" in val) obj[key] = val.stringValue;
    else if ("integerValue" in val) obj[key] = parseInt(val.integerValue, 10);
    else if ("doubleValue" in val) obj[key] = val.doubleValue;
    else if ("booleanValue" in val) obj[key] = val.booleanValue;
    else if ("timestampValue" in val) obj[key] = val.timestampValue;
    else if ("arrayValue" in val)
      obj[key] = (val.arrayValue.values || []).map((v) =>
        v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue ?? null
      );
    else obj[key] = null;
  }
  return obj;
}

/** Convert plain JS object to Firestore REST field format */
export function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === "string") fields[key] = { stringValue: val };
    else if (typeof val === "number")
      fields[key] = Number.isInteger(val)
        ? { integerValue: String(val) }
        : { doubleValue: val };
    else if (typeof val === "boolean") fields[key] = { booleanValue: val };
    else if (val instanceof Date) fields[key] = { timestampValue: val.toISOString() };
    else if (Array.isArray(val))
      fields[key] = {
        arrayValue: {
          values: val.map((v) =>
            typeof v === "string" ? { stringValue: v } : { stringValue: String(v) }
          ),
        },
      };
    else if (val === null || val === undefined) fields[key] = { nullValue: null };
  }
  return fields;
}

/** Send a batch of emails (max 10 concurrently) */
export async function sendEmailBatch(recipients, subject, htmlBody) {
  const transporter = getTransporter();
  const { fromName, fromEmail } = getSenderInfo();
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i += 10) {
    const batch = recipients.slice(i, i + 10);
    await Promise.all(
      batch.map(async ({ email, html }) => {
        try {
          await transporter.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: email,
            subject,
            html: html || htmlBody,
          });
          sent++;
        } catch (err) {
          console.error(`Failed to send to ${email}:`, err.message);
          failed++;
        }
      })
    );
  }
  return { sent, failed };
}
