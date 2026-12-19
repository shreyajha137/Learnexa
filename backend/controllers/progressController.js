import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";

// Day key (YYYY-MM-DD) in the user's timezone.
// offsetMinutes is what the browser reports from Date#getTimezoneOffset()
// (minutes BEHIND UTC, so India is -330).
const dayKey = (date, offsetMinutes) =>
    new Date(new Date(date).getTime() - offsetMinutes * 60000)
        .toISOString()
        .slice(0, 10);

// Consecutive days of activity, counting back from today.
// If there was no activity today yet, a streak that reached yesterday still counts.
export const calculateStreak = (activityDates, offsetMinutes) => {
    const days = new Set(activityDates.map((d) => dayKey(d, offsetMinutes)));

    const cursor = new Date(Date.now() - offsetMinutes * 60000);
    const key = () => cursor.toISOString().slice(0, 10);

    if (!days.has(key())) {
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    let streak = 0;
    while (days.has(key())) {
        streak++;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    return streak;
};

// @desc    Get user learning statistics
// @route   GET /api/progress/dashboard?tzOffset=-330
// @access  Private

export const getDashboard = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const tzOffset = Number(req.query.tzOffset) || 0;

        const [
            totalDocuments,
            flashcardSets,
            quizzes,
            recentDocuments,
            chats
        ] = await Promise.all([
            Document.countDocuments({ userId }),
            Flashcard.find({ userId }),
            Quiz.find({ userId }).populate("documentId", "title"),
            Document.find({ userId })
                .sort({ lastAccessed: -1 })
                .limit(5)
                .select("title fileName lastAccessed status fileSize"),
            ChatHistory.find({ userId }).select("messages.timestamp messages.role")
        ]);

        // ---- Flashcards ----
        let totalFlashcards = 0;
        let reviewedFlashcards = 0;
        let starredFlashcards = 0;
        const reviewDates = [];

        flashcardSets.forEach((set) => {
            totalFlashcards += set.cards.length;

            set.cards.forEach((card) => {
                if (card.reviewCount > 0) reviewedFlashcards++;
                if (card.isStarred) starredFlashcards++;
                if (card.lastReviewed) reviewDates.push(card.lastReviewed);
            });
        });

        // ---- Quizzes ----
        const completed = quizzes
            .filter((q) => q.completedAt)
            .sort((a, b) => b.completedAt - a.completedAt);

        const percentageOf = (q) =>
            q.totalQuestions > 0
                ? Math.round((q.score / q.totalQuestions) * 100)
                : 0;

        const averageScore =
            completed.length > 0
                ? Math.round(
                    completed.reduce((sum, q) => sum + percentageOf(q), 0) /
                    completed.length
                )
                : 0;

        const recentQuizzes = completed.slice(0, 5).map((q) => ({
            _id: q._id,
            title: q.title,
            documentTitle: q.documentId?.title,
            score: q.score,
            totalQuestions: q.totalQuestions,
            percentage: percentageOf(q),
            completedAt: q.completedAt
        }));

        // Oldest -> newest, for a progress chart
        const scoreHistory = completed
            .slice(0, 10)
            .reverse()
            .map((q) => ({
                title: q.title,
                percentage: percentageOf(q),
                completedAt: q.completedAt
            }));

        // ---- Streak (any quiz, flashcard review or chat message counts) ----
        const chatDates = chats.flatMap((c) =>
            c.messages.filter((m) => m.role === "user").map((m) => m.timestamp)
        );

        const activityDates = [
            ...completed.map((q) => q.completedAt),
            ...reviewDates,
            ...chatDates
        ];

        const studyStreak = calculateStreak(activityDates, tzOffset);

        // ---- Recent activity feed ----
        const recentActivity = [
            ...completed.slice(0, 5).map((q) => ({
                type: "quiz",
                text: `Scored ${percentageOf(q)}% on ${q.title}`,
                date: q.completedAt
            })),
            ...recentDocuments.map((d) => ({
                type: "document",
                text: `Opened ${d.title}`,
                date: d.lastAccessed
            }))
        ]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 8);

        res.status(200).json({
            success: true,

            data: {
                totalDocuments,

                totalFlashcardSets: flashcardSets.length,
                totalFlashcards,
                reviewedFlashcards,
                starredFlashcards,

                totalQuizzes: quizzes.length,
                completedQuizzes: completed.length,
                averageScore,

                studyStreak,

                recentDocuments,
                recentQuizzes,
                scoreHistory,
                recentActivity
            }
        });

    } catch (error) {
        next(error);
    }
};
