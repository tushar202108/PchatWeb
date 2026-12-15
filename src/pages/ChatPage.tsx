
import {
  useCallback,
  useMemo,
  useEffect,
  useState,
  useRef,
} from "react";

import { Layout, Modal, message as antdMessage } from "antd";
import { useNavigate } from "react-router-dom";
import type { EmojiClickData } from "emoji-picker-react";
import { useScheduledMessages } from "../hooks/useScheduledMessages";
import { useAuth } from "../context/authContext";
import { useWebSocket } from "../context/WebSocketContext";
import { useCall } from "../context/CallProvider";
import GroupCallingModal from "../components/call/GroupCallingModal";
import { useChatHandlers } from "../hooks/useChatHandlers";
import { useChatState } from "../hooks/chats/useChatState";
import { useChatData } from "../hooks/chats/useChatData";
import { useChatPersistence } from "../hooks/chats/useChatPersistence";
import { useChatMessages } from "../hooks/chats/useChatMessages";
import { useChatForwarding } from "../hooks/chats/useChatForwarding";
import { useChatConversationActions } from "../hooks/chats/useChatConversationActions";
import { useChatWallpaper } from "../hooks/chats/useChatWallpaper";
import { useChatNotifications } from "../hooks/chats/useChatNotifications";

import ChatSidebar from "../components/chat/ChatSidebar";
import ChatHeader from "../components/chat/ChatHeader";
import MessageList from "../components/chat/MessageList";
import MessageComposer from "../components/chat/MessageComposer";
import EmptyChat from "../components/chat/EmptyChat";

import NewChatModal from "../components/modals/NewChatModal";
import CreateGroupModal from "../components/modals/CreateGroupModal";

import type { NewChatContact } from "../types/NewChatModal.types";
import { useDeletionMessage } from "../components/DeletetionMessage";
import MessageSelectionToolbar from "../components/Actions/MessageSelectionToolbar";
import ForwardMessageModal from "../components/ForwardMessageModal/ForwardMessageModal";
import GroupInfoModal from "../components/Group/GroupInfoModal";
import ConversationDetailsDrawer from "../components/sideDrawer/ConversationDetailsDrawer";

import type {
  ChatMessage,
  Conversation,
  PinnedMessage,
} from "../types/chats.type";

import type { ProfileMenuAction } from "../types/profileMenu.types";

import { localChatService } from "../services/localChatService";
import { tokenStore } from "../Axios/axiosService";
import sys from "../constant/navigation.json";
import "../index.css";

import { groupService } from "../services/groupServices";
import { PushpinOutlined } from "@ant-design/icons";

const { Sider, Content } = Layout;

