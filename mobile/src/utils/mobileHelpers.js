import { Linking, Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { getAssetUrl } from "../api";

export function formatDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function appendPickedFile(
  formData,
  fieldName,
  picked,
  fallbackMime = "application/pdf"
) {
  if (!picked) return;
  if (Platform.OS === "web" && picked.file) {
    formData.append(fieldName, picked.file);
  } else {
    formData.append(fieldName, {
      uri: picked.uri,
      name: picked.name || `${fieldName}-${Date.now()}.pdf`,
      type: picked.mimeType || fallbackMime,
    });
  }
}

export function openExternalAsset(assetPathOrUrl) {
  const url = /^https?:\/\//i.test(String(assetPathOrUrl || ""))
    ? assetPathOrUrl
    : getAssetUrl(assetPathOrUrl);
  if (!url) return;
  if (Platform.OS !== "web") {
    Linking.openURL(url).catch(() => WebBrowser.openBrowserAsync(url));
  } else {
    WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url));
  }
}

export function getColloquiumDateParts(date) {
  if (!date) return { month: "TBD", day: "—" };
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return { month: "TBD", day: "—" };
  return {
    month: parsed.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(parsed.getDate()).padStart(2, "0"),
  };
}

export function sortColloquiumEvents(list) {
  const rank = { ongoing: 0, upcoming: 1, completed: 2 };
  return [...list].sort((a, b) => {
    const rA = rank[a.status] ?? 1;
    const rB = rank[b.status] ?? 1;
    if (rA !== rB) return rA - rB;
    const tA = a.eventDate ? new Date(a.eventDate).getTime() : 0;
    const tB = b.eventDate ? new Date(b.eventDate).getTime() : 0;
    return a.status === "completed" ? tB - tA : tA - tB;
  });
}
