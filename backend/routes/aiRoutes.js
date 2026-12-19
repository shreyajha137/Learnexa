import express from "express";

import {
    generateDocumentFlashcards,
    generateDocumentQuiz,
    generateDocumentSummary,
    chatWithDocumentController,
    explainDocumentConcept,
    getChatHistory
} from "../controllers/aiController.js";

import protect from "../middleware/auth.js";

const router = express.Router();

// All AI routes are protected
router.use(protect);


// Generate flashcards
router.post(
    "/generate-flashcards/:documentId",
    generateDocumentFlashcards
);


// Generate quiz
router.post(
    "/generate-quiz/:documentId",
    generateDocumentQuiz
);


// Generate summary
router.post(
    "/generate-summary/:documentId",
    generateDocumentSummary
);


// Chat with document
router.post(
    "/chat/:documentId",
    chatWithDocumentController
);


// Chat history
router.get(
    "/chat-history/:documentId",
    getChatHistory
);


// Explain concept
router.post(
    "/explain-concept/:documentId",
    explainDocumentConcept
);


export default router;