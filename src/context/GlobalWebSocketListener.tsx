
import { useCallback, useEffect, useRef } from "react";
import { useWebSocket } from "./WebSocketContext";
import { ProfileImage } from "../services/ProfileImageService";

interface GlobalBroadcastListenerProps {
  onCallSignal?: (signal: any) => void;
}

export default function GlobalBroadcastListener({
  onCallSignal,
}: GlobalBroadcastListenerProps) {
  const { connected, subscribe } = useWebSocket();

  const onCallSignalRef = useRef(onCallSignal);

  useEffect(() => {
    onCallSignalRef.current = onCallSignal;
  }, [onCallSignal]);

  const dispatchEvent = useCallback((eventName: string, data: any) => {
    window.dispatchEvent(
      new CustomEvent(eventName, { detail: data })
    );
  }, []);

  useEffect(() => {
    if (!connected) return;

    console.log("Subscribing to global WebSocket destinations...");

    const unsubscribers: Array<() => void> = [];

    const subscribeJson = (
      destination: string,
      eventName: string,
      handler?: (data: any) => void
    ) => {
      const unsubscribe = subscribe(destination, (message) => {
        try {
          const data = JSON.parse(message.body);

          handler?.(data);

          dispatchEvent(eventName, data);
        } catch (error) {
          console.error(
            `WebSocket error (${destination}):`,
            error
          );
        }
      });

      unsubscribers.push(unsubscribe);
    };

    // 1. Global broadcast
    // subscribeJson(
    //   "/user/topic/broadcast",
    //   "app-broadcast",
    //   async (broadcast) => {
    //     if (
    //       broadcast.message === "profileUpdated" &&
    //       broadcast.userId
    //     ) {
    //       const userId = String(broadcast.userId);

    //       ProfileImage.clearProfileImage(userId);
    //       await ProfileImage.refreshProfileImage(userId);

    //       console.log("Profile image refreshed:", userId);
    //     }
    //   }
    // );
    subscribeJson(
  "/user/topic/broadcast",
  "app-broadcast",
  async (broadcast) => {
    if (
      broadcast?.message === "profileUpdated" &&
      broadcast?.userId != null
    ) {
      const userId = String(broadcast.userId);

      console.log("Profile update received for:", userId);

      try {
        await ProfileImage.refreshProfileImage(userId);

        console.log("Profile image refreshed successfully:", userId);
      } catch (error) {
        console.error(
          "Failed to refresh profile image:",
          userId,
          error
        );
      }
    }
  }
);

    // 2. Incoming private messages
    subscribeJson(
      "/user/queue/messages",
      "pchat:incoming-message"
    );

    // 3. Online/offline status
    subscribeJson(
      "/topic/presence",
      "pchat:user-status"
    );

    // 4. Existing online users
    subscribeJson(
      "/user/queue/presence",
      "pchat:existing-online-users"
    );

    // 5. Message acknowledgements
    subscribeJson(
      "/user/queue/message-ack",
      "pchat:message-ack"
    );

    // 6. Incoming group messages
    subscribeJson(
      "/user/queue/group",
      "pchat:incoming-group-message"
    );

    // 7. Group notifications
    subscribeJson(
      "/user/queue/notifications",
      "pchat:group-notification",
      (notification) => {
        if (notification.type === "GROUP_CREATED") {
          console.log("New group notification:", notification);
        }
      }
    );

    // 8. Group whiteboard activity
    // subscribeJson(
    //   "/user/queue/group_whiteBoard",
    //   "pchat:whiteboard-activity"
    // );

    // 9. Incoming call signals
    subscribeJson(
      "/user/queue/call",
      "pchat:call-signal",
      (signal) => {
        console.log("Incoming call signal:", signal);
        onCallSignalRef.current?.(signal);
      }
    );

    return () => {
      console.log("Unsubscribing global WebSocket destinations...");

      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [connected, subscribe, dispatchEvent]);

  return null;
}
