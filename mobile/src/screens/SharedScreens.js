import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import api from "../api";
import { CICS_PROGRAMS } from "../theme";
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
  UserAvatar,
  usePagination,
} from "../components/UI";

function formatShortTime(date) {
  if (!date) return "";
  return new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getMobileNotifMeta(type) {
  const map = {
    new_message: { label: "Message", icon: "chatbubble-ellipses-outline", color: "#1D4ED8", bg: "rgba(43, 82, 124, 0.14)", cat: "messages" },
    admin_reply: { label: "Admin Reply", icon: "chatbubbles-outline", color: "#1D4ED8", bg: "rgba(43, 82, 124, 0.14)", cat: "messages" },
    paper_approved: { label: "Approved", icon: "checkmark-circle-outline", color: "#15803D", bg: "rgba(21, 128, 61, 0.14)", cat: "papers" },
    paper_declined: { label: "Needs Revision", icon: "alert-circle-outline", color: "#B91C1C", bg: "rgba(220, 38, 38, 0.14)", cat: "papers" },
    paper_submitted: { label: "Submission", icon: "document-text-outline", color: "#2B527C", bg: "rgba(43, 82, 124, 0.14)", cat: "papers" },
    new_paper: { label: "New Research", icon: "book-outline", color: "#2B527C", bg: "rgba(43, 82, 124, 0.14)", cat: "papers" },
    colloquium_assigned: { label: "Colloquium", icon: "calendar-outline", color: "#0F766E", bg: "rgba(15, 118, 110, 0.14)", cat: "colloquium" },
    new_bookmark: { label: "Bookmark", icon: "bookmark-outline", color: "#B45309", bg: "rgba(217, 119, 6, 0.16)", cat: "papers" },
    related_research: { label: "Related Study", icon: "sparkles-outline", color: "#3B6790", bg: "rgba(59, 103, 144, 0.14)", cat: "papers" },
  };
  return (
    map[type] || {
      label: "Update",
      icon: "notifications-outline",
      color: "#2B527C",
      bg: "rgba(43, 82, 124, 0.14)",
      cat: "all",
    }
  );
}

function isSameDay(dateValue) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function NotificationsScreen({
  onNavigateRoute,
  onOpenPaper,
  onUnreadCountChange,
}) {
  const { colors } = useApp();
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const syncUnreadCount = (nextItems) => {
    const unread = nextItems.filter((n) => !n.isRead).length;
    onUnreadCountChange?.(unread);
  };

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get("/notifications");
      const list = res.data.notifications || [];
      setItems(list);
      syncUnreadCount(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    setItems((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      syncUnreadCount(next);
      return next;
    });
  };

  const markOneRead = (id) => {
    api.patch(`/notifications/${id}/read`).catch(() => {});
    setItems((prev) => {
      const next = prev.map((n) => (n._id === id ? { ...n, isRead: true } : n));
      syncUnreadCount(next);
      return next;
    });
  };

  const deleteItem = async (id) => {
    await api.delete(`/notifications/${id}`);
    setItems((prev) => {
      const next = prev.filter((n) => n._id !== id);
      syncUnreadCount(next);
      return next;
    });
  };

  const clearAll = async () => {
    await api.delete("/notifications");
    setItems([]);
    onUnreadCountChange?.(0);
  };

  const openNotification = async (item) => {
    if (!item.isRead) {
      markOneRead(item._id);
    }
    const link = String(item.link || "");
    if (link.startsWith("/papers/") && onOpenPaper) {
      const pid = link.replace("/papers/", "").split("?")[0];
      if (pid) {
        onOpenPaper({ _id: pid });
        return;
      }
    }
    if (link === "/messages") onNavigateRoute("messages");
    else if (link === "/admin/messages") onNavigateRoute("admin-messages");
    else if (link === "/admin/papers") onNavigateRoute("admin-papers");
    else if (link.includes("colloquium")) onNavigateRoute("colloquium");
    else if (link.includes("review")) onNavigateRoute("faculty-reviews");
    else if (link === "/my-papers" || link === "/my-submissions") {
      onNavigateRoute("my-submissions");
    } else if (link === "/papers") {
      onNavigateRoute("papers");
    }
  };

  const unreadTotal = items.filter((i) => !i.isRead).length;
  const visible = items.filter((n) => {
    if (tab === "unread" && n.isRead) return false;
    if (tab === "read" && !n.isRead) return false;
    if (categoryFilter !== "all") {
      const meta = getMobileNotifMeta(n.type);
      if (meta.cat !== categoryFilter) return false;
    }
    return true;
  });

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedVisible,
  } = usePagination(visible, 10, `${tab}|${categoryFilter}`);

  const todayItems = paginatedVisible.filter((n) => isSameDay(n.createdAt));
  const earlierItems = paginatedVisible.filter((n) => !isSameDay(n.createdAt));

  const renderNotifCard = (item) => {
    const meta = getMobileNotifMeta(item.type);
    const unread = !item.isRead;
    return (
      <Card
        key={item._id}
        style={{
          backgroundColor: unread ? colors.maroonSoft : colors.surface,
          borderLeftWidth: 4,
          borderLeftColor: unread ? "#DC2626" : colors.border,
          padding: 13,
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 11 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: meta.bg,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 2,
            }}
          >
            <Ionicons name={meta.icon} size={18} color={meta.color} />
          </View>

          <TouchableOpacity
            style={{ flex: 1, gap: 4 }}
            onPress={() => openNotification(item)}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Text style={{ fontWeight: "700", fontSize: 14, color: colors.text }}>
                {item.title}
              </Text>
              {unread ? (
                <View
                  style={{
                    backgroundColor: "#DC2626",
                    paddingHorizontal: 7,
                    paddingVertical: 1.5,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: "800", color: "#FFFFFF" }}>
                    NEW
                  </Text>
                </View>
              ) : null}
            </View>

            <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 19 }}>
              {item.message}
            </Text>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: meta.color }}>
                {meta.label}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                · {formatShortTime(item.createdAt)}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => deleteItem(item._id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  return (
    <PageScroll>
      {unreadTotal > 0 ? (
        <Card
          style={{
            backgroundColor: "rgba(220, 38, 38, 0.08)",
            borderColor: "rgba(220, 38, 38, 0.3)",
            borderLeftWidth: 4,
            borderLeftColor: "#DC2626",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            padding: 13,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontWeight: "800", fontSize: 14, color: "#B91C1C" }}>
              {unreadTotal} Unread Alert{unreadTotal === 1 ? "" : "s"}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Highlighted with a red NEW badge below.
            </Text>
          </View>
          <Button
            title="Mark All Read"
            variant="secondary"
            small
            onPress={markAllRead}
          />
        </Card>
      ) : null}

      <Card style={{ gap: 10, padding: 12 }}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {[
              { key: "all", label: `All (${items.length})` },
              { key: "unread", label: `Unread (${unreadTotal})` },
              { key: "read", label: "Read" },
            ].map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor:
                      tab === item.key ? colors.maroon : colors.surfaceMuted,
                    borderColor:
                      tab === item.key ? colors.maroon : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: tab === item.key ? "#FFFFFF" : colors.text,
                    fontWeight: "700",
                    fontSize: 12,
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {items.length > 0 ? (
            <Button title="Clear All" variant="danger" small onPress={clearAll} />
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6 }}
        >
          {[
            { key: "all", label: "All Types" },
            { key: "papers", label: "Papers" },
            { key: "messages", label: "Messages" },
            { key: "colloquium", label: "Colloquium" },
          ].map((cat) => (
            <TouchableOpacity
              key={cat.key}
              onPress={() => setCategoryFilter(cat.key)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                borderWidth: 1,
                borderColor:
                  categoryFilter === cat.key ? colors.maroon : colors.border,
                backgroundColor:
                  categoryFilter === cat.key ? colors.maroonSoft : colors.surface,
              }}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: "700",
                  color:
                    categoryFilter === cat.key ? colors.maroon : colors.textMuted,
                }}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Card>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading notifications...</Text>
        </Card>
      ) : visible.length === 0 ? (
        <EmptyBox
          icon="notifications-outline"
          title="No notifications"
          description="You're all caught up."
        />
      ) : (
        <>
          {todayItems.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: colors.textMuted, letterSpacing: 0.7, paddingHorizontal: 2 }}>
                TODAY
              </Text>
              {todayItems.map(renderNotifCard)}
            </View>
          ) : null}

          {earlierItems.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: colors.textMuted, letterSpacing: 0.7, paddingHorizontal: 2 }}>
                EARLIER
              </Text>
              {earlierItems.map(renderNotifCard)}
            </View>
          ) : null}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="notifications"
          />
        </>
      )}
    </PageScroll>
  );
}

