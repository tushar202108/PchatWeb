
import { useCallback, useRef, useState } from "react";
import { Modal } from "antd";

import type {
  ChatMessage,
  Conversation,
} from "../../types/chats.type";

import type {
  NewChatContact,
} from "../../types/NewChatModal.types";

import { localChatService } from "../../services/localChatService";
import { getMessageTimestamp, mergeMessages, PAGE_SIZE, type MessageCursor, type Options } from "../../types/useChatConversationActions";

export function useChatConversationActions({
  userId,
  conversations,
  selected,
  messagesByConversation,
  setConversations,
  setSelected,
  setMessagesByConversation,
  setDraft,
  setAttachments,
  setShowEmojiPicker,
  setMobileView,
  setSidebarTab,
  setSidebarQuery,
  sendReadAcknowledgement,
}: Options) {
  const [hasMoreByConversation, setHasMoreByConversation] =
    useState<Record<string, boolean>>({});

  const [loadingInitialMessages, setLoadingInitialMessages] =
    useState(false);

  const [loadingOlderMessages, setLoadingOlderMessages] =
    useState(false);

  const selectionRequestRef = useRef(0);

  const loadingOlderRef = useRef(false);

  const loadedConversationsRef = useRef<Set<string>>(
    new Set()
  );

  const resetComposer = useCallback(() => {
    setDraft("");
    setAttachments([]);
    setShowEmojiPicker(false);
  }, [
    setDraft,
    setAttachments,
    setShowEmojiPicker,
  ]);

  const loadInitialMessages = useCallback(
    async (conversationId: string) => {
      const requestId = ++selectionRequestRef.current;

      loadingOlderRef.current = false;
      setLoadingOlderMessages(false);
      setLoadingInitialMessages(true);

      if (!userId || !conversationId) {
        setLoadingInitialMessages(false);
        return;
      }

      try {
        const result = await localChatService.getMessagesPage(
          userId,
          conversationId,
          PAGE_SIZE,
          null
        );

        if (requestId !== selectionRequestRef.current) {
          return;
        }

        const pageMessages = result.messages as ChatMessage[];

        setMessagesByConversation((current) => ({
          ...current,
          [conversationId]: mergeMessages(
            current[conversationId] ?? [],
            pageMessages
          ),
        }));

        setHasMoreByConversation((current) => ({
          ...current,
          [conversationId]: result.hasMore,
        }));

        loadedConversationsRef.current.add(conversationId);
      } catch (error) {
        console.error(
          "Failed to load initial messages:",
          error
        );
      } finally {
        if (requestId === selectionRequestRef.current) {
          setLoadingInitialMessages(false);
        }
      }
    },
    [
      userId,
      setMessagesByConversation,
    ]
  );

  const loadOlderMessages = useCallback(async () => {
    const conversationId = selected?.id;

    if (!userId || !conversationId) return;

    if (loadingOlderRef.current) return;

    if (!hasMoreByConversation[conversationId]) return;

    const currentMessages = (
      messagesByConversation[conversationId] ?? []
    ) as ChatMessage[];

    if (currentMessages.length === 0) return;

    const oldestMessage = currentMessages[0];

    if (!oldestMessage) return;

    const cursor: MessageCursor = {
      createdAt: getMessageTimestamp(
        oldestMessage.createdAt
      ),
      id: String(oldestMessage.id),
    };

    const requestId = selectionRequestRef.current;

    loadingOlderRef.current = true;
    setLoadingOlderMessages(true);

    try {
      const result = await localChatService.getMessagesPage(
        userId,
        conversationId,
        PAGE_SIZE,
        cursor
      );

      if (
        requestId !== selectionRequestRef.current ||
        selected?.id !== conversationId
      ) {
        return;
      }

      const olderMessages = result.messages as ChatMessage[];

      setMessagesByConversation((current) => ({
        ...current,
        [conversationId]: mergeMessages(
          current[conversationId] ?? [],
          olderMessages
        ),
      }));

      setHasMoreByConversation((current) => ({
        ...current,
        [conversationId]: result.hasMore,
      }));
    } catch (error) {
      console.error(
        "Failed to load older messages:",
        error
      );
    } finally {
      if (requestId === selectionRequestRef.current) {
        loadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }
    }
  }, [
    userId,
    selected,
    messagesByConversation,
    hasMoreByConversation,
    setMessagesByConversation,
  ]);

  const handleSelectConversation = useCallback(
    (conversation: Conversation) => {
      if (!conversation) return;

      resetComposer();

      setSelected(conversation);
      setMobileView("chat");

      sendReadAcknowledgement(String(conversation.id));
      
      const conversationId = String(conversation.id);
      if (
        !loadedConversationsRef.current.has(conversationId)
      ) {
        void loadInitialMessages(conversationId);
      } else {
        // Invalidate any older request from a previous selection.
        selectionRequestRef.current += 1;

        loadingOlderRef.current = false;
        setLoadingInitialMessages(false);
        setLoadingOlderMessages(false);
      }
    },
    [
      resetComposer,
      setSelected,
      setMobileView,
      sendReadAcknowledgement,
      loadInitialMessages,
    ]
  );

  const toggleArchive = useCallback(
    (conversation: Conversation) => {
      const conversationId = String(conversation.id);
      const nextArchived = !conversation.archived;

      setConversations((current) =>
        current.map((item) =>
          String(item.id) === conversationId
            ? {
                ...item,
                archived: nextArchived,
              }
            : item
        )
      );

      setSelected((current) =>
        current &&
        String(current.id) === conversationId
          ? {
              ...current,
              archived: nextArchived,
            }
          : current
      );
    },
    [
      setConversations,
      setSelected,
    ]
  );

  const handleNewChatSelect = useCallback(
    (
      contact: NewChatContact,
      onComplete?: () => void
    ) => {
      const contactId = String(contact.id);
      const contactUsername = String(
        contact.subtitle ?? ""
      ).toLowerCase();

      const existingConversation = conversations.find(
        (conversation) =>
          String(conversation.id) === contactId ||
          String(conversation.username ?? "").toLowerCase() ===
            contactUsername
      );

      if (existingConversation) {
        const conversationId = String(
          existingConversation.id
        );

        const updatedConversation = {
          ...existingConversation,
          archived: false,
        };

        setConversations((current) =>
          current.map((conversation) =>
            String(conversation.id) === conversationId
              ? updatedConversation
              : conversation
          )
        );

        handleSelectConversation(updatedConversation);
      } else {
        const newConversation: Conversation = {
          id: contactId,
          name: contact.name,
          username: contact.subtitle,
          lastMessage: "",
          unread: 0,
          archived: false,
          lastMessageAt: Date.now(),
        };

        setConversations((current) => [
          newConversation,
          ...current,
        ]);

        handleSelectConversation(newConversation);
      }

      setSidebarTab("all");
      setSidebarQuery("");

      onComplete?.();
    },
    [
      conversations,
      setConversations,
      handleSelectConversation,
      setSidebarTab,
      setSidebarQuery,
    ]
  );

  const handleDeleteConversation = useCallback(
    (conversation: Conversation) => {
      const conversationId = String(conversation.id);

      Modal.confirm({
        title: "Delete conversation?",
        content:
          "Are you sure you want to delete this conversation and its local messages?",
        okText: "Delete",
        okType: "danger",
        cancelText: "Cancel",

        onOk: async () => {
          try {
            if (userId) {
              await localChatService.deleteConversation(
                userId,
                conversationId
              );
            }

            setConversations((current) =>
              current.filter(
                (item) =>
                  String(item.id) !== conversationId
              )
            );

            setMessagesByConversation((current) => {
              const next = { ...current };
              delete next[conversationId];
              return next;
            });

            setHasMoreByConversation((current) => {
              const next = { ...current };
              delete next[conversationId];
              return next;
            });

            loadedConversationsRef.current.delete(
              conversationId
            );

            if (
              selected &&
              String(selected.id) === conversationId
            ) {
              selectionRequestRef.current += 1;
              loadingOlderRef.current = false;

              setSelected(null);
              resetComposer();
              setMobileView("sidebar");
              setLoadingInitialMessages(false);
              setLoadingOlderMessages(false);
            }
          } catch (error) {
            console.error(
              "Failed to delete conversation:",
              error
            );
          }
        },
      });
    },
    [
      userId,
      selected,
      setConversations,
      setMessagesByConversation,
      setSelected,
      setMobileView,
      resetComposer,
    ]
  );

  return {
    toggleArchive,
    handleSelectConversation,
    handleNewChatSelect,
    handleDeleteConversation,

    loadOlderMessages,

    hasMoreMessages:
      selected
        ? hasMoreByConversation[String(selected.id)] ?? false
        : false,

    loadingInitialMessages,
    loadingOlderMessages,
  };
}
export default useChatConversationActions;