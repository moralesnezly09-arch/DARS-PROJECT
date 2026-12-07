import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../api";
import { useApp } from "../context/AuthContext";
import {
  AlertBox,
  Badge,
  Button,
  Card,
  EmptyBox,
  InputField,
  PageScroll,
  PaginationBar,
  SectionHeader,
  UserAvatar,
  usePagination,
} from "../components/UI";

const SIDEBAR_BG = require("../../assets/sidebar-bg.png");
const CICS_LOGO = require("../../assets/logo.jpg");

export function FacultyDashboardScreen({ onNavigate }) {
  const { user, colors } = useApp();
  const [queueCount, setQueueCount] = useState(0);
  const [eventCount, setEventCount] = useState(0);

  useEffect(() => {
    api
      .get("/colloquium")
      .then((res) => setEventCount((res.data || []).length))
      .catch(() => {});
    if (user?.isAuthorizedReviewer) {
      api
        .get("/papers/review/queue")
        .then((res) =>
          setQueueCount(
            (res.data || []).filter((i) => i.status === "pending").length
          )
        )
        .catch(() => {});
    }
  }, [user?.isAuthorizedReviewer]);

  return (
    <PageScroll>
      <ImageBackground
        source={SIDEBAR_BG}
        resizeMode="cover"
        style={styles.facultyHeroWrap}
        imageStyle={{ borderRadius: 16 }}
      >
        <View style={styles.facultyHeroOverlay}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Image source={CICS_LOGO} style={styles.facultyHeroLogo} />
            <View style={{ flex: 1 }}>
              <Text style={styles.facultyHeroEyebrow}>
                CICS FACULTY{" "}
                {user?.academicRank ? `· ${user.academicRank.toUpperCase()}` : ""}
              </Text>
              <Text style={styles.facultyHeroTitle}>
                Welcome, {user?.name || "Faculty"}
              </Text>
            </View>
          </View>
          <View style={styles.facultyRolePill}>
            <Text style={styles.facultyRoleText}>
              {user?.isAuthorizedReviewer
                ? "Authorized Paper Reviewer"
                : "Colloquium Panelist"}
            </Text>
          </View>
        </View>
      </ImageBackground>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: "700" }}>
            PENDING REVIEWS
          </Text>
          <Text style={{ fontSize: 24, fontWeight: "700", color: colors.maroon }}>
            {user?.isAuthorizedReviewer ? queueCount : "—"}
          </Text>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: "700" }}>
            COLLOQUIUMS
          </Text>
          <Text style={{ fontSize: 24, fontWeight: "700", color: colors.maroon }}>
            {eventCount}
          </Text>
        </Card>
      </View>

      <Card style={{ gap: 10 }}>
        <SectionHeader title="Faculty Actions" />
        {user?.isAuthorizedReviewer ? (
          <Button
            title="Open Paper Review Queue"
            icon="shield-checkmark-outline"
            onPress={() => onNavigate("faculty-reviews")}
          />
        ) : null}
        <Button
          title="Open Colloquium Evaluations"
          variant="secondary"
          icon="ribbon-outline"
          onPress={() => onNavigate("colloquium")}
        />
        <Button
          title="Browse Approved Archive"
          variant="secondary"
          icon="document-text-outline"
          onPress={() => onNavigate("papers")}
        />
      </Card>
    </PageScroll>
  );
}

