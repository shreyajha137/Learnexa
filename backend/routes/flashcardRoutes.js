import express from 'express';

import {
  getFlashcards,
  getAllFlashcardSets,
  reviewFlashcard,
  toggleStarFlashcard,
  deleteFlashcardSet,
  createFlashcard
} from '../controllers/flashController.js';

import protect from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// STATIC routes first
router.post('/create', createFlashcard);

router.get('/', getAllFlashcardSets);

// DYNAMIC routes after static routes
router.get('/:documentId', getFlashcards);

router.post('/:cardId/review', reviewFlashcard);

router.put('/:cardId/star', toggleStarFlashcard);

router.delete('/:documentId', deleteFlashcardSet);

export default router;