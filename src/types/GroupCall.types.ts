import type { Conversation } from "./chats.type";
import type { GroupCallSignal } from "./calling.types";

export interface GroupCallContact {
    id: string;
    name: string;
    email?: string;
}

export interface GroupCallingModalProps {
    open: boolean;
    group: Conversation | null;
    currentUserId: string;
    contacts?: GroupCallContact[];
    callType: "AUDIO" | "VIDEO";
    incomingCall?: GroupCallSignal | null;
    onAcceptIncoming?: (senderId: string) => void;
    onRejectIncoming?: () => void;
    onClose: () => void;
}

export interface Participant {
    id: string;
    name: string;
    role: string;
    isMe: boolean;
    email?: string;
    avatar?: string;
}