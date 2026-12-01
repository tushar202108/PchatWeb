export interface Attachment {
  id?: string;
  fileId?: string;
  name: string;
  type?: string;
  size?: number;
  storageKey?: string;
  url?: string;
  downloadUrl?: string;
  dataUrl?: string;
  previewUrl?: string;
  file?: File | Blob;
  uploadProgress?: number;
  uploadStatus?: "uploading" | "uploaded" | "failed";
  viewOnce?: boolean;
  viewOnceStatus?: "unopened" | "opened";
}

export type AttachmentItem = File | Blob | Attachment;

export interface AttachmentComponentProps {
  file: AttachmentItem;
  previewUrl: string;
  onRetry?: (file: AttachmentItem) => void;
}

export interface MessageAttachmentProps {
  file: AttachmentItem;
  attachments?: AttachmentItem[];
  moreCount?: number;
  onRetry?: (file: AttachmentItem) => void;
  messageId?: string;
  senderId?: string;
  canOpenViewOnce?: boolean;
  onViewOnceOpened?: (
    messageId: string,
    senderId: string
  ) => void;
}