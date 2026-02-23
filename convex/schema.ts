import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    image: v.string(),
    clerkId: v.string(),
    lastSeen: v.number(),
  }).index("by_clerkId", ["clerkId"]),
  
  messages: defineTable({
    body: v.string(),
    senderId: v.id("users"),
    conversationId: v.string(),
    isDeleted: v.optional(v.boolean()),
    reactions: v.optional(v.array(v.string())),
  }).index("by_conversation", ["conversationId"]),
});