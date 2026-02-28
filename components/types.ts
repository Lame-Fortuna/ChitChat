export type ConvexUser = {
  _id: string;
  name: string;
  image?: string | null;
  clerkId?: string;
  lastSeen?: number;
  lastMessage?: { body: string, _creationTime: number } | null;
  typingIn?: string | null; 
  unreadCount?: number;
};