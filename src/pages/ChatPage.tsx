
import {
  useCallback,
  useMemo, useEffect,
  useState,
  useRef,
} from "react";
import {  Layout, Modal, message as antdMessage } from "antd";
import { useNavigate } from "react-router-dom";
import type { EmojiClickData } from "emoji-picker-react";
import { useAuth } from "../context/authContext";
import { useWebSocket } from "../context/WebSocketContext";
import { useChatHandlers } from "../hooks/useChatHandlers";
import { useChatSocket } from "../hooks/useChatSocket";
import { useChatState } from "../hooks/chats/useChatState";
import { useChatData } from "../hooks/chats/useChatData";
import { useChatPersistence } from "../hooks/chats/useChatPersistence";
import { useChatMessages } from "../hooks/chats/useChatMessages";
import { useChatForwarding } from "../hooks/chats/useChatForwarding";
import { useChatConversationActions } from "../hooks/chats/useChatConversationActions";
import { useChatWallpaper } from "../hooks/chats/useChatWallpaper";
import { useChatNotifications } from "../hooks/chats/useChatNotifications";
import { callService, type CallType, } from "../services/Calling/callService";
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
import { useWebRTCCall } from "../hooks/useWebRTCCall";
import CallingModal from "../components/call/CallingModal";
import type {
  ChatMessage,
  Conversation,
  PinnedMessage,
} from "../types/chats.type";
import type {
  ProfileMenuAction,
} from "../types/profileMenu.types";
import {
  localChatService,
} from "../services/localChatService";
import { tokenStore } from "../Axios/axiosService";
import sys from "../constant/navigation.json";
import "../index.css";
import { groupService } from "../services/groupServices";
import { PushpinOutlined } from "@ant-design/icons";
import type { LocalChatMessage } from "../DataStorage/chatStorage";
import { AppstoreOutlined } from "@ant-design/icons";
const { Sider, Content } = Layout;

