import React, { useEffect, useState } from "react";
import {
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import api from "../api";
import { CICS_PROGRAMS } from "../theme";
import { useApp } from "../context/AuthContext";
import { appendPickedFile } from "../utils/mobileHelpers";
import {
  AlertBox,
  Badge,
  Button,
  Card,
  EmptyBox,
  InputField,
  KeywordTagsInput,
  PageScroll,
  PaginationBar,
  usePagination,
} from "../components/UI";

const DEFAULT_SEMESTERS = ["1st Semester", "2nd Semester", "Summer"];

export function SubmitPaperScreen({ onDone }) {
  const { user, colors } = useApp();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState(user?.name || "");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [course, setCourse] = useState(
    ["BSIT", "BSIS"].includes(user?.program) ? user.program : "BSIT"
  );
  const [semester, setSemester] = useState("1st Semester");
  const [submissionType, setSubmissionType] = useState("final");
  const [adviser, setAdviser] = useState("");
  const [keywords, setKeywords] = useState("");
  const [abstract, setAbstract] = useState("");
  const [paperFile, setPaperFile] = useState(null);
  const [approvalSheetFile, setApprovalSheetFile] = useState(null);

  const [semesters, setSemesters] = useState(DEFAULT_SEMESTERS);
  const [checkingAi, setCheckingAi] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/settings/academic")
      .then((res) => {
        if (Array.isArray(res.data?.semesters) && res.data.semesters.length > 0) {
          setSemesters(res.data.semesters);
          if (res.data.activeSemester) setSemester(res.data.activeSemester);
        }
      })
      .catch(() => {});
  }, []);

  const pickPdf = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      setPaperFile(result.assets[0]);
    }
  };

  const pickApprovalSheet = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*"],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      setApprovalSheetFile(result.assets[0]);
    }
  };

  const runSimilarityCheck = async () => {
    if (!title.trim() && !abstract.trim()) {
      setError("Enter a title or abstract before running AI similarity check.");
      return;
    }
    try {
      setCheckingAi(true);
      setError("");
      const res = await api.post("/papers/check-similarity", {
        title: title.trim(),
        abstract: abstract.trim(),
        keywords,
      });
      setAiResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to run similarity check.");
    } finally {
      setCheckingAi(false);
    }
  };

  const handleSubmit = async () => {
    setError("");
    setSuccess("");
    if (!title.trim() || !author.trim() || !year.trim() || !abstract.trim()) {
      setError("Please fill in Title, Author(s), Year, and Abstract.");
      return;
    }
    if (!paperFile) {
      setError("Please attach your research paper PDF.");
      return;
    }
    if (submissionType === "final" && !approvalSheetFile) {
      setError("Final defended studies require a signed Approval Sheet upload.");
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      data.append("title", title.trim());
      data.append("author", author.trim());
      data.append("year", year.trim());
      data.append("course", course);
      data.append("semester", semester);
      data.append("submissionType", submissionType);
      data.append("adviser", adviser.trim());
      data.append("keywords", keywords);
      data.append("abstract", abstract.trim());
      appendPickedFile(data, "file", paperFile, "application/pdf");
      if (approvalSheetFile) {
        appendPickedFile(data, "approvalSheet", approvalSheetFile, "application/pdf");
      }

      const res = await api.post("/papers/submit", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setSuccess(res.data?.message || "Research submitted for approval!");
      setTitle("");
      setKeywords("");
      setAbstract("");
      setPaperFile(null);
      setApprovalSheetFile(null);
      setAiResult(null);
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageScroll>
      <Card style={{ borderTopWidth: 4, borderTopColor: colors.maroon, gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
          Submit CICS Research Paper
        </Text>
        <Text style={{ fontSize: 13, color: colors.textMuted }}>
          Submissions are verified against existing approved studies using AI similarity and require Admin or Authorized Faculty approval.
        </Text>

        <AlertBox type="success" message={success} />
        <AlertBox type="error" message={error} />

        {success && onDone ? (
          <Button
            title="View My Submissions"
            variant="secondary"
            onPress={onDone}
          />
        ) : null}

        <InputField
          label="Research Title"
          value={title}
          onChangeText={setTitle}
          placeholder="Enter full research title"
        />
        <InputField
          label="Author(s)"
          value={author}
          onChangeText={setAuthor}
          placeholder="Juan Dela Cruz, Maria Santos"
        />
        <InputField
          label="Research Adviser"
          value={adviser}
          onChangeText={setAdviser}
          placeholder="Optional adviser name"
        />

        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Year"
              value={year}
              onChangeText={setYear}
              keyboardType="number-pad"
            />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
              Program
            </Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {CICS_PROGRAMS.map((p) => {
                const active = course === p.value;
                return (
                  <TouchableOpacity
                    key={p.value}
                    onPress={() => setCourse(p.value)}
                    style={[
                      styles.chip,
                      {
                        flex: 1,
                        alignItems: "center",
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
                      }}
                    >
                      {p.value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
            Submission Stage
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {[
              { key: "final", label: "Final Defended" },
              { key: "proposal", label: "Proposal" },
            ].map((st) => {
              const active = submissionType === st.key;
              return (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => setSubmissionType(st.key)}
                  style={[
                    styles.chip,
                    {
                      flex: 1,
                      alignItems: "center",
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
                    }}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
            Semester
          </Text>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {semesters.map((sem) => {
              const active = semester === sem;
              return (
                <TouchableOpacity
                  key={sem}
                  onPress={() => setSemester(sem)}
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
                      fontWeight: "600",
                      fontSize: 12,
                    }}
                  >
                    {sem}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <KeywordTagsInput
          label="Keywords"
          value={keywords}
          onChangeText={setKeywords}
          placeholder="Type a keyword and tap Add"
        />

        <InputField
          label="Abstract"
          value={abstract}
          onChangeText={setAbstract}
          multiline
          numberOfLines={4}
          placeholder="Summarize your objectives, methodology, and findings..."
        />

        <Button
          title={checkingAi ? "Checking AI Similarities..." : "Check AI Related Studies & Duplicates"}
          variant="secondary"
          icon="sparkles-outline"
          onPress={runSimilarityCheck}
          loading={checkingAi}
        />

        {aiResult ? (
          <Card style={{ backgroundColor: colors.surfaceMuted, gap: 8 }}>
            {aiResult.duplicateCheck?.isDuplicate ? (
              <AlertBox
                type="error"
                message={`Potential Duplicate: ${aiResult.duplicateCheck.reason}`}
              />
            ) : (
              <AlertBox
                type="success"
                message="No duplicate study detected in approved CICS archive."
              />
            )}
            {(aiResult.relatedStudies || []).slice(0, 3).map((rel) => (
              <View
                key={rel._id}
                style={{
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  paddingTop: 6,
                }}
              >
                <Text style={{ fontWeight: "700", fontSize: 13, color: colors.text }}>
                  {rel.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {rel.course} · {rel.year} · {rel.similarityScore}% AI match
                </Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Button
          title={paperFile ? `PDF: ${paperFile.name}` : "Attach Research Paper (PDF)"}
          variant="secondary"
          icon="document-attach-outline"
          onPress={pickPdf}
        />

        <Button
          title={
            approvalSheetFile
              ? `Approval Sheet: ${approvalSheetFile.name}`
              : submissionType === "final"
              ? "Attach Signed Approval Sheet (Required)"
              : "Attach Approval Sheet (Optional)"
          }
          variant="secondary"
          icon="shield-checkmark-outline"
          onPress={pickApprovalSheet}
        />

        <Button
          title="Submit for Review"
          onPress={handleSubmit}
          loading={submitting}
          disabled={Boolean(aiResult?.duplicateCheck?.isDuplicate)}
        />
      </Card>
    </PageScroll>
  );
}

export function MySubmissionsScreen({ onOpenPaper, onSubmitNew }) {
  const { colors } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.get("/papers/my-submissions");
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
    paginatedItems: paginatedSubmissions,
  } = usePagination(items, 8);

  return (
    <PageScroll
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />
      }
    >
      <Button
        title="Submit New Research Paper"
        icon="add-circle-outline"
        onPress={onSubmitNew}
      />

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading submissions...</Text>
        </Card>
      ) : items.length === 0 ? (
        <EmptyBox
          title="No submissions yet"
          description="Submit your CICS proposal or final defended paper for approval."
          actionLabel="Submit Research"
          onAction={onSubmitNew}
        />
      ) : (
        <>
          {paginatedSubmissions.map((paper) => (
            <Card key={paper._id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Badge label={paper.course} variant="maroon" />
                  <Badge
                    label={paper.submissionType === "final" ? "Final" : "Proposal"}
                    variant="gold"
                  />
                </View>
                <Badge
                  label={paper.status}
                  variant={
                    paper.status === "approved"
                      ? "success"
                      : paper.status === "declined"
                      ? "danger"
                      : "default"
                  }
                />
              </View>
              <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                {paper.title}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {paper.year} · {paper.semester || "1st Semester"}
              </Text>
              {paper.reviewRemarks ? (
                <Text style={{ fontSize: 12, color: colors.text }}>
                  Reviewer Remarks: {paper.reviewRemarks}
                </Text>
              ) : null}
              {paper.status === "approved" && onOpenPaper ? (
                <Button
                  title="View Published Paper"
                  variant="secondary"
                  small
                  onPress={() => onOpenPaper(paper)}
                />
              ) : null}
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
});
