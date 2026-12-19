import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext";
import progressService from "../../services/progressService";
import getErrorMessage from "../../utils/getErrorMessage";
import { timeAgo } from "../../utils/format";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    progressService
      .getDashboardData()
      .then((res) => setData(res.data))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load dashboard"))
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your progress..." />;
  if (!data) return null;

  const stats = [
    { label: "Documents", value: data.totalDocuments, icon: "📚" },
    {
      label: "Flashcards reviewed",
      value: `${data.reviewedFlashcards}/${data.totalFlashcards}`,
      icon: "🗂️",
    },
    {
      label: "Quizzes completed",
      value: `${data.completedQuizzes}/${data.totalQuizzes}`,
      icon: "📝",
    },
    {
      label: "Average score",
      value: data.completedQuizzes ? `${data.averageScore}%` : "—",
      icon: "🎯",
    },
    {
      label: "Study streak",
      value: `${data.studyStreak} day${data.studyStreak === 1 ? "" : "s"}`,
      icon: "🔥",
    },
  ];

  const actions = [
    { to: "/documents?upload=1", label: "Upload PDF", color: "bg-blue-600 hover:bg-blue-700" },
    { to: "/flashcards", label: "Flashcards", color: "bg-green-600 hover:bg-green-700" },
    { to: "/quizzes", label: "Quizzes", color: "bg-purple-600 hover:bg-purple-700" },
    { to: "/documents", label: "AI Chat (pick a document)", color: "bg-orange-600 hover:bg-orange-700" },
  ];

  return (
    <PageContainer>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          Welcome back, {user?.username} 👋
        </h1>
        <p className="text-gray-600 mt-2">
          Continue learning smarter with AI-powered tools.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-2xl">{s.icon}</div>
            <p className="text-2xl font-bold mt-2 text-gray-800">{s.value}</p>
            <h3 className="text-sm text-gray-500 mt-1">{s.label}</h3>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {actions.map((a) => (
            <Link
              key={a.label}
              to={a.to}
              className={`${a.color} text-white p-4 rounded-lg text-center transition`}
            >
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent documents */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Documents</h2>
          {data.recentDocuments.length === 0 ? (
            <p className="text-gray-500 text-sm">
              Nothing yet — <Link className="text-indigo-600 underline" to="/documents?upload=1">upload your first PDF</Link>.
            </p>
          ) : (
            <div className="space-y-4">
              {data.recentDocuments.map((doc) => (
                <div key={doc._id} className="flex justify-between items-center border-b border-gray-100 pb-3 gap-3">
                  <div className="min-w-0">
                    <h3 className="font-medium truncate">{doc.title}</h3>
                    <p className="text-sm text-gray-500">{timeAgo(doc.lastAccessed)}</p>
                  </div>
                  <Link to={`/documents/${doc._id}`} className="text-indigo-600 hover:underline shrink-0">
                    Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quiz performance */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Quiz Performance</h2>
          {data.scoreHistory.length === 0 ? (
            <p className="text-gray-500 text-sm">
              Take a quiz to see your scores here.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-40">
              {data.scoreHistory.map((s, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
                  title={`${s.title}: ${s.percentage}%`}
                >
                  <span className="text-xs text-gray-500 mb-1">{s.percentage}%</span>
                  <div
                    className="w-full rounded-t bg-indigo-500"
                    style={{ height: `${Math.max(s.percentage, 4)}%` }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
          {data.recentActivity.length === 0 ? (
            <p className="text-gray-500 text-sm">No activity yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.recentActivity.map((a, i) => (
                <li key={i} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <span className="text-gray-700 truncate">
                    {a.type === "quiz" ? "📝" : "📄"} {a.text}
                  </span>
                  <span className="text-gray-400 shrink-0">{timeAgo(a.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageContainer>
  );
};

export default DashboardPage;
