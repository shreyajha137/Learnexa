import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";
import { findRelevantChunks } from "../utils/textChunker.js";

import {
    generateFlashcards,
    generateQuiz,
    generateSummary,
    chatWithDocument,
    explainConcept
} from "../utils/geminiServices.js";


// --------------------------------------------------
// Helper: Get user's ready document
// --------------------------------------------------

const httpError = (message, statusCode) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const getUserDocument = async (documentId, userId) => {

    const document = await Document.findOne({
        _id: documentId,
        userId: userId
    });

    if (!document) {
        throw httpError("Document not found", 404);
    }

    if (document.status !== "ready") {
        throw httpError(
            `Document is not ready. Current status: ${document.status}`,
            400
        );
    }

    if (!document.chunks || document.chunks.length === 0) {
        throw httpError("No text chunks found in this document", 400);
    }

    return document;
};


// --------------------------------------------------
// Helper: Convert document chunks into text
// --------------------------------------------------

const getDocumentText = (document) => {

    return [...document.chunks]
        .sort((a, b) => a.chunkIndex - b.chunkIndex)
        .map(chunk => chunk.content)
        .join("\n\n");
};


// ==================================================
// 1. GENERATE FLASHCARDS
// ==================================================

// @route POST /api/ai/generate-flashcards/:documentId
// @access Private

export const generateDocumentFlashcards = async (
    req,
    res,
    next
) => {

    try {

        const { documentId } = req.params;

        const document = await getUserDocument(
            documentId,
            req.user._id
        );

        const text = getDocumentText(document);

        console.log("Generating AI flashcards...");

        const generatedCards = await generateFlashcards(
            text,
            10
        );

        if (
            !Array.isArray(generatedCards) ||
            generatedCards.length === 0
        ) {
            throw httpError(
                "The AI did not return valid flashcards. Please try again.",
                502
            );
        }

        // One set per document: regenerating replaces the old set
        await Flashcard.deleteMany({
            userId: req.user._id,
            documentId: document._id
        });

        const flashcardSet = await Flashcard.create({
            userId: req.user._id,
            documentId: document._id,

            cards: generatedCards.map(card => ({
                question: card.question,
                answer: card.answer,
                difficulty: card.difficulty || "medium",
                lastReviewed: null,
                reviewCount: 0,
                isStarred: false
            }))
        });

        res.status(201).json({
            success: true,
            count: flashcardSet.cards.length,
            message: "AI flashcards generated successfully",
            data: flashcardSet
        });

    } catch (error) {

        console.error(
            "AI flashcard generation error:",
            error
        );

        next(error);
    }
};


// ==================================================
// 2. GENERATE QUIZ
// ==================================================

// @route POST /api/ai/generate-quiz/:documentId
// @access Private

export const generateDocumentQuiz = async (
    req,
    res,
    next
) => {

    try {

        const { documentId } = req.params;

        const numberOfQuestions =
            Number(req.body?.numQuestions) || 10;

        if (
            numberOfQuestions < 1 ||
            numberOfQuestions > 30
        ) {
            return res.status(400).json({
                success: false,
                error: "Number of questions must be between 1 and 30"
            });
        }

        const document = await getUserDocument(
            documentId,
            req.user._id
        );

        const text = getDocumentText(document);

        console.log("Generating AI quiz...");

        const generatedQuestions = await generateQuiz(
            text,
            numberOfQuestions
        );

        if (
            !Array.isArray(generatedQuestions) ||
            generatedQuestions.length === 0
        ) {
            throw httpError(
                "The AI did not return valid quiz questions. Please try again.",
                502
            );
        }

        const quiz = await Quiz.create({
            userId: req.user._id,
            documentId: document._id,
            title: `${document.title} - AI Quiz`,
            questions: generatedQuestions.map(item => ({
                question: item.question,
                options: item.options,
                correctAnswer: item.correctAnswer,
                explanation: item.explanation || "",
                difficulty: item.difficulty || "medium"
            })),
            userAnswers: [],
            score: 0,
            totalQuestions: generatedQuestions.length,
            completedAt: null
        });

        res.status(201).json({
            success: true,
            count: quiz.questions.length,
            message: "AI quiz generated successfully",
            data: quiz
        });

    } catch (error) {

        console.error(
            "AI quiz generation error:",
            error
        );

        next(error);
    }
};