export function MessagesInboxScreen({ onOpenChat }) {
  const { user, colors } = useApp();
  const isAdmin = user?.role === "admin";
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint = isAdmin ? "/messages/admin/all" : "/messages/my";
    api
      .get(endpoint)
      .then((res) => setConversations(Array.isArray(res.data) ? res.data : []))
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (loading) {
    return (
      <PageScroll>
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading messages...</Text>
        </Card>
      </PageScroll>
    );
  }

  if (isAdmin) {
    return (
      <PageScroll>
        {conversations.length === 0 ? (
          <EmptyBox
            icon="chatbubbles-outline"
            title="No student messages"
            description="Student inquiries will appear here."
          />
        ) : (
          conversations.map((item) => (
            <TouchableOpacity
              key={item._id}
              onPress={() =>
                onOpenChat({ studentId: item._id, student: item.student })
              }
            >
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <UserAvatar
                  name={item.student?.name || "Student"}
                  profilePicture={item.student?.profilePicture}
                  size={42}
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                      {item.student?.name || "Student"}
                    </Text>
                    {item.unreadCount > 0 ? (
                      <Badge label={`${item.unreadCount} new`} variant="maroon" />
                    ) : null}
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 13, color: colors.textMuted }}>
                    {item.lastMessage?.body || "No messages yet"}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>
                    {item.subject || "DARS Support"} · {formatShortTime(item.lastMessageAt)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
              </Card>
            </TouchableOpacity>
          ))
        )}
      </PageScroll>
    );
  }

  const convo = conversations[0] || null;
  const msgs = convo?.messages || [];
  const lastMsg = msgs[msgs.length - 1];
  const unread = msgs.filter((m) => m.senderRole === "admin" && !m.readByStudent).length;

  return (
    <PageScroll>
      <TouchableOpacity onPress={() => onOpenChat({ isStudent: true })}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={[styles.avatarSm, { backgroundColor: colors.maroon }]}>
            <Text style={{ color: "#FFF", fontWeight: "700", fontSize: 16 }}>D</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
                DARS Administrator
              </Text>
              {unread > 0 ? <Badge label={`${unread} unread`} variant="maroon" /> : null}
            </View>
            <Badge label={convo?.subject || "DARS Support"} variant="gold" style={{ alignSelf: "flex-start" }} />
            <Text numberOfLines={2} style={{ fontSize: 13, color: colors.textMuted }}>
              {lastMsg
                ? lastMsg.body
                : "Tap to start a support conversation with the DARS administrator."}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Card>
      </TouchableOpacity>
    </PageScroll>
  );
}

