import type { ChatMessage } from "./chats.type";

export type RetryAttachment = NonNullable<ChatMessage["attachments"]>[number];

export interface Props {
    messages: ChatMessage[];
    conversationImages: any[];
    onDeleteMessageEveryOne: (message: ChatMessage) => void;
    noMessagesText: string;
    wallpaperUrl?: string;
    selectedMessageIds: string[];
    onToggleMessageSelection: (message: ChatMessage) => void;
    onRetryAttachment?: (
        files: RetryAttachment[],
        message: ChatMessage
    ) => void;
    onReplyMessage?: (message: ChatMessage) => void;
    onCopyMessages: (messages: ChatMessage[]) => void;
    onForwardMessages: (messages: ChatMessage[]) => void;
    onDeleteMessages: (messages: ChatMessage[]) => void;
    pinnedMessageIds: string[];
    onPinMessage: (message: ChatMessage) => void;
    onUnpinMessage: (message: ChatMessage) => void;
    loadOlderMessages?: () => Promise<void> | void;
    hasMoreMessages?: boolean;
    loadingOlderMessages?: boolean;
    loadingInitialMessages?: boolean;
    onViewOnceOpened?: (
        messageId: string,
        senderId: string
    ) => void;
    isGroup?: boolean;
}

export function getMessageDate(
    value?: number | string
): Date | null {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

export function getDateKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function getDateLabel(date: Date): string {
    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(yesterday.getDate() - 1);

    if (getDateKey(date) === getDateKey(today)) {
        return "Today";
    }

    if (getDateKey(date) === getDateKey(yesterday)) {
        return "Yesterday";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function getTimeLabel(date: Date): string {
    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

export function isImageFile(file: {
    type?: string;
    name?: string;
}): boolean {
    if (file.type?.startsWith("image/")) {
        return true;
    }

    return /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(
        file.name ?? ""
    );
}

export const URL_REGEX = /https?:\/\/[^\s<>"']+/gi;

export function getMessageUrls(text: string): string[] {
    return [...new Set(text.match(URL_REGEX) ?? [])];
}

export type CelebrationMediaType = "emoji" | "gif" | "image";

export interface ChatCelebrationItem {
  phrase: string;
  emoji?: string;
  gif?: string;
  image?: string;
}

export const CHAT_CELEBRATIONS: ChatCelebrationItem[] = [
  { phrase: "i like you", emoji: "💛" },
  { phrase: "mujhe tum pasand ho", emoji: "💛" },
  { phrase: "tum acche lagte ho", emoji: "💛" },
  { phrase: "tum acchi lagti ho", emoji: "💛" },
  { phrase: "i love you", emoji: "❤️" },
  { phrase: "love you", emoji: "❤️" },
  { phrase: "main tumse pyaar karta hoon", emoji: "❤️" },
  { phrase: "main tumse pyaar karti hoon", emoji: "❤️" },
  { phrase: "tumse pyaar hai", emoji: "❤️" },
  { phrase: "pyaar hai tumse", emoji: "❤️" },
  { phrase: "i miss you", emoji: "🥺" },
  { phrase: "miss you", emoji: "🥺" },
  { phrase: "yaad aa rahi hai", emoji: "🥺" },
  { phrase: "tumhari yaad aa rahi hai", emoji: "🥺" },
  { phrase: "bahut yaad aa rahe ho", emoji: "🥺" },

  // Gratitude & Apology
  { phrase: "thank you", emoji: "🙏" },
  { phrase: "thanks", emoji: "🙏" },
  { phrase: "shukriya", emoji: "🙏" },
  { phrase: "dhanyawad", emoji: "🙏" },
  { phrase: "bahut shukriya", emoji: "🙏" },
  { phrase: "sorry", emoji: "🥺" },
  { phrase: "maaf kar do", emoji: "🥺" },
  { phrase: "maaf karna", emoji: "🥺" },
  { phrase: "galti ho gayi", emoji: "🥺" },

  // Greetings & Wishes
  { phrase: "good morning", emoji: "🌞" },
  { phrase: "suprabhat", emoji: "🌞" },
  { phrase: "subah bakhair", emoji: "🌞" },
  { phrase: "सुप्रभात", emoji: "🌞" },
  { phrase: "good night", emoji: "🌙" },
  { phrase: "shubh ratri", emoji: "🌙" },
  { phrase: "sweet dreams", emoji: "✨" },
  { phrase: "namaste", emoji: "🙏" },

  // Celebrations, Birthdays & Festivals
  { phrase: "congratulations", emoji: "🎉" },
  { phrase: "congratulation", emoji: "🎉" },
  { phrase: "congrats", emoji: "🎉" },
  { phrase: "badhai ho", emoji: "🎉" },
  { phrase: "bahut badhai", emoji: "🎉" },
  { phrase: "mubarak ho", emoji: "🎊" },
  { phrase: "बधाई हो", emoji: "🎉" },
  { phrase: "happy birthday", emoji: "🎂" },
  { phrase: "janamdin mubarak", emoji: "🎂" },
  { phrase: "janamdin ki shubhkamnaye", emoji: "🎂" },
  { phrase: "happy anniversary", emoji: "🥂" },
  { phrase: "salgirah mubarak", emoji: "🥂" },
  { phrase: "shaadi mubarak", emoji: "💍" },
  { phrase: "happy diwali", emoji: "🪔" },
  { phrase: "shubh deepawali", emoji: "🪔" },
  { phrase: "happy holi", emoji: "🌈" },
  { phrase: "eid mubarak", emoji: "🌙" },
  { phrase: "happy new year", emoji: "🎆" },
  { phrase: "naya saal mubarak", emoji: "🎆" },

  // Friendship, Support & Good Vibes
  { phrase: "best friends", emoji: "💖" },
  { phrase: "bestie", emoji: "💖" },
  { phrase: "pakke dost", emoji: "💖" },
  { phrase: "yaar", emoji: "🤝" },
  { phrase: "bhai", emoji: "🫂" },
  { phrase: "i am happy", emoji: "😊" },
  { phrase: "main khush hoon", emoji: "😊" },
  { phrase: "bahut khush hoon", emoji: "😊" },
  { phrase: "maza aa gaya", emoji: "🥳" },
  { phrase: "awesome", emoji: "🔥" },
  { phrase: "zabardast", emoji: "🔥" },
  { phrase: "kamaal hai", emoji: "🔥" },
  { phrase: "all the best", emoji: "👍" },
  { phrase: "good luck", emoji: "🍀" },
  { phrase: "shubhkamnaye", emoji: "💐" },
  { phrase: "get well soon", emoji: "💐" },
  { phrase: "jaldi theek ho jao", emoji: "💐" },
  { phrase: "take care", emoji: "🤗" },
  { phrase: "apna khayal rakhna", emoji: "🤗" },
  { phrase: "proud of you", emoji: "🏆" },
  { phrase: "garv hai tum par", emoji: "🏆" },
  { phrase: "gaand mara", emoji: "🐎" },
  { phrase: "Maa chuda", emoji: "💦" },
  { phrase: "bhag bsdk", image: `${import.meta.env.BASE_URL}celebration.jpg` },
  { phrase: "gaand phati padi hai", image: `${import.meta.env.BASE_URL}celebration2.jpg` },
];
export const getChatCelebration = (
  text: string
): ChatCelebrationItem | undefined => {
  const normalized = text
    .toLowerCase()
    .replace(/[.,!?;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return CHAT_CELEBRATIONS.find(({ phrase }) =>
    normalized.includes(phrase.toLowerCase())
  );
};