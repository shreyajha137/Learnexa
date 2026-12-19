import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import aiService from "../../services/aiService";
import documentService from "../../services/DocumentService";
import getErrorMessage from "../../utils/getErrorMessage";
import Markdown from "../../components/common/Markdown";
import Spinner from "../../components/common/Spinner";

const SUGGESTIONS = [
  "Give me the key points of this document",
  "What are the most important terms I should know?",
  "Explain the main idea in simple words",
];

const ChatPage = () => {
  const { id } = useParams();

  const [doc, setDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [document, history] = await Promise.all([
          documentService.getDocumentById(id),
          aiService.getChatHistory(id),
        ]);
        setDoc(document);
        setMessages(history.data || []);
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to load chat"));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || sending) return;

    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    setSending(true);

    try {
      const res = await aiService.chat(id, message);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.answer },
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to get an answer"));
      // Remove the unanswered message and put the text back for a retry
      setMessages((prev) => prev.slice(0, -1));
      setInput(message);
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Spinner label="Loading chat..." />;

  return (
    <div className="h-[calc(100vh-57px)] md:h-screen flex flex-col bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <Link
          to={`/documents/${id}`}
          className="text-indigo-600 hover:underline text-sm"
        >
          ← Back to document
        </Link>
        <h1 className="text-xl font-bold text-gray-800 mt-1 truncate">
          💬 Chat · {doc?.title}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-10">
              <div className="text-5xl mb-3">🤖</div>
              <p className="text-gray-600 mb-5">
                Ask anything about this document.
              </p>
              <div className="flex flex-col items-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:border-indigo-400 hover:text-indigo-600"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white whitespace-pre-wrap"
                    : "bg-white border border-gray-200"
                }`}
              >
                {m.role === "user" ? m.content : <Markdown>{m.content}</Markdown>}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 text-gray-400 animate-pulse">
                Thinking...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="bg-white border-t border-gray-200 px-4 sm:px-6 py-4"
      >
        <div className="max-w-3xl mx-auto flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about this document..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatPage;
