import axiosInstance from "../utils/axiosinstance";
import { API_PATHS } from "../utils/apiPaths";

const request = async (fn, fallback) => {
  try {
    const response = await fn();
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: fallback };
  }
};

const generateFlashcards = (documentId) =>
  request(
    () => axiosInstance.post(API_PATHS.AI.GENERATE_FLASHCARDS(documentId)),
    "Failed to generate flashcards"
  );

const generateQuiz = (documentId, numQuestions = 10) =>
  request(
    () =>
      axiosInstance.post(API_PATHS.AI.GENERATE_QUIZ(documentId), {
        numQuestions,
      }),
    "Failed to generate quiz"
  );

const generateSummary = (documentId) =>
  request(
    () => axiosInstance.post(API_PATHS.AI.GENERATE_SUMMARY(documentId)),
    "Failed to generate summary"
  );

const chat = (documentId, message) =>
  request(
    () => axiosInstance.post(API_PATHS.AI.CHAT(documentId), { message }),
    "Failed to send message"
  );

const getChatHistory = (documentId) =>
  request(
    () => axiosInstance.get(API_PATHS.AI.GET_CHAT_HISTORY(documentId)),
    "Failed to fetch chat history"
  );

const explainConcept = (documentId, concept) =>
  request(
    () =>
      axiosInstance.post(API_PATHS.AI.EXPLAIN_CONCEPT(documentId), {
        concept,
      }),
    "Failed to explain concept"
  );

const aiService = {
  generateFlashcards,
  generateQuiz,
  generateSummary,
  chat,
  getChatHistory,
  explainConcept,
};

export default aiService;