export function FacultyManagementScreen() {
  const { colors } = useApp();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [academicRank, setAcademicRank] = useState("");
  const [birthday, setBirthday] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get("/users/faculty");
      setList(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedFaculty,
  } = usePagination(list, 10);

  const createFaculty = async () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !contactNumber.trim() ||
      !academicRank.trim() ||
      !birthday.trim() ||
      password.length < 8
    ) {
      setErr("Fill all fields and use at least an 8-character password.");
      return;
    }
    try {
      setSaving(true);
      setErr("");
      await api.post("/users/faculty", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        contactNumber: contactNumber.trim(),
        academicRank: academicRank.trim(),
        birthday: birthday.trim(),
        password,
        isAuthorizedReviewer: true,
      });
      setModalOpen(false);
      setName("");
      setEmail("");
      setContactNumber("");
      setAcademicRank("");
      setBirthday("");
      setPassword("");
      setMsg("Faculty account created.");
      await load();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to create faculty account.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAuth = async (fac) => {
    await api.patch(`/users/faculty/${fac._id}/authorize`, {
      isAuthorizedReviewer: !fac.isAuthorizedReviewer,
    });
    await load();
  };

  const confirmAction = (title, message, onConfirm, destructive = false) => {
    if (Platform.OS === "web") {
      if (window.confirm(message)) onConfirm();
      return;
    }
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Confirm",
        style: destructive ? "destructive" : "default",
        onPress: onConfirm,
      },
    ]);
  };

  const removeFaculty = (fac) =>
    confirmAction(
      "Remove Faculty",
      `Remove ${fac.name}?`,
      async () => {
        await api.delete(`/users/faculty/${fac._id}`);
        setList((prev) => prev.filter((item) => item._id !== fac._id));
      },
      true
    );

  const demoteToStudent = (fac) =>
    confirmAction(
      "Change Role",
      `Change ${fac.name}'s role back to Student?`,
      async () => {
        const res = await api.patch(`/users/${fac._id}/role`, { role: "student" });
        setMsg(res.data?.message || `${fac.name} is now registered as Student.`);
        setList((prev) => prev.filter((item) => item._id !== fac._id));
      }
    );

  return (
    <PageScroll>
      <AlertBox type="success" message={msg} />
      <Button
        title="Add CICS Faculty Account"
        icon="person-add-outline"
        onPress={() => {
          setErr("");
          setModalOpen(true);
        }}
      />

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading faculty...</Text>
        </Card>
      ) : list.length === 0 ? (
        <EmptyBox
          title="No faculty accounts"
          description="Add faculty accounts for review queue and colloquium."
        />
      ) : (
        <>
          {paginatedFaculty.map((fac) => (
            <Card key={fac._id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <UserAvatar
                  name={fac.name}
                  profilePicture={fac.profilePicture}
                  size={42}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                    {fac.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {fac.academicRank || "Faculty"} · {fac.email}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    Contact: {fac.contactNumber || "—"} · Bday: {fac.birthday || "—"}
                  </Text>
                </View>
                <Badge
                  label={fac.isAuthorizedReviewer ? "Authorized" : "Colloquium"}
                  variant={fac.isAuthorizedReviewer ? "success" : "gold"}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <Button
                  title={fac.isAuthorizedReviewer ? "Revoke Access" : "Authorize"}
                  variant="secondary"
                  small
                  onPress={() => toggleAuth(fac)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="To Student"
                  variant="secondary"
                  small
                  onPress={() => demoteToStudent(fac)}
                />
                <Button
                  title="Remove"
                  variant="danger"
                  small
                  onPress={() => removeFaculty(fac)}
                />
              </View>
            </Card>
          ))}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="faculty"
          />
        </>
      )}

      <Modal visible={modalOpen} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 19, fontWeight: "700", color: colors.text }}>
                New Faculty Account
              </Text>
              <Button
                title="Close"
                variant="secondary"
                small
                onPress={() => setModalOpen(false)}
              />
            </View>
            <AlertBox type="error" message={err} />
            <InputField label="Full Name" value={name} onChangeText={setName} />
            <InputField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
            <InputField label="Contact Number" value={contactNumber} onChangeText={setContactNumber} keyboardType="phone-pad" />
            <InputField label="Academic Rank" value={academicRank} onChangeText={setAcademicRank} placeholder="Assistant Professor I" />
            <InputField label="Birthday (YYYY-MM-DD)" value={birthday} onChangeText={setBirthday} placeholder="1988-04-21" />
            <InputField label="Password (min 8 chars)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
            <Button title="Create Faculty" onPress={createFaculty} loading={saving} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  facultyHeroWrap: {
    borderRadius: 16,
    overflow: "hidden",
  },
  facultyHeroOverlay: {
    backgroundColor: "rgba(22, 43, 66, 0.85)",
    padding: 18,
    gap: 10,
  },
  facultyHeroLogo: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#8EAEC1",
    backgroundColor: "#FFFFFF",
  },
  facultyHeroEyebrow: {
    color: "#B4D1E6",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.9,
  },
  facultyHeroTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
  },
  facultyRolePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(142, 174, 193, 0.55)",
  },
  facultyRoleText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
