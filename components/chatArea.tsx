import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { formatTimestamp } from "./timeFormat";

export default function ChatArea({ conversationId, activeUser, onBack, myConvexId }: any) {
  // queries and mutations
  const messages = useQuery(api.messages.list as any, conversationId ? { conversationId } : "skip") as any[] | null;
  const send = useMutation(api.messages.send as any);
  const setTyping = useMutation(api.users.setTyping as any);
  const markRead = useMutation(api.messages.markRead as any);
  const softDelete = useMutation(api.messages.softDelete as any);

  // local state
  const [text, setText] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newCount, setNewCount] = useState(0);

  // mark messages as read
  useEffect(() => {
    if (conversationId) {
      markRead({ conversationId }).catch(console.error);
    }
  }, [conversationId, messages, markRead]);

  // handle scroll position tracking
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
      setIsAtBottom(atBottom);
      if (atBottom) setNewCount(0);
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // auto-scroll to bottom on new messages
  useEffect(() => {
    if (!messages) return;
    if (isAtBottom) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      setNewCount(0);
    } else {
      setNewCount((c) => c + 1);
    }
  }, [messages, isAtBottom]);

  // typing indicator logic
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setTyping({ conversationId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping({ conversationId: null });
    }, 2000);
  };

  // send message handler
  const doSend = async () => {
    if (!text.trim() || !conversationId) return;
    try {
      await send({ body: text.trim(), conversationId });
      setText("");
      setTyping({ conversationId: null });
      setIsAtBottom(true);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {
      console.error(e);
    }
  };

  // empty state if no chat selected
  if (!conversationId) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gray-50">
        <div className="rounded border border-gray-200 bg-white px-6 py-4 text-center shadow-sm">
          <p className="font-medium text-gray-600">Select a conversation</p>
          <p className="mt-1 text-xs text-gray-400">Choose a user from the sidebar to start chatting.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col">
      {/* chat header */}
      <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
        <div className="md:hidden">
          <button className="rounded bg-gray-100 px-3 py-1 text-sm font-medium" onClick={onBack}>← Back</button>
        </div>
        <img src={activeUser?.image ?? "/placeholder-avatar.png"} className="h-10 w-10 rounded bg-gray-200 object-cover" />
        <div className="font-semibold text-gray-900">{activeUser?.name}</div>
      </div>

      {/* message list */}
      <div className="flex-1 overflow-auto bg-linear-to-b from-gray-50 to-gray-200 p-4" ref={containerRef}>
        {!messages ? (
          /* loading skeletons */
          <div className="space-y-4">
            <div className="flex justify-start"><div className="skeleton h-12 w-48 rounded-lg bg-gray-200"></div></div>
            <div className="flex justify-end"><div className="skeleton h-16 w-64 rounded-lg bg-blue-100"></div></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="mt-10 text-center text-gray-400">No messages in this conversation.</div>
        ) : (
          <div className="space-y-4">
            {messages.map((m: any) => {
              const mine = m.senderId === myConvexId;
              const isDeleted = m.isDeleted;

              return (
                <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`group relative max-w-[75%] rounded-lg px-4 py-2 shadow-sm ${
                    isDeleted 
                      ? "bg-gray-100 border border-gray-200 text-gray-500" 
                      : mine 
                        ? "bg-blue-600 text-white" 
                        : "border border-gray-200 bg-white text-gray-900"
                  }`}>
                    {isDeleted ? (
                      <div className="italic text-sm text-gray-400">🚫 This message was deleted</div>
                    ) : (
                      <div className="whitespace-pre-wrap">{m.body}</div>
                    )}

                    {/* message metadata & actions */}
                    <div className={`mt-1 flex items-center justify-end gap-3 text-[10px] ${mine && !isDeleted ? "text-blue-200" : "text-gray-400"}`}>
                      {mine && !isDeleted && (
                        <button 
                          onClick={() => softDelete({ messageId: m._id })}
                          className="hidden text-red-200 hover:text-red-100 group-hover:inline-block transition-colors"
                        >
                          Delete
                        </button>
                      )}
                      <span>{formatTimestamp(m._creationTime)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} className="h-1" />
          </div>
        )}
      </div>

      {/* message input area */}
      <div className="relative border-t border-gray-200 bg-linear-to-b from-gray-50 p-3">
        {/* scroll-to-bottom notification */}
        {newCount > 0 && !isAtBottom && (
          <div className="absolute left-0 right-0 top-[-40px] flex justify-center">
            <button 
              className="rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white shadow-md" 
              onClick={() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); setNewCount(0); setIsAtBottom(true); }}
            >
              New messages ({newCount} ↓)
            </button>
          </div>
        )}
        <div className="flex flex-col gap-1">
          {/* typing status */}
          {activeUser?.typingIn === conversationId && (
            <div className="px-1 text-[10px] italic text-gray-500 animate-pulse">{activeUser.name} is typing...</div>
          )}
          <div className="flex gap-2">
            <input 
              value={text} 
              onChange={handleInputChange} 
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); } }} 
              placeholder="Type your message..." 
              className="flex-1 rounded-md border border-gray-300 bg-slate-100 px-3 py-2 text-sm text-gray-900 placeholder-gray-500 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/10"
            />
            <button 
              className="rounded bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50" 
              onClick={doSend} 
              disabled={!text.trim()}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}