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

// 2. GET CONVERSATIONS (The "Read")
export const getConversations = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    // 1. Get all users and identify who "I" am
    const allUsers = await ctx.db.query("users").collect();
    const myUser = allUsers.find((u) => u.clerkId === identity.subject);
    if (!myUser) return [];

    // 2. Filter out myself
    const others = allUsers.filter((u) => u._id !== myUser._id);
    
    // 3. Fetch all messages
    const allMessages = await ctx.db.query("messages").collect();

    // 4. Map over users, find our specific conversation, and get the last message
    const conversations = others.map((otherUser) => {
      const conversationId = [myUser._id, otherUser._id].sort().join("_");
      
      const convoMessages = allMessages.filter(m => m.conversationId === conversationId);
      convoMessages.sort((a, b) => b._creationTime - a._creationTime);
      
      const lastMessage = convoMessages[0] || null;

      // <-- ADDED THIS: Calculate unread count
      const unreadCount = convoMessages.filter(
        (m) => m.senderId !== myUser._id && m.isRead !== true
      ).length;

      return {
        ...otherUser,
        lastMessage: lastMessage 
          ? { body: lastMessage.body, _creationTime: lastMessage._creationTime } 
          : null,
        unreadCount, // <-- Return it here
      };
    });

    // 5. Sort the sidebar so people you recently talked to float to the top
    conversations.sort((a, b) => {
      const timeA = a.lastMessage?._creationTime || 0;
      const timeB = b.lastMessage?._creationTime || 0;
      return timeB - timeA;
    });

    return conversations;

    return conversations;
  },
});

// 3. UPDATE PRESENCE (The "Update")
export const updatePresence = mutation({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (user) await ctx.db.patch(user._id, { lastSeen: Date.now() });
  },
});

// 4. Real-Time Typing Indicators
export const setTyping = mutation({
  args: { conversationId: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (user) await ctx.db.patch(user._id, { typingIn: args.conversationId });
  },
});