import type { ChatMessage, Conversation } from "./chats.type";

export type RetryAttachment = NonNullable<ChatMessage["attachments"]>[number];
export interface Options {
  userEmail: string;
  userId: string;
  selected: Conversation | null;
  draft: string;
  attachments: File[];
  setDraft: (value: string) => void;
  setAttachments: (files: File[]) => void;
  setShowEmojiPicker: React.Dispatch<React.SetStateAction<boolean>>;
  setMessagesByConversation: React.Dispatch<React.SetStateAction<Record<string, ChatMessage[]>>>;
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  publish: (destination: string, payload: unknown) => void;
  replyingTo: ChatMessage | null;
  setReplyingTo: React.Dispatch<
    React.SetStateAction<ChatMessage | null>
  >;
  viewOnce: boolean;
  setViewOnce: React.Dispatch<React.SetStateAction<boolean>>;
}