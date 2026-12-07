
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const SignupVerification = require("../models/SignupVerification");
const {
  isCicsProgram,
  normalizeProgram,
} = require("../constants/academic");

const {
  isMailConfigured,
  sendMail,
  explainMailError,
} = require("../utils/mailer");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_RESENDS = 3;

function generateToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emailMatcher(email) {
  return new RegExp(`^${escapeRegex(normalizeEmail(email))}$`, "i");
}

function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

function generateChallenge() {
  return crypto.randomBytes(32).toString("hex");
}

function hashChallenge(challenge) {
  return crypto
    .createHash("sha256")
    .update(challenge)
    .digest("hex");
}

function hashOTP(otp) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(String(otp))
    .digest("hex");
}

function getExpiry() {
  return new Date(
    Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
  );
}

function getResendTime() {
  return new Date(Date.now() + OTP_RESEND_SECONDS * 1000);
}

function getSecondsRemaining(date) {
  return Math.max(
    0,
    Math.ceil((new Date(date).getTime() - Date.now()) / 1000)
  );
}

function maskEmail(email) {
  const [name, domain] = email.split("@");

  if (!domain) return email;

  const visible = name.length > 2 ? name.slice(0, 2) : name[0];

  return `${visible}${"*".repeat(
    Math.max(2, name.length - visible.length)
  )}@${domain}`;
}

function publicUser(user) {
  return {
    id: user._id,
    studentId: user.studentId,
    name: user.name,
    email: user.email,
    role: user.role,
    college: user.college || "CICS",
    year: user.year,
    program: user.program,
    contactNumber: user.contactNumber || "",
    academicRank: user.academicRank || "",
    birthday: user.birthday || "",
    isAuthorizedReviewer: Boolean(user.isAuthorizedReviewer),
    profilePicture: user.profilePicture,
  };
}

async function sendSignupOTPEmail(email, name, otp) {
  if (!isMailConfigured()) {
    throw new Error("Email service is not configured.");
  }

  await sendMail({
    to: email,
    subject: "Verify Your DARS Account",
    text: `Complete Your Registration

Hello ${name},

Use this verification code to complete your DARS student registration.

Your verification code is: ${otp}

This code expires in 10 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#333;">
        <h2 style="color:#7a1e2b;">DARS - CICS Research Archive</h2>
        <h3>Complete Your Registration</h3>
        <p>Hello ${name},</p>
        <p>Use this verification code to complete your DARS student registration.</p>
        <div style="background:#f5f3f0;padding:20px;text-align:center;border-radius:8px;margin:24px 0;">
          <div style="font-size:12px;color:#666;">YOUR VERIFICATION CODE</div>
          <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#7a1e2b;margin-top:8px;">
            ${otp}
          </div>
        </div>
        <p>This code expires in <strong>10 minutes</strong>.</p>
        <p>For your security, do not share this code with anyone.</p>
        <hr style="border:none;border-top:1px solid #ddd;margin-top:24px;" />
        <p style="font-size:12px;color:#777;">DARS - Digital Archiving and Retrieval System</p>
      </div>
    `,
  });
}

function handleMailError(error, res) {
  console.error("DARS email error:", error);

  return res.status(502).json({
    message:
      explainMailError(error) ||
      "Unable to send the verification email. Please try again.",
  });
}

/* =========================================
   STUDENT SIGN UP - REQUEST OTP
========================================= */

