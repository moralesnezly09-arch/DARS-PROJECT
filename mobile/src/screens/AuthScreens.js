import React, { useEffect, useState } from "react";
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../api";
import { CICS_PROGRAMS } from "../theme";
import { useApp } from "../context/AuthContext";
import { AlertBox, Button, Card, InputField } from "../components/UI";

const ZPPSU_LOGO = require("../../assets/logo.jpg");
const SCHOOL_BG = require("../../assets/school-bg.jpg");

function AuthGuideButton() {
  const { colors } = useApp();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[
          styles.guideTrigger,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
        activeOpacity={0.8}
      >
        <Ionicons name="help-circle-outline" size={16} color={colors.maroon} />
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.maroon }}>
          How to Register &amp; Log In
        </Text>
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.guideBackdrop}>
          <View
            style={[
              styles.guideModalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.guideModalHead, { borderBottomColor: colors.border }]}>
              <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>
                How to Register &amp; Log In
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              <View
                style={[
                  styles.authNote,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border, gap: 4 },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                  1. Student Account (BSIT / BSIS)
                </Text>
                <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.text }}>
                  Tap Register here, stay on Student Account, enter your Student ID, full name, BSIT/BSIS program, active email, and an 8+ character password, then verify using the 6-digit email OTP code.
                </Text>
              </View>

              <View
                style={[
                  styles.authNote,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border, gap: 4 },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                  2. Faculty Reviewer Account
                </Text>
                <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.text }}>
                  Switch to Faculty Account on registration and complete your rank, contact number, and birthday. Faculty accounts activate immediately for Colloquium; Review Queue approvals require CICS Admin authorization.
                </Text>
              </View>

              <View
                style={[
                  styles.authNote,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border, gap: 4 },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                  3. Sign In &amp; Password Recovery
                </Text>
                <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.text }}>
                  Log in anytime with your registered email and password, or tap Forgot password? on the login card to reset via email OTP.
                </Text>
              </View>

              <Button title="Got it" onPress={() => setOpen(false)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function AuthLayout({ eyebrow, title, subtitle, children }) {
  const { theme, colors } = useApp();
  const isDark = theme === "dark";

  return (
    <ImageBackground source={SCHOOL_BG} resizeMode="cover" style={{ flex: 1 }}>
      <View
        style={{
          flex: 1,
          backgroundColor: isDark
            ? "rgba(13, 21, 30, 0.86)"
            : "rgba(230, 239, 248, 0.80)",
        }}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.authScroll}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.topPillWrap}>
                <View
                  style={[
                    styles.topPill,
                    {
                      backgroundColor: colors.maroonDark,
                      borderColor: "rgba(142, 174, 193, 0.45)",
                    },
                  ]}
                >
                  <Text style={styles.topPillText}>
                    CICS DIGITAL RESEARCH ARCHIVE
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.authCard,
                  {
                    backgroundColor: isDark
                      ? "rgba(23, 34, 45, 0.96)"
                      : "rgba(255, 255, 255, 0.97)",
                    borderColor: colors.border,
                    borderTopColor: colors.maroon,
                  },
                ]}
              >
                <View style={styles.brandRow}>
                  <Image
                    source={ZPPSU_LOGO}
                    style={[styles.logo, { borderColor: colors.gold }]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.eyebrow, { color: colors.maroon }]}>
                      {eyebrow}
                    </Text>
                    <Text style={[styles.title, { color: colors.text }]}>
                      {title}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  {subtitle}
                </Text>
                {children}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

export function LoginScreen({ onNavigate }) {
  const { login, colors } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error("Incomplete login response from server.");
      }

      await login(user, token);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to reach server or invalid credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="CICS RESEARCH ARCHIVE"
      title="Sign in to DARS"
      subtitle="Digital Archiving and Retrieval System for CICS student research papers."
    >
      <AlertBox type="error" message={error} />

      <InputField
        label="Email Address"
        value={email}
        onChangeText={setEmail}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <InputField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Enter your password"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        rightElement={
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={8}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        }
      />

      <TouchableOpacity
        onPress={() => onNavigate("forgot")}
        style={{ alignSelf: "flex-end" }}
      >
        <Text style={{ color: colors.maroon, fontWeight: "600", fontSize: 13 }}>
          Forgot password?
        </Text>
      </TouchableOpacity>

      <Button title="Log In" onPress={handleLogin} loading={loading} />

      <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          Need an account?
        </Text>
        <TouchableOpacity onPress={() => onNavigate("register")}>
          <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 13 }}>
            Register here
          </Text>
        </TouchableOpacity>
      </View>

      <AuthGuideButton />
    </AuthLayout>
  );
}

