import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";

export function useChatSession() {
  const { user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const [myConvexId, setMyConvexId] = useState<string | null>(null);

  // database mutations
  const upsertUser = useMutation(api.users.store as any);
  const updatePresence = useMutation(api.users.updatePresence);

  // sync clerk user with convex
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

  // online status heartbeat
  useEffect(() => {
    if (!isAuthenticated) return;
    updatePresence();
    const interval = setInterval(() => updatePresence(), 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, updatePresence]);

  return { myConvexId, isAuthenticated };
}