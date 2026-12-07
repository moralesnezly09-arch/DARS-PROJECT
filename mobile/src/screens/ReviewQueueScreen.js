import React, { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import api from "../api";
import { useApp } from "../context/AuthContext";
import { openExternalAsset } from "../utils/mobileHelpers";
import {
  AlertBox,
  Badge,
  Button,
  Card,
  EmptyBox,
  InputField,
  PageScroll,
  PaginationBar,
  usePagination,
} from "../components/UI";

export function ReviewQueueScreen() {
  const { colors } = useApp();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [activePaper, setActivePaper] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [modalErr, setModalErr] = useState("");
  const [saving, setSaving] = useState(false);

  const loadQueue = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/papers/review/queue");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load review queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const submitDecision = async (action) => {
    if (!activePaper) return;
    if (action === "decline" && !remarks.trim()) {
      setModalErr("Remarks are required when declining a submission.");
      return;
    }
    try {
      setSaving(true);
      setModalErr("");
      const res = await api.patch(`/papers/${activePaper._id}/review`, {
        action,
        remarks: remarks.trim(),
      });
      setFeedback(res.data?.message || "Review recorded.");
      setActivePaper(null);
      setRemarks("");
      await loadQueue();
    } catch (err) {
      setModalErr(err.response?.data?.message || "Review update failed.");
    } finally {
      setSaving(false);
    }
  };

  const visible =
    filter === "all" ? items : items.filter((i) => i.status === filter);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedQueue,
  } = usePagination(visible, 8, filter);

  return (
    <PageScroll>
      <AlertBox type="success" message={feedback} />
      <AlertBox type="error" message={error} />

      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        {["pending", "approved", "declined", "all"].map((st) => {
          const active = filter === st;
          return (
            <TouchableOpacity
              key={st}
              onPress={() => setFilter(st)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                  borderColor: active ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? "#FFF" : colors.text,
                  fontWeight: "700",
                  fontSize: 12,
                  textTransform: "capitalize",
                }}
              >
                {st}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading review queue...</Text>
        </Card>
      ) : visible.length === 0 ? (
        <EmptyBox
          title={`No ${filter} submissions`}
          description="Matching research submissions will appear here."
        />
      ) : (
        <>
          {paginatedQueue.map((paper) => (
            <Card key={paper._id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Badge label={paper.course} variant="maroon" />
                  <Badge
                    label={paper.submissionType === "final" ? "Final" : "Proposal"}
                    variant="gold"
                  />
                </View>
                <Badge label={paper.status} />
              </View>
              <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                {paper.title}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {paper.author} · {paper.year} · {paper.semester || "1st Semester"}
              </Text>
              {paper.duplicateCheck?.isDuplicate ? (
                <AlertBox
                  type="error"
                  message={`Duplicate Alert: ${paper.duplicateCheck.reason}`}
                />
              ) : null}

              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {paper.filePath ? (
                  <Button
                    title="Open PDF"
                    variant="secondary"
                    small
                    onPress={() => openExternalAsset(paper.filePath)}
                  />
                ) : null}
                {paper.approvalSheetPath ? (
                  <Button
                    title="Approval Sheet"
                    variant="secondary"
                    small
                    onPress={() => openExternalAsset(paper.approvalSheetPath)}
                  />
                ) : null}
                {paper.status === "pending" ? (
                  <Button
                    title="Review"
                    small
                    onPress={() => {
                      setActivePaper(paper);
                      setRemarks(paper.reviewRemarks || "");
                      setModalErr("");
                    }}
                  />
                ) : null}
              </View>
            </Card>
          ))}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="submissions"
          />
        </>
      )}

      <Modal visible={Boolean(activePaper)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={{ width: "92%", maxWidth: 440, gap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>
              Review Submission
            </Text>
            <Text style={{ fontWeight: "600", color: colors.text }}>
              {activePaper?.title}
            </Text>
            {activePaper?.duplicateCheck?.isDuplicate ? (
              <AlertBox
                type="error"
                message={`Duplicate blocked: ${activePaper.duplicateCheck.reason}`}
              />
            ) : null}
            <AlertBox type="error" message={modalErr} />
            <InputField
              label="Reviewer Remarks"
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={3}
              placeholder="Required when declining..."
            />
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Button
                title="Cancel"
                variant="secondary"
                small
                onPress={() => setActivePaper(null)}
              />
              <Button
                title="Decline"
                variant="danger"
                small
                onPress={() => submitDecision("decline")}
                loading={saving}
              />
              <Button
                title="Approve"
                small
                onPress={() => submitDecision("approve")}
                loading={saving}
                disabled={Boolean(activePaper?.duplicateCheck?.isDuplicate)}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
