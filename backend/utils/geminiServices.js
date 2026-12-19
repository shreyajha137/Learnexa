import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

// Safety cap on how much study material is sent in one request
const MAX_CHARS = Number(process.env.MAX_AI_CHARS) || 150000;

const limit = (text) =>
    text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;

// Models sometimes wrap JSON in ```json fences even in JSON mode
const parseJSON = (raw) => {
    const cleaned = String(raw ?? "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

    try {
        return JSON.parse(cleaned);
    } catch {
        throw new Error(
            "The AI returned an invalid response. Please try again."
        );
    }
};

const FALLBACK_MODEL =
    process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The SDK puts Google's JSON error body inside error.message
const readGeminiError = (error) => {
    try {
        const body = JSON.parse(error.message);
        return { code: body.error?.code, message: body.error?.message };
    } catch {
        return { code: error.status, message: error.message };
    }
};

const generate = async (prompt, { json = false } = {}) => {
    // Try the main model, then the backup model
    const models = [...new Set([MODEL, FALLBACK_MODEL])];

    for (const model of models) {
        // Retry temporary errors (overload / rate limit) with a growing delay
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                const response = await ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: {
                        temperature: 0.4,
                        ...(json && { responseMimeType: "application/json" }),
                    },
                });

                if (!response.text) {
                    throw new Error("The AI returned an empty response.");
                }

                return response.text;
            } catch (error) {
                const { code, message } = readGeminiError(error);
                console.error(
                    `Gemini error (${model}, attempt ${attempt + 1}): ${code} ${message}`
                );

                const temporary = [429, 500, 503].includes(code);

                if (!temporary) {
                    // Bad key, bad request, etc. Retrying won't help.
                    const err = new Error(
                        code === 400 || code === 403
                            ? "Gemini API key is missing or invalid. Check GEMINI_API_KEY in backend/.env"
                            : message || "AI request failed"
                    );
                    err.statusCode = 502;
                    throw err;
                }

                await sleep(1000 * 2 ** attempt); // 1s, 2s, 4s
            }
        }
    }

    const err = new Error(
        "The AI service is busy right now. Please try again in a minute."
    );
    err.statusCode = 503;
    throw err;
};


// Generate flashcards
export const generateFlashcards = async (text, count = 10) => {
    const prompt = `
You are an educational AI assistant.

Create ${count} high-quality flashcards from the study material below.

Rules:
1. Questions must test understanding of the material.
2. Answers must be based ONLY on the provided material.
3. Do not invent information.
4. Keep answers concise but useful.
5. Assign difficulty as easy, medium, or hard.
6. Return ONLY valid JSON.

Required JSON format:

[
    {
        "question": "Question here",
        "answer": "Answer here",
        "difficulty": "easy"
    }
]

Study material:
${limit(text)}
`;

    const cards = parseJSON(await generate(prompt, { json: true }));

    return (Array.isArray(cards) ? cards : [])
        .filter((c) => c?.question && c?.answer)
        .map((c) => ({
            question: String(c.question),
            answer: String(c.answer),
            difficulty: ["easy", "medium", "hard"].includes(c.difficulty)
                ? c.difficulty
                : "medium",
        }));
};


// Generate quiz
export const generateQuiz = async (
    text,
    numberOfQuestions = 10
) => {
    const prompt = `
You are an educational AI assistant.

Create ${numberOfQuestions} multiple-choice questions from the study material.

Rules:
1. Every question must have exactly 4 options.
2. There must be exactly one correct answer.
3. The correctAnswer must exactly match one of the options.
4. Include a short explanation.
5. Assign difficulty as easy, medium, or hard.
6. Use ONLY information from the provided study material.
7. Do not invent information.
8. Return ONLY valid JSON.

Required JSON format:

[
    {
        "question": "Question here",
        "options": [
            "Option A",
            "Option B",
            "Option C",
            "Option D"
        ],
        "correctAnswer": "Option A",
        "explanation": "Explanation here",
        "difficulty": "medium"
    }
]

Study material:
${limit(text)}
`;

    const questions = parseJSON(await generate(prompt, { json: true }));

    // Drop malformed questions instead of failing the whole quiz on save
    return (Array.isArray(questions) ? questions : []).filter(
        (q) =>
            q?.question &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            q.options.includes(q.correctAnswer)
    ).map((q) => ({
        ...q,
        difficulty: ["easy", "medium", "hard"].includes(q.difficulty)
            ? q.difficulty
            : "medium",
    }));
};


// Generate summary
export const generateSummary = async (text) => {
    const prompt = `
You are an educational AI assistant.

Summarize the following study material.

Rules:
1. Cover the important concepts.
2. Use simple and clear language.
3. Do not invent information.
4. Organize the summary with Markdown headings and bullet points where useful.
5. Return ONLY the summary text.

Study material:
${limit(text)}
`;

    return generate(prompt);
};


// Chat with document
// `text` should already be the most relevant parts of the document
export const chatWithDocument = async (
    text,
    conversation,
    question
) => {
    // Only the last few turns are needed for context
    const previousMessages = conversation
        .slice(-10)
        .map((message) => `${message.role}: ${message.content}`)
        .join("\n");

    const prompt = `
You are Learnexa, an AI study assistant.

Answer the user's question using ONLY the provided study material.
Format the answer in Markdown.

If the answer cannot be found in the study material, clearly say that the information is not available in the document.

Study material:
${limit(text)}

Previous conversation:
${previousMessages}

User question:
${question}
`;

    return generate(prompt);
};


// Explain a concept
export const explainConcept = async (
    text,
    concept
) => {
    const prompt = `
You are an educational AI assistant.

Explain the concept "${concept}" using the study material below.

Give:
1. A simple definition
2. A detailed explanation
3. A simple example
4. Important points to remember

Use ONLY information supported by the study material.
Format the answer in Markdown.

Study material:
${limit(text)}
`;

    return generate(prompt);
};