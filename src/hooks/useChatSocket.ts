
// import { useEffect, useRef } from "react";

// interface UseChatSocketProps {
//   connected: boolean;
//   localDataLoaded: boolean;

//   subscribe: (
//     destination: string,
//     callback: (message: { body: string }) => void
//   ) => () => void;

//   onIncomingMessage?: (message: any) => void;
//   onUserStatus?: (status: any) => void;
//   existingOnlineUser?: (status: any) => void;
//   userAcknowledge?: (status: any) => void;
//   onIncomingGroupMessage?: (status: any) => void;
//   onGroupCreated?: (notification: any) => void;
//   onGroupWhiteBoard?: (notification: any) => void;

//   // Calling
//   onCallSignal?: (signal: any) => void;
// }

// export const useChatSocket = ({
//   connected,
//   localDataLoaded,
//   subscribe,
//   onIncomingMessage,
//   onUserStatus,
//   existingOnlineUser,
//   userAcknowledge,
//   onIncomingGroupMessage,
//   onGroupCreated,
//   onCallSignal,
// }: UseChatSocketProps) => {

//   const callbacksRef = useRef({
//     onIncomingMessage,
//     onUserStatus,
//     existingOnlineUser,
//     userAcknowledge,
//     onIncomingGroupMessage,
//     onGroupCreated,
//     onCallSignal,
//   });

//   callbacksRef.current = {
//     onIncomingMessage,
//     onUserStatus,
//     existingOnlineUser,
//     userAcknowledge,
//     onIncomingGroupMessage,
//     onGroupCreated,
//     onCallSignal,
//   };

//   useEffect(() => {
//     if (!connected || !localDataLoaded) return;

//     console.log("Subscribing to chat WebSocket destinations...");

//     // 1. Incoming private messages
//     const unsubscribeMessages = subscribe(
//       "/user/queue/messages",
//       (message) => {
//         try {
//           const received = JSON.parse(message.body);
//           callbacksRef.current.onIncomingMessage?.(received);
//         } catch (error) {
//           console.error("Incoming message error:", error);
//         }
//       }
//     );

//     // 2. Online/offline status
//     const unsubscribeTopicPresence = subscribe(
//       "/topic/presence",
//       (message) => {
//         try {
//           const status = JSON.parse(message.body);
//           callbacksRef.current.onUserStatus?.(status);
//         } catch (error) {
//           console.error("User status error:", error);
//         }
//       }
//     );

//     // 3. Existing online users
//     const unsubscribeUserPresence = subscribe(
//       "/user/queue/presence",
//       (message) => {
//         try {
//           const status = JSON.parse(message.body);
//           callbacksRef.current.existingOnlineUser?.(status);
//         } catch (error) {
//           console.error("Existing online users error:", error);
//         }
//       }
//     );

//     // 4. Message acknowledgements
//     const unsubscribeAcknowledgements = subscribe(
//       "/user/queue/message-ack",
//       (message) => {
//         try {
//           const acknowledgement = JSON.parse(message.body);
//           callbacksRef.current.userAcknowledge?.(acknowledgement);
//         } catch (error) {
//           console.error("Message acknowledgement error:", error);
//         }
//       }
//     );

//     // 5. Group messages
//     const unsubscribeGroupMessages = subscribe(
//       "/user/queue/group",
//       (message) => {
//         try {
//           const received = JSON.parse(message.body);
//           callbacksRef.current.onIncomingGroupMessage?.(received);
//         } catch (error) {
//           console.error("Incoming group message error:", error);
//         }
//       }
//     );

//     // 6. Group-created notifications
//     const unsubscribeGroupNotifications = subscribe(
//       "/user/queue/notifications",
//       (message) => {
//         try {
//           const notification = JSON.parse(message.body);

//           if (notification.type === "GROUP_CREATED") {
//             callbacksRef.current.onGroupCreated?.(notification);
//           }
//         } catch (error) {
//           console.error("Group notification error:", error);
//         }
//       }
//     );
//   // const unsubscribeGroupWhiteBoard = subscribe(
//   //     "/user/queue/group_whiteBoard",
//   //     (message) => {
//   //       try {
//   //         const received = JSON.parse(message.body);
//   //         callbacksRef.current.onGroupWhiteBoard?.(received);
//   //       } catch (error) {
//   //         console.error("Incoming group message error:", error);
//   //       }
//   //     }
//   //   );

//     // 7. Incoming call signals
//     // const unsubscribeCallSignals = subscribe(
//     //   "/user/queue/call",
//     //   (message) => {
//     //     try {
//     //       const signal = JSON.parse(message.body);

//     //       console.log("Incoming call signal:", signal);

//     //       callbacksRef.current.onCallSignal?.(signal);
//     //     } catch (error) {
//     //       console.error("Call signal error:", error);
//     //     }
//     //   }
//     // );

//     return () => {
//       console.log("Unsubscribing from chat WebSocket destinations...");

//       unsubscribeMessages?.();
//       unsubscribeTopicPresence?.();
//       unsubscribeUserPresence?.();
//       unsubscribeAcknowledgements?.();
//       unsubscribeGroupMessages?.();
//       unsubscribeGroupNotifications?.();
//       // unsubscribeCallSignals?.();
//       // unsubscribeGroupWhiteBoard?.();
//     };

//   }, [connected, localDataLoaded, subscribe]);
// };
