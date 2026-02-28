"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser, SignInButton } from "@clerk/nextjs";

// component & hook imports
import Sidebar from "@/components/sideBar";
import ChatArea from "@/components/chatArea";
import { ConvexUser } from "@/components/types";
import { useChatSession } from "@/hooks/chatSession";

export default function Page() {
  const { isLoaded, isSignedIn } = useUser();
  const { isLoading } = useConvexAuth();
  
  // custom hook for auth sync & presence
  const { myConvexId, isAuthenticated } = useChatSession();

  // local ui state
  const [filter, setFilter] = useState("");
  const [activeUser, setActiveUser] = useState<ConvexUser | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  // fetch conversation list
  const othersQuery = useQuery(
    api.users.getConversations as any,
    isAuthenticated ? undefined : "skip"
  );

  const others = (othersQuery || []) as ConvexUser[];

  // search filtering logic
  const filtered = useMemo(() => {
    if (!filter) return others;
    return others.filter((u) => 
      u.name?.toLowerCase().includes(filter.toLowerCase())
    );
  }, [others, filter]);

  // generate unique room id
  const conversationId = useMemo(() => {
    if (!myConvexId || !activeUser) return null;
    return [myConvexId, activeUser._id].sort().join("_");
  }, [myConvexId, activeUser]);

  // sync active user with real-time query data
  const liveActiveUser = useMemo(() => {
    if (!activeUser) return null;
    return others.find((u) => u._id === activeUser._id) || activeUser;
  }, [activeUser, others]);

  // clerk loading state
  if (!isLoaded) return <LoadingState msg="Loading session..." />;
  
  // clerk login guard
  if (!isSignedIn) return <LoginState />;

  // convex connection guard
  if (isLoading || !isAuthenticated) return <LoadingState msg="Connecting..." />;

  return (
    <div className="min-h-screen bg-gray-100 p-0 md:p-6 text-sm">
      <div className="mx-auto flex h-dvh md:h-[calc(100vh-3rem)] max-w-6xl overflow-hidden md:rounded-lg border-gray-300 bg-white md:shadow-sm">
        
        {/* sidebar container */}
        <div className={`w-full md:w-80 flex-col border-r border-gray-200 bg-gray-50 ${showSidebar ? "flex" : "hidden md:flex"}`}>
          <Sidebar
            others={othersQuery}
            filtered={filtered}
            filter={filter}
            setFilter={setFilter}
            onSelect={(u: ConvexUser) => {
              setActiveUser(u);
              setShowSidebar(false);
            }}
            emptyLabelNoUsers="No conversations"
            emptyLabelNoResults="No results found"
          />
        </div>

        {/* chat area container */}
        <div className={`w-full flex-1 flex-col bg-white ${showSidebar ? "hidden md:flex" : "flex"}`}>
          <ChatArea
            conversationId={conversationId}
            activeUser={liveActiveUser}
            onBack={() => setShowSidebar(true)}
            myConvexId={myConvexId}
          />
        </div>

      </div>
    </div>
  );
}

// local loading component
function LoadingState({ msg }: { msg: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
      <span className="loading loading-spinner text-blue-600"></span>
      <div className="text-xs text-gray-500">{msg}</div>
    </div>
  );
}

// local login component
function LoginState() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-gray-800 mb-6">Chit-Chat</h1>
        <SignInButton mode="modal">
          <button className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition">
            Sign In
          </button>
        </SignInButton>
      </div>
    </div>
  );
}