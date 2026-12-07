import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getAssetUrl } from "../api";
import { useApp } from "../context/AuthContext";

const SERIF_FONT = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia",
});

export function PageScroll({
  children,
  refreshControl,
  contentStyle,
  maxWidth = 820,
}) {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.pageScroll, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      <View style={[styles.pageInner, { maxWidth }]}>{children}</View>
    </ScrollView>
  );
}

export function Card({ children, style }) {
  const { theme, colors } = useApp();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor:
            theme === "dark"
              ? "rgba(23, 34, 45, 0.94)"
              : "rgba(255, 255, 255, 0.95)",
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({ eyebrow, title, actionLabel, onAction }) {
  const { colors } = useApp();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: colors.maroon }]}>
            {eyebrow}
          </Text>
        ) : null}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: SERIF_FONT },
          ]}
        >
          {title}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={8}>
          <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 13 }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function Badge({ label, variant = "default", style }) {
  const { colors } = useApp();
  const bg =
    variant === "maroon"
      ? colors.maroonSoft
      : variant === "gold"
      ? colors.goldSoft
      : variant === "success"
      ? colors.successBg
      : variant === "danger"
      ? colors.dangerBg
      : colors.surfaceMuted;

  const fg =
    variant === "maroon"
      ? colors.maroon
      : variant === "gold"
      ? colors.warning
      : variant === "success"
      ? colors.success
      : variant === "danger"
      ? colors.danger
      : colors.textMuted;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderColor: variant === "default" ? colors.border : "transparent",
        },
        style,
      ]}
    >
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  style,
  small = false,
}) {
  const { colors } = useApp();
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";

  const bg = isPrimary
    ? colors.maroon
    : isDanger
    ? colors.dangerBg
    : colors.surface;
  const border = isPrimary
    ? colors.maroon
    : isDanger
    ? colors.danger
    : colors.borderStrong;
  const fg = isPrimary ? "#FFFFFF" : isDanger ? colors.danger : colors.text;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg, borderColor: border },
        (disabled || loading) && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={small ? 15 : 17} color={fg} />
          ) : null}
          <Text
            style={[
              styles.btnText,
              small && { fontSize: 13 },
              { color: fg },
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = "sentences",
  multiline = false,
  numberOfLines = 1,
  editable = true,
  rightElement,
  leftIcon,
  onSubmitEditing,
}) {
  const { colors } = useApp();
  return (
    <View style={styles.fieldWrap}>
      {label ? (
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: editable ? colors.surface : colors.surfaceMuted,
            borderColor: colors.borderStrong,
          },
          multiline && { minHeight: 96, alignItems: "flex-start" },
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={17}
            color={colors.textMuted}
            style={{ marginRight: 8 }}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          onSubmitEditing={onSubmitEditing}
          style={[
            styles.input,
            { color: colors.text },
            multiline && { textAlignVertical: "top", paddingTop: 10 },
          ]}
        />
        {rightElement}
      </View>
    </View>
  );
}

function parseKeywordList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function KeywordTagsInput({
  label = "Keywords",
  value = "",
  onChangeText,
  placeholder = "Type a keyword and tap Add",
}) {
  const { colors } = useApp();
  const [draft, setDraft] = useState("");
  const tags = useMemo(() => parseKeywordList(value), [value]);

  const commitText = (rawText) => {
    const incoming = String(rawText || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (incoming.length === 0) {
      setDraft("");
      return;
    }

    const next = [...tags];
    incoming.forEach((word) => {
      const exists = next.some(
        (existing) => existing.toLowerCase() === word.toLowerCase()
      );
      if (!exists) {
        next.push(word);
      }
    });

    onChangeText(next.join(", "));
    setDraft("");
  };

  const removeTag = (indexToRemove) => {
    const next = tags.filter((_, idx) => idx !== indexToRemove);
    onChangeText(next.join(", "));
  };

  const handleChangeDraft = (text) => {
    if (text.includes(",")) {
      const parts = text.split(",");
      const remainder = parts.pop() || "";
      const completed = parts.join(",");
      if (completed.trim()) {
        commitText(completed);
      }
      setDraft(remainder);
      return;
    }
    setDraft(text);
  };

  return (
    <View style={styles.fieldWrap}>
      {label ? (
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      ) : null}

      {tags.length > 0 ? (
        <View style={styles.kwTagsWrap}>
          {tags.map((tag, idx) => (
            <View
              key={`${tag}-${idx}`}
              style={[
                styles.kwTagChip,
                {
                  backgroundColor: colors.maroonSoft,
                  borderColor: colors.maroon,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.maroon,
                }}
              >
                {tag}
              </Text>
              <TouchableOpacity
                onPress={() => removeTag(idx)}
                hitSlop={6}
                accessibilityLabel={`Remove keyword ${tag}`}
              >
                <Ionicons name="close-circle" size={16} color={colors.maroon} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.kwInputRow}>
        <View
          style={[
            styles.inputBox,
            {
              flex: 1,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={handleChangeDraft}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            blurOnSubmit={false}
            onSubmitEditing={() => commitText(draft)}
            onBlur={() => {
              if (draft.trim()) commitText(draft);
            }}
            style={[styles.input, { color: colors.text }]}
          />
        </View>
        <TouchableOpacity
          onPress={() => commitText(draft)}
          disabled={!draft.trim()}
          style={[
            styles.kwAddBtn,
            {
              backgroundColor: draft.trim()
                ? colors.maroon
                : colors.surfaceMuted,
              borderColor: draft.trim() ? colors.maroon : colors.borderStrong,
            },
          ]}
        >
          <Ionicons
            name="add"
            size={18}
            color={draft.trim() ? "#FFFFFF" : colors.textMuted}
          />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: draft.trim() ? "#FFFFFF" : colors.textMuted,
            }}
          >
            Add
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={{ fontSize: 11, color: colors.textMuted }}>
        Add one keyword at a time (tap Add, Enter, or comma).
      </Text>
    </View>
  );
}

export function UserAvatar({ name, profilePicture, size = 40 }) {
  const { colors } = useApp();
  const [failed, setFailed] = useState(false);
  const uri = getAssetUrl(profilePicture);
  const initial = (name || "U").trim().charAt(0).toUpperCase() || "U";

  useEffect(() => {
    setFailed(false);
  }, [profilePicture]);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.maroon,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "700",
            fontSize: Math.max(12, Math.round(size * 0.42)),
          }}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

export function AlertBox({ type = "error", message }) {
  const { colors } = useApp();
  if (!message) return null;
  const isSuccess = type === "success";
  return (
    <View
      style={[
        styles.alert,
        {
          backgroundColor: isSuccess ? colors.successBg : colors.dangerBg,
          borderColor: isSuccess ? colors.success : colors.danger,
        },
      ]}
    >
      <Ionicons
        name={isSuccess ? "checkmark-circle-outline" : "alert-circle-outline"}
        size={18}
        color={isSuccess ? colors.success : colors.danger}
      />
      <Text
        style={{
          flex: 1,
          fontSize: 13,
          color: isSuccess ? colors.success : colors.danger,
          fontWeight: "600",
        }}
      >
        {message}
      </Text>
    </View>
  );
}

export function EmptyBox({
  icon = "library-outline",
  title,
  description,
  actionLabel,
  onAction,
}) {
  const { colors } = useApp();
  return (
    <View
      style={[
        styles.emptyBox,
        { backgroundColor: colors.surface, borderColor: colors.borderStrong },
      ]}
    >
      <View
        style={[styles.emptyIconCircle, { backgroundColor: colors.maroonSoft }]}
      >
        <Ionicons name={icon} size={26} color={colors.maroon} />
      </View>
      <Text
        style={[
          styles.emptyTitle,
          { color: colors.text, fontFamily: SERIF_FONT },
        ]}
      >
        {title}
      </Text>
      {description ? (
        <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          small
          style={{ marginTop: 6 }}
        />
      ) : null}
    </View>
  );
}

export function PaperCardSkeleton({ count = 3 }) {
  const { colors } = useApp();
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <View style={{ width: 52, height: 20, borderRadius: 999, backgroundColor: colors.border }} />
              <View style={{ width: 44, height: 20, borderRadius: 999, backgroundColor: colors.border }} />
            </View>
            <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.border }} />
          </View>
          <View style={{ width: "88%", height: 18, borderRadius: 6, backgroundColor: colors.border }} />
          <View style={{ width: "58%", height: 13, borderRadius: 6, backgroundColor: colors.surfaceMuted }} />
          <View style={{ width: "100%", height: 32, borderRadius: 8, backgroundColor: colors.surfaceMuted }} />
        </Card>
      ))}
    </View>
  );
}

export function ToastBanner({ message, type = "info", onHide }) {
  const { colors } = useApp();
  if (!message) return null;
  const bg =
    type === "success"
      ? "#1D5C3C"
      : type === "error"
      ? "#9F222E"
      : colors.maroonDark;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onHide}
      style={{
        backgroundColor: bg,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700", flex: 1 }}>
        {message}
      </Text>
      <Ionicons name="close" size={16} color="rgba(255,255,255,0.85)" />
    </TouchableOpacity>
  );
}

export function PaperListItem({
  paper,
  onOpen,
  onToggleBookmark,
  onPressKeyword,
  compact = false,
}) {
  const { colors } = useApp();
  const isBsis = String(paper.course || "").toUpperCase() === "BSIS";
  const keywords = Array.isArray(paper.keywords)
    ? paper.keywords.filter(Boolean).slice(0, 3)
    : [];

  return (
    <Card
      style={{
        gap: compact ? 6 : 9,
        borderLeftWidth: 4,
        borderLeftColor: isBsis ? colors.gold : colors.maroon,
      }}
    >
      <View style={styles.rowBetween}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", flex: 1 }}>
          {paper.course ? <Badge label={paper.course} variant="maroon" /> : null}
          {paper.year ? <Badge label={String(paper.year)} /> : null}
          {paper.semester ? <Badge label={paper.semester} variant="gold" /> : null}
        </View>
        {onToggleBookmark ? (
          <TouchableOpacity
            onPress={() => onToggleBookmark(paper._id)}
            hitSlop={8}
            accessibilityLabel={
              paper.isBookmarked ? "Remove bookmark" : "Save bookmark"
            }
            style={[
              styles.starBtn,
              {
                borderColor: paper.isBookmarked ? colors.gold : colors.border,
                backgroundColor: paper.isBookmarked
                  ? colors.goldSoft
                  : colors.surfaceMuted,
              },
            ]}
          >
            <Ionicons
              name={paper.isBookmarked ? "star" : "star-outline"}
              size={18}
              color={paper.isBookmarked ? colors.maroon : colors.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity onPress={() => onOpen(paper)} activeOpacity={0.7}>
        <Text
          style={[
            styles.paperTitle,
            { color: colors.text, fontFamily: SERIF_FONT },
          ]}
        >
          {paper.title}
        </Text>
      </TouchableOpacity>

      <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 18 }}>
        {paper.author || "Unknown Author"}
        {paper.adviser ? ` · Adviser: ${paper.adviser}` : ""}
      </Text>

      {!compact && paper.abstract ? (
        <View
          style={[
            styles.abstractSnippetBox,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Text
            numberOfLines={2}
            style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 18 }}
          >
            {paper.abstract}
          </Text>
        </View>
      ) : null}

      {!compact && keywords.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
          {keywords.map((kw, idx) =>
            onPressKeyword ? (
              <TouchableOpacity
                key={`${kw}-${idx}`}
                onPress={() => onPressKeyword(kw)}
                style={[
                  styles.kwPill,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.maroon }}>
                  {kw}
                </Text>
              </TouchableOpacity>
            ) : (
              <View
                key={`${kw}-${idx}`}
                style={[
                  styles.kwPill,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted }}>
                  {kw}
                </Text>
              </View>
            )
          )}
        </View>
      ) : null}

      <TouchableOpacity
        onPress={() => onOpen(paper)}
        style={[styles.cardFooter, { borderTopColor: colors.border }]}
      >
        <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 13 }}>
          Read Study
        </Text>
        <View style={[styles.readPillIcon, { backgroundColor: colors.maroonSoft }]}>
          <Ionicons name="arrow-forward" size={14} color={colors.maroon} />
        </View>
      </TouchableOpacity>
    </Card>
  );
}

