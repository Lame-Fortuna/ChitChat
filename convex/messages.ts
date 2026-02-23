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

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("User not found in Convex");

    return await ctx.db.insert("messages", {
      body: args.body,
      senderId: user._id,
      conversationId: args.conversationId,
      isRead: false, // <-- Added this
    });
  },
});

// 3. Mark messages as read (This was missing!)
export const markRead = mutation({
  args: { conversationId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return;

    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    // Patch messages sent to me that are unread
    for (const msg of unreadMessages) {
      if (msg.senderId !== user._id && !msg.isRead) {
        await ctx.db.patch(msg._id, { isRead: true });
      }
    }
  },
});

// 4. Soft Delete a message
export const softDelete = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return;

    const message = await ctx.db.get(args.messageId);
    if (!message) return;

    // Security check: Only the sender can delete their own message
    if (message.senderId !== user._id) return;

    // Soft delete: flip the boolean, keep the record
    await ctx.db.patch(args.messageId, { isDeleted: true });
  },
});