export function RegisterScreen({ onNavigate, onStartOtp }) {
  const { login, colors } = useApp();
  const [accountType, setAccountType] = useState("student");
  const [studentId, setStudentId] = useState("");
  const [name, setName] = useState("");
  const [program, setProgram] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [academicRank, setAcademicRank] = useState("");
  const [birthday, setBirthday] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async () => {
    if (accountType === "faculty") {
      if (
        !name.trim() ||
        !email.trim() ||
        !contactNumber.trim() ||
        !academicRank.trim() ||
        !birthday.trim() ||
        !password
      ) {
        setError("Please complete all required faculty details.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      try {
        setLoading(true);
        setError("");
        const response = await api.post("/auth/register-faculty", {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          contactNumber: contactNumber.trim(),
          academicRank: academicRank.trim(),
          birthday: birthday.trim(),
          program: program || "CICS",
          password,
        });
        const { token, user } = response.data;
        if (!token || !user) {
          throw new Error("Incomplete faculty registration response.");
        }
        await login(user, token);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to register faculty account."
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!studentId.trim() || !name.trim() || !email.trim() || !program || !password) {
      setError("Please complete all required fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await api.post("/auth/register", {
        studentId: studentId.trim(),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        program,
        password,
      });

      const { challengeToken, email: maskedEmail } = response.data;
      if (!challengeToken) {
        throw new Error("Unable to start email verification.");
      }

      onStartOtp({
        challengeToken,
        maskedEmail: maskedEmail || email.trim(),
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start registration."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="CICS REGISTRATION"
      title={
        accountType === "faculty"
          ? "Create Faculty Account"
          : "Create Student Account"
      }
      subtitle={
        accountType === "faculty"
          ? "Register as a CICS faculty reviewer or colloquium panelist."
          : "Register with your Student ID and verify your email to access BSIT and BSIS studies."
      }
    >
      <AlertBox type="error" message={error} />

      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          { key: "student", label: "Student Account" },
          { key: "faculty", label: "Faculty Account" },
        ].map((tab) => {
          const active = accountType === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                setAccountType(tab.key);
                setError("");
              }}
              style={[
                styles.programChip,
                {
                  backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                  borderColor: active ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? "#FFFFFF" : colors.text,
                  fontWeight: "700",
                  fontSize: 13,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {accountType === "student" ? (
        <InputField
          label="Student ID"
          value={studentId}
          onChangeText={setStudentId}
          placeholder="e.g. 2023-00123"
        />
      ) : null}

      <InputField
        label="Full Name"
        value={name}
        onChangeText={setName}
        placeholder="Juan Dela Cruz"
      />

      {accountType === "faculty" ? (
        <>
          <InputField
            label="Contact Number"
            value={contactNumber}
            onChangeText={setContactNumber}
            placeholder="0917-000-0000"
            keyboardType="phone-pad"
          />
          <InputField
            label="Academic Rank"
            value={academicRank}
            onChangeText={setAcademicRank}
            placeholder="e.g. Assistant Professor II"
          />
          <InputField
            label="Birthday (YYYY-MM-DD)"
            value={birthday}
            onChangeText={setBirthday}
            placeholder="1990-05-15"
          />
        </>
      ) : null}

      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
          CICS Program
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {CICS_PROGRAMS.map((item) => {
            const active = program === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => setProgram(item.value)}
                style={[
                  styles.programChip,
                  {
                    backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                    borderColor: active ? colors.maroon : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? "#FFFFFF" : colors.text,
                    fontWeight: "700",
                    fontSize: 13,
                  }}
                >
                  {item.value}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <InputField
        label="Email Address"
        value={email}
        onChangeText={setEmail}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <InputField
        label="Password (min 8 characters)"
        value={password}
        onChangeText={setPassword}
        placeholder="Minimum 8 characters"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        rightElement={
          <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        }
      />

      <Button
        title={
          accountType === "faculty"
            ? "Create Faculty Account"
            : "Continue to Email Verification"
        }
        onPress={handleRegister}
        loading={loading}
      />

      <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          Already have an account?
        </Text>
        <TouchableOpacity onPress={() => onNavigate("login")}>
          <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 13 }}>
            Log In
          </Text>
        </TouchableOpacity>
      </View>

      <AuthGuideButton />
    </AuthLayout>
  );
}

export function VerifyOTPScreen({ pendingOtp, onCancel }) {
  const { login, colors } = useApp();
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(60);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await api.post("/auth/signup/verify", {
        challengeToken: pendingOtp.challengeToken,
        otp,
      });
      const { token, user } = response.data;
      if (!token || !user) throw new Error("Incomplete verification response.");
      await login(user, token);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to verify code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    try {
      setResending(true);
      setError("");
      const response = await api.post("/auth/signup/resend", {
        challengeToken: pendingOtp.challengeToken,
      });
      setMessage(response.data.message || "A new verification code has been sent.");
      setCountdown(response.data.resendAfter || 60);
      setOtp("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to resend code.");
      if (err.response?.data?.resendAfter) {
        setCountdown(err.response.data.resendAfter);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="EMAIL VERIFICATION"
      title="Verify Your Account"
      subtitle={`Enter the 6-digit code sent to ${pendingOtp?.maskedEmail || "your email"}.`}
    >
      <AlertBox type="error" message={error} />
      <AlertBox type="success" message={message} />

      <InputField
        label="6-Digit Verification Code"
        value={otp}
        onChangeText={(text) => setOtp(text.replace(/\D/g, "").slice(0, 6))}
        placeholder="000000"
        keyboardType="number-pad"
      />

      <Button
        title="Verify & Create Account"
        onPress={handleVerify}
        loading={loading}
        disabled={otp.length !== 6}
      />

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TouchableOpacity onPress={handleResend} disabled={countdown > 0 || resending}>
          <Text style={{ color: colors.maroon, fontWeight: "600", fontSize: 13 }}>
            {resending
              ? "Sending..."
              : countdown > 0
              ? `Resend in ${countdown}s`
              : "Resend code"}
          </Text>
        </TouchableOpacity>

        <Button title="Cancel" variant="secondary" small onPress={onCancel} />
      </View>
    </AuthLayout>
  );
}

export function ForgotPasswordScreen({ onNavigate }) {
  const { colors } = useApp();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async () => {
    if (!email.trim()) {
      setError("Enter your registered email.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });
      setMessage(res.data.message);
      setStep(2);
      setCooldown(30);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        code,
        password,
      });
      setMessage(res.data.message || "Password reset successfully.");
      setTimeout(() => onNavigate("login"), 1600);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      title={step === 1 ? "Forgot Password" : "Reset Password"}
      subtitle={
        step === 1
          ? "Enter your registered email to receive a 6-digit reset code."
          : `Enter the code sent to ${email} and choose a new password.`
      }
    >
      <AlertBox type="error" message={error} />
      <AlertBox type="success" message={message} />

      {step === 1 ? (
        <>
          <InputField
            label="Registered Email"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button title="Send Reset Code" onPress={sendCode} loading={loading} />
        </>
      ) : (
        <>
          <InputField
            label="6-Digit Code"
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            keyboardType="number-pad"
          />
          <InputField
            label="New Password (min 8 chars)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <InputField
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <Button title="Reset Password" onPress={resetPassword} loading={loading} />
          <TouchableOpacity onPress={sendCode} disabled={cooldown > 0}>
            <Text style={{ color: colors.maroon, fontWeight: "600", fontSize: 13 }}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </Text>
          </TouchableOpacity>
        </>
      )}

      <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
        <TouchableOpacity onPress={() => onNavigate("login")}>
          <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 13 }}>
            Back to Login
          </Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  authScroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 18,
  },
  authCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 5,
    padding: 22,
    gap: 13,
    ...Platform.select({
      ios: {
        shadowColor: "#132232",
        shadowOpacity: 0.16,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      },
      android: {
        elevation: 6,
      },
      default: {
        boxShadow: "0 14px 34px rgba(19, 34, 50, 0.16)",
      },
    }),
  },
  topPillWrap: {
    alignItems: "center",
    marginBottom: 12,
  },
  topPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  topPillText: {
    color: "#E9F0F6",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: "#FFFFFF",
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.9,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 2,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  programChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  authNote: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  guideTrigger: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  guideBackdrop: {
    flex: 1,
    backgroundColor: "rgba(18, 14, 16, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  guideModalCard: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "85%",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  guideModalHead: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
