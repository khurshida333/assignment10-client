//client/src/components/ai/AiChatWidget.jsx
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { customerApi } from "../../lib/api-client.js";

const SUGGESTED_PROMPTS = [
  "What categories and stores are active?",
  "How do SSLCommerz and COD checkout work?",
  "How can I become a store manager?",
];

export function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Hi! I'm GreenBasket Assistant. Ask me about products, prices, stores, checkout/payment methods, or becoming a seller.",
    },
  ]);

  const chatMutation = useMutation({
    mutationFn: async (userText) => {
      const historyPayload = messages
        .slice(-8)
        .filter((m) => m.text && !m.isError)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await customerApi.sendAiChat({
        message: userText,
        history: historyPayload,
      });
      return res?.data?.reply ?? "No response received.";
    },
    onSuccess: (replyText) => {
      setMessages((prev) => [...prev, { role: "model", text: replyText }]);
    },
    onError: (err) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: err?.message || "Sorry, I could not reach the assistant right now.",
          isError: true,
        },
      ]);
    },
  });

  const sendMessage = (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || chatMutation.isPending) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    chatMutation.mutate(trimmed);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <section
          aria-label="GreenBasket AI Chat"
          className="flex h-[460px] w-[340px] flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl sm:w-[380px]"
        >
          <header className="flex items-center justify-between bg-emerald-800 px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-semibold">GreenBasket AI</h2>
              <p className="text-[11px] text-emerald-100">
                Store, catalog &amp; order assistant
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
              className="rounded-lg px-2 py-1 text-xs font-medium text-emerald-100 hover:bg-emerald-700 hover:text-white"
            >
              Close
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-emerald-50/40 p-3 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-700 text-white"
                      : msg.isError
                        ? "border border-rose-200 bg-rose-50 text-rose-900"
                        : "border border-emerald-100 bg-white text-slate-800 shadow-xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !chatMutation.isPending ? (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-slate-500">
                  Try asking:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-left text-[11px] text-emerald-900 hover:bg-emerald-100"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {chatMutation.isPending ? (
              <p className="text-xs italic text-slate-500">Thinking…</p>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-emerald-100 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about groceries, stores, orders…"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatMutation.isPending || !input.trim()}
              className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open GreenBasket AI Chat"
          className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-800"
        >
          <span>Ask AI</span>
        </button>
      )}
    </div>
  );
}

export default AiChatWidget;
