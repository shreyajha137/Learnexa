import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import documentService from "../../services/DocumentService";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatFileSize, timeAgo } from "../../utils/format";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const STATUS_STYLES = {
  ready: "bg-green-50 text-green-600",
  processing: "bg-yellow-50 text-yellow-600",
  failed: "bg-red-50 text-red-600",
};

const DocumentListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showUpload, setShowUpload] = useState(
    searchParams.get("upload") === "1"
  );
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);

  const loadDocuments = useCallback(async () => {
    try {
      setDocuments(await documentService.getDocuments());
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load documents"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // Poll while any document is still being processed
  const hasProcessing = documents.some((d) => d.status === "processing");
  useEffect(() => {
    if (!hasProcessing) return;
    const timer = setInterval(loadDocuments, 3000);
    return () => clearInterval(timer);
  }, [hasProcessing, loadDocuments]);

  const closeUpload = () => {
    setShowUpload(false);
    setTitle("");
    setFile(null);
    if (searchParams.get("upload")) setSearchParams({});
  };

  const handleFile = (selected) => {
    if (!selected) return;

    if (selected.type !== "application/pdf") {
      toast.error("Only PDF files are allowed");
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      toast.error("File is larger than 10MB");
      return;
    }

    setFile(selected);
    // Pre-fill the title from the file name
    if (!title) setTitle(selected.name.replace(/\.pdf$/i, ""));
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file || !title.trim()) {
      toast.error("Please choose a PDF and enter a title");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title.trim());

    try {
      setUploading(true);
      await documentService.uploadDocument(formData);
      toast.success("Uploaded! Processing your PDF...");
      closeUpload();
      await loadDocuments();
    } catch (err) {
      toast.error(getErrorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    if (
      !window.confirm(
        `Delete "${doc.title}"? Its flashcards, quizzes and chat will be deleted too.`
      )
    )
      return;

    try {
      await documentService.deleteDocument(doc._id);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      toast.success("Document deleted");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete document"));
    }
  };

  const visible = documents.filter((d) =>
    `${d.title} ${d.fileName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Documents</h1>
          <p className="text-gray-500 mt-1">
            Manage your study materials and learning resources.
          </p>
        </div>

        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center justify-center px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
        >
          + Upload PDF
        </button>
      </div>

      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search documents..."
          className="w-full max-w-md px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {loading ? (
        <Spinner />
      ) : documents.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="text-5xl mb-4">📚</div>
          <h2 className="text-xl font-semibold text-gray-800">
            No documents yet
          </h2>
          <p className="text-gray-500 mt-2 mb-6">
            Upload your first PDF to start learning with Learnexa.
          </p>
          <button
            onClick={() => setShowUpload(true)}
            className="px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
          >
            Upload Your First PDF
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p className="text-gray-500">No documents match "{search}".</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visible.map((doc) => (
            <div
              key={doc._id}
              className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition p-6 flex flex-col"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-lg bg-red-50 flex items-center justify-center text-2xl">
                  📄
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                    STATUS_STYLES[doc.status]
                  }`}
                >
                  {doc.status}
                </span>
              </div>

              <h2 className="text-lg font-semibold text-gray-800 truncate">
                {doc.title}
              </h2>
              <p className="text-sm text-gray-500 mt-1 truncate">
                {doc.fileName}
              </p>
              <p className="text-xs text-gray-400 mt-3">
                {formatFileSize(doc.fileSize)}
                {doc.numPages ? ` · ${doc.numPages} pages` : ""} · Uploaded{" "}
                {timeAgo(doc.createdAt)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {doc.flashcardCount > 0 ? "🗂️ Flashcards  " : ""}
                {doc.quizCount > 0 ? `📝 ${doc.quizCount} quiz(zes)` : ""}
              </p>

              <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                {doc.status === "ready" ? (
                  <Link
                    to={`/documents/${doc._id}`}
                    className="text-indigo-600 font-medium hover:underline"
                  >
                    Open Document →
                  </Link>
                ) : doc.status === "processing" ? (
                  <span className="text-gray-400 text-sm">
                    Processing document...
                  </span>
                ) : (
                  <span className="text-red-500 text-sm">
                    Couldn't read this PDF
                  </span>
                )}

                <button
                  onClick={() => handleDelete(doc)}
                  className="text-sm text-gray-400 hover:text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleUpload}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-800">Upload a PDF</h2>

            <div
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files[0]);
              }}
              className="mt-5 border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/40 transition"
            >
              <div className="text-4xl mb-2">📄</div>
              {file ? (
                <>
                  <p className="font-medium text-gray-800 truncate">
                    {file.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatFileSize(file.size)}
                  </p>
                </>
              ) : (
                <p className="text-gray-500 text-sm">
                  Click or drag a PDF here (max 10MB)
                </p>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => handleFile(e.target.files[0])}
              />
            </div>

            <label className="block mt-5 text-sm font-medium text-gray-700">
              Title
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Operating Systems Notes"
                className="mt-1 w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeUpload}
                disabled={uploading}
                className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Upload"}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageContainer>
  );
};

export default DocumentListPage;
