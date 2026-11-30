const isMailConfigured = () => {
  return Boolean(process.env.RESEND_API_KEY);
};

const explainMailError = (error) => {
  return error?.message || "Unable to send email.";
};

const sendMail = async ({ to, subject, text, html }) => {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "DARS Support <onboarding@resend.dev>",
      to: Array.isArray(to) ? to : [to],
      subject,
      text,
      html,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Resend failed to send the email.");
  }

  return result;
};

const verifyMailer = async () => {
  if (!isMailConfigured()) {
    console.log("[EMAIL] NOT ready: RESEND_API_KEY is missing.");
    return false;
  }

  console.log("[EMAIL] Resend API key is configured.");
  return true;
};

module.exports = {
  isMailConfigured,
  sendMail,
  verifyMailer,
  explainMailError,
};