
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendMail, isMailConfigured } = require("../utils/mailer");

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  return {
    id: user._id,
    studentId: user.studentId,
    name: user.name,
    email: user.email,
    role: user.role,
    year: user.year,
    program: user.program,
    profilePicture: user.profilePicture,
  };
}

async function register(req, res) {
  try {
    const { studentId, name, email, password } = req.body;

    if (!studentId || !name || !email || !password) {
      return res.status(400).json({
        message: "Please provide all required fields.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { studentId: studentId.trim() },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with that email or student ID already exists.",
      });
    }

    const user = await User.create({
      studentId: studentId.trim(),
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
      role: "student",
    });

    return res.status(201).json({
      user: publicUser(user),
      token: createToken(user),
    });
  } catch (error) {
    console.error("Registration failed:", error.message);
    return res.status(500).json({
      message: "Unable to register account.",
    });
  }
}

async function login(req, res) {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    const password =
      typeof req.body.password === "string"
        ? req.body.password
        : "";

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    return res.json({
      user: publicUser(user),
      token: createToken(user),
    });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({
      message: "Unable to log in.",
    });
  }
}

async function forgotPassword(req, res) {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "No account was found with that email address.",
      });
    }

    if (!isMailConfigured()) {
      return res.status(503).json({
        message: "Password reset email is temporarily unavailable.",
      });
    }

    const code = crypto
      .randomInt(0, 1_000_000)
      .toString()
      .padStart(6, "0");

    user.resetCode = code;
    user.resetCodeExpires = new Date(Date.now() + 10 * 60 * 1000);

    await user.save();

    await sendMail({
      to: user.email,
      subject: "DARS password reset code",
      text: `Your DARS password reset code is ${code}. It expires in 10 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
          <h2>DARS Password Reset</h2>
          <p>You requested to reset your DARS password.</p>
          <p>Your verification code is:</p>
          <h1 style="letter-spacing: 6px;">${code}</h1>
          <p>This code expires in 10 minutes.</p>
          <p>If you did not request this, you can ignore this email.</p>
        </div>
      `,
    });

    return res.json({
      message: "A verification code has been sent to your email.",
    });
  } catch (error) {
    console.error("Password reset code delivery failed:", error.message);

    return res.status(500).json({
      message: "Unable to send a password reset code.",
    });
  }
}

async function resetPassword(req, res) {
  try {
    const { code, password } = req.body;

    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters.",
      });
    }

    const user = await User.findOne({
      email,
      resetCode: code,
      resetCodeExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "The verification code is invalid or expired.",
      });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetCode = null;
    user.resetCodeExpires = null;

    await user.save();

    return res.json({
      message: "Your password has been reset.",
    });
  } catch (error) {
    console.error("Password reset failed:", error.message);

    return res.status(500).json({
      message: "Unable to reset your password.",
    });
  }
}

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
};