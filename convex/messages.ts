import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// 1. Fetch messages for a specific 1-on-1 chat
export const list = query({
  args: { conversationId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();
  },
});

// 2. Send a new message
export const send = mutation({
  args: {
    body: v.string(),
    conversationId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    // Find the internal Convex user ID using the Clerk subject
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("User not found in Convex");

    return await ctx.db.insert("messages", {
      body: args.body,
      senderId: user._id,
      conversationId: args.conversationId,
    });
  },
});