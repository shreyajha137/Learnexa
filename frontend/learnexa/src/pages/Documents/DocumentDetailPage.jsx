import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import documentService from "../../services/DocumentService";
import aiService from "../../services/aiService";
import quizService from "../../services/quizService";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatFileSize, timeAgo } from "../../utils/format";
import Spinner from "../../components/common/Spinner";
import Markdown from "../../components/common/Markdown";
import PageContainer from "../../components/common/PageContainer";

const TABS = [
  { id: "pdf", label: "📄 PDF" },
  { id: "summary", label: "🧠 Summary" },
  { id: "explain", label: "💡 Explain a concept" },
];

const DocumentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pdf");

  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(""); // which AI action is running

  const [concept, setConcept] = useState("");
  const [explanation, setExplanation] = useState(null);

  const [quizzes, setQuizzes] = useState([]);
  const [numQuestions, setNumQuestions] = useState(10);

  const load = useCallback(async () => {
    try {
      const data = await documentService.getDocumentById(id);
      setDoc(data);
      setSummary(data.summary || "");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load document"));
      navigate("/documents");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    quizService
      .getQuizzesForDocument(id)
      .then((res) => setQuizzes(res.data || []))
      .catch(() => {});
  }, [id]);

  const handleSummary = async () => {
    try {
      setBusy("summary");
      setTab("summary");
      const data = await aiService.generateSummary(id);
      setSummary(data.data.summary);
      toast.success("Summary ready");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to generate summary"));
    } finally {
      setBusy("");
    }
  };

  const handleFlashcards = async () => {
    // Regenerating replaces the existing set, so confirm first
    if (
      doc.flashcardCount > 0 &&
      !window.confirm(
        "This will replace your existing flashcards (including stars). Continue?"
      )
    ) {
      return;
    }

    try {
      setBusy("flashcards");
      await aiService.generateFlashcards(id);
      toast.success("Flashcards generated");
      navigate(`/documents/${id}/flashcards`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to generate flashcards"));
      setBusy("");
    }
  };

  const handleQuiz = async () => {
    try {
      setBusy("quiz");
      const res = await aiService.generateQuiz(id, numQuestions);
      toast.success("Quiz generated");
      navigate(`/quizzes/${res.data._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to generate quiz"));
      setBusy("");
    }
  };

  const handleExplain = async (e) => {
    e.preventDefault();
    if (!concept.trim()) return;

    try {
      setBusy("explain");
      const res = await aiService.explainConcept(id, concept.trim());
      setExplanation(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to explain concept"));
    } finally {
      setBusy("");
    }
  };

  if (loading) return <Spinner label="Loading document..." />;
  if (!doc) return null;

  const ready = doc.status === "ready";

  const card =
    "bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col";
  const actionBtn =
    "mt-auto pt-5 text-left text-indigo-600 font-medium hover:underline disabled:opacity-50 disabled:no-underline";

  return (
    <PageContainer>
      <Link
        to="/documents"
        className="text-indigo-600 hover:underline text-sm"
      >
        ← Back to Documents
      </Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mt-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 shrink-0 rounded-xl bg-red-50 flex items-center justify-center text-3xl">
              📄
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-800 truncate">
                {doc.title}
              </h1>
              <p className="text-sm text-gray-500 mt-1 truncate">
                {doc.fileName}
              </p>
            </div>
          </div>

          <span
            className={`self-start md:self-auto px-3 py-1 rounded-full text-sm font-medium capitalize ${
              ready
                ? "bg-green-50 text-green-600"
                : doc.status === "failed"
                ? "bg-red-50 text-red-600"
                : "bg-yellow-50 text-yellow-600"
            }`}
          >
            {doc.status}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-5 border-t border-gray-100">
          {[
            ["Uploaded", timeAgo(doc.createdAt)],
            ["Pages", doc.numPages || "—"],
            ["Size", formatFileSize(doc.fileSize)],
            ["Flashcards / Quizzes", `${doc.flashcardCount} set · ${doc.quizCount}`],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-gray-400">{label}</p>
              <p className="font-medium text-gray-700 mt-1">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {!ready && (
        <div className="mt-6 p-4 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm">
          {doc.status === "failed"
            ? "We couldn't read text from this PDF (scanned images aren't supported yet). AI tools are unavailable."
            : "This document is still processing. Refresh in a moment to use the AI tools."}
        </div>
      )}

      {/* AI tools */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-gray-800">AI Learning Tools</h2>
        <p className="text-gray-500 mt-1 mb-5">
          Turn this document into an interactive learning experience.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className={card}>
            <div className="text-3xl mb-4">🧠</div>
            <h3 className="font-semibold text-gray-800">AI Summary</h3>
            <p className="text-sm text-gray-500 mt-2">
              Get a concise summary of this document.
            </p>
            <button
              onClick={handleSummary}
              disabled={!ready || busy !== ""}
              className={actionBtn}
            >
              {busy === "summary"
                ? "Generating..."
                : summary
                ? "Regenerate Summary →"
                : "Generate Summary →"}
            </button>
          </div>

          <div className={card}>
            <div className="text-3xl mb-4">🗂️</div>
            <h3 className="font-semibold text-gray-800">Flashcards</h3>
            <p className="text-sm text-gray-500 mt-2">
              Create AI-powered flashcards for revision.
            </p>
            {doc.flashcardCount > 0 && (
              <Link
                to={`/documents/${id}/flashcards`}
                className="mt-4 text-indigo-600 font-medium hover:underline"
              >
                Study flashcards →
              </Link>
            )}
            <button
              onClick={handleFlashcards}
              disabled={!ready || busy !== ""}
              className={actionBtn}
            >
              {busy === "flashcards"
                ? "Generating..."
                : doc.flashcardCount > 0
                ? "Regenerate →"
                : "Generate Flashcards →"}
            </button>
          </div>

          <div className={card}>
            <div className="text-3xl mb-4">📝</div>
            <h3 className="font-semibold text-gray-800">Quiz</h3>
            <p className="text-sm text-gray-500 mt-2">
              Test your knowledge with an AI-generated quiz.
            </p>
            <label className="text-sm text-gray-600 mt-3 flex items-center gap-2">
              Questions
              <select
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                className="border border-gray-300 rounded-md px-2 py-1"
              >
                {[5, 10, 15, 20].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button
              onClick={handleQuiz}
              disabled={!ready || busy !== ""}
              className={actionBtn}
            >
              {busy === "quiz" ? "Generating..." : "Generate Quiz →"}
            </button>
          </div>

          <div className={card}>
            <div className="text-3xl mb-4">💬</div>
            <h3 className="font-semibold text-gray-800">AI Chat</h3>
            <p className="text-sm text-gray-500 mt-2">
              Ask questions about this document.
            </p>
            {ready ? (
              <Link
                to={`/documents/${id}/chat`}
                className="mt-auto pt-5 text-indigo-600 font-medium hover:underline"
              >
                Ask AI →
              </Link>
            ) : (
              <span className="mt-auto pt-5 text-gray-400">Not ready</span>
            )}
          </div>
        </div>
      </div>

      {/* Existing quizzes */}
      {quizzes.length > 0 && (
        <div className="mt-8 bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3">
            Quizzes for this document
          </h2>
          <ul className="divide-y divide-gray-100">
            {quizzes.map((q) => (
              <li
                key={q._id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 truncate">
                    {q.title}
                  </p>
                  <p className="text-xs text-gray-400">
                    {q.totalQuestions} questions ·{" "}
                    {q.completedAt
                      ? `Last score ${q.score}/${q.totalQuestions}`
                      : "Not taken yet"}
                  </p>
                </div>
                <Link
                  to={`/quizzes/${q._id}`}
                  className="text-indigo-600 font-medium hover:underline shrink-0"
                >
                  {q.completedAt ? "Retake" : "Start"} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex border-b border-gray-200 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-5 py-4 text-sm font-medium whitespace-nowrap border-b-2 -mb-px ${
                tab === t.id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === "pdf" && (
            <iframe
              title={doc.title}
              src={doc.filePath}
              className="w-full h-[75vh] rounded-lg border border-gray-200"
            />
          )}

          {tab === "summary" &&
            (busy === "summary" ? (
              <Spinner label="Reading your document..." />
            ) : summary ? (
              <Markdown>{summary}</Markdown>
            ) : (
              <p className="text-gray-500">
                No summary yet. Use “Generate Summary” above.
              </p>
            ))}

          {tab === "explain" && (
            <div>
              <form onSubmit={handleExplain} className="flex flex-col sm:flex-row gap-3">
                <input
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="e.g. Virtual memory"
                  disabled={!ready}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!ready || busy !== "" || !concept.trim()}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy === "explain" ? "Explaining..." : "Explain"}
                </button>
              </form>

              {explanation && (
                <div className="mt-6">
                  <h3 className="font-bold text-gray-800 text-lg">
                    {explanation.concept}
                  </h3>
                  <Markdown>{explanation.explanation}</Markdown>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
};

export default DocumentDetailPage;
