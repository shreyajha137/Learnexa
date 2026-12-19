import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import quizService from "../../services/quizService";
import getErrorMessage from "../../utils/getErrorMessage";
import { timeAgo } from "../../utils/format";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const QuizzesListPage = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quizService
      .getAllQuizzes()
      .then((res) => setQuizzes(res.data || []))
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load quizzes")))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (quiz) => {
    if (!window.confirm(`Delete "${quiz.title}"?`)) return;

    try {
      await quizService.deleteQuiz(quiz._id);
      setQuizzes((prev) => prev.filter((q) => q._id !== quiz._id));
      toast.success("Quiz deleted");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete quiz"));
    }
  };

  return (
    <PageContainer>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Quizzes</h1>
        <p className="text-gray-500 mt-2">
          Every quiz you've generated, and how you scored.
        </p>
      </div>

      {loading ? (
        <Spinner />
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="text-5xl mb-4">📝</div>
          <h2 className="text-xl font-semibold text-gray-800">No quizzes yet</h2>
          <p className="text-gray-500 mt-2">
            Open a document and generate a quiz from it.
          </p>
          <Link
            to="/documents"
            className="inline-block mt-6 px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
          >
            Go to Documents
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {quizzes.map((quiz) => {
            const taken = !!quiz.completedAt;
            const pct = taken
              ? Math.round((quiz.score / quiz.totalQuestions) * 100)
              : null;

            return (
              <div
                key={quiz._id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center text-2xl">
                    📝
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      !taken
                        ? "bg-gray-100 text-gray-500"
                        : pct >= 80
                        ? "bg-green-50 text-green-600"
                        : pct >= 60
                        ? "bg-yellow-50 text-yellow-600"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {taken ? `${pct}%` : "Not taken"}
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-gray-800 truncate">
                  {quiz.title}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {quiz.totalQuestions} questions
                  {taken && ` · ${quiz.score}/${quiz.totalQuestions} correct`}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Created {timeAgo(quiz.createdAt)}
                </p>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex gap-4">
                    <Link
                      to={`/quizzes/${quiz._id}`}
                      className="text-indigo-600 font-medium hover:underline"
                    >
                      {taken ? "Retake" : "Start"} →
                    </Link>
                    {taken && (
                      <Link
                        to={`/quizzes/${quiz._id}/results`}
                        className="text-gray-600 hover:underline"
                      >
                        Results
                      </Link>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(quiz)}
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

export default QuizzesListPage;