// ==================================================
// 3. GENERATE SUMMARY
// ==================================================

// @route POST /api/ai/generate-summary/:documentId
// @access Private

export const generateDocumentSummary = async (
    req,
    res,
    next
) => {

    try {

        const { documentId } = req.params;

        const document = await getUserDocument(
            documentId,
            req.user._id
        );

        const text = getDocumentText(document);

        console.log("Generating AI summary...");

        const summary = await generateSummary(text);

        // Keep it so the document page doesn't need to regenerate it
        document.summary = summary;
        await document.save();

        res.status(200).json({
            success: true,
            message: "Summary generated successfully",
            data: {
                documentId: document._id,
                title: document.title,
                summary
            }
        });

    } catch (error) {

        console.error(
            "AI summary generation error:",
            error
        );

        next(error);
    }
};


// ==================================================
// 4. CHAT
// ==================================================

// @route POST /api/ai/chat/:documentId
// @access Private

export const chatWithDocumentController = async (
    req,
    res,
    next
) => {

    try {

        const { documentId } = req.params;
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                error: "Please provide a message"
            });
        }

        const document = await getUserDocument(
            documentId,
            req.user._id
        );

        // Send only the most relevant parts of the document
        const relevant = findRelevantChunks(
            document.chunks,
            message,
            6
        );

        const text = (relevant.length > 0
            ? relevant
            : document.chunks.slice(0, 6)
        )
            .map((c) => c.content)
            .join("\n\n");

        // Find existing chat history
        let chatHistory = await ChatHistory.findOne({
            userId: req.user._id,
            documentId: document._id
        });

        if (!chatHistory) {

            chatHistory = await ChatHistory.create({
                userId: req.user._id,
                documentId: document._id,
                messages: []
            });
        }

        const answer = await chatWithDocument(
            text,
            chatHistory.messages,
            message
        );

        // Save user message
        chatHistory.messages.push({
            role: "user",
            content: message
        });

        // Save AI response
        chatHistory.messages.push({
            role: "assistant",
            content: answer
        });

        await chatHistory.save();

        res.status(200).json({
            success: true,
            data: {
                question: message,
                answer
            }
        });

    } catch (error) {

        console.error(
            "AI chat error:",
            error
        );

        next(error);
    }
};


// ==================================================
// 5. EXPLAIN CONCEPT
// ==================================================

// @route POST /api/ai/explain-concept/:documentId
// @access Private

export const explainDocumentConcept = async (
    req,
    res,
    next
) => {

    try {

        const { documentId } = req.params;
        const { concept } = req.body;

        if (!concept || !concept.trim()) {
            return res.status(400).json({
                success: false,
                error: "Please provide a concept"
            });
        }

        const document = await getUserDocument(
            documentId,
            req.user._id
        );

        const text = getDocumentText(document);

        console.log(
            `Explaining concept: ${concept}`
        );

        const explanation = await explainConcept(
            text,
            concept
        );

        res.status(200).json({
            success: true,
            data: {
                concept,
                explanation
            }
        });

    } catch (error) {

        console.error(
            "AI concept explanation error:",
            error
        );

        next(error);
    }
};


// ==================================================
// 6. CHAT HISTORY
// ==================================================

// @route GET /api/ai/chat-history/:documentId
// @access Private

export const getChatHistory = async (req, res, next) => {

    try {

        const chatHistory = await ChatHistory.findOne({
            userId: req.user._id,
            documentId: req.params.documentId
        });

        res.status(200).json({
            success: true,
            data: chatHistory
                ? chatHistory.messages.map((m) => ({
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp
                }))
                : []
        });

    } catch (error) {
        next(error);
    }
};