export function ProgressBarRow({ label, count, maxCount, accent = "maroon" }) {
  const { colors } = useApp();
  const pct = maxCount > 0 ? Math.min(100, (count / maxCount) * 100) : 0;
  return (
    <View style={styles.progressRow}>
      <Text
        style={{ width: 62, fontSize: 13, fontWeight: "700", color: colors.text }}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View
        style={[
          styles.progressTrack,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.max(pct, count > 0 ? 6 : 0)}%`,
              backgroundColor:
                accent === "gold" ? colors.gold : colors.maroon,
            },
          ]}
        />
      </View>
      <Text
        style={{
          width: 34,
          textAlign: "right",
          fontSize: 13,
          fontWeight: "700",
          color: colors.text,
        }}
      >
        {count}
      </Text>
    </View>
  );
}

export function MonthActivityChart({ items = [] }) {
  const { colors } = useApp();
  const months = items.slice(-6);
  const maxVal = Math.max(
    ...months.flatMap((m) => [Number(m.students || 0), Number(m.papers || 0)]),
    1
  );

  if (!months.length) {
    return (
      <Text style={{ fontSize: 13, color: colors.textMuted }}>
        No monthly activity available yet.
      </Text>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      <View
        style={[
          styles.monthChartRow,
          { borderBottomColor: colors.border },
        ]}
      >
        {months.map((m, idx) => {
          const s = Number(m.students || 0);
          const p = Number(m.papers || 0);
          const sH = Math.max((s / maxVal) * 96, s > 0 ? 10 : 4);
          const pH = Math.max((p / maxVal) * 96, p > 0 ? 10 : 4);
          return (
            <View key={`${m.month}-${idx}`} style={styles.monthCol}>
              <View style={styles.monthBarsWrap}>
                <View
                  style={[
                    styles.monthBar,
                    { height: sH, backgroundColor: colors.maroon },
                  ]}
                />
                <View
                  style={[
                    styles.monthBar,
                    { height: pH, backgroundColor: colors.gold },
                  ]}
                />
              </View>
              <Text style={{ fontSize: 11, fontWeight: "600", color: colors.textMuted }}>
                {m.month}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={[styles.legendBox, { backgroundColor: colors.maroon }]} />
          <Text style={{ fontSize: 12, color: colors.textMuted }}>New Students</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={[styles.legendBox, { backgroundColor: colors.gold }]} />
          <Text style={{ fontSize: 12, color: colors.textMuted }}>Uploaded Papers</Text>
        </View>
      </View>
    </View>
  );
}

export function usePagination(items = [], pageSize = 8, resetKey = "") {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    page: safePage,
    setPage,
    totalPages,
    totalItems: items.length,
    pageSize,
    paginatedItems,
  };
}

function getMobilePageNumbers(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "items",
}) {
  const { colors } = useApp();
  if (totalPages <= 1 || totalItems <= pageSize) return null;

  const startNum = (page - 1) * pageSize + 1;
  const endNum = Math.min(page * pageSize, totalItems);
  const pages = getMobilePageNumbers(page, totalPages);

  return (
    <Card style={{ gap: 10, padding: 12 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.textMuted, textAlign: "center" }}>
        Showing {startNum}–{endNum} of {totalItems} {itemLabel}
      </Text>

      <View style={styles.paginationRow}>
        <TouchableOpacity
          disabled={page === 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
          style={[
            styles.pageNavBtn,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.borderStrong,
              opacity: page === 1 ? 0.45 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={15} color={colors.text} />
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
            Prev
          </Text>
        </TouchableOpacity>

        <View style={styles.pageNumsWrap}>
          {pages.map((p, idx) =>
            p === "..." ? (
              <Text
                key={`el-${idx}`}
                style={{ color: colors.textMuted, fontSize: 12, paddingHorizontal: 4 }}
              >
                …
              </Text>
            ) : (
              <TouchableOpacity
                key={p}
                onPress={() => onPageChange(p)}
                style={[
                  styles.pageNumBtn,
                  {
                    backgroundColor:
                      p === page ? colors.maroon : colors.surfaceMuted,
                    borderColor:
                      p === page ? colors.maroon : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: p === page ? "#FFFFFF" : colors.text,
                  }}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>

        <TouchableOpacity
          disabled={page === totalPages}
          onPress={() => onPageChange(Math.min(totalPages, page + 1))}
          style={[
            styles.pageNavBtn,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.borderStrong,
              opacity: page === totalPages ? 0.45 : 1,
            },
          ]}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
            Next
          </Text>
          <Ionicons name="chevron-forward" size={15} color={colors.text} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  pageScroll: {
    padding: 16,
    paddingBottom: 28,
    alignItems: "center",
  },
  pageInner: {
    width: "100%",
    gap: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#1F3142",
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: "0 4px 14px rgba(31, 49, 66, 0.07)",
      },
    }),
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 4,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.9,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  btn: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  btnSmall: {
    minHeight: 36,
    paddingHorizontal: 12,
  },
  btnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  fieldWrap: {
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  inputBox: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  alert: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 320,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  starBtn: {
    width: 38,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  paperTitle: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
  kwPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
  },
  kwTagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 4,
  },
  kwTagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  kwInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  kwAddBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  cardFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  abstractSnippetBox: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  readPillIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    borderWidth: 1,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  monthChartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 128,
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  monthCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
  },
  monthBarsWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  monthBar: {
    width: 11,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  pageNavBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  pageNumsWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexWrap: "wrap",
  },
  pageNumBtn: {
    minWidth: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
});
