const nodemailer = require("nodemailer");

// Read .env values dynamically so server/env reloads always pick up edits.
// Gmail displays App Passwords with spaces ("abcd efgh ijkl mnop"); strip them.
const getConfig = () => ({
  user: (process.env.EMAIL_USER || process.env.GMAIL_USER || "").trim(),
  pass: (
    process.env.EMAIL_APP_PASSWORD ||
    process.env.GMAIL_APP_PASSWORD ||
    ""
  ).replace(/\s/g, ""),
  webhookUrl: (process.env.EMAIL_WEBHOOK_URL || "").trim(),
  webhookSecret: (process.env.EMAIL_WEBHOOK_SECRET || "").trim(),
});

const isWebhookConfigured = () => Boolean(getConfig().webhookUrl);

const isSmtpConfigured = () => {
  const { user, pass } = getConfig();
  return Boolean(user && pass);
};

const isMailConfigured = () => isWebhookConfigured() || isSmtpConfigured();

const createSmtpTransporter = ({ port, secure }) => {
  const { user, pass } = getConfig();
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port,
    secure,
    requireTLS: !secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
};

let activePort = 465;
let transporter = null;

const getTransporter = (port = activePort) => {
  if (!transporter || activePort !== port) {
    activePort = port;
    transporter = createSmtpTransporter({
      port,
      secure: port === 465,
    });
  }
  return transporter;
};

const resetTransporter = () => {
  transporter = null;
};

const isNetworkMailError = (error) => {
  const code = error && error.code;
  const message = String((error && error.message) || error);
  return (
    ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ENOTFOUND"].includes(code) ||
    /greeting never received|timed out/i.test(message)
  );
};

const sendViaWebhook = async ({ to, subject, text, html }) => {
  const { webhookUrl, webhookSecret } = getConfig();
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      secret: webhookSecret,
      to,
      subject,
      text: text || "",
      html: html || "",
    }),
  });

  if (!response.ok) {
    throw new Error(`Email relay HTTP ${response.status}`);
  }
  const data = await response.json().catch(() => ({}));
  if (data && data.ok === false) {
    throw new Error(data.error || "Email relay rejected the request.");
  }
  return data;
};

const explainMailError = (error) => {
  const code = error && error.code;
  const message = String((error && error.message) || error);

  if (code === "EMAIL_NOT_CONFIGURED") {
    return "Email is not configured. Set EMAIL_WEBHOOK_URL or EMAIL_USER + EMAIL_APP_PASSWORD.";
  }
  if (
    code === "EAUTH" ||
    /invalid login|username and password not accepted|535/i.test(message)
  ) {
    return "Gmail rejected the login. Use a 16-character App Password (not the normal Gmail password) and make sure 2-Step Verification is ON.";
  }
  if (isNetworkMailError(error)) {
    return "Cannot reach Gmail SMTP (ports 465 and 587 blocked). For free cloud hosting, set EMAIL_WEBHOOK_URL to a Google Apps Script HTTPS relay.";
  }
  return message;
};

const sendMail = async ({ to, subject, text, html }) => {
  if (!isMailConfigured()) {
    const error = new Error("Email is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  // Prefer HTTPS webhook relay when configured (never blocked on free cloud hosts).
  if (isWebhookConfigured()) {
    return sendViaWebhook({ to, subject, text, html });
  }

  const { user } = getConfig();
  const mailOptions = {
    from: `"DARS Support" <${user}>`,
    to,
    subject,
    text,
    html,
  };

  try {
    return await getTransporter(activePort).sendMail(mailOptions);
  } catch (primaryErr) {
    if (!isNetworkMailError(primaryErr)) {
      throw primaryErr;
    }
    const fallbackPort = activePort === 465 ? 587 : 465;
    resetTransporter();
    try {
      return await getTransporter(fallbackPort).sendMail(mailOptions);
    } catch (fallbackErr) {
      resetTransporter();
      throw fallbackErr;
    }
  }
};

const verifyMailer = async () => {
  if (isWebhookConfigured()) {
    console.log("[EMAIL] Ready. Using HTTPS webhook relay (EMAIL_WEBHOOK_URL).");
    return true;
  }
  if (!isSmtpConfigured()) {
    console.log(
      "[EMAIL] NOT set up. Add EMAIL_USER + EMAIL_APP_PASSWORD (or EMAIL_WEBHOOK_URL) to backend/.env."
    );
    return false;
  }
  for (const port of [465, 587]) {
    try {
      await getTransporter(port).verify();
      console.log(`[EMAIL] Ready. Gmail accepted the login (port ${port}).`);
      return true;
    } catch (error) {
      resetTransporter();
      if (!isNetworkMailError(error) || port === 587) {
        console.log("[EMAIL] NOT ready:", explainMailError(error));
        console.log("[EMAIL] Technical detail:", error.message);
        return false;
      }
    }
  }
  return false;
};

module.exports = { isMailConfigured, sendMail, verifyMailer, explainMailError };
