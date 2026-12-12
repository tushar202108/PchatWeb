import type { Conversation } from "./chats.type";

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