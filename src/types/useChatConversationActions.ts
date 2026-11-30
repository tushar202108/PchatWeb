import type { ChatMessage, Conversation } from "./chats.type";

export interface MessageCursor {
  createdAt: number;
  id: string;
}

export interface Options {
  userId: string;
  conversations: Conversation[];
  selected: Conversation | null;

  messagesByConversation: Record<string, any[]>;

  setConversations: React.Dispatch<
    React.SetStateAction<Conversation[]>
  >;

  setSelected: React.Dispatch<
    React.SetStateAction<Conversation | null>
  >;

  setMessagesByConversation: React.Dispatch<
    React.SetStateAction<Record<string, any[]>>
  >;

  setDraft: React.Dispatch<React.SetStateAction<string>>;

  setAttachments: React.Dispatch<
    React.SetStateAction<any[]>
  >;

  setShowEmojiPicker: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  setMobileView: React.Dispatch<
    React.SetStateAction<any>
  >;

  setSidebarTab: React.Dispatch<
    React.SetStateAction<any>
  >;

  setSidebarQuery: React.Dispatch<
    React.SetStateAction<string>
  >;

  sendReadAcknowledgement: (
    conversationId: string
  ) => void;
}

export const PAGE_SIZE = 10;

export const getMessageTimestamp = (
  value: unknown
): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const numericValue = Number(value);

    if (Number.isFinite(numericValue)) {
      return numericValue;
    }

    const parsedDate = Date.parse(value);

    if (Number.isFinite(parsedDate)) {
      return parsedDate;
    }
  }

  return 0;
};

export const sortMessages = (
  messages: ChatMessage[]
): ChatMessage[] => {
  return [...messages].sort((a, b) => {
    const timeDifference =
      getMessageTimestamp(a.createdAt) -
      getMessageTimestamp(b.createdAt);

    if (timeDifference !== 0) {
      return timeDifference;
    }

    return String(a.id).localeCompare(String(b.id));
  });
};

export const mergeMessages = (
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] => {
  const messageMap = new Map<string, ChatMessage>();

  existing.forEach((message) => {
    messageMap.set(String(message.id), message);
  });

  incoming.forEach((message) => {
    messageMap.set(String(message.id), {
      ...messageMap.get(String(message.id)),
      ...message,
    });
  });

  return sortMessages(Array.from(messageMap.values()));
};