import Document from '../models/Document.js';
import Flashcard from '../models/Flashcard.js';
import Quiz from '../models/Quiz.js';
import ChatHistory from '../models/ChatHistory.js';
import { extractTextFromPDF } from '../utils/pdfParser.js';
import { chunkText } from '../utils/textChunker.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '../uploads/documents');

// @desc Upload PDF document
// @route POST /api/documents/upload
// @access Private

export const uploadDocument = async (req, res, next) => {
  try {
    const { title } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a PDF document',
      });
    }

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a document title',
      });
    }

    const baseUrl =
      process.env.SERVER_URL || `http://localhost:${process.env.PORT || 8000}`;
    const fileUrl = `${baseUrl}/uploads/documents/${req.file.filename}`;

    const document = await Document.create({
      userId: req.user._id,
      title,
      fileName: req.file.originalname,
      filePath: fileUrl,
      fileSize: req.file.size,
      status: 'processing',
    });

    // Process PDF in background
    processPDF(document._id, req.file.path).catch((err) => {
      console.error('PDF processing error:', err);
    });

    res.status(201).json({
      success: true,
      data: document,
      message: 'Document uploaded successfully. Processing in progress...',
    });
  } catch (error) {
    // Remove uploaded file if database save fails
    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    next(error);
  }
};

// Background PDF processing
const processPDF = async (documentId, filePath) => {
  try {
    const { text, numPages, pages } = await extractTextFromPDF(filePath);

    if (!text || !text.trim()) {
      throw new Error(
        'No readable text found (the PDF may be a scanned image)'
      );
    }

    // Chunk page by page so every chunk keeps its real page number
    const chunks = [];
    for (const page of pages) {
      for (const chunk of chunkText(page.text, 500, 50)) {
        chunks.push({
          content: chunk.content,
          pageNumber: page.num,
          chunkIndex: chunks.length,
        });
      }
    }

    await Document.findByIdAndUpdate(documentId, {
      extractedText: text,
      numPages,
      chunks,
      status: 'ready',
    });

    console.log(`Document ${documentId} processed successfully`);
  } catch (error) {
    console.error(`Error processing document ${documentId}:`, error);

    await Document.findByIdAndUpdate(documentId, {
      status: 'failed',
    });
  }
};

// @desc Get all user documents
// @route GET /api/documents
// @access Private

export const getDocuments = async (req, res, next) => {
  try {
    const documents = await Document.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.user._id),
        },
      },
      {
        $lookup: {
          from: 'flashcards',
          localField: '_id',
          foreignField: 'documentId',
          as: 'flashcardSets',
        },
      },
      {
        $lookup: {
          from: 'quizzes',
          localField: '_id',
          foreignField: 'documentId',
          as: 'quizzes',
        },
      },
      {
        $addFields: {
          flashcardCount: { $size: '$flashcardSets' },
          quizCount: { $size: '$quizzes' },
        },
      },
      {
        $project: {
          extractedText: 0,
          chunks: 0,
          flashcardSets: 0,
          quizzes: 0,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
    ]);

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get single document
// @route GET /api/documents/:id
// @access Private

export const getDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found',
      });
    }

    const flashcardCount = await Flashcard.countDocuments({
      documentId: document._id,
      userId: req.user._id,
    });

    const quizCount = await Quiz.countDocuments({
      documentId: document._id,
      userId: req.user._id,
    });

    document.lastAccessed = Date.now();
    await document.save();

    const documentData = document.toObject();
    delete documentData.extractedText;
    delete documentData.chunks;
    documentData.flashcardCount = flashcardCount;
    documentData.quizCount = quizCount;

    res.status(200).json({
      success: true,
      data: documentData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Delete document
// @route DELETE /api/documents/:id
// @access Private

export const deleteDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found',
      });
    }

    // Delete related flashcards and quizzes
    await Flashcard.deleteMany({
      documentId: document._id,
      userId: req.user._id,
    });

    await Quiz.deleteMany({
      documentId: document._id,
      userId: req.user._id,
    });

    // Delete uploaded file from disk
    const fileName = document.filePath.split('/uploads/documents/')[1];

    if (fileName) {
      await fs
        .unlink(path.join(UPLOAD_DIR, path.basename(fileName)))
        .catch(() => {});
    }

    // Chat history is tied to the document as well
    await ChatHistory.deleteMany({
      documentId: document._id,
      userId: req.user._id,
    });

    await document.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc Update document title
// @route PUT /api/documents/:id
// @access Private

export const updateDocument = async (req, res, next) => {
  try {
    const { title } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Please provide a title',
      });
    }

    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found',
      });
    }

    document.title = title.trim();

    await document.save();

    res.status(200).json({
      success: true,
      data: document,
      message: 'Document updated successfully',
    });
  } catch (error) {
    next(error);
  }
};