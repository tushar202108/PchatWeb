
import { useCallback } from "react";
import { localChatService } from "../services/localChatService";
import { notificationService } from "../services/notificationService";

interface UseChatHandlersProps {
    user: any;
    connected: boolean;
    publish: (destination: string, payload: any) => void;

    conversationsRef: React.MutableRefObject<any[]>;
    selectedRef: React.MutableRefObject<any>;

    messagesByConversation: Record<string, any[]>;

    setMessagesByConversation: React.Dispatch<
        React.SetStateAction<Record<string, any[]>>
    >;

    setConversations: React.Dispatch<
        React.SetStateAction<any[]>
    >;

    setOnlineUsers: React.Dispatch<
        React.SetStateAction<string[]>
    >;

    setExistingOnlineUsers: React.Dispatch<
        React.SetStateAction<string[]>
    >;

    downloadIncomingAttachments: (
        received: any,
        conversationId: string
    ) => Promise<any[]>;
    setSelected: React.Dispatch<
        React.SetStateAction<any>
    >;
}

export const useChatHandlers = ({
    user,
    connected,
    publish,
    conversationsRef,
    selectedRef,
    messagesByConversation,
    setMessagesByConversation,
    setConversations, setSelected,
    setOnlineUsers,
    setExistingOnlineUsers,
    downloadIncomingAttachments,
}: UseChatHandlersProps) => {

    const handleExistingUserStatus = useCallback(
        (members: string[]) => {
            console.log("Initial online members:", members);

            if (!Array.isArray(members)) {
                console.warn("Expected an array of online users:", members);
                return;
            }

            const normalizedUsers = members
                .map((id) => String(id).trim().toLowerCase())
                .filter(Boolean);

            setExistingOnlineUsers(normalizedUsers);
            setOnlineUsers(normalizedUsers);
        },
        [setExistingOnlineUsers, setOnlineUsers]
    );

    const handleUserStatus = useCallback(
        (status: any) => {
            console.log("Live user status:", status);

            const recipientId = String(
                status.recipientId ?? status.userId ?? ""
            ).trim().toLowerCase();

            if (!recipientId) return;

            const isOnline =
                status.online === true ||
                String(status.status).toUpperCase() === "ONLINE";

            setOnlineUsers((current) => {
                if (isOnline) {
                    return current.includes(recipientId)
                        ? current
                        : [...current, recipientId];
                }

                return current.filter((id) => id !== recipientId);
            });
        },
        [setOnlineUsers]
    );

    const publishReadAcknowledgement = useCallback(
        (
            acknowledgements: {
                messageId: string;
                senderId: string;
            }[],
            status: "DELIVERED" | "READ"
        ) => {
            if (!connected || !acknowledgements.length) return;

            const payload = acknowledgements.map((item) => ({
                messageId: item.messageId,
                status,
                readerId: String(user?.email ?? ""),
                senderId: item.senderId,
            }));

            console.log(`Publishing ${status} acknowledgement:`, payload);

            publish("/app/messages.ack", payload);
        },
        [connected, publish, user?.email]
    );

    const handleIncomingMessage = useCallback(
        async (received: any) => {
            console.log("Received WebSocket message:", received);
            // Handle incoming pinned-message updates
            if (received.pinMessages && received.messageId == null) {
                const backendConversationId = String(
                    received.pinMessages.conversationId ?? ""
                ).trim();

                const senderId = String(received.senderId ?? "")
                    .trim()
                    .toLowerCase();

                const messageIds: string[] = Array.isArray(
                    received.pinMessages.messageIds
                )
                    ? received.pinMessages.messageIds.map((id: unknown) =>
                        String(id)
                    )
                    : [];

                // Find this sender's conversation using the recipient's local ID.
                const matchedConversation = conversationsRef.current.find(
                    (conversation: any) =>
                        String(conversation.username ?? "")
                            .trim()
                            .toLowerCase() === senderId
                );

                // Prefer the recipient's local conversation ID.
                const targetConversationId = matchedConversation
                    ? String(matchedConversation.id)
                    : backendConversationId;

                console.log("PIN UPDATE MATCH:", {
                    senderId,
                    backendConversationId,
                    targetConversationId,
                    matchedConversation,
                    selectedId: selectedRef.current?.id,
                });

                if (!targetConversationId) {
                    console.warn("Could not identify conversation for pin update");
                    return;
                }

                const updatePins = (current: any) => {
                    if (!current) return current;

                    const existingPins = current.pinnedMessages ?? [];

                    const existingPinMap = new Map<string, any>(
                        existingPins.map((pin: any) => [
                            String(pin.messageId),
                            pin,
                        ] as [string, any])
                    );

                    return {
                        ...current,
                        pinnedMessages: messageIds.map((messageId) => ({
                            messageId,
                            pinnedAt:
                                existingPinMap.get(messageId)?.pinnedAt ??
                                Date.now(),
                        })),
                    };
                };

                // Update recipient's conversation in the sidebar/state.
                setConversations((current) =>
                    current.map((conversation) =>
                        String(conversation.id) === targetConversationId
                            ? updatePins(conversation)
                            : conversation
                    )
                );

                // Update the currently selected conversation as well.
                setSelected((current: any) => {
                    if (!current) return current;

                    const sameConversation =
                        String(current.id) === targetConversationId ||
                        String(current.username ?? "").trim().toLowerCase() ===
                        senderId;

                    return sameConversation ? updatePins(current) : current;
                });

                console.log("PIN UPDATE APPLIED:", {
                    targetConversationId,
                    messageIds,
                });

                return;
            }

            // Handle Delete for everyone
            if (received.content === "This message was deleted") {
                const deletedMessageId = String(received.messageId);
                const currentUserId = String(user?.email ?? "");

                const matchedConversation = Object.entries(
                    messagesByConversation
                ).find(([, messages]) =>
                    messages.some(
                        (message: any) =>
                            String(message.id) === deletedMessageId
                    )
                );

                if (!matchedConversation) {
                    console.warn(
                        "Original message not found for deletion:",
                        deletedMessageId
                    );
                    return;
                }

                const [conversationId] = matchedConversation;

                try {
                    await localChatService.updateMessage(
                        currentUserId,
                        String(conversationId),
                        deletedMessageId,
                        {
                            text: "",
                            // text: "This message was deleted",
                            attachments: [],
                            deleted: true,
                            deletedForEveryone: true,
                            deletedAt: Date.now(),
                        }
                    );

                    setMessagesByConversation((current) => ({
                        ...current,
                        [conversationId]: (
                            current[conversationId] ?? []
                        ).map((message: any) =>
                            String(message.id) === deletedMessageId
                                ? {
                                    // ...message,
                                    // text: "This message was deleted",
                                    // attachments: [],
                                    // deleted: true,
                                    // deletedForEveryone: true,
                                    ...message,
                                    text: "",
                                    attachments: [],
                                    replyTo: undefined,
                                    deleted: true,
                                    deletedForEveryone: true,
                                    deletedAt: Date.now(),
                                }
                                : message
                        ),
                    }));

                    setConversations((current) =>
                        current.map((conversation) =>
                            String(conversation.id) === String(conversationId)
                                ? {
                                    ...conversation,
                                    lastMessage: "This message was deleted",
                                }
                                : conversation
                        )
                    );

                    console.log(
                        "Message deleted for everyone:",
                        deletedMessageId
                    );
                } catch (error) {
                    console.error(
                        "Failed to process received deletion:",
                        error
                    );
                }

                return;
            }

            const senderId = String(received.senderId ?? "").trim();
            const messageId = String(received.messageId ?? "").trim();
            const currentUserId = String(user?.email ?? "")
                .trim()
                .toLowerCase();

            if (!senderId || !messageId) {
                console.warn(
                    "Incoming message missing senderId/messageId:",
                    received
                );
                return;
            }

            // Ignore messages sent by the current user.
            if (senderId.toLowerCase() === currentUserId) {
                return;
            }

            const groupId = String(received.groupId ?? "").trim();
            const isGroupMessage = Boolean(groupId);

            const existingConversation = isGroupMessage
                ? conversationsRef.current.find(
                    (item) =>
                        item.isGroup &&
                        (
                            String(item.groupId ?? "") === groupId ||
                            String(item.id ?? "") === groupId
                        )
                )
                : conversationsRef.current.find(
                    (item) =>
                        String(item.username ?? "").trim().toLowerCase() ===
                        senderId.toLowerCase() ||
                        String(item.id).toLowerCase() === senderId.toLowerCase()
                );

            const conversation = existingConversation ?? (
                isGroupMessage
                    ? {
                        id: groupId,
                        groupId,
                        isGroup: true,
                        name: received.groupName || "Group",
                        lastMessage: "",
                        unread: 0,
                    }
                    : {
                        id: `incoming-${senderId.toLowerCase()}`,
                        name: received.senderName || senderId,
                        username: senderId,
                        lastMessage: "",
                        unread: 0,
                    }
            );

            const conversationId = String(conversation.id);
            if (!isGroupMessage && senderId.toLowerCase() === currentUserId) {
                return;
            }
            const isConversationOpen =
                selectedRef.current?.id === conversationId;

            // Ignore duplicate messages.
            const alreadyExists = (
                messagesByConversation[conversationId] ?? []
            ).some((item) => String(item.id) === messageId);

            if (alreadyExists) {
                console.log("Duplicate message ignored:", messageId);
                return;
            }


            let downloadedAttachments: any[] = [];

            const isAttachmentMessage =
                received.messageType === "ATTACHMENT" ||
                received.messageType === "FILE" ||
                !!received.file ||
                !!received.attachments?.length;

            if (isAttachmentMessage) {
                downloadedAttachments = await downloadIncomingAttachments(
                    received,
                    conversationId
                );
            }

            const isViewOnce =
                received.viewOnce === true ||
                received.file?.viewOnce === true ||
                downloadedAttachments.some(
                    (attachment: any) => attachment.viewOnce === true
                );

            const replyMessageId = String(
                received.replyTo?.messageId ??
                received.replyToMessageId ??
                ""
            );

            const originalReplyMessage = replyMessageId
                ? (messagesByConversation[conversationId] ?? []).find(
                    (item: any) => String(item.id) === replyMessageId
                )
                : undefined;

            const incomingMessage = {
                id: messageId,
                senderId,
                text: received.content ?? "",
                mine: false,
                senderName: received.senderName || conversation.name,
                status: isConversationOpen ? "read" : "delivered",
                attachments: downloadedAttachments,
                viewOnce: isViewOnce,
                createdAt: received.timestamp || received.sentAt
                    ? new Date(received.timestamp || received.sentAt).getTime()
                    : Date.now(),
                forwarded: received.forwarded === true,

                ...(replyMessageId && {
                    replyTo: {
                        messageId: replyMessageId,
                        senderName:
                            originalReplyMessage?.senderName ??
                            received.replyTo?.senderName ??
                            "Message",
                        senderId:
                            originalReplyMessage?.senderId ??
                            received.replyTo?.senderId,
                        mine: originalReplyMessage
                            ? Boolean(originalReplyMessage.mine)
                            : String(received.replyTo?.senderId ?? "")
                                .trim()
                                .toLowerCase() === currentUserId,
                    },
                }),
            };
            setMessagesByConversation((current) => {
                const existingMessages = current[conversationId] ?? [];

                if (
                    existingMessages.some(
                        (item) => String(item.id) === messageId
                    )
                ) {
                    return current;
                }

                return {
                    ...current,
                    [conversationId]: [
                        ...existingMessages,
                        incomingMessage,
                    ],
                };
            });

            const isAttachment =
                received.messageType === "ATTACHMENT" ||
                received.messageType === "FILE" ||
                !!received.file ||
                !!received.attachments?.length;

            const lastMessage = isAttachment
                ? "📎 Attachment"
                : received.content ?? "";

            setConversations((current) => {
                const exists = current.some(
                    (item) => item.id === conversationId
                );

                const updated = exists
                    ? current.map((item) =>
                        item.id === conversationId
                            ? {
                                ...item,
                                lastMessage,
                                lastMessageAt: incomingMessage.createdAt,
                                unread: isConversationOpen
                                    ? item.unread ?? 0
                                    : (item.unread ?? 0) + 1,
                            }
                            : item
                    )
                    : [
                        {
                            ...conversation,
                            lastMessage,
                            lastMessageAt: incomingMessage.createdAt,
                            unread: isConversationOpen ? 0 : 1,
                        },
                        ...current,
                    ];

                return updated.sort(
                    (a, b) =>
                        (b.lastMessageAt ?? 0) -
                        (a.lastMessageAt ?? 0)
                );
            });

            // --------------------------------------------
            // INCOMING MESSAGE NOTIFICATION + SOUND
            // --------------------------------------------

            const notificationBody = isAttachment
                ? "📎 Attachment"
                : String(incomingMessage.text || "").trim() ||
                "You received a new message";

            notificationService.notifyIncomingMessage(
                incomingMessage.senderName || "New message",
                notificationBody
            );

            // --------------------------------------------
            // DELIVERED / READ ACKNOWLEDGEMENTS
            // --------------------------------------------

            const acknowledgement = [
                {
                    messageId,
                    senderId,
                },
            ];

            if (connected) {
                publishReadAcknowledgement(
                    acknowledgement,
                    "DELIVERED"
                );
            }

            if (isConversationOpen && connected) {
                publishReadAcknowledgement(
                    acknowledgement,
                    "READ"
                );
            }
        },
        [
            user?.email,
            connected,
            conversationsRef,
            selectedRef,
            messagesByConversation,
            setMessagesByConversation,
            setConversations, setSelected,
            downloadIncomingAttachments,
            publishReadAcknowledgement,
        ]
    );


    const handleUserAcknowledge = useCallback(
        (ack: any) => {
            console.log("Message acknowledgement received:", ack);

            const acknowledgements = Array.isArray(ack) ? ack : [ack];

            const statusMap = new Map<
                string,
                "delivered" | "read" | "opened"
            >();

            acknowledgements.forEach((item: any) => {
                const status = String(item.status ?? "").toUpperCase();

                const newStatus =
                    status === "OPENED"
                        ? "opened"
                        : status === "READ"
                            ? "read"
                            : status === "DELIVERED"
                                ? "delivered"
                                : null;

                if (!newStatus) return;

                const ids = item.messageIds ??
                    (item.messageId ? [item.messageId] : []);

                ids.forEach((id: string) => {
                    statusMap.set(String(id), newStatus);
                });
            });

            if (!statusMap.size) return;

            setMessagesByConversation((previous: any) => {
                const updated: any = {};

                Object.entries(previous).forEach(
                    ([conversationId, messages]: [string, any]) => {
                        updated[conversationId] = messages.map((message: any) => {
                            const messageId = String(
                                message.id ?? message.messageId ?? ""
                            );

                            const newStatus = statusMap.get(messageId);

                            if (!newStatus) return message;

                            if (newStatus === "opened") {
                                const updatedAttachments = (message.attachments ?? []).map(
                                    (attachment: any) =>
                                        attachment.viewOnce === true
                                            ? {
                                                ...attachment,
                                                viewOnceStatus: "opened",
                                            }
                                            : attachment
                                );

                                const updatedMessage = {
                                    ...message,
                                    attachments: updatedAttachments,
                                    viewOnceStatus: "opened",
                                };

                                void localChatService.updateMessage(
                                    String(user?.email ?? ""),
                                    conversationId,
                                    messageId,
                                    {
                                        attachments: updatedAttachments,
                                        viewOnceStatus: "opened",
                                    }
                                ).catch((error) => {
                                    console.error(
                                        "Failed to save View Once opened status:",
                                        error
                                    );
                                });

                                return updatedMessage;
                            }

                            return {
                                ...message,
                                status: newStatus,
                            };
                        });
                    }
                );

                return updated;
            });
        },
        [setMessagesByConversation, user?.email]
    );
    const publishViewOnceOpened = useCallback(
        (messageId: string, senderId: string) => {
            const payload = [
                {
                    messageId,
                    status: "OPENED",
                    readerId: String(user?.email ?? ""),
                    senderId,
                },
            ];
            if (!connected) {
                console.error("WebSocket is disconnected. OPENED not sent.");
                return;
            }
            publish("/app/messages.ack", payload);

        },
        [connected, publish, user?.email]
    );

    // const sendReadAcknowledgement = useCallback(
    //     (conversationId: string) => {
    //         const conversationMessages =
    //             messagesByConversation[conversationId] ?? [];

    //         const unreadMessages = conversationMessages.filter(
    //             (message) =>
    //                 !message.mine && message.status !== "read"
    //         );

    //         const unreadMessageIds = unreadMessages
    //             .map((message) => String(message.id))
    //             .filter(Boolean);

    //         if (!unreadMessageIds.length) return;

    //         const acknowledgements = unreadMessages.map((message) => ({
    //             messageId: String(message.id),
    //             senderId: String(message.senderId ?? ""),
    //         }));
    //         if (connected) {
    //             publishReadAcknowledgement(
    //                 acknowledgements,
    //                 "READ"
    //             );
    //         }

    //         setMessagesByConversation((current) => ({
    //             ...current,
    //             [conversationId]: (
    //                 current[conversationId] ?? []
    //             ).map((message) =>
    //                 !message.mine
    //                     ? { ...message, status: "read" }
    //                     : message
    //             ),
    //         }));

    //         console.log("Read message IDs:", unreadMessageIds);
    //     },
    //     [
    //         messagesByConversation,
    //         connected,
    //         publishReadAcknowledgement,
    //         setMessagesByConversation,
    //     ]
    // );

    const sendReadAcknowledgement = useCallback(
        (conversationId: string) => {
            const conversationMessages =
                messagesByConversation[conversationId] ?? [];

            const unreadMessages = conversationMessages.filter(
                (message) =>
                    !message.mine && message.status !== "read"
            );

            const unreadMessageIds = unreadMessages
                .map((message) => String(message.id))
                .filter(Boolean);

            // Publish READ acknowledgement if there are unread messages.
            if (unreadMessageIds.length > 0 && connected) {
                const acknowledgements = unreadMessages.map((message) => ({
                    messageId: String(message.id),
                    senderId: String(message.senderId ?? ""),
                }));

                publishReadAcknowledgement(
                    acknowledgements,
                    "READ"
                );
            }

            // Update local message statuses.
            setMessagesByConversation((current) => ({
                ...current,
                [conversationId]: (
                    current[conversationId] ?? []
                ).map((message) =>
                    !message.mine
                        ? { ...message, status: "read" }
                        : message
                ),
            }));

            // IMPORTANT: Clear ChatSidebar unread badge.
            setConversations((current) =>
                current.map((conversation) =>
                    String(conversation.id) === String(conversationId)
                        ? { ...conversation, unread: 0 }
                        : conversation
                )
            );

            // Keep selected conversation synchronized.
            setSelected((current: any) =>
                current &&
                    String(current.id) === String(conversationId)
                    ? { ...current, unread: 0 }
                    : current
            );

            console.log("Conversation marked as read:", {
                conversationId,
                acknowledgedMessageIds: unreadMessageIds,
            });
        },
        [
            messagesByConversation,
            connected,
            publishReadAcknowledgement,
            setMessagesByConversation,
            setConversations,
            setSelected,
        ]
    );
    return {
        handleExistingUserStatus,
        handleUserStatus,
        publishReadAcknowledgement,
        handleIncomingMessage,
        handleUserAcknowledge,
        sendReadAcknowledgement, publishViewOnceOpened
    };
};