export function ChatScreen({ target, onBack }) {
  const { user, colors } = useApp();
  const insets = useSafeAreaInsets();
  const isAdmin = user?.role === "admin";
  const [conversation, setConversation] = useState(null);
  const [student, setStudent] = useState(target?.student || null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [extraBottomPadding, setExtraBottomPadding] = useState(0);

  const scrollRef = useRef(null);
  const baseHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const kbOpenRef = useRef(false);

  const scrollToLatest = (animated = true) => {
    setTimeout(() => {
      scrollRef.current?.scrollToOffset({ offset: 0, animated });
    }, 60);
  };

  const loadChat = async () => {
    try {
      if (isAdmin && target?.studentId) {
        const res = await api.get(
          `/messages/admin/student/${target.studentId}/conversations`
        );
        setStudent(res.data.student);
        setConversation(res.data.conversation);
      } else {
        const listRes = await api.get("/messages/my");
        const list = Array.isArray(listRes.data) ? listRes.data : [];
        if (list.length > 0) {
          const detailRes = await api.get(`/messages/${list[0]._id}`);
          setConversation(detailRes.data);
        } else {
          setConversation(null);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChat();
  }, [target?.studentId]);

  useEffect(() => {
    if (Platform.OS === "web") return undefined;

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      kbOpenRef.current = true;
      const kbHeight = e?.endCoordinates?.height || 0;
      if (Platform.OS === "android") {
        setTimeout(() => {
          const shrank = baseHeightRef.current - currentHeightRef.current;
          if (shrank < kbHeight * 0.45) {
            setExtraBottomPadding(Math.max(0, kbHeight));
          } else {
            setExtraBottomPadding(0);
          }
          scrollToLatest(true);
        }, 60);
      } else {
        scrollToLatest(true);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      kbOpenRef.current = false;
      setExtraBottomPadding(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const sendMessage = async () => {
    const body = text.trim();
    if (!body || sending) return;

    try {
      setSending(true);
      if (isAdmin && conversation?._id) {
        await api.post(`/messages/admin/${conversation._id}/reply`, { message: body });
      } else if (!isAdmin && conversation?._id) {
        await api.post(`/messages/${conversation._id}/reply`, { message: body });
      } else if (!isAdmin) {
        await api.post("/messages", { message: body });
      }
      setText("");
      await loadChat();
      scrollToLatest(true);
    } finally {
      setSending(false);
    }
  };

  const clearChat = async () => {
    if (!conversation?._id) return;
    const endpoint = isAdmin
      ? `/messages/admin/${conversation._id}`
      : `/messages/${conversation._id}`;
    await api.delete(endpoint);
    onBack();
  };

  const messages = conversation?.messages || [];
  const reversedMessages = useMemo(() => [...messages].reverse(), [messages]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, paddingBottom: extraBottomPadding }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 74 : 0}
      onLayout={(e) => {
        const nextHeight = e.nativeEvent.layout.height;
        currentHeightRef.current = nextHeight;
        if (!kbOpenRef.current && nextHeight > 0) {
          baseHeightRef.current = nextHeight;
        }
      }}
    >
      <View
        style={[
          styles.chatHeader,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={colors.maroon} />
        </TouchableOpacity>
        {isAdmin ? (
          <UserAvatar
            name={student?.name || "Student"}
            profilePicture={student?.profilePicture}
            size={36}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
            {isAdmin ? student?.name || "Student" : "DARS Administrator"}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>
            {conversation?.subject || "DARS Support"}
          </Text>
        </View>
        {conversation ? (
          <TouchableOpacity onPress={clearChat} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: "center", padding: 16 }}>
          <Text style={{ color: colors.textMuted, textAlign: "center" }}>
            Loading conversation...
          </Text>
        </View>
      ) : messages.length === 0 ? (
        <View style={{ flex: 1, justifyContent: "center", padding: 16 }}>
          <EmptyBox
            icon="chatbubble-ellipses-outline"
            title="Start a Conversation"
            description="Send a message below to reach support."
          />
        </View>
      ) : (
        <FlatList
          ref={scrollRef}
          style={{ flex: 1 }}
          data={reversedMessages}
          inverted
          keyExtractor={(item, idx) => item._id || String(idx)}
          contentContainerStyle={[
            styles.chatScroll,
            { flexGrow: 1, justifyContent: "flex-end" },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          renderItem={({ item }) => {
            const isMine = isAdmin
              ? item.senderRole === "admin"
              : item.senderRole === "student";
            return (
              <View
                style={[
                  styles.bubble,
                  {
                    alignSelf: isMine ? "flex-end" : "flex-start",
                    backgroundColor: isMine ? colors.maroon : colors.surface,
                    borderColor: isMine ? colors.maroon : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 14,
                    lineHeight: 20,
                    color: isMine ? "#FFFFFF" : colors.text,
                  }}
                >
                  {item.body}
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    marginTop: 4,
                    color: isMine ? "rgba(255,255,255,0.75)" : colors.textMuted,
                  }}
                >
                  {formatShortTime(item.createdAt)}
                </Text>
              </View>
            );
          }}
        />
      )}

      <View
        style={[
          styles.chatCompose,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: extraBottomPadding > 0 ? 10 : Math.max(10, insets.bottom),
          },
        ]}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a message..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={4000}
          onFocus={() => scrollToLatest(true)}
          style={[
            styles.chatInput,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.borderStrong,
              color: colors.text,
            },
          ]}
        />
        <Button
          title="Send"
          onPress={sendMessage}
          loading={sending}
          disabled={!text.trim()}
          small
        />
      </View>
    </KeyboardAvoidingView>
  );
}

export function ProfileSettingsScreen({ onOpenContent }) {
  const { user, theme, colors, updateUser, toggleTheme, logout } = useApp();
  const isStudent = user?.role === "student";
  const isFaculty = user?.role === "faculty";
  const isAdmin = user?.role === "admin";

  const [name, setName] = useState(user?.name || "");
  const [year, setYear] = useState(user?.year || "");
  const [program, setProgram] = useState(user?.program || "");
  const [contactNumber, setContactNumber] = useState(user?.contactNumber || "");
  const [academicRank, setAcademicRank] = useState(user?.academicRank || "");
  const [birthday, setBirthday] = useState(user?.birthday || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Dynamic Academic Configuration (Admin only)
  const [collegeName, setCollegeName] = useState(
    "College of Information and Computing Sciences"
  );
  const [activeAcademicYear, setActiveAcademicYear] = useState("2025-2026");
  const [activeSemester, setActiveSemester] = useState("1st Semester");
  const [semestersText, setSemestersText] = useState(
    "1st Semester, 2nd Semester, Summer"
  );
  const [savingCfg, setSavingCfg] = useState(false);
  const [cfgMsg, setCfgMsg] = useState("");
  const [cfgErr, setCfgErr] = useState("");

  useEffect(() => {
    if (isAdmin) {
      api
        .get("/settings/academic")
        .then((res) => {
          if (res.data) {
            setCollegeName(res.data.collegeName || collegeName);
            setActiveAcademicYear(res.data.activeAcademicYear || "2025-2026");
            setActiveSemester(res.data.activeSemester || "1st Semester");
            if (Array.isArray(res.data.semesters)) {
              setSemestersText(res.data.semesters.join(", "));
            }
          }
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("name", name || user?.name || "");
      if (Platform.OS === "web" && asset.file) {
        formData.append("profilePicture", asset.file);
      } else {
        formData.append("profilePicture", {
          uri: asset.uri,
          name: asset.fileName || `avatar-${Date.now()}.jpg`,
          type: asset.mimeType || "image/jpeg",
        });
      }

      const res = await api.put("/users/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await updateUser(res.data.user);
      setMsg("Profile photo updated.");
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to upload photo.");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      setErr("");
      setMsg("");
      const formData = new FormData();
      formData.append("name", name);
      if (isStudent) {
        formData.append("year", year);
        formData.append("program", program);
      }
      if (isFaculty) {
        formData.append("contactNumber", contactNumber);
        formData.append("academicRank", academicRank);
        formData.append("birthday", birthday);
      }
      const res = await api.put("/users/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await updateUser(res.data.user);
      setMsg("Profile updated.");
    } catch (e) {
      setErr(e.response?.data?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setPwErr("");
    setPwMsg("");
    if (newPassword.length < 8) {
      setPwErr("New password must be at least 8 characters.");
      return;
    }
    try {
      setPwSaving(true);
      const res = await api.put("/users/change-password", {
        currentPassword,
        newPassword,
      });
      setPwMsg(res.data.message || "Password updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (e) {
      setPwErr(e.response?.data?.message || "Could not change password.");
    } finally {
      setPwSaving(false);
    }
  };

  const saveAcademicSettings = async () => {
    try {
      setSavingCfg(true);
      setCfgErr("");
      setCfgMsg("");
      const semesters = semestersText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.put("/settings/academic", {
        collegeCode: "CICS",
        collegeName: collegeName.trim(),
        activeAcademicYear: activeAcademicYear.trim(),
        activeSemester: activeSemester.trim(),
        semesters,
      });
      setCfgMsg(res.data?.message || "Academic settings updated.");
    } catch (e) {
      setCfgErr(e.response?.data?.message || "Unable to save settings.");
    } finally {
      setSavingCfg(false);
    }
  };

  return (
    <PageScroll>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: colors.maroon, borderColor: colors.gold },
            ]}
          >
            <UserAvatar
              name={user?.name}
              profilePicture={user?.profilePicture}
              size={60}
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
              {user?.name}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              {user?.email}
            </Text>
            <Button
              title="Change Photo"
              variant="secondary"
              small
              onPress={pickAvatar}
              style={{ alignSelf: "flex-start", marginTop: 6 }}
            />
          </View>
        </View>

        <AlertBox type="success" message={msg} />
        <AlertBox type="error" message={err} />

        <InputField label="Full Name" value={name} onChangeText={setName} />

        {isStudent ? (
          <>
            <InputField
              label="Year Level"
              value={year}
              onChangeText={setYear}
              placeholder="e.g. 4th Year"
            />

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
                        styles.tabPill,
                        {
                          flex: 1,
                          alignItems: "center",
                          backgroundColor: active
                            ? colors.maroon
                            : colors.surfaceMuted,
                          borderColor: active
                            ? colors.maroon
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: active ? "#FFFFFF" : colors.text,
                          fontWeight: "700",
                        }}
                      >
                        {item.value}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </>
        ) : isFaculty ? (
          <>
            <InputField
              label="Contact Number"
              value={contactNumber}
              onChangeText={setContactNumber}
            />
            <InputField
              label="Academic Rank"
              value={academicRank}
              onChangeText={setAcademicRank}
            />
            <InputField
              label="Birthday (YYYY-MM-DD)"
              value={birthday}
              onChangeText={setBirthday}
            />
            <Badge
              label={
                user?.isAuthorizedReviewer
                  ? "Authorized Paper & Colloquium Reviewer"
                  : "Colloquium Panelist"
              }
              variant={user?.isAuthorizedReviewer ? "success" : "gold"}
            />
          </>
        ) : null}

        <Button title="Save Profile" onPress={saveProfile} loading={saving} />
      </Card>

      {isAdmin ? (
        <Card style={{ gap: 10 }}>
          <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
            Dynamic College & Semester Config
          </Text>
          <AlertBox type="success" message={cfgMsg} />
          <AlertBox type="error" message={cfgErr} />
          <InputField
            label="Department / College Name"
            value={collegeName}
            onChangeText={setCollegeName}
          />
          <InputField
            label="Active Academic Year"
            value={activeAcademicYear}
            onChangeText={setActiveAcademicYear}
          />
          <InputField
            label="Active Semester"
            value={activeSemester}
            onChangeText={setActiveSemester}
          />
          <InputField
            label="Semesters (comma-separated)"
            value={semestersText}
            onChangeText={setSemestersText}
          />
          <Button
            title="Save Academic Config"
            onPress={saveAcademicSettings}
            loading={savingCfg}
          />
        </Card>
      ) : null}

      <Card style={{ gap: 10 }}>
        <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
          Change Password
        </Text>
        <AlertBox type="success" message={pwMsg} />
        <AlertBox type="error" message={pwErr} />
        <InputField
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <InputField
          label="New Password (min 8 chars)"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <Button
          title="Update Password"
          variant="secondary"
          onPress={changePassword}
          loading={pwSaving}
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
          Preferences & Resources
        </Text>

        <Button
          title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
          variant="secondary"
          icon={theme === "dark" ? "sunny-outline" : "moon-outline"}
          onPress={toggleTheme}
        />

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            title="Help Guide"
            variant="secondary"
            small
            onPress={() => onOpenContent("help")}
            style={{ flex: 1 }}
          />
          <Button
            title="About DARS"
            variant="secondary"
            small
            onPress={() => onOpenContent("about")}
            style={{ flex: 1 }}
          />
        </View>

        <Button
          title="Log Out"
          variant="danger"
          icon="log-out-outline"
          onPress={logout}
        />
      </Card>
    </PageScroll>
  );
}

export function ContentScreen({ contentKey, onBack }) {
  const { colors } = useApp();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/content/${contentKey}`)
      .then((res) => setBody(res.data.body || ""))
      .catch(() => setBody("Content is currently unavailable."))
      .finally(() => setLoading(false));
  }, [contentKey]);

  return (
    <PageScroll>
      <TouchableOpacity
        onPress={onBack}
        style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
      >
        <Ionicons name="arrow-back" size={17} color={colors.maroon} />
        <Text style={{ color: colors.maroon, fontWeight: "700" }}>Back</Text>
      </TouchableOpacity>
      <Card>
        {loading ? (
          <Text style={{ color: colors.textMuted }}>Loading...</Text>
        ) : (
          <View style={{ gap: 10 }}>
            {String(body || "")
              .split(/\n\s*\n/)
              .map((block) => block.trim())
              .filter(Boolean)
              .map((block, idx) => {
                const isHeading =
                  !block.includes("\n") &&
                  block.length <= 60 &&
                  !block.endsWith(".");
                return isHeading ? (
                  <Text
                    key={idx}
                    style={{
                      color: colors.maroon,
                      fontSize: 16,
                      fontWeight: "700",
                      marginTop: idx === 0 ? 0 : 6,
                    }}
                  >
                    {block}
                  </Text>
                ) : (
                  <Text
                    key={idx}
                    style={{
                      color: colors.text,
                      fontSize: 14,
                      lineHeight: 22,
                    }}
                  >
                    {block}
                  </Text>
                );
              })}
          </View>
        )}
      </Card>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  avatarSm: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  chatHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  chatScroll: {
    padding: 16,
    gap: 10,
  },
  bubble: {
    maxWidth: "82%",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chatCompose: {
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  chatInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 104,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 19,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
