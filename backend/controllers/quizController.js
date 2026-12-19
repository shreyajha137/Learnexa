import Quiz from "../models/Quiz.js";
import Document from "../models/Document.js";

// @desc Get all quizzes of the logged-in user (with document title)
// @route GET /api/quizzes
// @access Private

export const getAllQuizzes = async (req, res, next) => {
    try {
        const quizzes = await Quiz.find({ userId: req.user._id })
            .populate("documentId", "title")
            .select("title documentId score totalQuestions completedAt createdAt")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: quizzes.length,
            data: quizzes.filter((q) => q.documentId)
        });
    } catch (error) {
        next(error);
    }
};


// @desc Get all quizzes for a document
// @route GET /api/quizzes/:documentId
// @access Private

export const getQuizzes = async (req, res, next) => {
    try {
        const { documentId } = req.params;

        // Check that document belongs to logged-in user
        const document = await Document.findOne({
            _id: documentId,
            userId: req.user._id
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                error: "Document not found"
            });
        }

        const quizzes = await Quiz.find({
            documentId,
            userId: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: quizzes.length,
            data: quizzes
        });

    } catch (error) {
        next(error);
    }
};


// @desc Get single quiz
// @route GET /api/quizzes/quiz/:id
// @access Private

export const getQuizById = async (req, res, next) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.user._id
        }).select("-questions.correctAnswer -questions.explanation");

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        res.status(200).json({
            success: true,
            data: quiz
        });

    } catch (error) {
        next(error);
    }
};

// @desc Submit quiz answers
// @route POST /api/quizzes/:id/submit
// @access Private

export const submitQuiz = async (req, res, next) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }
        const { answers } = req.body;

        if (!Array.isArray(answers)) {
            return res.status(400).json({
                success: false,
                error: "Answers must be an array"
            });
        }

        let score = 0;

        const userAnswers = [];

        for (const answer of answers) {

            const questionIndex = answer.questionIndex;
            const selectedAnswer = answer.selectedAnswer;

            const question = quiz.questions[questionIndex];

            if (!question) {
                continue;
            }

            const isCorrect =
                question.correctAnswer === selectedAnswer;

            if (isCorrect) {
                score++;
            }

            userAnswers.push({
                questionIndex,
                selectedAnswer,
                isCorrect,
                answeredAt: new Date()
            });
        }

        quiz.userAnswers = userAnswers;
        quiz.score = score;
        quiz.totalQuestions = quiz.questions.length;
        quiz.completedAt = new Date();

        await quiz.save();

        const percentage =
            quiz.totalQuestions > 0
                ? Math.round(
                    (quiz.score / quiz.totalQuestions) * 100
                )
                : 0;

        res.status(200).json({
            success: true,
            message: "Quiz submitted successfully",
            data: {
                quizId: quiz._id,
                score: quiz.score,
                totalQuestions: quiz.totalQuestions,
                percentage,
                completedAt: quiz.completedAt,
                userAnswers: quiz.userAnswers
            }
        });

    } catch (error) {
        next(error);
    }
};


// @desc Get quiz results
// @route GET /api/quizzes/:id/results
// @access Private

export const getQuizResults = async (req, res, next) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        const percentage =
            quiz.totalQuestions > 0
                ? Math.round(
                    (quiz.score / quiz.totalQuestions) * 100
                )
                : 0;

        // Answers are only revealed once the quiz has been submitted
        if (!quiz.completedAt) {
            return res.status(400).json({
                success: false,
                error: "Quiz has not been submitted yet"
            });
        }

        const answerByIndex = new Map(
            quiz.userAnswers.map((a) => [a.questionIndex, a])
        );

        const questions = quiz.questions.map((q, index) => {
            const answer = answerByIndex.get(index);

            return {
                questionIndex: index,
                question: q.question,
                options: q.options,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
                difficulty: q.difficulty,
                selectedAnswer: answer ? answer.selectedAnswer : null,
                isCorrect: answer ? answer.isCorrect : false
            };
        });

        res.status(200).json({
            success: true,
            data: {
                quizId: quiz._id,
                documentId: quiz.documentId,
                title: quiz.title,
                score: quiz.score,
                totalQuestions: quiz.totalQuestions,
                percentage,
                completedAt: quiz.completedAt,
                questions
            }
        });

    } catch (error) {
        next(error);
    }
};


// @desc Delete quiz
// @route DELETE /api/quizzes/:id
// @access Private

export const deleteQuiz = async (req, res, next) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        await quiz.deleteOne();

        res.status(200).json({
            success: true,
            message: "Quiz deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};