
import { webSocketService } from "../../Axios/webSocketService";
export interface CallHistoryMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  messageType: "CALL";
  callType: "AUDIO" | "VIDEO";
  callStatus: "COMPLETED" | "MISSED" | "REJECTED" | "CANCELLED";
  duration: number;
  createdAt: string;
}

export type CallSignalType =
    | "CALL_REQUEST"
    | "CALL_ACCEPT"
    | "CALL_REJECT"
    | "CALL_BUSY"
    | "CALL_OFFER"
    | "CALL_ANSWER"
    | "ICE_CANDIDATE"
    | "CALL_END";

export type CallType = "AUDIO" | "VIDEO";

export type CallStatus =
    | "RINGING"
    | "ACCEPTED"
    | "REJECTED"
    | "BUSY"
    | "ENDED"
    | "MISSED"
    | "FAILED";

export interface CallSignal {
  callId: string;
  receiverId: string;
  signalType: CallSignalType;
  callType: CallType;
  data?: any;
  status?: CallStatus;
}

class CallService {
    private readonly destination = "/app/call.signal";

    sendSignal(payload: CallSignal): void {
        if (!webSocketService.getConnectedStatus()) {
            console.error("Cannot send call signal: WebSocket disconnected");
            return;
        }

        console.log("Sending call signal:", payload);

        webSocketService.publish(this.destination, payload);
    }
}

export const callService = new CallService();
