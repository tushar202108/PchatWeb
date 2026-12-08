
// import { Button, Input, Progress, Tooltip } from "antd";
// import {
//   SendOutlined,
//   SmileOutlined,
//   LoadingOutlined,
//   CloseOutlined,
//   MessageOutlined, EyeOutlined,
//   EyeInvisibleOutlined
// } from "@ant-design/icons";
// import EmojiPicker from "emoji-picker-react";
// import type { EmojiClickData } from "emoji-picker-react";

// import type { ChatMessage } from "../../types/chats.type";

// import AttachmentPicker from "./AttachmentPicker";
// import "./AttachmentPicker.css";

// interface Props {
//   draft: string;
//   attachments: File[];
//   attachmentProgress?: number[];
//   uploading?: boolean;
//   showEmojiPicker: boolean;
//   replyingTo?: ChatMessage | null;
//   onCancelReply?: () => void;
//   onDraftChange: (value: string) => void;
//   onAttachmentsChange: (files: File[]) => void;
//   onEmojiClick: (emoji: EmojiClickData) => void;
//   onToggleEmoji: () => void;
//   onSend: () => void;
//   placeholder: string;
//   sendLabel: string;
//   viewOnce: boolean;
//   onViewOnceChange: (value: boolean) => void;
// }

// export default function MessageComposer({
//   draft,
//   attachments,
//   attachmentProgress = [],
//   uploading = false,
//   showEmojiPicker,
//   replyingTo,
//   onCancelReply,
//   onDraftChange,
//   onAttachmentsChange,
//   onEmojiClick,
//   onToggleEmoji,
//   onSend,
//   placeholder,
//   sendLabel,
//   viewOnce,
//   onViewOnceChange,
// }: Props) {
//   return (
//     <div style={{ position: "relative" }}>
//       {showEmojiPicker && (
//         <div
//           style={{
//             position: "absolute",
//             bottom: "100%",
//             right: 0,
//             zIndex: 1000,
//           }}
//         >
//           <EmojiPicker onEmojiClick={onEmojiClick} />
//         </div>
//       )}

//       {/* REPLY PREVIEW */}
//       {replyingTo && (
//         <div className="composer-reply-preview">
//           <div className="composer-reply-indicator" />

//           <div className="composer-reply-content">
//             <div className="composer-reply-header">
//               <MessageOutlined />
//               <span>
//                 {replyingTo.mine ? "You" : "Replying to message"}
//               </span>
//             </div>

//             <div className="composer-reply-text">
//               {replyingTo.text ||
//                 (replyingTo.attachments?.length
//                   ? `📎 ${replyingTo.attachments.length} attachment(s)`
//                   : "Message")}
//             </div>
//           </div>

//           <Button
//             type="text"
//             className="composer-reply-close"
//             icon={<CloseOutlined />}
//             onClick={onCancelReply}
//             title="Cancel reply"
//           />
//         </div>
//       )}

//       {uploading && attachments.length > 0 && (
//         <div
//           style={{
//             padding: "8px 12px",
//             marginBottom: 8,
//             borderRadius: 8,
//             background: "var(--card-bg, #0A1713)",
//           }}
//         >
//           {attachments.map((file, index) => (
//             <div
//               key={`${file.name}-${index}`}
//               style={{
//                 display: "flex",
//                 alignItems: "center",
//                 gap: 10,
//                 marginBottom: 6,
//               }}
//             >
//               <div style={{ flex: 1, minWidth: 0 }}>
//                 <div
//                   style={{
//                     color: "var(--text-primary, #fff)",
//                     fontSize: 12,
//                     overflow: "hidden",
//                     textOverflow: "ellipsis",
//                     whiteSpace: "nowrap",
//                   }}
//                 >
//                   {file.name}
//                 </div>

//                 <Progress
//                   percent={attachmentProgress[index] ?? 0}
//                   size="small"
//                   status="active"
//                 />
//               </div>

