import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// 1. STORE USER (The "Upsert")
// Updates user if they exist, inserts them if they don't.
export const store = mutation({
  args: {
    email: v.string(),
    image: v.string(),
    clerkId: v.string(), // We will use this to link Clerk -> Convex
    name: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if user already exists
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (user !== null) {
      // If specific fields changed, you could patch them here
      // For now, just return the ID to confirm they exist
      return user._id;
    }

    // If new, create them
    return await ctx.db.insert("users", {
      name: args.name,
      email: args.email,
      image: args.image,
      clerkId: args.clerkId,
      lastSeen: Date.now(),
    });
  },
});

// 2. GET OTHERS (For the Sidebar)
export const getOthers = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    
    // Return an empty list during the split-second auth handshake
    if (!identity) return [];

    const allUsers = await ctx.db.query("users").collect();
    return allUsers.filter((u) => u.clerkId !== identity.subject);
  },
});