export default function ChatPage() {
  const { user, signOut } = useAuth();
  const { connected, publish, subscribe } = useWebSocket();
  const navigate = useNavigate();
  const userId = String(user?.id ?? "");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [viewOnce, setViewOnce] = useState(false);
  const userEmail = String(user?.email ?? "");
  const [incomingCall, setIncomingCall] = useState<any>(null);
  console.log("incomingCall", incomingCall)
  const [callDuration, setCallDuration] = useState(0);
  const [activeCall, setActiveCall] = useState<{
    callId: string;
    receiverId: string;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    callerName?: string;
  } | null>(null);
  const {
    localStream,
    remoteStream,
    mediaError,
    isMuted,
    isCameraOff,
    prepareOutgoingCall,
    acceptIncomingMedia,
    handleWebRTCSignal,
    cleanup: cleanupWebRTC,
    toggleMute,
    toggleCamera,
  } = useWebRTCCall();

  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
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
    // existingOnlineUsers,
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
    // setAttachmentProgress,
    groupInfoOpen,
    setGroupInfoOpen,
    isUploading,
    // setIsUploading,
    conversationsRef,
    selectedRef,
    messages,
    selectedMessages,
  } = useChatState();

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
  // Load groups automatically after login and local chat restoration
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

  const {
    sendMessage,
    downloadIncomingAttachments, handleRetryAttachment, publishPinMessages
  } = useChatMessages({
    userEmail,
    userId,
    selected,
    draft,
    attachments,
    // pinnedMessages:selected?.pinnedMessages??[],
    setDraft,
    setAttachments,
    setShowEmojiPicker,
    setMessagesByConversation,
    setConversations,
    publish,
    replyingTo,
    setReplyingTo, viewOnce,
    setViewOnce,
  });

  const {
    handleExistingUserStatus,
    handleUserStatus,
    handleIncomingMessage,
    handleUserAcknowledge,
    sendReadAcknowledgement, publishViewOnceOpened,
  } = useChatHandlers({
    user,
    connected,
    publish,
    conversationsRef,
    selectedRef, setSelected,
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
        console.log("GROUP_CREATED notification received. Refreshing groups...");
        void loadMyGroups();
        return;
      }

      handleIncomingMessage(received);
    },
    [handleIncomingMessage, loadMyGroups]
  );

  const handleIncomingGroupMessage = useCallback(
    (received: any) => {
      console.log("🔥 GROUP MESSAGE RECEIVED:", received);
      handleIncomingMessage(received);
    },
    [handleIncomingMessage]
  );
  const handleIncomingCallSignal = useCallback(
    (signal: any) => {
      console.log("Call signal received:", signal);

      switch (signal.signalType) {
        case "CALL_REQUEST": {
          if (activeCall || incomingCall) {
            callService.sendSignal({
              callId: signal.callId,
              receiverId: signal.senderId,
              signalType: "CALL_BUSY",
              callType: signal.callType,
              data: {},
            });
            return;
          }

          setIncomingCall({
            callId: signal.callId,
            callerId: signal.senderId,
            callType: signal.callType,
          });

          break;
        }

        case "CALL_ACCEPT": {
          setActiveCall((current) => {
            if (!current || current.callId !== signal.callId) return current;

            return {
              ...current,
              status: "ACCEPTED",
            };
          });

          void handleWebRTCSignal(signal);
          break;
        }

        case "CALL_OFFER":
        case "CALL_ANSWER":
        case "ICE_CANDIDATE": {
          void handleWebRTCSignal(signal);
          break;
        }

        case "CALL_REJECT": {
          if (activeCall?.callId === signal.callId) {
            void saveCallHistory(activeCall, 0, "REJECTED");
            setActiveCall(null);
            antdMessage.info("Call was rejected");
          }
          cleanupWebRTC();
          break;
        }

        case "CALL_BUSY": {
          if (activeCall?.callId === signal.callId) {
            void saveCallHistory(activeCall, 0, "MISSED");
            setActiveCall(null);
            antdMessage.info("User is busy");
          }
          cleanupWebRTC();
          break;
        }
        // case "CALL_END": {
        //   setActiveCall((current) =>
        //     current?.callId === signal.callId ? null : current
        //   );

        //   setIncomingCall((current: any) =>
        //     current?.callId === signal.callId ? null : current
        //   );

        //   cleanupWebRTC();

        //   if (signal.signalType === "CALL_REJECT") {
        //     antdMessage.info("Call was rejected");
        //   } else if (signal.signalType === "CALL_BUSY") {
        //     antdMessage.info("User is busy");
        //   }

        //   break;
        // }

        case "CALL_END": {
          // Caller cancelled while receiver was still ringing.
          if (incomingCall?.callId === signal.callId) {
            void saveCallHistory(incomingCall, 0, "MISSED", false);
            setIncomingCall(null);
          }

          // An accepted call ended.
          if (activeCall?.callId === signal.callId) {
            void saveCallHistory(activeCall, callDuration, "COMPLETED");
            setActiveCall(null);
          }

          cleanupWebRTC();
          break;
        }

        default:
          console.warn("Unknown call signal:", signal);
      }
    },
    [
      activeCall,
      incomingCall,
      handleWebRTCSignal,
      cleanupWebRTC, callDuration,
    ]
  );


  useChatSocket({
    connected,
    localDataLoaded,
    subscribe,
    onIncomingMessage: handleIncomingSocketMessage,
    onIncomingGroupMessage: handleIncomingGroupMessage,
    onUserStatus: handleUserStatus,
    existingOnlineUser: handleExistingUserStatus,
    userAcknowledge: handleUserAcknowledge,
    onCallSignal: handleIncomingCallSignal,
  });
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
  const { handleWallpaperChange } = useChatWallpaper({
    userId,
    conversationId: selected?.id ?? "",
    wallpaperUrl,
    setWallpaperUrl,
  });

  useChatNotifications();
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
  const handleMessageDeleted = useCallback(
    (
      messageId: string | number,
      deletedForEveryone: boolean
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
            : message
        )
        : currentMessages.filter(
          (message) =>
            String(message.id) !== String(messageId)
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
            : conversation
        )
      );
    },
    [
      selected,
      messagesByConversation,
      setMessagesByConversation,
      setConversations,
    ]
  );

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
          : conversation
      )
    );
  };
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

  const onNewChatSelect = useCallback(
    (contact: NewChatContact) => {
      handleNewChatSelect(
        contact,
        () => setNewChatVisible(false)
      );
    },
    [handleNewChatSelect, setNewChatVisible]
  );


  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setDraft((current) => current + emojiData.emoji);
  };

  const handleCreateGroup = async () => {
    await loadMyGroups();

    setSidebarTab("all");
    setSidebarQuery("");
    setCreateGroupVisible(false);
  };

  const handleProfileAction = async (
    action: ProfileMenuAction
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
            "app_refresh_token"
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

  const {
    forwardMessageToConversation,
  } = useChatForwarding({
    userEmail,
    publish,
    setMessagesByConversation,
    setConversations,
  });

  const handleForwardSelectedMessages = (
    selectedItems: ChatMessage[]
  ) => {
    const validMessages = selectedItems.filter(
      (message) => !message.deleted
    );

    if (!validMessages.length) {
      antdMessage.warning(
        "Deleted messages cannot be forwarded"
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
    targetConversation: Conversation
  ) => {
    try {
      for (const message of selectedItems) {
        await forwardMessageToConversation(
          message,
          targetConversation
        );
      }

      setForwardModalOpen(false);
      setForwardMessages([]);
      handleCancelMessageSelection();

      antdMessage.success(
        "Messages forwarded successfully"
      );
    } catch (error) {
      console.error("Forward message failed:", error);

      antdMessage.error(
        error instanceof Error
          ? error.message
          : "Unable to forward message"
      );
    }
  };

  const isSelectionMode = selectedMessageIds.length > 0;

  const handleToggleMessageSelection = (
    chatMessage: ChatMessage
  ) => {
    const messageId = String(chatMessage.id);

    setSelectedMessageIds((current) =>
      current.includes(messageId)
        ? current.filter((id) => id !== messageId)
        : [...current, messageId]
    );
  };

  const handleCopySelectedMessages = async (
    selectedItems: ChatMessage[]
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
    selectedItems: ChatMessage[]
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
                String(item.id)
              )
            )
          );

          const deletedIds = new Set(
            selectedItems.map((item) => String(item.id))
          );

          const remainingMessages = (
            messagesByConversation[conversationId] ?? []
          ).filter(
            (item) =>
              !deletedIds.has(String(item.id))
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
                : conversation
            )
          );

          setSelectedMessageIds([]);

          antdMessage.success(
            "Selected messages deleted"
          );
        } catch (error) {
          console.error(
            "Failed to delete selected messages:",
            error
          );

          antdMessage.error(
            "Unable to delete selected messages"
          );
        }
      },
    });
  };
  const handleChangeGroupImage = async (
    groupId: string,
    file: File
  ): Promise<string> => {
    const formData = new FormData();

    formData.append("groupImage", file);

    const response = await groupService.updateGroupDetails(
      groupId,
      formData
    );

    return response?.groupImage ?? response?.data?.groupImage ?? "";
  };
  const handleGroupDetailsUpdated = useCallback(
    (
      conversationId: string,
      updatedDetails: {
        name?: string;
        groupDescription?: string;
        groupImage?: string;
      }
    ) => {
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? {
              ...conversation,
              ...updatedDetails,
            }
            : conversation
        )
      );

      setSelected((prev) =>
        prev?.id === conversationId
          ? {
            ...prev,
            ...updatedDetails,
          }
          : prev
      );
    },
    [setConversations, setSelected]
  );
  const isSelectedGroup = Boolean(
    selected &&
    (
      selected.isGroup ||
      selected.groupId ||
      !selected.username
    )
  );

  const handleLeaveGroup = async (
    groupId: string,
    payload: {
      userDetails: {
        userId: string;
        mail: string;
        name: string;
      };
    }
  ) => {
    if (!userId) return;

    // First leave the group on the backend.
    await groupService.leaveGroupMember(groupId, payload);

    // Use the local conversation ID, which may differ from groupId.
    const conversationId = selected?.id ?? groupId;

    // Then remove this user's local conversation and messages.
    await localChatService.deleteConversation(
      userId,
      conversationId
    );

    setConversations((current) =>
      current.filter((item) => item.id !== conversationId)
    );

    setMessagesByConversation((current) => {
      const next = { ...current };
      delete next[conversationId];
      return next;
    });

    setSelected(null);
    setMobileView("sidebar");
  };

  const pinnedMessages = selected?.pinnedMessages ?? [];

  const pinnedMessageIds = pinnedMessages.map(
    (item) => item.messageId
  );

  const updatePinnedMessages = (
    nextPins: PinnedMessage[]
  ) => {
    if (!selected) return;

    const conversationId = selected.id;

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, pinnedMessages: nextPins }
          : conversation
      )
    );

    setSelected((previous) =>
      previous?.id === conversationId
        ? { ...previous, pinnedMessages: nextPins }
        : previous
    );
  };

  const handlePinMessage = (message: ChatMessage) => {
    if (!selected) return;

    if (message.deleted || message.deletedForEveryone) {
      antdMessage.warning("Deleted messages cannot be pinned");
      return;
    }

    const messageId = String(message.id);
    const currentPins = selected.pinnedMessages ?? [];

    if (currentPins.some((pin) => pin.messageId === messageId)) return;

    if (currentPins.length >= 3) {
      antdMessage.warning("You can pin up to 3 messages in a conversation");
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
      nextPins.map((pin) => pin.messageId)
    );
  };
  const handleUnpinMessage = (message: ChatMessage) => {
    if (!selected) return;

    const messageId = String(message.id);

    const nextPins = (selected.pinnedMessages ?? []).filter(
      (pin) => pin.messageId !== messageId
    );

    updatePinnedMessages(nextPins);

    publishPinMessages(
      nextPins.map((pin) => pin.messageId)
    );
  };
  const handlePinnedMessageClick = (messageId: string) => {
    const element = document.getElementById(
      `message-${messageId}`
    );

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const startCall = useCallback(
    (callType: CallType) => {
      if (!selected || selected.isGroup || !selected.username) return;

      if (!connected) {
        antdMessage.error("Not connected to server");
        return;
      }

      if (activeCall || incomingCall) {
        antdMessage.warning("You are already in a call");
        return;
      }

      const callId = crypto.randomUUID();
      const receiverId = String(selected.username);

      prepareOutgoingCall({
        callId,
        peerId: receiverId,
        callType,
      });

      setActiveCall({
        callId,
        receiverId,
        callType,
        status: "RINGING",
        callerName: selected.name,
      });

      callService.sendSignal({
        callId,
        receiverId,
        signalType: "CALL_REQUEST",
        callType,
        data: {},
      });
    },
    [
      selected,
      connected,
      activeCall,
      incomingCall,
      prepareOutgoingCall,
    ]
  );
  //-------------------Incoming Ringtne -----------------------------------
  useEffect(() => {
    if (!ringtoneRef.current) {
      ringtoneRef.current = new Audio(
        `${import.meta.env.BASE_URL}ringtone.mp3`
      );

      ringtoneRef.current.loop = true;
      ringtoneRef.current.volume = 0.7;
    }

    const ringtone = ringtoneRef.current;

    if (incomingCall) {
      ringtone.currentTime = 0;

      void ringtone.play().catch((error) => {
        console.warn("Ringtone playback was blocked:", error);
      });
    } else {
      ringtone.pause();
      ringtone.currentTime = 0;
    }

    return () => {
      ringtone.pause();
      ringtone.currentTime = 0;
    };
  }, [incomingCall]);
  //------------------Phone tring tring Sound ---------------------------------
  useEffect(() => {
    if (!activeCall || activeCall.status !== "RINGING") {
      return;
    }

    const ringback = new Audio(
      `${import.meta.env.BASE_URL}RingBack.mp3`
    );

    ringback.loop = true;
    ringback.volume = 0.7;

    ringback.play().catch((error) => {
      console.warn("Unable to play ringback:", error);
    });

    return () => {
      ringback.pause();
      ringback.currentTime = 0;
    };
  }, [activeCall?.callId, activeCall?.status]);
  //--------------Timing ------------------------------------------------------
  useEffect(() => {
    setCallDuration(0);

    if (!activeCall || activeCall.status !== "ACCEPTED") {
      return;
    }

    const startedAt = Date.now();

    const updateDuration = () => {
      setCallDuration(
        Math.floor((Date.now() - startedAt) / 1000)
      );
    };

    updateDuration();

    const interval = window.setInterval(updateDuration, 1000);

    return () => window.clearInterval(interval);
  }, [activeCall?.callId, activeCall?.status]);
  //---------------------History for Chat--------------------------------------
  const saveCallHistory = async (
    call: any,
    duration: number,
    status: "COMPLETED" | "MISSED" | "REJECTED" | "CANCELLED",
    mine = true
  ) => {
    if (!userId || !selected?.id) {
      console.error("Cannot save call history:", {
        userId,
        conversationId: selected?.id,
      });
      return;
    }

    const conversationId = String(selected.id);
    const peerId = call.receiverId ?? call.callerId;

    const message: LocalChatMessage = {
      id: crypto.randomUUID(),
      userId, // Use account ID, not email
      conversationId,
      senderId: mine ? userEmail : peerId,
      receiverId: mine ? peerId : userEmail,
      text: "",
      mine,
      messageType: "CALL",
      callType: call.callType,
      callStatus: status,
      duration,
      createdAt: Date.now(),
    };

    try {
      const result = await localChatService.saveMessages(
        userId,
        [message]
      );

      console.log("SQLite call history saved:", result);

      const savedMessages = await localChatService.getMessages(
        userId,
        conversationId
      );

      console.log(
        "Saved call history verification:",
        savedMessages.filter((item) => item.id === message.id)
      );

      setMessagesByConversation((previous) => ({
        ...previous,
        [conversationId]: [
          ...(previous[conversationId] || []),
          message as ChatMessage,
        ],
      }));
    } catch (error) {
      console.error("Failed to save call history:", error);
    }
  };
  const formatCallDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    const pad = (value: number) => String(value).padStart(2, "0");

    return hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(remainingSeconds)}`
      : `${pad(minutes)}:${pad(remainingSeconds)}`;
  };

  //---------------------------------------------------------------------------

  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall) return;

    const { callId, callerId, callType } = incomingCall;

    try {
      await acceptIncomingMedia({
        callId,
        peerId: callerId,
        callType,
      });

      setActiveCall({
        callId,
        receiverId: callerId,
        callType,
        status: "ACCEPTED",
        callerName: callerId,
      });

      setIncomingCall(null);
    } catch (error) {
      antdMessage.error(
        error instanceof Error
          ? error.message
          : "Please allow microphone/camera permission."
      );
    }
  }, [incomingCall, acceptIncomingMedia]);


  const rejectIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    saveCallHistory(incomingCall, 0, "REJECTED", false);
    callService.sendSignal({
      callId: incomingCall.callId,
      receiverId: incomingCall.callerId,
      signalType: "CALL_REJECT",
      callType: incomingCall.callType,
      data: {},
    });

    setIncomingCall(null);
  }, [incomingCall]);

  const endActiveCall = useCallback(() => {
    if (!activeCall) return;

    saveCallHistory(activeCall, callDuration, "COMPLETED");

    callService.sendSignal({
      callId: activeCall.callId,
      receiverId: activeCall.receiverId,
      signalType: "CALL_END",
      callType: activeCall.callType,
      data: {},
    });

    cleanupWebRTC();
    setActiveCall(null);
  }, [activeCall, callDuration, saveCallHistory, cleanupWebRTC]);



  useEffect(() => {
    setReplyingTo(null);
  }, [selected?.id]);

  useEffect(() => {
    return () => {
      cleanupWebRTC();
    };
  }, [cleanupWebRTC]);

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
          width={290}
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
                (item) => String(item.id) === String(id)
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
                onAudioCall={() => startCall("AUDIO")}
                onVideoCall={() => startCall("VIDEO")}
              />
              {pinnedMessages.length > 0 && (
                <div className="pinned-messages-bar">
                  <div className="pinned-messages-icon">
                    <PushpinOutlined />
                  </div>

                  <div className="pinned-messages-list">
                    {pinnedMessages.map((pin, index) => {
                      const pinnedMessage = messages.find(
                        (message) => String(message.id) === pin.messageId
                      );

                      return (
                        <button
                          type="button"
                          className="pinned-message-item"
                          key={pin.messageId}
                          onClick={() =>
                            handlePinnedMessageClick(pin.messageId)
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
                    onToggleMessageSelection={handleToggleMessageSelection}
                    onRetryAttachment={handleRetryAttachment}
                    onReplyMessage={setReplyingTo}
                    onCopyMessages={handleCopySelectedMessages}
                    onForwardMessages={handleForwardSelectedMessages}
                    onDeleteMessages={handleDeleteSelectedMessages}
                    pinnedMessageIds={pinnedMessageIds}
                    onPinMessage={handlePinMessage}
                    onUnpinMessage={handleUnpinMessage}
                    loadOlderMessages={loadOlderMessages}
                    hasMoreMessages={hasMoreMessages}
                    loadingInitialMessages={loadingInitialMessages}
                    loadingOlderMessages={loadingOlderMessages}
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
                  setShowEmojiPicker((current) => !current)
                }
                onSend={() => void sendMessage()}
                placeholder={sys.sys.chat.messagePlaceholder}
                sendLabel={sys.sys.chat.send}
                viewOnce={viewOnce}
                onViewOnceChange={setViewOnce}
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
                  onClose={() =>
                    setGroupInfoOpen(false)
                  }
                  onClearChat={handleClearGroupChat}
                  onLeaveGroup={handleLeaveGroup}
                  onGroupWallpaperChange={handleWallpaperChange}
                  onChangeGroupImage={handleChangeGroupImage}
                  onGroupDetailsUpdated={handleGroupDetailsUpdated}
                />
              )}
            </>
          ) : (
            <EmptyChat />
          )}
        </Content>

        {/* New chat modal - kept unchanged */}
        <NewChatModal
          open={newChatVisible}
          onClose={() => setNewChatVisible(false)}
          onSelect={onNewChatSelect}
          onContactsLoaded={setContacts}
        />
      </Layout>

      {deletionModal}
      <CallingModal
        activeCall={activeCall}
        incomingCall={incomingCall}
        localStream={localStream}
        remoteStream={remoteStream}
        mediaError={mediaError}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        callDuration={callDuration}
        formatCallDuration={formatCallDuration}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onEndCall={endActiveCall}
        onAcceptCall={() => void acceptIncomingCall()}
        onRejectCall={rejectIncomingCall}
      />
    </div>
  );
}