export default function ChatPage() {
  const { user, signOut } = useAuth();
  const { connected, publish } = useWebSocket();
  const navigate = useNavigate();

  // Global calling state and actions.
  // CallingModal and WebRTC are owned by CallProvider.
  const {
    startCall: startGlobalCall,
    incomingGroupCall,
    acceptIncomingGroupCall,
    rejectIncomingGroupCall,
  } = useCall();
  const [groupCallOpen, setGroupCallOpen] = useState(false);
  const [groupCallType, setGroupCallType] =
    useState<"AUDIO" | "VIDEO">("AUDIO");
  const userId = String(user?.id ?? "");
  const userEmail = String(user?.email ?? "");

  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [viewOnce, setViewOnce] = useState(false);

  const {
    conversations,
    setConversations,
    selected,
    setSelected,
    contacts,
    setContacts,
    draft,
    setDraft,
    messagesByConversation,
    setMessagesByConversation,
    mobileView,
    setMobileView,
    showEmojiPicker,
    setShowEmojiPicker,
    attachments,
    setAttachments,
    createGroupVisible,
    setCreateGroupVisible,
    newChatVisible,
    setNewChatVisible,
    sidebarQuery,
    setSidebarQuery,
    sidebarTab,
    setSidebarTab,
    localDataLoaded,
    setLocalDataLoaded,
    onlineUsers,
    setOnlineUsers,
    setExistingOnlineUsers,
    profileStatus,
    setProfileStatus,
    wallpaperUrl,
    setWallpaperUrl,
    detailsOpen,
    setDetailsOpen,
    forwardMessages,
    setForwardMessages,
    forwardModalOpen,
    setForwardModalOpen,
    selectedMessageIds,
    setSelectedMessageIds,
    attachmentProgress,
    groupInfoOpen,
    setGroupInfoOpen,
    isUploading,
    conversationsRef,
    selectedRef,
    messages,
    selectedMessages,
  } = useChatState();


  //---------------------Chat Scheduler ----------------------------------------
  const { scheduleMessage } = useScheduledMessages({
    userId,
    userEmail,
    selected,
    connected,
    messagesByConversation,
    setMessagesByConversation,
    setConversations,
    publish,
  });
  // ---------------------------------------------------------------------------
  // Chat data
  // ---------------------------------------------------------------------------

  const {
    loadMyGroups,
    visibleConversations,
    unreadTotal,
  } = useChatData({
    conversations,
    setConversations,
    sidebarQuery,
    sidebarTab,
    contacts,
  });

  useEffect(() => {
    if (!userId || !localDataLoaded) return;

    void loadMyGroups();
  }, [userId, localDataLoaded, loadMyGroups]);

  useChatPersistence({
    userId,
    conversations,
    setConversations,
    messagesByConversation,
    setMessagesByConversation,
    localDataLoaded,
    setLocalDataLoaded,
  });


  // ---------------------------------------------------------------------------
  // Messages
  // ---------------------------------------------------------------------------

  const {
    sendMessage,
    downloadIncomingAttachments,
    handleRetryAttachment,
    publishPinMessages,
  } = useChatMessages({
    userEmail,
    userId,
    selected,
    draft,
    attachments,
    setDraft,
    setAttachments,
    setShowEmojiPicker,
    setMessagesByConversation,
    setConversations,
    publish,
    replyingTo,
    setReplyingTo,
    viewOnce,
    setViewOnce,
  });

  // ---------------------------------------------------------------------------
  // WebSocket message handlers
  // GlobalBroadcastListener owns the actual subscriptions.
  // ChatPage only processes chat events while it is mounted.
  // Call events are handled by CallProvider, NOT here.
  // ---------------------------------------------------------------------------

  const {
    handleExistingUserStatus,
    handleUserStatus,
    handleIncomingMessage,
    handleUserAcknowledge,
    sendReadAcknowledgement,
    publishViewOnceOpened,
  } = useChatHandlers({
    user,
    connected,
    publish,
    conversationsRef,
    selectedRef,
    setSelected,
    messagesByConversation,
    setMessagesByConversation,
    setConversations,
    setOnlineUsers,
    setExistingOnlineUsers,
    downloadIncomingAttachments,
  });

  const handleIncomingSocketMessage = useCallback(
    (received: any) => {
      if (received?.type === "GROUP_CREATED") {
        console.log(
          "GROUP_CREATED notification received. Refreshing groups...",
        );
        void loadMyGroups();
        return;
      }

      handleIncomingMessage(received);
    },
    [handleIncomingMessage, loadMyGroups],
  );

  const handleIncomingGroupMessage = useCallback(
    (received: any) => {
      console.log("🔥 GROUP MESSAGE RECEIVED:", received);
      handleIncomingMessage(received);
    },
    [handleIncomingMessage],
  );

  useEffect(() => {
    const handlePrivateMessageEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;
      handleIncomingSocketMessage(data);
    };

    const handleGroupMessageEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;
      handleIncomingGroupMessage(data);
    };

    const handleAcknowledgementEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;
      handleUserAcknowledge(data);
    };

    const handleUserStatusEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;
      handleUserStatus(data);
    };

    const handleExistingOnlineUsersEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;
      handleExistingUserStatus(data);
    };

    const handleGroupNotificationEvent = (event: Event) => {
      const data = (event as CustomEvent).detail;

      if (data?.type === "GROUP_CREATED") {
        console.log("Group created notification received");
        void loadMyGroups();
      }
    };

    window.addEventListener(
      "pchat:incoming-message",
      handlePrivateMessageEvent,
    );

    window.addEventListener(
      "pchat:incoming-group-message",
      handleGroupMessageEvent,
    );

    window.addEventListener(
      "pchat:message-ack",
      handleAcknowledgementEvent,
    );

    window.addEventListener(
      "pchat:user-status",
      handleUserStatusEvent,
    );

    window.addEventListener(
      "pchat:existing-online-users",
      handleExistingOnlineUsersEvent,
    );

    window.addEventListener(
      "pchat:group-notification",
      handleGroupNotificationEvent,
    );

    return () => {
      window.removeEventListener(
        "pchat:incoming-message",
        handlePrivateMessageEvent,
      );

      window.removeEventListener(
        "pchat:incoming-group-message",
        handleGroupMessageEvent,
      );

      window.removeEventListener(
        "pchat:message-ack",
        handleAcknowledgementEvent,
      );

      window.removeEventListener(
        "pchat:user-status",
        handleUserStatusEvent,
      );

      window.removeEventListener(
        "pchat:existing-online-users",
        handleExistingOnlineUsersEvent,
      );

      window.removeEventListener(
        "pchat:group-notification",
        handleGroupNotificationEvent,
      );
    };
  }, [
    handleIncomingSocketMessage,
    handleIncomingGroupMessage,
    handleUserAcknowledge,
    handleUserStatus,
    handleExistingUserStatus,
    loadMyGroups,
  ]);

  // ---------------------------------------------------------------------------
  // Conversation actions
  // ---------------------------------------------------------------------------

  const {
    toggleArchive,
    handleSelectConversation,
    handleNewChatSelect,
    handleDeleteConversation,
    loadOlderMessages,
    hasMoreMessages,
    loadingInitialMessages,
    loadingOlderMessages,
  } = useChatConversationActions({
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
  });

  // ---------------------------------------------------------------------------
  // Preserve the last opened conversation when navigating to Whiteboard.
  // ---------------------------------------------------------------------------

  const selectedConversationStorageKey =
    `pchat_last_selected_conversation_${userId}`;

  const restoredConversationRef = useRef<string | null>(null);

  useEffect(() => {
    if (!userId || !selected?.id) return;

    sessionStorage.setItem(
      selectedConversationStorageKey,
      String(selected.id),
    );
  }, [
    userId,
    selected?.id,
    selectedConversationStorageKey,
  ]);

  useEffect(() => {
    if (!userId || !localDataLoaded || selected) return;

    const savedConversationId = sessionStorage.getItem(
      selectedConversationStorageKey,
    );

    if (!savedConversationId) return;

    const conversation = conversations.find(
      (item) => String(item.id) === savedConversationId,
    );

    if (!conversation) return;

    if (restoredConversationRef.current === savedConversationId) {
      return;
    }

    restoredConversationRef.current = savedConversationId;

    void handleSelectConversation(conversation);
  }, [
    userId,
    localDataLoaded,
    selected,
    conversations,
    selectedConversationStorageKey,
    handleSelectConversation,
  ]);

  // ---------------------------------------------------------------------------
  // Wallpaper
  // ---------------------------------------------------------------------------

  const { handleWallpaperChange } = useChatWallpaper({
    userId,
    conversationId: selected?.id ?? "",
    wallpaperUrl,
    setWallpaperUrl,
  });

  useChatNotifications();

  // ---------------------------------------------------------------------------
  // Conversation images
  // ---------------------------------------------------------------------------

  const conversationImages = useMemo(() => {
    const conversationMessages =
      messagesByConversation[selected?.id ?? ""] ?? [];

    return conversationMessages
      .flatMap((message) => message.attachments ?? [])
      .filter((file) => {
        const type = file.type ?? "";
        const name = file.name ?? "";

        return (
          type.startsWith("image/") ||
          /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)
        );
      });
  }, [messagesByConversation, selected?.id]);

  // ---------------------------------------------------------------------------
  // Delete message
  // ---------------------------------------------------------------------------

  const handleMessageDeleted = useCallback(
    (
      messageId: string | number,
      deletedForEveryone: boolean,
    ) => {
      if (!selected) return;

      const conversationId = selected.id;

      const currentMessages =
        messagesByConversation[conversationId] ?? [];

      const updatedMessages = deletedForEveryone
        ? currentMessages.map((message) =>
          String(message.id) === String(messageId)
            ? {
              ...message,
              text: "",
              attachments: [],
              replyTo: undefined,
              deleted: true,
              deletedForEveryone: true,
              deletedAt: Date.now(),
            }
            : message,
        )
        : currentMessages.filter(
          (message) =>
            String(message.id) !== String(messageId),
        );

      setMessagesByConversation((current) => ({
        ...current,
        [conversationId]: updatedMessages,
      }));

      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? {
              ...conversation,
              lastMessage:
                updatedMessages.length > 0
                  ? (
                    updatedMessages[
                      updatedMessages.length - 1
                    ].deleted
                      ? "This message was deleted"
                      : updatedMessages[
                        updatedMessages.length - 1
                      ].text
                  ) || ""
                  : "",
            }
            : conversation,
        ),
      );
    },
    [
      selected,
      messagesByConversation,
      setMessagesByConversation,
      setConversations,
    ],
  );

  // ---------------------------------------------------------------------------
  // Clear group chat
  // ---------------------------------------------------------------------------

  const handleClearGroupChat = async (groupId: string) => {
    if (!userId) return;

    await localChatService.clearMessages(userId, groupId);

    setMessagesByConversation((current) => ({
      ...current,
      [groupId]: [],
    }));

    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === groupId
          ? {
            ...conversation,
            lastMessage: "",
            unread: 0,
          }
          : conversation,
      ),
    );
  };

  // ---------------------------------------------------------------------------
  // Message deletion modal
  // ---------------------------------------------------------------------------

  const {
    handleDeleteMessage,
    deletionModal,
  } = useDeletionMessage({
    userId: userEmail,
    conversationId: String(selected?.id ?? ""),
    recipientId: String(selected?.username ?? ""),
    publish,
    onMessageDeleted: handleMessageDeleted,
  });

  // ---------------------------------------------------------------------------
  // New chat
  // ---------------------------------------------------------------------------

  const onNewChatSelect = useCallback(
    (contact: NewChatContact) => {
      handleNewChatSelect(
        contact,
        () => setNewChatVisible(false),
      );
    },
    [handleNewChatSelect, setNewChatVisible],
  );

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setDraft((current) => current + emojiData.emoji);
  };

  // ---------------------------------------------------------------------------
  // Create group
  // ---------------------------------------------------------------------------

  const handleCreateGroup = async () => {
    await loadMyGroups();

    setSidebarTab("all");
    setSidebarQuery("");
    setCreateGroupVisible(false);
  };

  // ---------------------------------------------------------------------------
  // Profile menu
  // ---------------------------------------------------------------------------

  const handleProfileAction = async (
    action: ProfileMenuAction,
  ) => {
    switch (action) {
      case "profile":
        navigate("/complete-profile");
        break;

      case "settings":
      case "privacy":
        navigate("/privacy");
        break;

      case "themeSelector":
        navigate("/themeSelector");
        break;

      case "logout":
        try {
          const refreshToken = localStorage.getItem(
            "app_refresh_token",
          );

          await signOut({
            refreshToken: refreshToken ?? "",
          });
        } catch (error) {
          console.error("Failed to sign out cleanly:", error);
        } finally {
          tokenStore.clear();
          navigate("/signin", { replace: true });
        }
        break;
    }
  };

  // ---------------------------------------------------------------------------
  // Forward messages
  // ---------------------------------------------------------------------------

  const {
    forwardMessageToConversation,
  } = useChatForwarding({
    userEmail,
    publish,
    setMessagesByConversation,
    setConversations,
  });

  const handleForwardSelectedMessages = (
    selectedItems: ChatMessage[],
  ) => {
    const validMessages = selectedItems.filter(
      (message) => !message.deleted,
    );

    if (!validMessages.length) {
      antdMessage.warning(
        "Deleted messages cannot be forwarded",
      );
      return;
    }

    setForwardMessages(validMessages);
    setForwardModalOpen(true);
  };

  const handleCancelMessageSelection = () => {
    setSelectedMessageIds([]);
  };

  const handleConfirmForward = async (
    selectedItems: ChatMessage[],
    targetConversation: Conversation,
  ) => {
    try {
      for (const message of selectedItems) {
        await forwardMessageToConversation(
          message,
          targetConversation,
        );
      }

      setForwardModalOpen(false);
      setForwardMessages([]);
      handleCancelMessageSelection();

      antdMessage.success(
        "Messages forwarded successfully",
      );
    } catch (error) {
      console.error("Forward message failed:", error);

      antdMessage.error(
        error instanceof Error
          ? error.message
          : "Unable to forward message",
      );
    }
  };

  const isSelectionMode = selectedMessageIds.length > 0;

  const handleToggleMessageSelection = (
    chatMessage: ChatMessage,
  ) => {
    const messageId = String(chatMessage.id);

    setSelectedMessageIds((current) =>
      current.includes(messageId)
        ? current.filter((id) => id !== messageId)
        : [...current, messageId],
    );
  };

  const handleCopySelectedMessages = async (
    selectedItems: ChatMessage[],
  ) => {
    try {
      const copiedText = selectedItems
        .map((item) => item.text)
        .filter(Boolean)
        .join("\n\n");

      if (!copiedText) {
        antdMessage.info("No message text to copy");
        return;
      }

      await navigator.clipboard.writeText(copiedText);

      antdMessage.success("Messages copied");
      setSelectedMessageIds([]);
    } catch (error) {
      console.error("Failed to copy messages:", error);
      antdMessage.error("Unable to copy messages");
    }
  };

  const handleDeleteSelectedMessages = (
    selectedItems: ChatMessage[],
  ) => {
    if (!selected || selectedItems.length === 0) return;

    const conversationId = selected.id;

    Modal.confirm({
      title: "Delete selected messages?",
      content: `Are you sure you want to delete ${selectedItems.length} selected message(s)?`,
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",

      onOk: async () => {
        try {
          await Promise.all(
            selectedItems.map((item) =>
              localChatService.deleteMessage(
                userId,
                conversationId,
                String(item.id),
              ),
            ),
          );

          const deletedIds = new Set(
            selectedItems.map((item) => String(item.id)),
          );

          const remainingMessages = (
            messagesByConversation[conversationId] ?? []
          ).filter(
            (item) =>
              !deletedIds.has(String(item.id)),
          );

          setMessagesByConversation((current) => ({
            ...current,
            [conversationId]: remainingMessages,
          }));

          setConversations((current) =>
            current.map((conversation) =>
              conversation.id === conversationId
                ? {
                  ...conversation,
                  lastMessage:
                    remainingMessages.length > 0
                      ? remainingMessages[
                        remainingMessages.length - 1
                      ].text
                      : "",
                }
                : conversation,
            ),
          );

          setSelectedMessageIds([]);

          antdMessage.success(
            "Selected messages deleted",
          );
        } catch (error) {
          console.error(
            "Failed to delete selected messages:",
            error,
          );

          antdMessage.error(
            "Unable to delete messages",
          );
        }
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Group image
  // ---------------------------------------------------------------------------

  const handleChangeGroupImage = async (
    groupId: string,
    file: File,
  ): Promise<string> => {
    const formData = new FormData();

    formData.append("groupImage", file);

    const response = await groupService.updateGroupDetails(
      groupId,
      formData,
    );

    return response?.groupImage ?? response?.data?.groupImage ?? "";
  };

  // ---------------------------------------------------------------------------
  // Group details updated
  // ---------------------------------------------------------------------------

  const handleGroupDetailsUpdated = useCallback(
    (
      conversationId: string,
      updatedDetails: {
        name?: string;
        groupDescription?: string;
        groupImage?: string;
      },
    ) => {
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? {
              ...conversation,
              ...updatedDetails,
            }
            : conversation,
        ),
      );

      setSelected((prev) =>
        prev?.id === conversationId
          ? {
            ...prev,
            ...updatedDetails,
          }
          : prev,
      );
    },
    [setConversations, setSelected],
  );

  const isSelectedGroup = Boolean(
    selected &&
    (
      selected.isGroup ||
      selected.groupId ||
      !selected.username
    ),
  );

  const incomingGroup = useMemo(() => {
    if (!incomingGroupCall?.groupId) return null;

    return conversations.find(
      (conversation) =>
        String(conversation.groupId ?? conversation.id) ===
        String(incomingGroupCall.groupId),
    ) ?? null;
  }, [conversations, incomingGroupCall?.groupId]);

  useEffect(() => {
    if (incomingGroupCall) {
      setGroupCallType(incomingGroupCall.callType);
      setGroupCallOpen(true);
    }
  }, [incomingGroupCall?.callId]);
  //------------------Group-Call ----------------------------------------------
  const startGroupCall = useCallback(
    (callType: "AUDIO" | "VIDEO") => {
      if (!selected || !isSelectedGroup) {
        antdMessage.warning("Please select a group first");
        return;
      }

      if (!connected) {
        antdMessage.error("Not connected to server");
        return;
      }

      setGroupCallType(callType);
      setGroupCallOpen(true);
    },
    [selected, isSelectedGroup, connected],
  );

  // ---------------------------------------------------------------------------
  // Leave group
  // ---------------------------------------------------------------------------

  const handleLeaveGroup = async (
    groupId: string,
    payload: {
      userDetails: {
        userId: string;
        mail: string;
        name: string;
      };
    },
  ) => {
    if (!userId) return;

    await groupService.leaveGroupMember(groupId, payload);

    const conversationId = selected?.id ?? groupId;

    await localChatService.deleteConversation(
      userId,
      conversationId,
    );

    setConversations((current) =>
      current.filter(
        (item) => item.id !== conversationId,
      ),
    );

    setMessagesByConversation((current) => {
      const next = { ...current };
      delete next[conversationId];
      return next;
    });

    setSelected(null);
    setMobileView("sidebar");
  };

  // ---------------------------------------------------------------------------
  // Pinned messages
  // ---------------------------------------------------------------------------

  const pinnedMessages = selected?.pinnedMessages ?? [];

  const pinnedMessageIds = pinnedMessages.map(
    (item) => item.messageId,
  );

  const updatePinnedMessages = (
    nextPins: PinnedMessage[],
  ) => {
    if (!selected) return;

    const conversationId = selected.id;

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
            ...conversation,
            pinnedMessages: nextPins,
          }
          : conversation,
      ),
    );

    setSelected((previous) =>
      previous?.id === conversationId
        ? {
          ...previous,
          pinnedMessages: nextPins,
        }
        : previous,
    );
  };

  const handlePinMessage = (message: ChatMessage) => {
    if (!selected) return;

    if (message.deleted || message.deletedForEveryone) {
      antdMessage.warning(
        "Deleted messages cannot be pinned",
      );
      return;
    }

    const messageId = String(message.id);
    const currentPins = selected.pinnedMessages ?? [];

    if (
      currentPins.some(
        (pin) => pin.messageId === messageId,
      )
    ) {
      return;
    }

    if (currentPins.length >= 3) {
      antdMessage.warning(
        "You can pin up to 3 messages in a conversation",
      );
      return;
    }

    const nextPins = [
      ...currentPins,
      {
        messageId,
        pinnedAt: Date.now(),
      },
    ];

    updatePinnedMessages(nextPins);

    publishPinMessages(
      nextPins.map((pin) => pin.messageId),
    );
  };

  const handleUnpinMessage = (message: ChatMessage) => {
    if (!selected) return;

    const messageId = String(message.id);

    const nextPins = (
      selected.pinnedMessages ?? []
    ).filter(
      (pin) => pin.messageId !== messageId,
    );

    updatePinnedMessages(nextPins);

    publishPinMessages(
      nextPins.map((pin) => pin.messageId),
    );
  };

  const handlePinnedMessageClick = (
    messageId: string,
  ) => {
    const element = document.getElementById(
      `message-${messageId}`,
    );

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };
  //---------------------------------------------------------------------------


  //============================================================================

  // ---------------------------------------------------------------------------
  // Start call using the global CallProvider.
  // CallProvider owns the modal, streams, signaling and call state.
  // ---------------------------------------------------------------------------

  const startCall = useCallback(
    async (callType: "AUDIO" | "VIDEO") => {
      if (!selected || selected.isGroup || !selected.username) {
        return;
      }

      if (!connected) {
        antdMessage.error("Not connected to server");
        return;
      }

      try {
        await startGlobalCall(
          String(selected.username),
          callType,
          selected.name,
        );
      } catch (error) {
        console.error("Unable to start call:", error);

        antdMessage.error(
          error instanceof Error
            ? error.message
            : "Unable to start call",
        );
      }
    },
    [selected, connected, startGlobalCall],
  );

  // ---------------------------------------------------------------------------
  // Reply state
  // ---------------------------------------------------------------------------

  useEffect(() => {
    setReplyingTo(null);
  }, [selected?.id]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="app-shell">
      <Layout
        className={`chat-layout ${mobileView === "chat"
          ? "show-chat"
          : "show-sidebar"
          }`}
      >
        {/* Sidebar */}
        <Sider
          width={350}
          className="chat-sidebar"
          breakpoint="md"
          collapsedWidth={0}
        >
          <ChatSidebar
            user={user}
            connected={connected}
            profileStatus={profileStatus}
            conversations={visibleConversations}
            selected={selected}
            onlineUsers={onlineUsers}
            sidebarQuery={sidebarQuery}
            sidebarTab={sidebarTab}
            unreadTotal={unreadTotal}
            onStatusChange={setProfileStatus}
            onProfileAction={handleProfileAction}
            onSearchChange={setSidebarQuery}
            onTabChange={setSidebarTab}
            onSelect={handleSelectConversation}
            onDelete={handleDeleteConversation}
            onArchive={(id: string) => {
              const conversation = conversations.find(
                (item) =>
                  String(item.id) === String(id),
              );

              if (conversation) {
                toggleArchive(conversation);
              }
            }}
            onNewChat={() => setNewChatVisible(true)}
            onCreateGroup={() =>
              setCreateGroupVisible(true)
            }
          />

          <CreateGroupModal
            open={createGroupVisible}
            conversations={contacts.map((contact) => ({
              id: contact.id,
              name: contact.name,
            }))}
            onClose={() =>
              setCreateGroupVisible(false)
            }
            onCreate={handleCreateGroup}
            loadMyGroups={loadMyGroups}
          />
        </Sider>

        {/* Chat content */}
        <Content className="chat-content">
          {selected ? (
            <>
              <ChatHeader
                selected={selected}
                onlineUsers={onlineUsers}
                onBack={() => setMobileView("sidebar")}
                onOpenDetails={() => {
                  if (isSelectedGroup) {
                    setGroupInfoOpen(true);
                  } else {
                    setDetailsOpen(true);
                  }
                }}
                onAudioCall={() => void startCall("AUDIO")}
                onVideoCall={() => void startCall("VIDEO")}
                onGroupAudioCall={() => startGroupCall("AUDIO")}
                onGroupVideoCall={() => startGroupCall("VIDEO")}
              />

              {pinnedMessages.length > 0 && (
                <div className="pinned-messages-bar">
                  <div className="pinned-messages-icon">
                    <PushpinOutlined />
                  </div>

                  <div className="pinned-messages-list">
                    {pinnedMessages.map((pin, index) => {
                      const pinnedMessage = messages.find(
                        (message) =>
                          String(message.id) === pin.messageId,
                      );

                      return (
                        <button
                          type="button"
                          className="pinned-message-item"
                          key={pin.messageId}
                          onClick={() =>
                            handlePinnedMessageClick(
                              pin.messageId,
                            )
                          }
                        >
                          <span className="pinned-message-number">
                            {index + 1}
                          </span>

                          <span className="pinned-message-content">
                            {pinnedMessage?.text ||
                              (pinnedMessage?.attachments?.length
                                ? "📎 Attachment"
                                : "Pinned message")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="chat-message-area">
                <div
                  className="chat-wallpaper-fixed"
                  style={{
                    backgroundImage: wallpaperUrl
                      ? `url("${wallpaperUrl}")`
                      : "none",
                  }}
                />

                {/* Messages */}
                <div className="chat-message-content">
                  <MessageList
                    key={String(selected.id)}
                    isGroup={Boolean(selected.isGroup)}
                    messages={messages}
                    conversationImages={conversationImages}
                    onDeleteMessageEveryOne={handleDeleteMessage}
                    noMessagesText={sys.sys.chat.noMessages}
                    selectedMessageIds={selectedMessageIds}
                    onToggleMessageSelection={
                      handleToggleMessageSelection
                    }
                    onRetryAttachment={handleRetryAttachment}
                    onReplyMessage={setReplyingTo}
                    onCopyMessages={
                      handleCopySelectedMessages
                    }
                    onForwardMessages={
                      handleForwardSelectedMessages
                    }
                    onDeleteMessages={
                      handleDeleteSelectedMessages
                    }
                    pinnedMessageIds={pinnedMessageIds}
                    onPinMessage={handlePinMessage}
                    onUnpinMessage={handleUnpinMessage}
                    loadOlderMessages={loadOlderMessages}
                    hasMoreMessages={hasMoreMessages}
                    loadingInitialMessages={
                      loadingInitialMessages
                    }
                    loadingOlderMessages={
                      loadingOlderMessages
                    }
                    onViewOnceOpened={publishViewOnceOpened}
                  />
                </div>

                {/* Forward messages */}
                <ForwardMessageModal
                  open={forwardModalOpen}
                  messages={forwardMessages}
                  conversations={conversations}
                  onCancel={() => {
                    setForwardModalOpen(false);
                    setForwardMessages([]);
                  }}
                  onForward={handleConfirmForward}
                />

                {/* Message selection toolbar */}
                {isSelectionMode && (
                  <MessageSelectionToolbar
                    selectedMessages={selectedMessages}
                    onForward={
                      handleForwardSelectedMessages
                    }
                    onCopy={handleCopySelectedMessages}
                    onDelete={
                      handleDeleteSelectedMessages
                    }
                    onCancel={
                      handleCancelMessageSelection
                    }
                  />
                )}
              </div>

              {/* Message composer */}
              <MessageComposer
                draft={draft}
                attachments={attachments}
                attachmentProgress={attachmentProgress}
                uploading={isUploading}
                showEmojiPicker={showEmojiPicker}
                replyingTo={replyingTo}
                onCancelReply={() => setReplyingTo(null)}
                onDraftChange={setDraft}
                onAttachmentsChange={setAttachments}
                onEmojiClick={handleEmojiClick}
                onToggleEmoji={() =>
                  setShowEmojiPicker(
                    (current) => !current,
                  )
                }
                onSend={() => void sendMessage()}
                placeholder={sys.sys.chat.messagePlaceholder}
                sendLabel={sys.sys.chat.send}
                viewOnce={viewOnce}
                onViewOnceChange={setViewOnce}
                onSchedule={async (scheduledAt) =>
                  await scheduleMessage(draft, scheduledAt)
                }
              />

              {/* Individual conversation details */}
              {!isSelectedGroup && (
                <ConversationDetailsDrawer
                  selected={selected}
                  onlineUsers={onlineUsers}
                  messages={messages}
                  userId={userId}
                  open={detailsOpen}
                  onClose={() => setDetailsOpen(false)}
                  onWallpaperChange={handleWallpaperChange}
                />
              )}

              {/* Group information */}
              {isSelectedGroup && (
                <>
                  <GroupInfoModal
                    open={groupInfoOpen}
                    group={selected}
                    messages={messages}
                    currentUserId={userId}
                    contacts={contacts.map((contact) => ({
                      id: String(contact.id),
                      name: contact.name,
                      email: contact.subtitle,
                    }))}
                    onClose={() => setGroupInfoOpen(false)}
                    onClearChat={handleClearGroupChat}
                    onLeaveGroup={handleLeaveGroup}
                    onGroupWallpaperChange={
                      handleWallpaperChange
                    }
                    onChangeGroupImage={
                      handleChangeGroupImage
                    }
                    onGroupDetailsUpdated={
                      handleGroupDetailsUpdated
                    }
                  />
                </>
              )}
            </>
          ) : (
            <EmptyChat />
          )}
        </Content>
       <GroupCallingModal
    open={groupCallOpen || Boolean(incomingGroupCall)}
    group={
        incomingGroup ??
        (selected && isSelectedGroup ? selected : null)
    }
    currentUserId={String(userId)}
    contacts={contacts.map((contact) => ({
        id: String(contact.id),
        name: contact.name,
        email: contact.subtitle,
    }))}
    callType={incomingGroupCall?.callType ?? groupCallType}
    incomingCall={incomingGroupCall}
    onAcceptIncoming={acceptIncomingGroupCall}
    onRejectIncoming={rejectIncomingGroupCall}
    onClose={() => setGroupCallOpen(false)}
/>
        {/* New chat modal */}
        <NewChatModal
          open={newChatVisible}
          onClose={() => setNewChatVisible(false)}
          onSelect={onNewChatSelect}
          onContactsLoaded={setContacts}
        />
      </Layout>

      {deletionModal}

      {/* CallingModal is rendered globally inside CallProvider.
          Do not render another CallingModal here. */}
    </div>
  );
}
