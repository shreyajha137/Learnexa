import express from 'express';

import {
    getAllQuizzes,
    getQuizzes,
    getQuizById,
    submitQuiz,
    getQuizResults,
    deleteQuiz
} from '../controllers/quizController.js';

import protect from '../middleware/auth.js';

const router = express.Router();

// All quiz routes are protected
router.use(protect);

// Get all quizzes of the user
router.get('/', getAllQuizzes);

// Get a single quiz
router.get('/quiz/:id', getQuizById);

// Get all quizzes for a document
router.get('/:documentId', getQuizzes);

// Submit quiz
router.post('/:id/submit', submitQuiz);

// Get quiz results
router.get('/:id/results', getQuizResults);

// Delete quiz
router.delete('/:id', deleteQuiz);

export default router;