router.post("/register", async (req, res) => {
  try {
    const { studentId, name, email, password } = req.body;
    const program = normalizeProgram(req.body.program);

    if (
      !studentId?.trim() ||
      !name?.trim() ||
      !email?.trim() ||
      !program ||
      !password
    ) {
      return res.status(400).json({
        message: "Please complete all required fields.",
      });
    }

    if (!isCicsProgram(program)) {
      return res.status(400).json({
        message: "Please select a valid CICS program: BSIT or BSIS.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const normalizedStudentId = studentId.trim();

    if (!isMailConfigured()) {
      return res.status(503).json({
        message: "Email verification is currently unavailable.",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: emailMatcher(normalizedEmail) },
        { studentId: normalizedStudentId },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message:
          existingUser.email.toLowerCase() === normalizedEmail
            ? "An account with this email already exists."
            : "This Student ID is already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const challenge = generateChallenge();
    const otp = generateOTP();
    const challengeHash = hashChallenge(challenge);

    await SignupVerification.deleteMany({
      email: normalizedEmail,
    });

    const verification = await SignupVerification.create({
      studentId: normalizedStudentId,
      name: name.trim(),
      email: normalizedEmail,
      program,
      passwordHash,
      challengeHash,
      otpHash: hashOTP(otp),
      expiresAt: getExpiry(),
      resendAvailableAt: getResendTime(),
    });

    try {
      await sendSignupOTPEmail(
        normalizedEmail,
        name.trim(),
        otp
      );
    } catch (error) {
      await SignupVerification.deleteOne({
        _id: verification._id,
      });

      return handleMailError(error, res);
    }

    return res.status(200).json({
      message: "A verification code has been sent to your email.",
      requiresOtp: true,
      challengeToken: challenge,
      email: maskEmail(normalizedEmail),
      expiresIn: OTP_EXPIRY_MINUTES * 60,
      resendAfter: OTP_RESEND_SECONDS,
    });
  } catch (error) {
    console.error("Registration OTP error:", error);

    return res.status(500).json({
      message: "Unable to start registration. Please try again.",
    });
  }
});

/* =========================================
   STUDENT SIGN UP - VERIFY OTP
========================================= */

router.post("/signup/verify", async (req, res) => {
  try {
    const { challengeToken, otp } = req.body;

    if (
      !challengeToken ||
      !/^\d{6}$/.test(String(otp || ""))
    ) {
      return res.status(400).json({
        message: "Please enter your 6-digit verification code.",
      });
    }

    const verification = await SignupVerification.findOne({
      challengeHash: hashChallenge(challengeToken),
    });

    if (!verification) {
      return res.status(400).json({
        message:
          "This verification request is invalid or has expired. Please sign up again.",
      });
    }

    if (verification.expiresAt <= new Date()) {
      await SignupVerification.deleteOne({
        _id: verification._id,
      });

      return res.status(400).json({
        message:
          "Your verification code has expired. Please sign up again.",
      });
    }

    if (verification.attempts >= OTP_MAX_ATTEMPTS) {
      await SignupVerification.deleteOne({
        _id: verification._id,
      });

      return res.status(429).json({
        message:
          "Too many incorrect attempts. Please sign up again.",
      });
    }

    if (hashOTP(otp) !== verification.otpHash) {
      verification.attempts += 1;
      await verification.save();

      return res.status(400).json({
        message: `Incorrect verification code. ${
          OTP_MAX_ATTEMPTS - verification.attempts
        } attempt(s) remaining.`,
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: emailMatcher(verification.email) },
        { studentId: verification.studentId },
      ],
    });

    if (existingUser) {
      await SignupVerification.deleteOne({
        _id: verification._id,
      });

      return res.status(409).json({
        message: "This email or Student ID is already registered.",
      });
    }

    const user = await User.create({
      studentId: verification.studentId,
      name: verification.name,
      email: verification.email,
      program: verification.program,
      password: verification.passwordHash,
      role: "student",
    });

    await SignupVerification.deleteOne({
      _id: verification._id,
    });

    return res.status(201).json({
      message: "Your account has been successfully verified and created.",
      token: generateToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Signup verification error:", error);

    return res.status(500).json({
      message: "Unable to verify your account. Please try again.",
    });
  }
});

/* =========================================
   STUDENT SIGN UP - RESEND OTP
========================================= */

router.post("/signup/resend", async (req, res) => {
  try {
    const { challengeToken } = req.body;

    if (!challengeToken) {
      return res.status(400).json({
        message: "Invalid verification request.",
      });
    }

    const verification = await SignupVerification.findOne({
      challengeHash: hashChallenge(challengeToken),
    });

    if (!verification || verification.expiresAt <= new Date()) {
      return res.status(400).json({
        message:
          "Your verification request has expired. Please sign up again.",
      });
    }

    const remaining = getSecondsRemaining(
      verification.resendAvailableAt
    );

    if (remaining > 0) {
      return res.status(429).json({
        message: `Please wait ${remaining} seconds before requesting another code.`,
        resendAfter: remaining,
      });
    }

    if (verification.resendCount >= OTP_MAX_RESENDS) {
      return res.status(429).json({
        message:
          "You have reached the resend limit. Please start registration again.",
      });
    }

    const otp = generateOTP();

    verification.otpHash = hashOTP(otp);
    verification.expiresAt = getExpiry();
    verification.attempts = 0;
    verification.resendCount += 1;
    verification.resendAvailableAt = getResendTime();

    await verification.save();

    try {
      await sendSignupOTPEmail(
        verification.email,
        verification.name,
        otp
      );
    } catch (error) {
      return handleMailError(error, res);
    }

    return res.json({
      message: "A new verification code has been sent.",
      resendAfter: OTP_RESEND_SECONDS,
      expiresIn: OTP_EXPIRY_MINUTES * 60,
    });
  } catch (error) {
    console.error("Signup resend error:", error);

    return res.status(500).json({
      message: "Unable to resend the verification code.",
    });
  }
});

/* =========================================
   FACULTY ACCOUNT REGISTRATION
   POST /api/auth/register-faculty
========================================= */

router.post("/register-faculty", async (req, res) => {
  try {
    const {
      name,
      email,
      contactNumber,
      academicRank,
      birthday,
      program,
      password,
    } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !contactNumber?.trim() ||
      !academicRank?.trim() ||
      !birthday?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Please fill in name, email, contact number, academic rank, birthday, and password.",
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const existing = await User.findOne({
      email: emailMatcher(normalizedEmail),
    });

    if (existing) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const normalizedProgram = program ? normalizeProgram(program) : "CICS";

    const faculty = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      contactNumber: contactNumber.trim(),
      academicRank: academicRank.trim(),
      birthday: birthday.trim(),
      college: "CICS",
      program: isCicsProgram(normalizedProgram) ? normalizedProgram : "CICS",
      password: passwordHash,
      role: "faculty",
      isAuthorizedReviewer: false,
    });

    return res.status(201).json({
      message:
        "Faculty account created. An administrator can authorize reviewer approval privileges.",
      token: generateToken(faculty),
      user: publicUser(faculty),
    });
  } catch (error) {
    console.error("Faculty registration error:", error);
    return res.status(500).json({
      message: "Unable to create faculty account. Please try again.",
    });
  }
});

/* =========================================
   LOGIN - DIRECT EMAIL AND PASSWORD
   STUDENT, FACULTY, AND ADMIN
========================================= */

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Please enter your email and password.",
      });
    }

    const user = await User.findOne({
      email: emailMatcher(email),
    });

    if (!user) {
      await recordAudit({
        req,
        action: "AUTH_LOGIN_FAILED",
        category: "security",
        severity: "warning",
        targetType: "Auth",
        targetLabel: normalizeEmail(email),
        details: "Failed login attempt (unregistered email).",
      });
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      await recordAudit({
        req,
        actor: user,
        action: "AUTH_LOGIN_FAILED",
        category: "security",
        severity: "warning",
        targetType: "Auth",
        targetId: user._id,
        targetLabel: user.email,
        details: `Failed password login attempt for ${user.role} account.`,
      });
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    await recordAudit({
      req,
      actor: user,
      action: "AUTH_LOGIN_SUCCESS",
      category: "security",
      severity: "info",
      targetType: "Auth",
      targetId: user._id,
      targetLabel: user.email,
      details: `${user.role.toUpperCase()} account signed in.`,
    });

    return res.json({
      message: "Login successful.",
      token: generateToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to log in. Please try again.",
    });
  }
});

