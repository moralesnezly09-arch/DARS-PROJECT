export function formatColloquiumDate(date) {
  if (!date) return "TBD";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "TBD";
  return parsed.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getDateParts(date) {
  if (!date) return { month: "TBD", day: "—" };
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return { month: "TBD", day: "—" };
  return {
    month: parsed.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(parsed.getDate()).padStart(2, "0"),
  };
}

export function getStatusBadgeClass(status) {
  if (status === "ongoing") return "badge-success";
  if (status === "completed") return "badge-gold";
  return "badge-maroon";
}

export function getStatusLabel(status) {
  if (status === "ongoing") return "Live / Ongoing";
  if (status === "completed") return "Completed";
  return "Upcoming";
}

export function getModalityLabel(modality) {
  if (modality === "online") return "Online / Virtual";
  if (modality === "hybrid") return "Hybrid (On-Site & Online)";
  return "On-Site";
}

export function getEntryMetrics(entry) {
  const evals = Array.isArray(entry.evaluations) ? entry.evaluations : [];
  if (evals.length === 0) {
    return { evals, avgScore: null };
  }
  const avgScore = Math.round(
    evals.reduce((sum, item) => sum + Number(item.score || 0), 0) / evals.length
  );
  return { evals, avgScore };
}

export function sortEventsForAttendees(list) {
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
