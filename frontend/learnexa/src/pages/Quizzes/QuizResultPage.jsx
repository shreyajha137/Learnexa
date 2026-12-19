import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import quizService from "../../services/quizService";
import getErrorMessage from "../../utils/getErrorMessage";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const QuizResultPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quizService
      .getQuizResults(quizId)
      .then((res) => setResult(res.data))
      .catch((err) => {
        toast.error(getErrorMessage(err, "Failed to load results"));
        navigate(`/quizzes/${quizId}`);
      })
      .finally(() => setLoading(false));
  }, [quizId, navigate]);

  if (loading) return <Spinner label="Loading results..." />;
  if (!result) return null;

  const { score, totalQuestions, percentage, questions } = result;

  const message =
    percentage >= 80
      ? "Excellent work! 🎉"
      : percentage >= 60
      ? "Good job! Keep learning. 👍"
      : "Keep practicing! You can do better. 💪";

  return (
    <PageContainer narrow>
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
        <div className="text-6xl mb-5">
          {percentage >= 80 ? "🏆" : percentage >= 60 ? "🎯" : "📚"}
        </div>
        <h1 className="text-3xl font-bold text-gray-800">Quiz Completed!</h1>
        <p className="text-gray-500 mt-2">{message}</p>

        <div className="mt-8 mb-8">
          <p className="text-sm text-gray-500">Your Score</p>
          <p className="text-5xl font-bold text-indigo-600 mt-2">
            {score}/{totalQuestions}
          </p>
          <p className="text-gray-500 mt-2">{percentage}% correct</p>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-3 mb-8">
          <div
            className="bg-indigo-600 h-3 rounded-full"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Correct</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{score}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Incorrect</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {totalQuestions - score}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link
            to={`/quizzes/${quizId}`}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
          >
            Try Again
          </Link>
          <Link
            to={`/documents/${result.documentId}`}
            className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Back to Document
          </Link>
        </div>
      </div>

      {/* Detailed review */}
      <h2 className="text-xl font-bold text-gray-800 mt-10 mb-4">
        Review your answers
      </h2>

      <div className="space-y-4">
        {questions.map((q) => (
          <div
            key={q.questionIndex}
            className={`bg-white rounded-xl border p-5 ${
              q.isCorrect ? "border-green-200" : "border-red-200"
            }`}
          >
            <p className="text-sm font-medium mb-1">
              <span className={q.isCorrect ? "text-green-600" : "text-red-600"}>
                {q.isCorrect ? "✓ Correct" : q.selectedAnswer ? "✗ Incorrect" : "✗ Unanswered"}
              </span>
              <span className="text-gray-400"> · Question {q.questionIndex + 1}</span>
            </p>
            <h3 className="font-semibold text-gray-800">{q.question}</h3>

            <ul className="mt-3 space-y-2">
              {q.options.map((option) => {
                const isCorrectOption = option === q.correctAnswer;
                const isChosen = option === q.selectedAnswer;

                return (
                  <li
                    key={option}
                    className={`px-4 py-2 rounded-lg text-sm border ${
                      isCorrectOption
                        ? "bg-green-50 border-green-300 text-green-800"
                        : isChosen
                        ? "bg-red-50 border-red-300 text-red-800"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {option}
                    {isCorrectOption && " ✓"}
                    {isChosen && !isCorrectOption && " (your answer)"}
                  </li>
                );
              })}
            </ul>

            {q.explanation && (
              <p className="mt-3 text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                <span className="font-semibold">Explanation: </span>
                {q.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </PageContainer>
  );
};

export default QuizResultPage;
