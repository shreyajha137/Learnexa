import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import quizService from "../../services/quizService";
import getErrorMessage from "../../utils/getErrorMessage";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const QuizTakePage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({}); // questionIndex -> option text
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    quizService
      .getQuizById(quizId)
      .then((res) => setQuiz(res.data))
      .catch((err) => {
        toast.error(getErrorMessage(err, "Failed to load quiz"));
        navigate("/quizzes");
      })
      .finally(() => setLoading(false));
  }, [quizId, navigate]);

  if (loading) return <Spinner label="Loading quiz..." />;
  if (!quiz) return null;

  const questions = quiz.questions;
  const question = questions[current];
  const answeredCount = Object.keys(answers).length;
  const progress = ((current + 1) / questions.length) * 100;

  const handleSubmit = async () => {
    const unanswered = questions.length - answeredCount;

    if (
      unanswered > 0 &&
      !window.confirm(
        `${unanswered} question(s) are unanswered and will count as wrong. Submit anyway?`
      )
    )
      return;

    try {
      setSubmitting(true);
      await quizService.submitQuiz(
        quizId,
        Object.entries(answers).map(([questionIndex, selectedAnswer]) => ({
          questionIndex: Number(questionIndex),
          selectedAnswer,
        }))
      );
      navigate(`/quizzes/${quizId}/results`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit quiz"));
      setSubmitting(false);
    }
  };

  return (
    <PageContainer narrow>
      <Link to="/quizzes" className="text-indigo-600 hover:underline text-sm">
        ← Back to Quizzes
      </Link>

      <div className="mt-5 mb-6">
        <h1 className="text-3xl font-bold text-gray-800">{quiz.title}</h1>
        <p className="text-gray-500 mt-1">
          Test your understanding of the document.
        </p>
      </div>

      <div className="mb-8">
        <div className="flex justify-between text-sm text-gray-500 mb-2">
          <span>
            Question {current + 1} of {questions.length}
          </span>
          <span>{answeredCount} answered</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-indigo-600 h-2 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8">
        <div className="mb-8">
          <span className="text-sm font-medium text-indigo-600 capitalize">
            Question {current + 1} · {question.difficulty}
          </span>
          <h2 className="text-xl md:text-2xl font-semibold text-gray-800 mt-3">
            {question.question}
          </h2>
        </div>

        <div className="space-y-3">
          {question.options.map((option, index) => {
            const selected = answers[current] === option;

            return (
              <button
                key={index}
                type="button"
                onClick={() => setAnswers({ ...answers, [current]: option })}
                className={`w-full text-left p-4 rounded-lg border transition ${
                  selected
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold ${
                      selected
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{option}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
          <button
            onClick={() => setCurrent(current - 1)}
            disabled={current === 0}
            className="px-5 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>

          {current === questions.length - 1 ? (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Quiz"}
            </button>
          ) : (
            <button
              onClick={() => setCurrent(current + 1)}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
            >
              Next →
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mt-6">
        <h3 className="font-semibold text-gray-800 mb-4">Questions</h3>
        <div className="flex flex-wrap gap-2">
          {questions.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrent(index)}
              className={`w-10 h-10 rounded-lg text-sm font-medium transition ${
                index === current
                  ? "bg-indigo-600 text-white"
                  : answers[index] !== undefined
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>
    </PageContainer>
  );
};

export default QuizTakePage;
