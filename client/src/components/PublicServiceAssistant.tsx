import { useState } from "react";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { trpc } from "@/lib/trpc";

type ChatMessage = { role: "user" | "assistant"; content: string };

const suggestions = [
  "I need rope access services",
  "I have a wind turbine project",
  "I need a project quotation",
];

export function PublicServiceAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Welcome to NEAS. I can help you identify the right service and prepare the details for a project enquiry. What are you planning?" },
  ]);
  const chat = trpc.publicSite.aiChat.useMutation({
    onSuccess: result => setMessages(current => [...current, { role: "assistant", content: result.answer }]),
    onError: error => setMessages(current => [...current, { role: "assistant", content: error.message || "The assistant is temporarily unavailable. Please use our project enquiry form or contact info@nextedge-access-solutions.com." }]),
  });

  const send = (value: string) => {
    const content = value.trim();
    if (!content || chat.isPending) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    chat.mutate({ messages: next.slice(-8) });
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section aria-label="NEAS AI Service Assistant" className="flex h-[min(620px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#dce7e4] bg-white text-[#132b34] shadow-[0_20px_60px_rgba(8,35,43,.28)]">
          <header className="flex items-center justify-between bg-[#102f39] px-4 py-4 text-white">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#b6ef3c] text-[#102f39]"><Sparkles size={19} /></span>
              <div><p className="font-semibold">NEAS Service Assistant</p><p className="text-xs text-[#c7d5d5]">Project and service enquiries</p></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-full p-2 hover:bg-white/10"><X size={19} /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f8f6] p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <p className={message.role === "user" ? "max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#102f39] px-3.5 py-3 text-sm leading-6 text-white" : "max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-[#e0e9e4] bg-white px-3.5 py-3 text-sm leading-6 text-[#314b52]"}>{message.content}</p>
              </div>
            ))}
            {chat.isPending && <p className="text-xs text-[#668087]" role="status">NEAS assistant is preparing a response…</p>}
            {messages.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{suggestions.map(item => <button key={item} type="button" onClick={() => send(item)} className="rounded-full border border-[#cbd9d4] bg-white px-3 py-2 text-left text-xs font-medium text-[#29464e] hover:border-[#78ad32]">{item}</button>)}</div>}
          </div>
          <form onSubmit={event => { event.preventDefault(); send(input); }} className="flex items-end gap-2 border-t border-[#e1e9e5] bg-white p-3">
            <label className="sr-only" htmlFor="neas-assistant-message">Your message</label>
            <textarea id="neas-assistant-message" value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(input); } }} maxLength={1200} rows={2} placeholder="Tell us about your project…" className="min-h-11 max-h-24 flex-1 resize-none rounded-xl border border-[#dce7e4] px-3 py-2.5 text-sm outline-none focus:border-[#78ad32]" />
            <button type="submit" disabled={!input.trim() || chat.isPending} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#b6ef3c] text-[#102f39] hover:bg-[#c4f45c] disabled:cursor-not-allowed disabled:opacity-50"><Send size={18} /></button>
          </form>
          <p className="bg-white px-4 pb-3 text-[10px] leading-4 text-[#71858a]">AI-generated guidance is preliminary. Safety, engineering, equipment suitability and quotations require NEAS staff review.</p>
        </section>
      )}
      <button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={open ? "Close NEAS assistant" : "Open NEAS AI Service Assistant"} className="inline-flex items-center gap-2 rounded-full bg-[#102f39] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_35px_rgba(8,35,43,.32)] transition hover:-translate-y-1 hover:bg-[#1a4650] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#b6ef3c]/40">
        {open ? <X size={18} /> : <MessageCircle size={18} />} {open ? "Close" : "Ask NEAS AI"}
      </button>
    </div>
  );
}
