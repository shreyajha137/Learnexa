Learnexa — AI Learning Assistant (MERN + Gemini AI)

Learnexa is a full-stack AI-powered learning platform that transforms study materials into interactive learning experiences.
It allows users to upload PDFs and instantly generate summaries, flashcards, quizzes, and AI chat insights — all in one place.

Built using the MERN stack, styled with Tailwind CSS, and powered by Google Gemini AI, Learnexa helps students learn faster and smarter.

 Key Features:-

1. Authentication

- Secure user signup and login
- JWT-based authentication and protected routes

2. Document Management

- Upload and manage study PDFs
- File size tracking and storage
- Embedded PDF viewer inside the app

3. AI Capabilities

- Context-aware AI chat about documents
- One-click document summaries
- Concept explanations from document content

4. Smart Study Tools

- Auto-generated flashcards with flip animation
- AI-generated quizzes with configurable questions
- Detailed quiz results with explanations

5. Progress Tracking

- Dashboard with learning statistics
- Recent activity tracking
- Analytics for quizzes and documents

6. Productivity Features

- Favorites system for flashcards
- Fully responsive UI with Tailwind CSS

---
 Tech Stack:-

Frontend

- React (Vite)
- Tailwind CSS
- Context API
- Axios

Backend

- Node.js
- Express.js
- MongoDB (Mongoose)
- REST APIs

AI Integration

- Google Gemini AI

---

Project Structure:

learnexa
 ├── backend
 │    ├── controllers
 │    ├── models
 │    ├── routes
 │    └── config
 ├── frontend
 │    ├── src
 │    ├── public
 │    └── vite.config.js
 ├── README.md
 └── .gitignore

---

 Installation & Setup

1️. Clone the repository

git clone https://github.com/shreyajha137/learnexa.git
cd learnexa

---

2️. Backend setup

cd backend
npm install

Create ".env" file:

PORT=5000
MONGO_URI=your_mongodb_connection
JWT_SECRET=your_secret
GEMINI_API_KEY=your_api_key

Run backend:

npm run dev

---

3️. Frontend setup

cd frontend
npm install
npm run dev

---

Future Improvements:

- AI study recommendations
- Real-time collaboration
- Cloud deployment
- Advanced analytics dashboard