import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import LoginPage from "./pages/Auth/LoginPage";
import RegisterPage from "./pages/Auth/RegisterPage";
import NotFoundPage from "./pages/NotFoundPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import DocumentDetailPage from "./pages/Documents/DocumentDetailPage";
import FlashcardPage from "./pages/Flashcards/FlashcardPage";
import QuizTakePage from "./pages/Quizzes/QuizTakePage";
import ProfilePage from "./pages/profile/ProfilePage";
import FlashcardsListPage from "./pages/Flashcards/FlashcardsListPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DocumentListPage from "./pages/Documents/DocumentListPage";
import QuizResultPage from "./pages/Quizzes/QuizResultPage";
import QuizzesListPage from "./pages/Quizzes/QuizzesListPage";
import ChatPage from "./pages/Documents/ChatPage";
import AppLayout from "./components/layout/AppLayout";

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Root route */}
        <Route
    path="/"
    element={<Navigate to="/dashboard" replace />}
/>
        {/* Auth routes */}

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected route */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/documents" element={<DocumentListPage />} />
    <Route path="/documents/:id" element={<DocumentDetailPage />} />
    <Route path="/flashcards" element={<FlashcardsListPage />} />
    <Route path="/documents/:id/flashcards" element={<FlashcardPage />} />
    <Route path="/documents/:id/chat" element={<ChatPage />} />
    <Route path="/quizzes" element={<QuizzesListPage />} />
    <Route path="/quizzes/:quizId" element={<QuizTakePage />} />
    <Route path="/quizzes/:quizId/results" element={<QuizResultPage />} />
    <Route path="/profile" element={<ProfilePage />} />
  </Route>
</Route>


        {/* 404 route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
};

export default App;