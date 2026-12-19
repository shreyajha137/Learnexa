import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import flashcardService from "../../services/flashcardService";
import getErrorMessage from "../../utils/getErrorMessage";
import { timeAgo } from "../../utils/format";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const FlashcardsListPage = () => {
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    flashcardService
      .getAllFlashcardSets()
      .then((res) => setSets(res.data || []))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load flashcards"))
      )
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (set) => {
    if (!window.confirm(`Delete the flashcards for "${set.title}"?`)) return;

    try {
      await flashcardService.deleteFlashcardSet(set.documentId);
      setSets((prev) => prev.filter((s) => s.id !== set.id));
      toast.success("Flashcards deleted");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete flashcards"));
    }
  };

  return (
    <PageContainer>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Flashcards</h1>
        <p className="text-gray-500 mt-2">
          Review your study material with AI-powered flashcards.
        </p>
      </div>

      {loading ? (
        <Spinner />
      ) : sets.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="text-5xl mb-4">🗂️</div>
          <h2 className="text-xl font-semibold text-gray-800">
            No flashcards yet
          </h2>
          <p className="text-gray-500 mt-2">
            Generate flashcards from one of your documents.
          </p>
          <Link
            to="/documents"
            className="inline-block mt-6 px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
          >
            Go to Documents
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {sets.map((set) => {
            const progress = set.count
              ? Math.round((set.reviewedCount / set.count) * 100)
              : 0;

            return (
              <div
                key={set.id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition p-6"
              >
                <div className="flex items-start justify-between mb-5">
                  <div className="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center text-2xl">
                    🗂️
                  </div>
                  {set.starredCount > 0 && (
                    <span className="px-3 py-1 rounded-full bg-yellow-50 text-yellow-600 text-xs font-medium">
                      ★ {set.starredCount} starred
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-semibold text-gray-800 truncate">
                  {set.title}
                </h2>
                <p className="text-sm text-gray-500 mt-2">
                  {set.count} flashcards · {set.reviewedCount} reviewed
                </p>

                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-3">
                  <div
                    className="bg-indigo-600 h-1.5 rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="text-xs text-gray-400 mt-2">
                  Updated {timeAgo(set.updatedAt)}
                </p>

                <div className="mt-5 flex items-center justify-between">
                  <Link
                    to={`/documents/${set.documentId}/flashcards`}
                    className="text-indigo-600 font-medium hover:underline"
                  >
                    Study Flashcards →
                  </Link>
                  <button
                    onClick={() => handleDelete(set)}
                    className="text-sm text-gray-400 hover:text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
};

export default FlashcardsListPage;
