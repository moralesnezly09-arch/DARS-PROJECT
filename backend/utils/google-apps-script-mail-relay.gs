/**
 * Free HTTPS Gmail Relay for DARS (Google Apps Script)
 *
 * 1. Go to https://script.google.com while signed in with your project Gmail account.
 * 2. Create a New Project, paste this entire file, and replace SECRET_TOKEN.
 * 3. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 4. Copy the Web App URL into Render env var EMAIL_WEBHOOK_URL,
 *    and put the same SECRET_TOKEN in EMAIL_WEBHOOK_SECRET.
 */
const SECRET_TOKEN = "replace-with-a-random-secret";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || "{}");
    if (SECRET_TOKEN && data.secret !== SECRET_TOKEN) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Unauthorized" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    GmailApp.sendEmail(data.to, data.subject, data.text || "", {
      name: "DARS Support",
      htmlBody: data.html || undefined,
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
