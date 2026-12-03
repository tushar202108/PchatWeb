import type { CallType } from "../services/Calling/callService";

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