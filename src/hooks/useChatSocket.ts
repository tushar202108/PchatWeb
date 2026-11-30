
import { useEffect, useRef } from "react";

interface UseChatSocketProps {
  connected: boolean;
  localDataLoaded: boolean;

  subscribe: (
    destination: string,
    callback: (message: { body: string }) => void
  ) => () => void;

  onIncomingMessage?: (message: any) => void;
  onUserStatus?: (status: any) => void;
  existingOnlineUser?: (status: any) => void;
  userAcknowledge?: (status: any) => void;
  onIncomingGroupMessage?: (status: any) => void;
  onGroupCreated?: (notification: any) => void;
}

export const useChatSocket = ({
  connected,
  localDataLoaded,
  subscribe,
  onIncomingMessage,
  onUserStatus,
  existingOnlineUser,
  userAcknowledge, onIncomingGroupMessage,onGroupCreated,
}: UseChatSocketProps) => {

  // Keep the latest callbacks without restarting subscriptions.
  const callbacksRef = useRef({
    onIncomingMessage,
    onUserStatus,
    existingOnlineUser,
    userAcknowledge, onIncomingGroupMessage, onGroupCreated,
  });

  callbacksRef.current = {
    onIncomingMessage,
    onUserStatus,
    existingOnlineUser,
    userAcknowledge, onIncomingGroupMessage,onGroupCreated,
  };

  useEffect(() => {
    if (!connected || !localDataLoaded) return;

    console.log("Subscribing to chat WebSocket destinations...");

    // 1. Incoming private messages
    const unsubscribeMessages = subscribe(
      "/user/queue/messages",
      (message) => {
        try {
          const received = JSON.parse(message.body);
          callbacksRef.current.onIncomingMessage?.(received);
        } catch (error) {
          console.error("Incoming message error:", error);
        }
      }
    );

    // 2. Online/offline status
    const unsubscribeTopicPresence = subscribe(
      "/topic/presence",
      (message) => {
        try {
          const status = JSON.parse(message.body);
          callbacksRef.current.onUserStatus?.(status);
        } catch (error) {
          console.error("User status error:", error);
        }
      }
    );

    // 3. Existing online users
    const unsubscribeUserPresence = subscribe(
      "/user/queue/presence",
      (message) => {
        try {
          const status = JSON.parse(message.body);
          callbacksRef.current.existingOnlineUser?.(status);
        } catch (error) {
          console.error("Existing online users error:", error);
        }
      }
    );

    // 4. Message acknowledgements
    const unsubscribeAcknowledgements = subscribe(
      "/user/queue/message-ack",
      (message) => {
        try {
          const acknowledgement = JSON.parse(message.body);
          callbacksRef.current.userAcknowledge?.(acknowledgement);
        } catch (error) {
          console.error("Message acknowledgement error:", error);
        }
      }
    );
    const unsubscribeGroupMessages = subscribe(
      "/user/queue/group",
      (message) => {
        try {
          const received = JSON.parse(message.body);
          callbacksRef.current.onIncomingGroupMessage?.(received);
        } catch (error) {
          console.error("Incoming message error:", error);
        }
      }
    );
    // 6. Group-created notifications
console.log("Subscribing to notification destination...");

const unsubscribeGroupNotifications = subscribe(
  "/user/queue/notifications",
  (message) => {
    console.log("Notification WebSocket received:", message.body);

    try {
      const notification = JSON.parse(message.body);

      console.log("Notification type:", notification.type);

      if (notification.type === "GROUP_CREATED") {
        console.log("Calling loadMyGroups now...");
        callbacksRef.current.onGroupCreated?.(notification);
      }
    } catch (error) {
      console.error("Group notification error:", error);
    }
  }
);
    return () => {
      console.log("Unsubscribing from chat WebSocket destinations...");

      unsubscribeMessages?.();
      unsubscribeTopicPresence?.();
      unsubscribeUserPresence?.();
      unsubscribeAcknowledgements?.();
      unsubscribeGroupMessages?.();
      unsubscribeGroupNotifications?.();
    };

  }, [connected, localDataLoaded, subscribe]);
};
