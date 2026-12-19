import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import flashcardService from "../../services/flashcardService";
import aiService from "../../services/aiService";
import getErrorMessage from "../../utils/getErrorMessage";
import Spinner from "../../components/common/Spinner";
import PageContainer from "../../components/common/PageContainer";

const DIFFICULTY_STYLES = {
  easy: "bg-green-50 text-green-600",
  medium: "bg-yellow-50 text-yellow-600",
  hard: "bg-red-50 text-red-600",
};

const FlashcardPage = () => {
  const { id } = useParams(); // document id
  const navigate = useNavigate();

  const [set, setSet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);

  useEffect(() => {
    flashcardService
      .getFlashcardsForDocument(id)
      .then((res) => setSet(res.data))
      .catch((err) => {
        toast.error(getErrorMessage(err, "Failed to load flashcards"));
        navigate("/flashcards");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const cards = useMemo(
    () => (set?.cards || []).filter((c) => !starredOnly || c.isStarred),
    [set, starredOnly]
  );

  const card = cards[Math.min(index, cards.length - 1)];

  const patchCard = (updated) =>
    setSet((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c._id === updated._id ? updated : c)),
    }));

  const flip = async () => {
    const showingAnswer = !flipped;
    setFlipped(showingAnswer);

    // Count a review the first time the answer is revealed in this session
    if (showingAnswer && card && !card._seen) {
      setSet((prev) => ({
        ...prev,
        cards: prev.cards.map((c) =>
          c._id === card._id ? { ...c, _seen: true } : c
        ),
      }));
      try {
        const res = await flashcardService.reviewFlashcard(card._id);
        patchCard({ ...res.data, _seen: true });
      } catch {
        /* progress tracking is best effort */
      }
    }
  };

  const go = (delta) => {
    setFlipped(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), cards.length - 1));
  };

  const toggleStar = async () => {
    try {
      const res = await flashcardService.toggleStar(card._id);
      patchCard({ ...res.data, _seen: card._seen });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update favorite"));
    }
  };

  const shuffle = () => {
    setSet((prev) => ({
      ...prev,
      cards: [...prev.cards].sort(() => Math.random() - 0.5),
    }));
    setIndex(0);
    setFlipped(false);
  };

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      await aiService.generateFlashcards(id);
      const res = await flashcardService.getFlashcardsForDocument(id);
      setSet(res.data);
      toast.success("Flashcards generated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to generate flashcards"));
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <Spinner label="Loading flashcards..." />;

  // No set yet for this document
  if (!set) {
    return (
      <PageContainer narrow>
        <Link to={`/documents/${id}`} className="text-indigo-600 hover:underline text-sm">
          ← Back to document
        </Link>
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center mt-5">
          <div className="text-5xl mb-4">🗂️</div>
          <h2 className="text-xl font-semibold text-gray-800">No flashcards yet</h2>
          <p className="text-gray-500 mt-2">Let AI create a set from this document.</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="mt-6 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Flashcards"}
          </button>
        </div>
      </PageContainer>
    );
  }

  const reviewed = set.cards.filter((c) => c.reviewCount > 0 || c._seen).length;
  const face =
    "absolute inset-0 rounded-2xl border border-gray-200 shadow-lg p-8 flex flex-col items-center justify-center text-center [backface-visibility:hidden]";

  return (
    <PageContainer narrow>
      <Link to="/flashcards" className="text-indigo-600 hover:underline text-sm">
        ← Back to Flashcards
      </Link>

      <div className="flex items-center justify-between mt-5 mb-4 gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-800">Study Flashcards</h1>
          <p className="text-gray-500 mt-1 truncate">{set.title}</p>
        </div>
        {cards.length > 0 && (
          <span className="text-sm text-gray-500 shrink-0">
            Card {Math.min(index, cards.length - 1) + 1} of {cards.length}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          onClick={() => {
            setStarredOnly(!starredOnly);
            setIndex(0);
            setFlipped(false);
          }}
          className={`px-3 py-1.5 rounded-full text-sm border ${
            starredOnly
              ? "bg-yellow-50 border-yellow-300 text-yellow-700"
              : "border-gray-300 text-gray-600 hover:bg-white"
          }`}
        >
          ★ Favorites only
        </button>
        <button
          onClick={shuffle}
          className="px-3 py-1.5 rounded-full text-sm border border-gray-300 text-gray-600 hover:bg-white"
        >
          🔀 Shuffle
        </button>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-3 py-1.5 rounded-full text-sm border border-gray-300 text-gray-600 hover:bg-white disabled:opacity-50"
        >
          {generating ? "Generating..." : "↻ Regenerate"}
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
          No favorite cards yet. Star a card while studying to see it here.
        </div>
      ) : (
        <>
          <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{
                width: `${((Math.min(index, cards.length - 1) + 1) / cards.length) * 100}%`,
              }}
            />
          </div>

          {/* Flip card */}
          <div className="[perspective:1200px]">
            <div
              onClick={flip}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === " " || e.key === "Enter") && flip()}
              className={`relative min-h-[320px] cursor-pointer transition-transform duration-500 [transform-style:preserve-3d] ${
                flipped ? "[transform:rotateY(180deg)]" : ""
              }`}
            >
              {/* Front */}
              <div className={`${face} bg-white`}>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize mb-5 ${DIFFICULTY_STYLES[card.difficulty]}`}
                >
                  {card.difficulty}
                </span>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">
                  Question
                </p>
                <h2 className="text-2xl font-semibold text-gray-800 max-w-2xl">
                  {card.question}
                </h2>
                <p className="text-sm text-gray-400 mt-6">Click to flip</p>
              </div>

              {/* Back */}
              <div
                className={`${face} bg-indigo-50 [transform:rotateY(180deg)]`}
              >
                <p className="text-xs text-indigo-400 uppercase tracking-wide mb-3">
                  Answer
                </p>
                <h2 className="text-xl font-medium text-gray-800 max-w-2xl">
                  {card.answer}
                </h2>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between mt-6 gap-2">
            <button
              onClick={() => go(-1)}
              disabled={index === 0}
              className="px-5 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Previous
            </button>

            <button
              onClick={toggleStar}
              aria-label="Toggle favorite"
              className={`px-4 py-3 rounded-lg border text-lg leading-none ${
                card.isStarred
                  ? "bg-yellow-50 border-yellow-300 text-yellow-500"
                  : "border-gray-300 text-gray-400 hover:bg-white"
              }`}
            >
              {card.isStarred ? "★" : "☆"}
            </button>

            <button
              onClick={() => go(1)}
              disabled={index >= cards.length - 1}
              className="px-5 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </>
      )}

      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800">Study Progress</h3>
        <div className="grid grid-cols-3 gap-4 mt-4">
          {[
            ["Reviewed", `${reviewed}/${set.cards.length}`],
            ["Starred", set.cards.filter((c) => c.isStarred).length],
            ["Total Cards", set.cards.length],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-gray-400">{label}</p>
              <p className="text-lg font-semibold text-gray-700">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  );
};

export default FlashcardPage;
