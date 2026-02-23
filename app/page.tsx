"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { format, isToday } from "date-fns";
import { useUser, SignInButton, UserButton } from "@clerk/nextjs";

type ConvexUser = {
  _id: string;
  name: string;
  image?: string | null;
  clerkId?: string;
  lastSeen?: number;
  lastMessage?: { body: string, _creationTime: number } | null;
};

export default function Page() {
  // ==========================================
  // 1. ALL HOOKS MUST BE CALLED FIRST
  // ==========================================
  const { user, isLoaded, isSignedIn } = useUser(); // Strict Clerk auth states
  const { isAuthenticated, isLoading } = useConvexAuth(); // Strict Convex auth states
  const [myConvexId, setMyConvexId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [activeUser, setActiveUser] = useState<ConvexUser | null>(null);
  const [showSidebar, setShowSidebar] = useState(true); // mobile: show sidebar by default

  const upsertUser = useMutation(api.users.store as any);
  
  // The "Skip" Trick: Only run query if Convex is authenticated
  const othersQuery = useQuery(
    api.users.getConversations as any, 
    isAuthenticated ? undefined : "skip"
  );

  // Get (or create) my Convex user ID by calling the store mutation
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const id = await upsertUser({
          clerkId: user.id,
          email: user.primaryEmailAddress?.emailAddress ?? "",
          image: user.imageUrl ?? "",
          name: user.fullName ?? "Anonymous",
        });
        if (typeof id === "string") setMyConvexId(id);
      } catch (e) {
        console.error("Failed to upsert user", e);
      }
    })();
  }, [user, upsertUser]);

  const others: ConvexUser[] = (othersQuery || []) as ConvexUser[];
  
  const filtered = useMemo(() => {
    if (!filter) return others;
    return others.filter((u) => u.name?.toLowerCase().includes(filter.toLowerCase()));
  }, [others, filter]);

  // Compute conversationId when we have myConvexId and an active user
  const conversationId = useMemo(() => {
    if (!myConvexId || !activeUser) return null;
    return [myConvexId, activeUser._id].sort().join("_");
  }, [myConvexId, activeUser]);

  // Presence: Update my lastSeen every 30 seconds while authenticated
  const updatePresence = useMutation(api.users.updatePresence);

  useEffect(() => {
    if (!isAuthenticated) return;
    // Update presence immediately on load
    updatePresence();
    // Then every 30 seconds
    const interval = setInterval(() => updatePresence(), 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, updatePresence]);

  // ==========================================
  // 2. EARLY RETURNS (STRICT ORDER PREVENTS ERRORS)
  // ==========================================

  // A. Check if Clerk is still loading
  if (!isLoaded) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
        <span className="loading loading-spinner loading-md text-blue-600"></span>
        <div className="font-mono text-sm text-gray-500">Loading session...</div>
      </div>
    );
  }

  // B. The missing Login Wall (Triggered ONLY if Clerk says you aren't signed in)
  if (!isSignedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 font-sans p-4">
        <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">System Login</h1>
            <p className="mt-2 text-sm text-gray-500">Authentication required to access the network.</p>
          </div>
          <div className="w-full border-t border-gray-100"></div>
          <SignInButton mode="modal">
            <button className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700">
              Authenticate via Clerk
            </button>
          </SignInButton>
        </div>
      </div>
    );
  }

  // C. Check if Convex is still establishing its connection (This is separate from Clerk's loading state)
  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
        <span className="loading loading-spinner loading-md text-blue-600"></span>
        <div className="font-mono text-sm text-gray-500">Connecting to database...</div>
      </div>
    );
  }

  // ==========================================
  // 3. MAIN RENDER
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-100 p-0 md:p-6 text-sm font-sans text-gray-900">
      {/* Centered, framed main layout for structural style */}
      <div className="mx-auto flex h-[100dvh] md:h-[calc(100vh-3rem)] max-w-6xl overflow-hidden md:rounded-lg border-0 md:border border-gray-300 bg-white md:shadow-sm">
        
        {/* Sidebar Container */}
        <div className={`w-full md:w-80 flex-col border-r border-gray-200 bg-gray-50 ${showSidebar ? "flex" : "hidden md:flex"}`}>
          <Sidebar
            others={others}
            filtered={filtered}
            filter={filter}
            setFilter={setFilter}
            onSelect={(u) => {
              setActiveUser(u);
              setShowSidebar(false); // Auto-hide sidebar on mobile after selection
            }}
            emptyLabelNoUsers="No conversations yet"
            emptyLabelNoResults="No search results"
          />
        </div>

        {/* Chat Area Container */}
        <div className={`w-full flex-1 flex-col bg-white ${showSidebar ? "hidden md:flex" : "flex"}`}>
          <ChatArea
            conversationId={conversationId}
            activeUser={activeUser}
            onBack={() => setShowSidebar(true)}
            myConvexId={myConvexId}
          />
        </div>

      </div>
    </div>
  );
}

