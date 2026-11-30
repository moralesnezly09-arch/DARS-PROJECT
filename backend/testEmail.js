// Run this to check if sending email works:
//   node testEmail.js                    (sends a test to your own EMAIL_USER)
//   node testEmail.js someone@gmail.com  (sends a test to that address)
require("dotenv").config();
const { isMailConfigured, sendMail, explainMailError } = require("./utils/mailer");

const to = process.argv[2] || process.env.EMAIL_USER;

(async () => {
  if (!isMailConfigured()) {
    console.log("FAILED: EMAIL_USER and/or EMAIL_APP_PASSWORD are missing in backend/.env");
    process.exit(1);
  }

  try {
    await sendMail({
      to,
      subject: "DARS email test",
      text: "If you can read this, DARS can send emails.",
      html: "<p>If you can read this, <b>DARS can send emails</b>.</p>",
    });
    console.log(`SUCCESS: test email sent to ${to}. Check the inbox (and the Spam folder).`);
  } catch (error) {
    console.log("FAILED:", explainMailError(error));
    console.log("Technical detail:", error.message);
    process.exit(1);
  }
})();