import Flashcard from '../models/Flashcard.js';
import Document from '../models/Document.js';

// One Flashcard document = one SET of cards for a document (cards[] subdocs).

// @route GET /api/flashcards
// All flashcard sets of the logged-in user, with progress counters
export const getAllFlashcardSets = async (req, res, next) => {
  try {
    const sets = await Flashcard.find({ userId: req.user._id })
      .populate('documentId', 'title')
      .sort({ updatedAt: -1 });

    const data = sets
      .filter((set) => set.documentId) // document might have been deleted
      .map((set) => ({
        id: set._id,
        documentId: set.documentId._id,
        title: set.documentId.title,
        count: set.cards.length,
        reviewedCount: set.cards.filter((c) => c.reviewCount > 0).length,
        starredCount: set.cards.filter((c) => c.isStarred).length,
        updatedAt: set.updatedAt,
      }));

    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/flashcards/:documentId
// The set for one document (data is null when nothing was generated yet)
export const getFlashcards = async (req, res, next) => {
  try {
    const set = await Flashcard.findOne({
      documentId: req.params.documentId,
      userId: req.user._id,
    }).populate('documentId', 'title');

    if (!set) {
      return res.status(200).json({ success: true, data: null });
    }

    res.status(200).json({
      success: true,
      data: {
        id: set._id,
        documentId: set.documentId?._id,
        title: set.documentId?.title,
        cards: set.cards,
        updatedAt: set.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const findCard = async (cardId, userId) => {
  const set = await Flashcard.findOne({ 'cards._id': cardId, userId });
  return { set, card: set ? set.cards.id(cardId) : null };
};

// @route POST /api/flashcards/:cardId/review
export const reviewFlashcard = async (req, res, next) => {
  try {
    const { set, card } = await findCard(req.params.cardId, req.user._id);

    if (!card) {
      return res.status(404).json({ success: false, error: 'Flashcard not found' });
    }

    card.reviewCount += 1;
    card.lastReviewed = new Date();
    await set.save();

    res.status(200).json({
      success: true,
      data: card,
      message: 'Flashcard marked as reviewed',
    });
  } catch (error) {
    next(error);
  }
};

// @route PUT /api/flashcards/:cardId/star
export const toggleStarFlashcard = async (req, res, next) => {
  try {
    const { set, card } = await findCard(req.params.cardId, req.user._id);

    if (!card) {
      return res.status(404).json({ success: false, error: 'Flashcard not found' });
    }

    card.isStarred = !card.isStarred;
    await set.save();

    res.status(200).json({
      success: true,
      data: card,
      message: card.isStarred ? 'Flashcard starred' : 'Flashcard unstarred',
    });
  } catch (error) {
    next(error);
  }
};

// @route DELETE /api/flashcards/:documentId
export const deleteFlashcardSet = async (req, res, next) => {
  try {
    await Flashcard.deleteMany({
      documentId: req.params.documentId,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Flashcard set deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @route POST /api/flashcards/create
// Add one manual card to a document's set (creates the set if needed)
export const createFlashcard = async (req, res, next) => {
  try {
    const { documentId, question, answer } = req.body;

    if (!question?.trim() || !answer?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Question and answer are required',
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    let set = await Flashcard.findOne({ documentId, userId: req.user._id });
    if (!set) {
      set = new Flashcard({ userId: req.user._id, documentId, cards: [] });
    }

    set.cards.push({ question: question.trim(), answer: answer.trim() });
    await set.save();

    res.status(201).json({ success: true, data: set });
  } catch (error) {
    next(error);
  }
};
