const nodemailer = require("nodemailer");

// Read the .env values each time, so a server restart always picks up edits.
// Gmail shows App Passwords with spaces ("abcd efgh ijkl mnop"). The spaces
// are NOT part of the password, so they are removed here.
const getConfig = () => ({
  user: (process.env.EMAIL_USER || "").trim(),
  pass: (process.env.EMAIL_APP_PASSWORD || "").replace(/\s/g, ""),
});

const isMailConfigured = () => {
  const { user, pass } = getConfig();
  return Boolean(user && pass);
};

let transporter = null;
const getTransporter = () => {
  if (!transporter) {
    const { user, pass } = getConfig();
    transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
      // Fail fast instead of hanging forever when Gmail can't be reached.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
};

// Turns a technical mail error into a plain-English hint for the developer.
const explainMailError = (error) => {
  const code = error && error.code;
  const message = String((error && error.message) || error);

  if (code === "EMAIL_NOT_CONFIGURED") {
    return "EMAIL_USER and EMAIL_APP_PASSWORD are missing in backend/.env.";
  }
  if (code === "EAUTH" || /invalid login|username and password not accepted|535/i.test(message)) {
    return "Gmail rejected the login. Use a 16-character App Password (not the normal Gmail password) and make sure 2-Step Verification is ON for that Gmail account.";
  }
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ENOTFOUND"].includes(code)) {
    return "Cannot reach Gmail. Check the internet connection (some school/office networks block port 465).";
  }
  return message;
};

const sendMail = async ({ to, subject, text, html }) => {
  if (!isMailConfigured()) {
    const error = new Error("Email is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  const { user } = getConfig();
  return getTransporter().sendMail({
    from: `"DARS Support" <${user}>`,
    to,
    subject,
    text,
    html,
  });
};

// Runs once when the server starts and prints whether email is ready,
// so you know immediately (in the backend terminal) if something is wrong.
const verifyMailer = async () => {
  if (!isMailConfigured()) {
    console.log(
      "[EMAIL] NOT set up. Add EMAIL_USER and EMAIL_APP_PASSWORD to backend/.env, then restart the server (nodemon does not restart when .env changes: type rs and press Enter)."
    );
    return false;
  }
  try {
    await getTransporter().verify();
    console.log("[EMAIL] Ready. Gmail accepted the login.");
    return true;
  } catch (error) {
    console.log("[EMAIL] NOT ready:", explainMailError(error));
    console.log("[EMAIL] Technical detail:", error.message);
    return false;
  }
};

module.exports = { isMailConfigured, sendMail, verifyMailer, explainMailError };