//               <span
//                 style={{
//                   color: "var(--text-muted, #aaa)",
//                   fontSize: 11,
//                 }}
//               >
//                 {attachmentProgress[index] ?? 0}%
//               </span>
//             </div>
//           ))}
//         </div>
//       )}

//       <div
//         className="message-composer"
//         style={{
//           position: "relative",
//           display: "flex",
//           alignItems: "center",
//           flexWrap: "nowrap",
//         }}
//       >
//         <AttachmentPicker
//           files={attachments}
//           onChange={onAttachmentsChange}
//           viewOnce={viewOnce}
//         />

//         <Button
//           type="text"
//           icon={<SmileOutlined />}
//           title="Choose emoji"
//           style={{ color: "#fff" }}
//           onClick={onToggleEmoji}
//           disabled={uploading}
//         />

//         <Input.TextArea
//           className="chat-message-input"
//           value={draft}
//           onChange={(event) => onDraftChange(event.target.value)}
//           onPressEnter={(event) => {
//             if (!event.shiftKey && !uploading) {
//               event.preventDefault();
//               onSend();
//             }
//           }}
//           placeholder={placeholder}
//           disabled={uploading}
//           autoSize={{ minRows: 1, maxRows: 5 }}
//         />
//         {attachments.some(
//           (file) =>
//             file.type.startsWith("image/") ||
//             file.type.startsWith("video/")
//         ) && (
//             <Tooltip title={viewOnce ? "View Once enabled" : "Enable View Once"}>
//               <Button
//                 type={viewOnce ? "text" : "text"}
//                 icon={viewOnce ? <EyeInvisibleOutlined /> : <EyeOutlined />}
//                 onClick={() => onViewOnceChange(!viewOnce)}
//                 disabled={uploading}
//                   style={{
//                 color: viewOnce ? "#fff" : "var(--text-primary, #fff)",
//                 // background: viewOnce ? "#0d9489" : "transparent",
//               }}
//               >
//               </Button>
//             </Tooltip>
//           )}

//         <Tooltip title={uploading ? "Uploading attachments..." : sendLabel}>
//           <Button
//             type="primary"
//             icon={uploading ? <LoadingOutlined /> : <SendOutlined />}
//             onClick={onSend}
//             loading={uploading}
//             disabled={uploading}
//             style={{
//               backgroundColor: "#0d9489c7",
//               borderColor: "#0d9489c7",
//             }}
//           >
//             {sendLabel}
//           </Button>
//         </Tooltip>
//       </div>
//     </div>
//   );
// }



import { useState } from "react";
import {
  Button,
  Input,
  Progress,
  Tooltip,
  Modal,
  DatePicker,
  message as antdMessage,
} from "antd";

import {
  SendOutlined,
  SmileOutlined,
  LoadingOutlined,
  CloseOutlined,
  MessageOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  ScheduleOutlined,
} from "@ant-design/icons";

import dayjs, { type Dayjs } from "dayjs";
import EmojiPicker from "emoji-picker-react";
import type { EmojiClickData } from "emoji-picker-react";

import type { ChatMessage } from "../../types/chats.type";

import AttachmentPicker from "./AttachmentPicker";
import "./AttachmentPicker.css";

interface Props {
  draft: string;
  attachments: File[];
  attachmentProgress?: number[];
  uploading?: boolean;
  showEmojiPicker: boolean;
  replyingTo?: ChatMessage | null;
  onCancelReply?: () => void;
  onDraftChange: (value: string) => void;
  onAttachmentsChange: (files: File[]) => void;
  onEmojiClick: (emoji: EmojiClickData) => void;
  onToggleEmoji: () => void;
  onSend: () => void;
  onSchedule: (scheduledAt: number) => void | Promise<void>;
  placeholder: string;
  sendLabel: string;
  viewOnce: boolean;
  onViewOnceChange: (value: boolean) => void;
}

