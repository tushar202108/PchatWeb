
import React, { useEffect, useState } from "react";
import { Modal, Spin } from "antd";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
} from "@ant-design/icons";

import type {
  MessageAttachmentProps,
} from "../../types/attachment.types";

import {
  getAttachment,
  isAudioAttachment,
  isImageAttachment,
  isVideoAttachment,
  loadAttachmentUrl,
} from "../../utils/attachment.utils";

import { chatService } from "../../services/chatService";

import ImageAttachment from "./ImageAttachment/ImageAttachment";
import VideoAttachment from "./VideoAttachment/VideoAttchment";
import AudioAttachment from "./AudioAttachment/AudioAttachment";
import FileAttachment from "./FileAttchment/FileAttchment";

import "./AttachmentPicker.css";

const MessageAttachment: React.FC<MessageAttachmentProps> = ({
  file,
  attachments,
  moreCount = 0,
  onRetry,
  messageId,
  senderId,
  canOpenViewOnce = true,
  onViewOnceOpened,
}) => {
  const attachment = getAttachment(file);

  const fileName = attachment.name || "Attachment";

  const isViewOnce =
    attachment.viewOnce === true ||
    (file as any)?.viewOnce === true ||
    (file as any)?.file?.viewOnce === true;

  const image = isImageAttachment(file);
  const video = isVideoAttachment(file);
  const audio = isAudioAttachment(file);

  const viewOnceKey = `view-once-${(attachment as any).fileId ?? attachment.id ?? ""
    }`;

  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const [viewOnceUrl, setViewOnceUrl] = useState("");
  const [viewOnceLoading, setViewOnceLoading] = useState(false);

  const [viewOnceOpened, setViewOnceOpened] = useState(() => {
    return (
      viewOnceKey !== "view-once-" &&
      localStorage.getItem(viewOnceKey) === "opened"
    );
  });
  useEffect(() => {
    if (attachment.viewOnceStatus === "opened") {
      setViewOnceOpened(true);
    }
  }, [attachment.viewOnceStatus]);

  // Normal attachments only.
  useEffect(() => {
    let active = true;
    let objectUrl = "";

    const load = async () => {
      if (isViewOnce) {
        setPreviewUrl("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setPreviewUrl("");

        const url = await loadAttachmentUrl(file);

        if (
          url.startsWith("blob:") &&
          (attachment.file instanceof Blob || file instanceof Blob)
        ) {
          objectUrl = url;
        }

        if (active) {
          setPreviewUrl(url);
        }
      } catch (error) {
        console.error(
          `Failed to load attachment "${fileName}":`,
          error
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, isViewOnce]);

  // Open View Once media.
  const handleOpenViewOnce = async () => {
    console.log("VIEW ONCE CLICKED", {
      isViewOnce,
      canOpenViewOnce,
      messageId,
      senderId,
      callbackAvailable: typeof onViewOnceOpened === "function",
    });

    if (
      !isViewOnce ||
      !canOpenViewOnce ||
      viewOnceOpened ||
      viewOnceLoading
    ) {
      console.warn("View Once opening blocked");
      return;
    }

    const downloadUrl = (attachment as any).downloadUrl;

    if (!downloadUrl) {
      console.error("View Once download URL missing:", attachment);
      return;
    }
    const blob = await chatService.downloadAttachment(downloadUrl);
    try {
      await window.chatStorage.setViewOnceProtection(true);
    } catch (error) {
      console.warn("Screen-capture protection unavailable:", error);
    }
    try {
      setViewOnceLoading(true);
      const objectUrl = URL.createObjectURL(blob);

      setViewOnceUrl(objectUrl);

      if (!messageId || !senderId) {
        console.error("Cannot send OPENED: missing messageId or senderId", {
          messageId,
          senderId,
        });
        return;
      }

      if (typeof onViewOnceOpened !== "function") {
        console.error("Cannot send OPENED: callback is not connected");
        return;
      }
      onViewOnceOpened(messageId, senderId);
    } catch (error) {
      console.error("Unable to open View Once media:", error);
    } finally {
      setViewOnceLoading(false);
    }
  };
  // Closing consumes the local View Once state.
  const closeViewOnce = async () => {
    if (viewOnceUrl) {
      URL.revokeObjectURL(viewOnceUrl);
    }

    try {
      await window.chatStorage.setViewOnceProtection(false);
    } catch (error) {
      console.warn("Unable to disable View Once protection:", error);
    }

    setViewOnceUrl("");
    setViewOnceOpened(true);

    if (viewOnceKey !== "view-once-") {
      localStorage.setItem(viewOnceKey, "opened");
    }
  };

  // View Once placeholder.
  if (isViewOnce && (image || video)) {
    return (
      <>
        <button
          type="button"
          className={`view-once-attachment ${viewOnceOpened ? "view-once-opened" : ""
            }`}
          onClick={handleOpenViewOnce}
          disabled={viewOnceOpened || viewOnceLoading}
          title={
            viewOnceOpened
              ? "This media has already been opened"
              : "Open View Once media"
          }
        >
          <span className="view-once-attachment-icon">
            {viewOnceOpened ? (
              <EyeInvisibleOutlined />
            ) : (
              <EyeOutlined />
            )}
          </span>

          <span className="view-once-attachment-info">
            <strong>
              {viewOnceOpened ? "Opened" : "View Once"}
            </strong>
            <span>
              {viewOnceOpened
                ? "This media can no longer be opened"
                : viewOnceLoading
                  ? "Opening media..."
                  : "Tap to view photo or video"}
            </span>
          </span>

          {viewOnceLoading && <Spin size="small" />}
        </button>

        <Modal
          open={Boolean(viewOnceUrl)}
          onCancel={closeViewOnce}
          footer={null}
          centered
          width="auto"
          destroyOnHidden
          closable
          className="view-once-modal"
        >
          {image ? (
            <img
              src={viewOnceUrl}
              alt="View Once"
              className="view-once-modal-media"
              onContextMenu={(event) => event.preventDefault()}
              draggable={false}
            />
          ) : (
            <video
              src={viewOnceUrl}
              className="view-once-modal-media"
              controls
              autoPlay
              playsInline
              controlsList="nodownload"
              onContextMenu={(event) => event.preventDefault()}
            />
          )}
        </Modal>
      </>
    );
  }

  if (loading && !previewUrl) {
    return <div>Loading {fileName}...</div>;
  }

  if (image && previewUrl) {
    return (
      <ImageAttachment
        file={file}
        previewUrl={previewUrl}
        attachments={attachments?.length ? attachments : [file]}
        moreCount={moreCount}
        onRetry={onRetry}
      />
    );
  }

  if (video && previewUrl) {
    return (
      <VideoAttachment
        file={file}
        previewUrl={previewUrl}
        onRetry={onRetry}
      />
    );
  }

  if (audio) {
    return (
      <AudioAttachment
        file={file}
        previewUrl={previewUrl}
        onRetry={onRetry}
      />
    );
  }

  return (
    <FileAttachment
      file={file}
      previewUrl={previewUrl}
      onRetry={onRetry}
    />
  );
};

export default MessageAttachment;
