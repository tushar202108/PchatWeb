export interface ChatMessage {
  id: string | number;
  text: string;
  mine: boolean;
  senderName?: string;
  senderId?: string;
  status?: "sent" | "delivered" | "read";
  attachments?: LocalAttachment[];
  createdAt?: number;
  deleted?: boolean;
  forwarded?: boolean;
  conversationId?: string;
  uploadStatus?: "uploading" | "uploaded" | "failed";
  replyTo?: {
    messageId: string;
    senderName?: string;
    senderId?: string;
    mine: boolean;
  };
  deletedForEveryone?: boolean;
  deletedAt?: number;
  receiverId?: string;

  messageType?: string;
  callType?: "AUDIO" | "VIDEO";
  callStatus?: "COMPLETED" | "MISSED" | "REJECTED" | "CANCELLED";
  duration?: number;
  scheduledAt?: number;
  scheduleStatus?:
  | "SCHEDULED"
  | "SENDING"
  | "SENT"
  | "FAILED"
  | "CANCELLED";
  isScheduled?: boolean;
}
export interface Conversation {
  id: string;
  boardId?: string;
  name: string;
  lastMessage: string;
  unread?: number;
  archived?: boolean;
  userId?: string;
  username?: string;
  uniqueId?: any;
  email?: string;
  lastMessageAt?: number;
  groupId?: string;
  groupDescription?: string;
  groupImage?: string;
  isGroup?: boolean;
  pinnedMessages?: PinnedMessage[];
  groupImageUrl?: string;
}
export type SidebarTab = "all" | "unread" | "archived";
export const SIDEBAR_TABS: { key: SidebarTab; label: string }[] = [
  { key: "all", label: "All messages" },
  { key: "unread", label: "Unread" },
  { key: "archived", label: "Archived" },
];
export const EMPTY_TEXT: Record<SidebarTab, string> = {
  all: "No conversations yet",
  unread: "No unread messages",
  archived: "No archived conversations",
};
export interface IncomingChatMessage {
  messageId: string | number;
  senderId: string;
  receiverId: string;
  content: string;
  messageType: string;
  senderName?: string;
  attachments?: LocalAttachment[];
}
export const MIN_GROUP_MEMBERS = 2;
export interface PinnedMessage {
  messageId: string;
  pinnedAt: number;
}