export default function MessageComposer({
  draft,
  attachments,
  attachmentProgress = [],
  uploading = false,
  showEmojiPicker,
  replyingTo,
  onCancelReply,
  onDraftChange,
  onAttachmentsChange,
  onEmojiClick,
  onToggleEmoji,
  onSend,
  onSchedule,
  placeholder,
  sendLabel,
  viewOnce,
  onViewOnceChange,
}: Props) {
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Dayjs | null>(null);
  const [scheduling, setScheduling] = useState(false);

  const canSchedule =
    Boolean(draft.trim()) &&
    attachments.length === 0 &&
    !viewOnce &&
    !uploading;

  const openScheduleModal = () => {
    if (!canSchedule) return;

    setScheduledDate(dayjs().add(5, "minute"));
    setScheduleModalOpen(true);
  };

  const handleSchedule = async () => {
    if (!draft.trim()) {
      antdMessage.warning("Enter a message first");
      return;
    }

    if (attachments.length > 0 || viewOnce) {
      antdMessage.warning("Scheduled messages currently support text only");
      return;
    }

    if (!scheduledDate || !scheduledDate.isValid()) {
      antdMessage.warning("Select a scheduled date and time");
      return;
    }

    const timestamp = scheduledDate.valueOf();

    if (timestamp <= Date.now()) {
      antdMessage.warning("Choose a future date and time");
      return;
    }

    try {
      setScheduling(true);

      await onSchedule(timestamp);

      setScheduleModalOpen(false);
      setScheduledDate(null);
    } catch (error) {
      console.error("Could not schedule message:", error);
      antdMessage.error("Could not schedule message");
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      {showEmojiPicker && (
        <div
          style={{
            position: "absolute",
            bottom: "100%",
            right: 0,
            zIndex: 1000,
          }}
        >
          <EmojiPicker onEmojiClick={onEmojiClick} />
        </div>
      )}

      {/* REPLY PREVIEW */}
      {replyingTo && (
        <div className="composer-reply-preview">
          <div className="composer-reply-indicator" />

          <div className="composer-reply-content">
            <div className="composer-reply-header">
              <MessageOutlined />
              <span>
                {replyingTo.mine ? "You" : "Replying to message"}
              </span>
            </div>

            <div className="composer-reply-text">
              {replyingTo.text ||
                (replyingTo.attachments?.length
                  ? `📎 ${replyingTo.attachments.length} attachment(s)`
                  : "Message")}
            </div>
          </div>

          <Button
            type="text"
            className="composer-reply-close"
            icon={<CloseOutlined />}
            onClick={onCancelReply}
            title="Cancel reply"
          />
        </div>
      )}

      {/* UPLOAD PROGRESS */}
      {uploading && attachments.length > 0 && (
        <div
          style={{
            padding: "8px 12px",
            marginBottom: 8,
            borderRadius: 8,
            background: "var(--card-bg, #0A1713)",
          }}
        >
          {attachments.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 6,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    color: "var(--text-primary, #fff)",
                    fontSize: 12,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {file.name}
                </div>

                <Progress
                  percent={attachmentProgress[index] ?? 0}
                  size="small"
                  status="active"
                />
              </div>

              <span
                style={{
                  color: "var(--text-muted, #aaa)",
                  fontSize: 11,
                }}
              >
                {attachmentProgress[index] ?? 0}%
              </span>
            </div>
          ))}
        </div>
      )}

      {/* MESSAGE COMPOSER */}
      <div
        className="message-composer"
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          flexWrap: "nowrap",
        }}
      >
        <AttachmentPicker
          files={attachments}
          onChange={onAttachmentsChange}
          viewOnce={viewOnce}
        />

        <Button
          type="text"
          icon={<SmileOutlined />}
          title="Choose emoji"
          style={{ color: "#fff" }}
          onClick={onToggleEmoji}
          disabled={uploading}
        />

        <Input.TextArea
          className="chat-message-input"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onPressEnter={(event) => {
            if (!event.shiftKey && !uploading) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder={placeholder}
          disabled={uploading}
          autoSize={{ minRows: 1, maxRows: 5 }}
        />

        {/* VIEW ONCE */}
        {attachments.some(
          (file) =>
            file.type.startsWith("image/") ||
            file.type.startsWith("video/")
        ) && (
          <Tooltip
            title={
              viewOnce ? "View Once enabled" : "Enable View Once"
            }
          >
            <Button
              type="text"
              icon={
                viewOnce ? <EyeInvisibleOutlined /> : <EyeOutlined />
              }
              onClick={() => onViewOnceChange(!viewOnce)}
              disabled={uploading}
              style={{
                color: viewOnce
                  ? "#fff"
                  : "var(--text-primary, #fff)",
              }}
            />
          </Tooltip>
        )}

        {/* SCHEDULE MESSAGE */}
        <Tooltip
          title={
            !canSchedule
              ? "Scheduling currently supports text messages only"
              : "Schedule message"
          }
        >
          <Button
            type="text"
            icon={<ScheduleOutlined />}
            onClick={openScheduleModal}
            disabled={!canSchedule}
            style={{
              color: "var(--text-primary, #fff)",
            }}
          />
        </Tooltip>

        {/* NORMAL SEND */}
        <Tooltip
          title={uploading ? "Uploading attachments..." : sendLabel}
        >
          <Button
            type="primary"
            icon={
              uploading ? <LoadingOutlined /> : <SendOutlined />
            }
            onClick={onSend}
            loading={uploading}
            disabled={uploading}
            style={{
              backgroundColor: "#0d9489c7",
              borderColor: "#0d9489c7",
            }}
          >
            {sendLabel}
          </Button>
        </Tooltip>
      </div>

      {/* SCHEDULE MODAL */}
      <Modal
        title={
          <span>
            <ScheduleOutlined style={{ marginRight: 8 }} />
            Schedule message
          </span>
        }
        open={scheduleModalOpen}
        onCancel={() => {
          if (!scheduling) {
            setScheduleModalOpen(false);
          }
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => setScheduleModalOpen(false)}
            disabled={scheduling}
          >
            Cancel
          </Button>,
          <Button
            key="schedule"
            type="primary"
            icon={<ScheduleOutlined />}
            loading={scheduling}
            disabled={!scheduledDate}
            onClick={handleSchedule}
            style={{
              backgroundColor: "#0d9489",
              borderColor: "#0d9489",
            }}
          >
            Schedule message
          </Button>,
        ]}
        centered
        destroyOnHidden
      >
        <div style={{ padding: "12px 0" }}>
          <div
            style={{
              marginBottom: 12,
              color: "var(--text-muted, #888)",
              fontSize: 13,
            }}
          >
            Your message will be sent automatically at the selected
            date and time while pChats is running.
          </div>

          <div
            style={{
              padding: 12,
              marginBottom: 16,
              borderRadius: 8,
              background: "var(--card-bg, #0A1713)",
              color: "var(--text-primary, #fff)",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {draft}
          </div>

          <div style={{ marginBottom: 8, fontWeight: 500 }}>
            Select date and time
          </div>

          <DatePicker
            showTime={{
              format: "HH:mm",
              minuteStep: 5,
            }}
            format="DD MMM YYYY, HH:mm"
            value={scheduledDate}
            onChange={setScheduledDate}
            disabledDate={(current) =>
              current.isBefore(dayjs(), "day")
            }
            placeholder="Choose date and time"
            style={{ width: "100%" }}
            showNow={false}
            allowClear
          />

          <div
            style={{
              marginTop: 12,
              fontSize: 12,
              color: "var(--text-muted, #888)",
            }}
          >
            If pChats is closed when the scheduled time passes, the
            message will be marked as failed rather than sent late.
          </div>
        </div>
      </Modal>
    </div>
  );
}