// ==========================================
// SIDEBAR COMPONENT
// ==========================================
function Sidebar({
  others,
  filtered,
  filter,
  setFilter,
  onSelect,
  emptyLabelNoUsers,
  emptyLabelNoResults,
}: {
  others: ConvexUser[];
  filtered: ConvexUser[];
  filter: string;
  setFilter: (s: string) => void;
  onSelect: (u: ConvexUser) => void;
  emptyLabelNoUsers: string;
  emptyLabelNoResults: string;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Sidebar Header & Search */}
      <div className="border-b border-gray-200 p-3">
        <h2 className="mb-3 px-1 font-semibold text-gray-800">Messages</h2>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search users..."
          className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* User List */}
      <div className="flex-1 overflow-auto p-2">
        {!others ? (
          // DAISYUI SKELETON LOADERS FOR USERS
          <div className="space-y-3 p-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex w-full items-center gap-3 rounded-md px-2 py-1">
                <div className="skeleton h-9 w-9 shrink-0 rounded bg-gray-200"></div>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="skeleton h-3 w-24 bg-gray-200"></div>
                  <div className="skeleton h-2 w-16 bg-gray-200"></div>
                </div>
              </div>
            ))}
          </div>
        ) : others.length === 0 ? (
          <div className="mt-8 text-center text-gray-400">{emptyLabelNoUsers}</div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 text-center text-gray-400">{emptyLabelNoResults}</div>
        ) : (
          <ul className="space-y-1">
            {/* ... keep your existing filtered.map() code here ... */}
            {filtered.map((u) => (
              <li key={u._id}>
                <button
                  onClick={() => onSelect(u)}
                  className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-gray-200"
                >
                  <div className="relative shrink-0">
                    <img src={u.image ?? "/placeholder.png"} className="h-9 w-9 rounded object-cover" />
                    {/* If lastSeen is within 60s, show green dot */}
                    {u.lastSeen && Date.now() - u.lastSeen < 60000 && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500"></span>
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden leading-tight">
                    <div className="flex justify-between items-baseline">
                      <div className="truncate font-medium text-gray-900">{u.name}</div>
                      {/* Dynamic Timestamp from the last message */}
                      <div className="text-[10px] text-gray-400 shrink-0 ml-2">
                        {u.lastMessage ? formatTimestamp(u.lastMessage._creationTime) : ""}
                      </div>
                    </div>
                    {/* The Message Preview */}
                    <div className="mt-0.5 truncate text-xs text-gray-500">
                      {u.lastMessage ? u.lastMessage.body : "No messages yet"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Sidebar Footer (User Account) */}
      <div className="border-t border-gray-200 bg-gray-100 p-3">
        <div className="flex items-center gap-3 px-1">
           <UserButton />
           <span className="text-sm font-medium text-gray-700">My Account</span>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// CHAT AREA COMPONENT
// ==========================================
function ChatArea({
  conversationId,
  activeUser,
  onBack,
  myConvexId,
}: {
  conversationId: string | null;
  activeUser: ConvexUser | null;
  onBack: () => void;
  myConvexId: string | null;
}) {
  const messages = useQuery(
    (api as any).messages?.list as any, 
    conversationId ? { conversationId } : "skip"
  ) as any[] | null;
  const send = useMutation((api as any).messages?.send as any);

  const [text, setText] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newCount, setNewCount] = useState(0);

  // Track scroll position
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

  // When messages change, auto-scroll or show new messages indicator
  useEffect(() => {
    if (!messages) return;
    if (isAtBottom) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      setNewCount(0);
    } else {
      setNewCount((c) => c + 1);
    }
  }, [messages, isAtBottom]);

  const doSend = async () => {
    if (!text.trim() || !conversationId) return;
    try {
      await send({ body: text.trim(), conversationId });
      setText("");
      setIsAtBottom(true);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {
      console.error(e);
    }
  };

  // Empty State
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
      {/* Chat Header */}
      <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
        <div className="md:hidden">
          <button className="rounded bg-gray-100 px-3 py-1 text-sm font-medium hover:bg-gray-200" onClick={onBack}>
            ← Back
          </button>
        </div>
        <img
          src={activeUser?.image ?? "/placeholder-avatar.png"}
          alt={activeUser?.name ?? ""}
          className="h-10 w-10 rounded bg-gray-200 object-cover"
        />
        <div className="font-semibold text-gray-900">{activeUser?.name}</div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-auto bg-gray-50 p-4" ref={containerRef}>
        {/* 1. Handle Loading/Null state with DaisyUI Skeletons */}
        {!messages ? (
          <div className="space-y-4">
            <div className="flex justify-start">
              <div className="skeleton h-12 w-48 rounded-lg bg-gray-200"></div>
            </div>
            <div className="flex justify-end">
              <div className="skeleton h-16 w-64 rounded-lg bg-blue-100"></div>
            </div>
            <div className="flex justify-start">
              <div className="skeleton h-10 w-32 rounded-lg bg-gray-200"></div>
            </div>
          </div>
        ) : messages.length === 0 ? (
          /* 2. Handle Empty state */
          <div className="mt-10 text-center text-gray-400">No messages in this conversation.</div>
        ) : (
          /* 3. Render Messages safely */
          <div className="space-y-4">
            {messages.map((m: any) => {
              const mine = m.senderId === myConvexId;
              return (
                <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[75%] rounded-lg px-4 py-2 shadow-sm ${mine ? "bg-blue-600 text-white" : "border border-gray-200 bg-white text-gray-900"}`}>
                    <div className="whitespace-pre-wrap">{m.body}</div>
                    <div className={`mt-1 text-right text-[10px] ${mine ? "text-blue-200" : "text-gray-400"}`}>
                      {formatTimestamp(m._creationTime)}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Invisible div to anchor the auto-scroll */}
            <div ref={endRef} className="h-1" />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="relative border-t border-gray-200 bg-white p-3">
        {/* Floating New Message Badge */}
        {newCount > 0 && !isAtBottom && (
          <div className="absolute left-0 right-0 top-[-40px] flex justify-center">
            <button
              className="rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white shadow-md transition hover:bg-blue-700"
              onClick={() => {
                endRef.current?.scrollIntoView({ behavior: "smooth" });
                setNewCount(0);
                setIsAtBottom(true);
              }}
            >
              New messages ({newCount} ↓)
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                doSend();
              }
            }}
            placeholder="Type your message..."
            className="flex-1 rounded border border-gray-300 bg-gray-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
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
  );
}

// ==========================================
// UTILITIES
// ==========================================
function timeAgo(ts: number) {
  const d = new Date(ts);
  return format(d, "MMM d, h:mm a");
}

function formatTimestamp(ts?: number) {
  if (!ts) return "";
  const d = new Date(ts);
  
  if (isToday(d)) {
    return format(d, "h:mm a");
  }
  
  const currentYear = new Date().getFullYear();
  if (d.getFullYear() !== currentYear) {
    return format(d, "MMM d, yyyy, h:mm a"); 
  }
  
  return format(d, "MMM d, h:mm a"); 
}