import type { WallpaperStorageAPI } from "./wallpaper.types";
export { };

declare global {
  export interface LocalAttachment {
    id: string;
    name: string;
    type: string;
    size: number;
    storageKey: string;
    previewUrl?: string;
    uploadProgress?: number;
    uploadStatus?: "uploading" | "uploaded" | "failed";
    viewOnce?: boolean
  }

  interface Window {
    chatStorage: {
      saveConversations: (
        userId: string,
        conversations: any[]
      ) => Promise<boolean>;

      getConversations: (userId: string) => Promise<any[]>;

      saveMessages: (
        userId: string,
        messages: any[]
      ) => Promise<boolean>;

      getMessages: (
        userId: string,
        conversationId: string
      ) => Promise<any[]>;
      getMessagesPage: (
        userId: string,
        conversationId: string,
        pageSize?: number,
        before?: { createdAt: number; id: string } | null
      ) => Promise<{
        messages: any[];
        hasMore: boolean;
      }>;
      getAllMessages: (userId: string) => Promise<any[]>;

      deleteConversation: (
        userId: string,
        conversationId: string
      ) => Promise<boolean>;

      deleteMessage: (
        userId: string,
        conversationId: string,
        messageId: string
      ) => Promise<boolean>;
      updateMessage: (
        userId: string,
        conversationId: string,
        messageId: string,
        updates: Record<string, any>
      ) => Promise<boolean>;
      clearMessages: (
        userId: string,
        conversationId: string
      ) => Promise<boolean>;
      saveAttachment: (payload: {
        userId: string;
        conversationId: string;
        name: string;
        type: string;
        bytes: Uint8Array;
      }) => Promise<LocalAttachment>;

      getAttachment: (
        storageKey: string
      ) => Promise<string>;
      setViewOnceProtection: (
        enabled: boolean
      ) => Promise<boolean>;

    windowControls: {
      minimize: () => void;
      maximize: () => void;
      close: () => void;
    };
  };
  wallpaperStorage: WallpaperStorageAPI;
}
}