/* =========================================
   FORGOT PASSWORD
========================================= */

router.post("/forgot-password", async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail) {
      return res.status(400).json({
        message: "Please enter your email address.",
      });
    }

    if (
      !User.schema.path("resetPasswordCode") ||
      !User.schema.path("resetPasswordExpires")
    ) {
      return res.status(500).json({
        message: "Password reset is not configured correctly.",
      });
    }

    if (!isMailConfigured()) {
      return res.status(503).json({
        message: "Email service is currently unavailable.",
      });
    }

    const user = await User.findOne({
      email: emailMatcher(normalizedEmail),
    });

    if (!user) {
      return res.json({
        message:
          "If an account exists with that email, a reset code has been sent.",
      });
    }

    const resetCode = generateOTP();

    user.resetPasswordCode = crypto
      .createHash("sha256")
      .update(resetCode)
      .digest("hex");

    user.resetPasswordExpires = getExpiry();

    await user.save();

    try {
      await sendMail({
        to: user.email,
        subject: "DARS Password Reset Code",
        text: `Hello ${user.name},

Your password reset code is ${resetCode}.

This code expires in 10 minutes. If you did not request this, please ignore this email.`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#333;">
            <h2 style="color:#7a1e2b;">DARS Password Reset</h2>
            <p>Hello ${user.name},</p>
            <p>Use the following code to reset your password:</p>
            <h1 style="letter-spacing:8px;color:#7a1e2b;">${resetCode}</h1>
            <p>This code expires in 10 minutes.</p>
          </div>
        `,
      });
    } catch (error) {
      user.resetPasswordCode = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      return handleMailError(error, res);
    }

    return res.json({
      message:
        "If an account exists with that email, a reset code has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to process your password reset request.",
    });
  }
});

/* =========================================
   RESET PASSWORD
========================================= */

router.post("/reset-password", async (req, res) => {
  try {
    const { email, code, password } = req.body;

    const normalizedEmail = normalizeEmail(email);

    if (
      !normalizedEmail ||
      !/^\d{6}$/.test(String(code || "")) ||
      !password
    ) {
      return res.status(400).json({
        message: "Please complete all required fields.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    const hashedCode = crypto
      .createHash("sha256")
      .update(String(code))
      .digest("hex");

    const user = await User.findOne({
      email: emailMatcher(normalizedEmail),
      resetPasswordCode: hashedCode,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired verification code.",
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordCode = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    await recordAudit({
      req,
      actor: user,
      action: "AUTH_PASSWORD_RESET",
      category: "security",
      severity: "warning",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.email,
      details: `Completed password reset via email OTP (${user.role}).`,
    });

    return res.json({
      message: "Your password has been reset successfully.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset your password. Please try again.",
    });
  }
});

module.exports = router;