// import type { CallType } from "../services/Calling/callService";

import { createContext } from "react";

export interface ActiveCall {
    callId: string;
    receiverId: string;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    callerName?: string;
}

export interface IncomingCall {
    callId: string;
    callerId: string;
    callType: CallType;
}

export interface CallingModalProps {
    activeCall: ActiveCall | null;
    incomingCall: IncomingCall | null;

    localStream: MediaStream | null;
    remoteStream: MediaStream | null;

    mediaError: string | null;
    isMuted: boolean;
    isCameraOff: boolean;

    callDuration: number;
    formatCallDuration: (seconds: number) => string;

    onToggleMute: () => void;
    onToggleCamera: () => void;
    onEndCall: () => void;
    onAcceptCall: () => void;
    onRejectCall: () => void;
}

export type AudioOutputElement = HTMLMediaElement & {
    setSinkId?: (deviceId: string) => Promise<void>;
};
export interface UseVoiceLevelsOptions {
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    isMuted: boolean;
    isActive: boolean;
    barCount?: number;
    speakingThreshold?: number;
}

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

export type GroupCallSignalType =
    | "CALL_REQUEST"
    | "CALL_ACCEPT"
    | "CALL_REJECT"
    | "CALL_BUSY"
    | "CALL_OFFER"
    | "CALL_ANSWER"
    | "ICE_CANDIDATE"
    | "CALL_END";

export interface GroupCallSignal {
    callId: string;
    groupId: string;
    receiverId?: string;
    senderId?: string;
    senderName?: string;
    signalType: GroupCallSignalType;
    callType: CallType;
}

export interface ActiveCall {
    callId: string;
    receiverId: string;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    callerName?: string;
}

export interface IncomingCall {
    callId: string;
    callerId: string;
    callType: CallType;
}

export interface IncomingCallSignal extends CallSignal {
    senderId?: string;
    senderName?: string;
    groupId?: string;
}
export interface CallContextValue {
    activeCall: ActiveCall | null;
    incomingCall: IncomingCall | null;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    mediaError: string | null;
    isMuted: boolean;
    isCameraOff: boolean;
    callDuration: number;
    formatCallDuration: (seconds: number) => string;
    incomingGroupCall: GroupCallSignal | null;
    acceptIncomingGroupCall: (senderId: string) => void;
    rejectIncomingGroupCall: () => void;

    startCall: (
        peerId: string,
        callType: CallType,
        callerName?: string,
    ) => Promise<void>;
    acceptIncomingCall: () => Promise<void>;
    rejectIncomingCall: () => void;
    endActiveCall: () => void;
    toggleMute: () => void;
    toggleCamera: () => void;
}

export const CallContext = createContext<CallContextValue | undefined>(undefined);