"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";

export function UserSync() {
  const { user } = useUser();
  const storeUser = useMutation(api.users.store);

  useEffect(() => {
    if (user) {
      storeUser({
        clerkId: user.id,
        email: user.primaryEmailAddress?.emailAddress ?? "",
        image: user.imageUrl,
        name: user.fullName ?? "Anonymous",
      });
    }
  }, [user, storeUser]);

  return null; // Invisible component
}