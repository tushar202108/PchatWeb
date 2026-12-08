
import { useCallback, useEffect, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";

import type {
  ChatMessage,
  Conversation,
} from "../types/chats.type";
import { useWebSocket } from "../context/WebSocketContext";

type ScheduledChatMessage = ChatMessage & {
  scheduledAt: number;
  scheduleStatus:
    | "SCHEDULED"
    | "SENDING"
    | "SENT"
    | "FAILED"
    | "CANCELLED";
  isScheduled: true;
  scheduledReceiverId: string;
  scheduledIsGroup: boolean;
  scheduledGroupId?: string;
  scheduledGroupName?: string;
};

interface Props {
  userId: string;
  userEmail: string;
  selected: Conversation | null;
  connected: boolean;
  messagesByConversation: Record<string, ChatMessage[]>;
  setMessagesByConversation: Dispatch<
    SetStateAction<Record<string, ChatMessage[]>>
  >;
  setConversations: Dispatch<SetStateAction<Conversation[]>>;
  publish: (destination: string, payload: unknown) => void;
}

const storage = () => (window as any).chatStorage;

export function useScheduledMessages({
  userId,
  userEmail,
  selected,
  connected,
  messagesByConversation,
  setMessagesByConversation,
}: Props) {
  const messagesRef = useRef(messagesByConversation);
  const connectedRef = useRef(connected);
  const sendingRef = useRef(new Set<string>());
  const {publish } = useWebSocket();
  useEffect(() => {
    messagesRef.current = messagesByConversation;
  }, [messagesByConversation]);

  useEffect(() => {
    connectedRef.current = connected;
  }, [connected]);

  const persistMessage = useCallback(
    async (message: ScheduledChatMessage, conversationId: string) => {
      if (!userId || !storage()?.saveMessages) {
        throw new Error("Local chat storage is unavailable");
      }

      await storage().saveMessages(userId, [
        {
          ...message,
          id: String(message.id),
          userId,
          conversationId,
          senderId: userEmail,
          mine: true,
          createdAt: message.createdAt ?? Date.now(),
        },
      ]);
    },
    [userId, userEmail],
  );

  const updateScheduledMessage = useCallback(
    async (
      conversationId: string,
      messageId: string,
      updates: Partial<ScheduledChatMessage>,
    ) => {
      const current =
        messagesRef.current[conversationId] ?? [];

      const updated = current.map((message) =>
        String(message.id) === messageId
          ? { ...message, ...updates }
          : message,
      );

      setMessagesByConversation((previous) => ({
        ...previous,
        [conversationId]: updated,
      }));

      messagesRef.current = {
        ...messagesRef.current,
        [conversationId]: updated,
      };

      if (storage()?.updateMessage) {
        await storage().updateMessage(
          userId,
          conversationId,
          messageId,
          updates,
        );
      } else {
        const message = updated.find(
          (item) => String(item.id) === messageId,
        ) as ScheduledChatMessage | undefined;

        if (message) {
          await persistMessage(message, conversationId);
        }
      }
    },
    [userId, persistMessage, setMessagesByConversation],
  );

  const sendScheduledMessage = useCallback(
    async (
      message: ScheduledChatMessage,
      conversationId: string,
    ) => {
      const messageId = String(message.id);

      if (sendingRef.current.has(messageId)) return;

      if (!connectedRef.current) {
        await updateScheduledMessage(conversationId, messageId, {
          scheduleStatus: "FAILED",
        });
        return;
      }

      sendingRef.current.add(messageId);

      try {
        await updateScheduledMessage(conversationId, messageId, {
          scheduleStatus: "SENDING",
        });

        if (message.scheduledIsGroup) {
          publish("/app/group.send", {
            groupId: message.scheduledGroupId,
            messageId,
            senderId: userEmail,
            senderName: userEmail,
            content: message.text,
            messageType: "TEXT",
            timestamp: Date.now(),
          });
        } else {
          publish("/app/chat.send", {
            messageId,
            senderId: userEmail,
            receiverId: message.scheduledReceiverId,
            content: message.text,
            messageType: "TEXT",
          });
        }

        await updateScheduledMessage(conversationId, messageId, {
          scheduleStatus: "SENT",
            createdAt: Date.now(),
        });
      } catch (error) {
        console.error("Scheduled message failed:", error);

        await updateScheduledMessage(conversationId, messageId, {
          scheduleStatus: "FAILED",
        });
      } finally {
        sendingRef.current.delete(messageId);
      }
    },
    [publish, updateScheduledMessage, userEmail],
  );

  const scheduleMessage = useCallback(
    async (text: string, scheduledAt: number) => {
      if (!selected || !userId) {
        throw new Error("Select a conversation first");
      }

      if (!text.trim()) {
        throw new Error("Message cannot be empty");
      }

      if (scheduledAt <= Date.now()) {
        throw new Error("Select a future date and time");
      }

      const isGroup = Boolean(
        selected.isGroup || selected.groupId || !selected.username,
      );

      const conversationId = String(selected.id);

      const message: ScheduledChatMessage = {
        id: crypto.randomUUID(),
        text: text.trim(),
        mine: true,
        senderName: userEmail,
        createdAt: Date.now(),
        scheduledAt,
        scheduleStatus: "SCHEDULED",
        isScheduled: true,
        scheduledReceiverId: String(selected.username ?? ""),
        scheduledIsGroup: isGroup,
        scheduledGroupId: isGroup
          ? String(selected.groupId ?? selected.id)
          : undefined,
        scheduledGroupName: isGroup
          ? selected.name
          : undefined,
      };
      console.log("MESSAGE SCHEDULED:", {
  text: message.text,
  scheduledAt: new Date(scheduledAt).toLocaleString(),
  currentTime: new Date().toLocaleString(),
  status: message.scheduleStatus,
});
      // Persist first, then show the message.
      await persistMessage(message, conversationId);

      setMessagesByConversation((previous) => {
        const next = {
          ...previous,
          [conversationId]: [
            ...(previous[conversationId] ?? []),
            message,
          ],
        };

        messagesRef.current = next;
        return next;
      });
    },
    [
      selected,
      userId,
      userEmail,
      persistMessage,
      setMessagesByConversation,
    ],
  );

  // On startup, overdue messages must fail rather than send late.
  useEffect(() => {
    if (!userId || !storage()?.getAllMessages) return;

    let cancelled = false;

    const restoreScheduledMessages = async () => {
      try {
        const saved = await storage().getAllMessages(userId);

        if (cancelled || !Array.isArray(saved)) return;

        for (const item of saved) {
          if (
            !item.isScheduled ||
            !["SCHEDULED", "SENDING"].includes(
              item.scheduleStatus,
            )
          ) {
            continue;
          }

          const conversationId = String(item.conversationId);
          const messageId = String(item.id);

          // If it is overdue after app startup, never send it late.
          if (
            item.scheduleStatus === "SENDING" ||
            Number(item.scheduledAt) <= Date.now()
          ) {
            const restored = {
              ...item,
              scheduleStatus: "FAILED",
            } as ScheduledChatMessage;

            await storage().updateMessage(
              userId,
              conversationId,
              messageId,
              { scheduleStatus: "FAILED" },
            );

            setMessagesByConversation((previous) => {
              const current = previous[conversationId] ?? [];

              const exists = current.some(
                (message) =>
                  String(message.id) === messageId,
              );

              const nextMessages = exists
                ? current.map((message) =>
                    String(message.id) === messageId
                      ? restored
                      : message,
                  )
                : [...current, restored];

              return {
                ...previous,
                [conversationId]: nextMessages,
              };
            });
          } else {
            const restored = item as ScheduledChatMessage;

            setMessagesByConversation((previous) => {
              const current = previous[conversationId] ?? [];

              if (
                current.some(
                  (message) =>
                    String(message.id) === messageId,
                )
              ) {
                return previous;
              }

              return {
                ...previous,
                [conversationId]: [...current, restored],
              };
            });
          }
        }
      } catch (error) {
        console.error(
          "Could not restore scheduled messages:",
          error,
        );
      }
    };

    void restoreScheduledMessages();

    return () => {
      cancelled = true;
    };
  }, [userId, setMessagesByConversation]);

  // Frontend-only timer. No backend scheduler is used.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!connectedRef.current) return;

      const now = Date.now();

      for (const [conversationId, conversationMessages] of
        Object.entries(messagesRef.current)) {
        for (const item of conversationMessages) {
          const message = item as ScheduledChatMessage;

          if (
            !message.isScheduled ||
            message.scheduleStatus !== "SCHEDULED" ||
            message.scheduledAt > now
          ) {
            continue;
          }

          void sendScheduledMessage(message, conversationId);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sendScheduledMessage]);

  const retryScheduledMessage = useCallback(
    async (message: ScheduledChatMessage, conversationId: string) => {
      await sendScheduledMessage(
        { ...message, scheduleStatus: "SCHEDULED" },
        conversationId,
      );
    },
    [sendScheduledMessage],
  );

  const cancelScheduledMessage = useCallback(
    async (message: ScheduledChatMessage, conversationId: string) => {
      await updateScheduledMessage(
        conversationId,
        String(message.id),
        { scheduleStatus: "CANCELLED" },
      );
    },
    [updateScheduledMessage],
  );

  return {
    scheduleMessage,
    retryScheduledMessage,
    cancelScheduledMessage,
  };
}
