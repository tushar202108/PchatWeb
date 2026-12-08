
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";

import { Dropdown, Typography } from "antd";
import MessageAttachment from "./MessageAttachment";
import {
  MessageOutlined,
  LockOutlined,
  ForwardOutlined,
  ExclamationCircleFilled,
  StopOutlined,
  PushpinOutlined,
  DeleteOutlined,
  CheckOutlined,
  CopyOutlined,
  RotateRightOutlined,
  RotateLeftOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
// import type { AttachmentItem } from "../../types/attachment.types";
import Title from "antd/es/typography/Title";
import LinkPreview from "../Linkpreview/LinkPreview";
import "../../index.css";
import { getAttachment } from "../../utils/attachment.utils";
import { getChatCelebration, getDateKey, getDateLabel, getMessageDate, getMessageUrls, getTimeLabel, isImageFile, URL_REGEX, type ChatCelebrationItem, type Props, type RetryAttachment } from "../../types/MessageList.types";
import React from "react";
export default function MessageList({
  messages,
  isGroup = false,
  onDeleteMessageEveryOne,
  wallpaperUrl,
  selectedMessageIds,
  onToggleMessageSelection,
  onRetryAttachment,
  onReplyMessage,
  onCopyMessages,
  onForwardMessages,
  onDeleteMessages,
  pinnedMessageIds,
  onPinMessage,
  onUnpinMessage,
  loadOlderMessages,
  hasMoreMessages = false,
  loadingOlderMessages = false,
  loadingInitialMessages = false,
  onViewOnceOpened,
}: Props) {
  const messageListRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{
    x: number;
    y: number;
  } | null>(null);
  const isRequestingOlderRef = useRef(false);
  const previousScrollMetricsRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  const wasAtBottomRef = useRef(true);
  const isSelectionMode = selectedMessageIds.length > 0;
  const autoFillingOlderRef = useRef(false);
  const [showLatestButton, setShowLatestButton] = useState(false);
  const [celebration, setCelebration] = useState<{
    item: ChatCelebrationItem;
    key: number;
  } | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const initializedMessageScanRef = useRef(false);
  const celebrationCounterRef = useRef(0);
  const observedInitialLoadingRef = useRef(false);

  useEffect(() => {
    if (loadingInitialMessages) {
      observedInitialLoadingRef.current = true;
      return;
    }

    // Don't animate messages restored from local storage.
    if (!initializedMessageScanRef.current) {
      if (observedInitialLoadingRef.current || messages.length > 0) {
        messages.forEach((message) => {
          seenMessageIdsRef.current.add(
            String(message.id ?? "")
          );
        });
      }

      initializedMessageScanRef.current = true;
      return;
    }

    messages.forEach((message) => {
      const messageId = String(message.id ?? "");

      if (!messageId || seenMessageIdsRef.current.has(messageId)) {
        return;
      }

      seenMessageIdsRef.current.add(messageId);

      if (message.deleted || message.deletedForEveryone) return;

      // Your message content may be stored as text or content.
      const messageText = String(
        (message as any).text ??
        (message as any).content ??
        ""
      );

      const item = getChatCelebration(messageText);

      if (item) {
        celebrationCounterRef.current += 1;

        setCelebration({
          item,
          key: celebrationCounterRef.current,
        });
      }
    });
  }, [messages, loadingInitialMessages]);


  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);


  // Remove the celebration after 1.5 seconds.
  useEffect(() => {
    if (!celebration) return;

    const timer = window.setTimeout(() => {
      setCelebration((current) =>
        current?.key === celebration.key ? null : current
      );
    }, 2100);

    return () => window.clearTimeout(timer);
  }, [celebration]);
  useLayoutEffect(() => {
    const element = messageListRef.current;

    if (
      !element ||
      loadingInitialMessages ||
      loadingOlderMessages ||
      messages.length === 0 ||
      !hasMoreMessages ||
      !loadOlderMessages
    ) {
      if (!hasMoreMessages) {
        autoFillingOlderRef.current = false;
      }

      return;
    }

    const frame = requestAnimationFrame(() => {
      const currentElement = messageListRef.current;

      if (!currentElement) return;

      // If messages don't fill the container, load another page.
      const hasScrollableContent =
        currentElement.scrollHeight >
        currentElement.clientHeight + 1;

      if (hasScrollableContent) {
        autoFillingOlderRef.current = false;
        return;
      }

      if (isRequestingOlderRef.current) return;

      autoFillingOlderRef.current = true;

      previousScrollMetricsRef.current = {
        scrollHeight: currentElement.scrollHeight,
        scrollTop: currentElement.scrollTop,
      };

      isRequestingOlderRef.current = true;

      void Promise.resolve(loadOlderMessages())
        .catch((error) => {
          console.error(
            "Failed to auto-load older messages:",
            error
          );
        })
        .finally(() => {
          isRequestingOlderRef.current = false;
        });
    });

    return () => cancelAnimationFrame(frame);
  }, [
    messages,
    hasMoreMessages,
    loadingInitialMessages,
    loadingOlderMessages,
    loadOlderMessages,
  ]);

  let previousDate = "";

  const wallpaperStyle: CSSProperties = wallpaperUrl
    ? {
      backgroundImage: `
          linear-gradient(
            rgba(0, 0, 0, 0.18),
            rgba(0, 0, 0, 0.18)
          ),
          url(${JSON.stringify(wallpaperUrl)})
        `,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      backgroundAttachment: "local",
    }
    : {
      backgroundColor: "var(--bg-main)",
    };
  const handleMessageListScroll = () => {
    const element = messageListRef.current;
    if (!element) return;

    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    wasAtBottomRef.current = distanceFromBottom < 100;

    // Show the latest-message button when scrolled up.
    setShowLatestButton(distanceFromBottom > 250);

    if (
      element.scrollTop <= 80 &&
      hasMoreMessages &&
      !loadingOlderMessages &&
      !isRequestingOlderRef.current &&
      loadOlderMessages
    ) {
      previousScrollMetricsRef.current = {
        scrollHeight: element.scrollHeight,
        scrollTop: element.scrollTop,
      };

      isRequestingOlderRef.current = true;

      void Promise.resolve(loadOlderMessages())
        .catch((error) => {
          console.error("Failed to load older messages:", error);
        })
        .finally(() => {
          isRequestingOlderRef.current = false;
        });
    }
  };

  const scrollToLatestMessage = () => {
    const element = messageListRef.current;
    if (!element) return;

    element.scrollTo({
      top: element.scrollHeight,
      behavior: "smooth",
    });

    wasAtBottomRef.current = true;
    setShowLatestButton(false);
  };
  const formatCountdown = (scheduledAt: number) => {
    const remaining = Math.max(
      0,
      Math.floor((scheduledAt - currentTime) / 1000)
    );

    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    const seconds = remaining % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s remaining`;
    }

    if (minutes > 0) {
      return `${minutes}m ${seconds}s remaining`;
    }

    return `${seconds}s remaining`;
  };
  return (
    <div
      className={`message-list ${wallpaperUrl ? "has-wallpaper" : ""}`}
      ref={messageListRef}
      onScroll={handleMessageListScroll}
      style={wallpaperStyle}
    >
      {celebration && (
        <div
          key={celebration.key}
          className="chat-celebration-overlay"
          aria-hidden="true"
        >
          {Array.from({ length: 40 }).map((_, index) => (
            <span
              key={`${celebration.key}-${index}`}
              className="chat-celebration-particle"
              style={{
                left: `${5 + Math.random() * 90}%`,
                top: `${10 + Math.random() * 80}%`,
                animationDelay: `${Math.random() * 250}ms`,
                animationDuration: `${1.2 + Math.random() * 0.5}s`,
                "--move-x": `${-100 + Math.random() * 200}px`,
                "--rotate": `${-90 + Math.random() * 180}deg`,
                "--particle-size": `${45 + Math.random() * 65}px`,
              } as React.CSSProperties}
            >
              {celebration.item.image ? (
                <img src={celebration.item.image} alt="" className="celebration-media" />
              ) : celebration.item.gif ? (
                <img src={celebration.item.gif} alt="" className="celebration-media" />
              ) : (
                celebration.item.emoji
              )}
            </span>
          ))}
        </div>
      )}
      {loadingInitialMessages && (
        <div className="older-messages-loading">
          Loading messages...
        </div>
      )}

      {loadingOlderMessages && (
        <div className="older-messages-loading">
          Loading older messages...
        </div>
      )}

      {!hasMoreMessages &&
        messages.length > 0 &&
        !loadingInitialMessages && (
          <div className="older-messages-loading">
            No older messages
          </div>
        )}
      {messages.length === 0 ? (
        <div className="chat-empty-state">
          <div className="chat-empty-card">
            <div className="chat-empty-icon">
              <MessageOutlined />
            </div>

            <Title level={5} className="chat-empty-title">
              No messages yet
            </Title>

            <Typography.Text className="chat-empty-subtitle">
              Send a message to start the conversation.
            </Typography.Text>

            <div className="chat-empty-badge">
              <LockOutlined />
              <span>
                Messages are private to this conversation
              </span>
            </div>
          </div>
        </div>
      ) : (
        messages.map((message) => {

          const messageDate = getMessageDate(message.createdAt);

          const dateKey = messageDate
            ? getDateKey(messageDate)
            : "";

          const showDate =
            Boolean(dateKey) && dateKey !== previousDate;

          if (dateKey) {
            previousDate = dateKey;
          }
          const isCallMessage = (message as any).messageType === "CALL";
          const allAttachments = message.attachments ?? [];

          // Normal images only. View Once images must not enter the image grid.
          const imageAttachments = allAttachments.filter(
            (file) =>
              isImageFile(file) &&
              getAttachment(file).viewOnce !== true
          );

          // View Once images, videos, and other attachments.
          const otherAttachments = allAttachments.filter(
            (file) =>
              !isImageFile(file) ||
              getAttachment(file).viewOnce === true
          );

          // Failed images: one retry button for the entire image grid.
          const failedImages = imageAttachments.filter(
            (file) =>
              getAttachment(file).uploadStatus === "failed"
          );

          // Check every attachment type, not just images.
          const hasUploadingAttachments = allAttachments.some(
            (file) =>
              getAttachment(file).uploadStatus === "uploading"
          );

          const hasFailedAttachments = allAttachments.some(
            (file) =>
              getAttachment(file).uploadStatus === "failed"
          );

          const hasPendingAttachments =
            hasUploadingAttachments || hasFailedAttachments;

          const visibleImages = imageAttachments.slice(0, 4);

          const remainingImages =
            imageAttachments.length - visibleImages.length;

          const hasImages = imageAttachments.length > 0;

          const isSelected = selectedMessageIds.includes(
            String(message.id)
          );
          const isPinned = pinnedMessageIds.includes(String(message.id));
          const scheduleStatus = (message as any).scheduleStatus;
          const scheduledAt = Number((message as any).scheduledAt);

          const isScheduledPending =
            (message as any).isScheduled === true &&
            scheduleStatus === "SCHEDULED" &&
            Number.isFinite(scheduledAt);
          const messageUrls = getMessageUrls(message.text ?? "");
          const scrollToMessage = (messageId: string) => {
            const target = document.getElementById(`message-${messageId}`);

            if (!target) {
              console.warn("Original message not found:", messageId);
              return;
            }

            target.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            target.classList.add("message-highlight");

            window.setTimeout(() => {
              target.classList.remove("message-highlight");
            }, 1800);
          };

          const formatCallDuration = (seconds: number) => {
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;

            return `${String(minutes).padStart(2, "0")}:${String(
              remainingSeconds
            ).padStart(2, "0")}`;
          };
          return (
            <Fragment key={message.id}>
              {showDate && messageDate && (
                <div className="message-date-separator">
                  <span>{getDateLabel(messageDate)}</span>
                </div>
              )}

              <Dropdown
                trigger={["contextMenu"]}
                menu={{
                  style: {
                    padding: "4px",
                    borderRadius: "12px",
                    boxShadow: "var(--glass-shadow)",
                    border: "1px solid var(--border-strong)",
                  },
                  items: [
                    {
                      key: "reply",
                      label: "Reply",
                      icon: <RotateLeftOutlined />,
                      disabled: Boolean(message.deleted),
                    },
                    {
                      key: "copy",
                      label: "Copy",
                      icon: <CopyOutlined />,
                      disabled: !message.text || Boolean(message.deleted),
                    },
                    {
                      key: "forward",
                      label: "Forward",
                      icon: <RotateRightOutlined />,
                      disabled: Boolean(message.deleted),
                    },
                    {
                      key: "select",
                      label: isSelected
                        ? "Deselect message"
                        : "Select message",

                      icon: <CheckOutlined />,
                    },
                    {
                      type: "divider",
                    },
                    {
                      key: "delete",
                      label: "Delete for Me",
                      danger: true,
                      icon: <DeleteOutlined />,
                    },
                    ...(message.mine
                      ? [
                        {
                          key: "deleteEveryone",
                          label: "Delete for Everyone",
                          danger: true,
                          icon: <DeleteOutlined />,

                        },
                      ]
                      : []),
                    {
                      key: isPinned ? "unpin" : "pin",
                      label: isPinned ? "Unpin message" : "Pin message",
                      icon: <PushpinOutlined />,
                      disabled: Boolean(message.deleted || message.deletedForEveryone),
                    },
                  ],
                  onClick: ({ key }) => {
                    if (key === "reply") {
                      onReplyMessage?.(message);
                    }

                    if (key === "copy") {
                      onCopyMessages([message]);
                    }

                    if (key === "forward") {
                      onForwardMessages([message]);
                    }

                    if (key === "select") {
                      onToggleMessageSelection(message);
                    }

                    if (key === "delete") {
                      onDeleteMessages([message]);
                    }
                    if (key === "deleteEveryone") {
                      onDeleteMessageEveryOne(message);
                    }
                    if (key === "pin") {
                      onPinMessage(message);
                    }

                    if (key === "unpin") {
                      onUnpinMessage(message);
                    }
                  },
                }}
              >
                <div
                  id={`message-${String(message.id)}`}
                  className={`message-bubble ${message.mine ? "mine" : "theirs"
                    } ${hasImages ? "has-message-images" : ""} ${isSelected ? "message-selected" : ""
                    }`}
                  onClick={() => {
                    if (isSelectionMode) {
                      onToggleMessageSelection(message);
                    }
                  }}
                  onTouchStart={(event) => {
                    if (isSelectionMode) return;

                    const touch = event.touches[0];

                    swipeStartRef.current = {
                      x: touch.clientX,
                      y: touch.clientY,
                    };
                  }}

                  onTouchEnd={(event) => {
                    if (isSelectionMode || !swipeStartRef.current) return;
                    const touch = event.changedTouches[0];
                    const deltaX = touch.clientX - swipeStartRef.current.x;
                    const deltaY = Math.abs(
                      touch.clientY - swipeStartRef.current.y
                    );
                    swipeStartRef.current = null;
                    if (deltaX >= 70 && deltaY <= 40) {
                      onReplyMessage?.(message);
                    }
                  }}
                >
                  {isSelected && (
                    <div className="message-selection-indicator">
                      ✓
                    </div>
                  )}
                  {isCallMessage ? (
                    <div className="call-history-message">
                      <div className="call-history-icon">
                        {(message as any).callType === "VIDEO" ? "📹" : "📞"}
                      </div>

                      <div className="call-history-details">
                        <strong>
                          {(message as any).callType === "VIDEO" ? "Video call" : "Voice call"}
                        </strong>

                        <span>
                          {(message as any).callStatus === "COMPLETED"
                            ? `Completed · ${formatCallDuration((message as any).duration ?? 0)}`
                            : (message as any).callStatus === "MISSED"
                              ? "Missed"
                              : (message as any).callStatus === "REJECTED"
                                ? "Declined"
                                : "Cancelled"}
                        </span>
                      </div>
                    </div>
                  ) :
                    message.deleted || message.deletedForEveryone ? (
                      <div className="deleted-message-placeholder">
                        <StopOutlined className="deleted-message-icon" />
                        <span>
                          {message.mine
                            ? "You deleted this message"
                            : "This message was deleted"}
                        </span>
                      </div>
                    ) : (
                      <>
                        {isGroup && !message.mine && (
                          <div className="message-sender-name">
                            {message.senderName || message.senderId || "Group member"}
                          </div>
                        )}
                        {message.forwarded && (
                          <div className="message-forwarded-label">
                            <ForwardOutlined />
                            <span>Forwarded</span>
                          </div>
                        )}

                        {/* Original replied message */}
                        {message.replyTo?.messageId && (
                          <div
                            className="message-reply-quote"
                            onClick={(event) => {
                              event.stopPropagation();

                              const replyMessageId = String(
                                message.replyTo?.messageId ?? ""
                              );

                              if (replyMessageId) {
                                scrollToMessage(replyMessageId);
                              }
                            }}
                            title="Jump to original message"
                          >
                            <div className="message-reply-quote-line" />

                            <div className="message-reply-quote-content">
                              <div className="message-reply-quote-sender">
                                {message.replyTo.mine
                                  ? "You"
                                  : message.replyTo.senderName || "Message"}
                              </div>

                              <div className="message-reply-quote-text">
                                {(() => {
                                  const originalMessage = messages.find(
                                    (item) =>
                                      String(item.id) ===
                                      String(message.replyTo?.messageId)
                                  );

                                  return (
                                    originalMessage?.text ||
                                    (originalMessage?.attachments?.length
                                      ? "📎 Attachment"
                                      : "Message")
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                        )}
                        {/* Message text */}
                        {message.text && (
                          <div className="message-text">
                            {message.text.split(URL_REGEX).map((part, index) => {
                              const isUrl = messageUrls.includes(part);

                              return isUrl ? (
                                <a
                                  key={index}
                                  href={part}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  {part}
                                </a>
                              ) : (
                                <React.Fragment key={index}>
                                  {part}
                                </React.Fragment>
                              );
                            })}
                          </div>
                        )}

                        {messageUrls.map((url) => (
                          <LinkPreview key={url} url={url} />
                        ))}

                        {/* IMAGE GRID */}
                        {hasImages && (
                          <div className="chat-image-grid-wrapper">
                            <div
                              className={`chat-image-grid count-${visibleImages.length}`}
                            >
                              {visibleImages.map((file, index) => (
                                <div
                                  className="chat-image-grid-item"
                                  key={file.id || `${file.name}-${index}`}
                                >
                                  <MessageAttachment
                                    file={file}
                                    attachments={imageAttachments}
                                    messageId={String(message.id)}
                                    senderId={String(message.senderId ?? "")}
                                    canOpenViewOnce={!message.mine}
                                    onViewOnceOpened={onViewOnceOpened}
                                    moreCount={
                                      index === 3 ? remainingImages : 0
                                    }
                                  />
                                </div>
                              ))}
                            </div>

                            {failedImages.length > 0 && (
                              <button
                                type="button"
                                className="chat-attachment-retry"
                                title={`${failedImages.length} image upload(s) failed. Click to retry.`}
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();

                                  onRetryAttachment?.(failedImages, message);
                                }}
                              >
                                <ExclamationCircleFilled />
                              </button>
                            )}
                          </div>
                        )}

                        {/* VIDEO, AUDIO, DOCUMENTS AND OTHER FILES */}
                        {otherAttachments.map((file, index) => (
                          <MessageAttachment
                            key={file.id || `${file.name}-other-${index}`}
                            file={file}
                            messageId={String(message.id)}
                            senderId={String(message.senderId ?? "")}
                            canOpenViewOnce={!message.mine}
                            onViewOnceOpened={onViewOnceOpened}
                            onRetry={(failedFile) => {
                              onRetryAttachment?.(
                                [failedFile as RetryAttachment],
                                message
                              );
                            }}
                          />
                        ))}
                      </>
                    )
                  }

                  {/* MESSAGE TIME AND DELIVERY STATUS */}
                  {/* <div className="message-meta">
                    {messageDate && (
                      <span className="message-time">
                        {getTimeLabel(messageDate)}
                      </span>
                    )}

                    {message.mine &&
                      !message.deleted &&
                      !message.deletedForEveryone &&
                      !hasPendingAttachments && (
                        <span
                          className={`message-ticks ${message.status ?? "sent"}`}
                          title={
                            message.status === "read"
                              ? "Read"
                              : message.status === "delivered"
                                ? "Delivered"
                                : "Sent"
                          }
                        >
                          {message.status === "sent" || !message.status
                            ? "✓"
                            : "✓✓"}
                        </span>
                      )}
                  </div> */}

                  {/* MESSAGE TIME AND DELIVERY STATUS */}
                  <div className="message-meta">

                    {isScheduledPending ? (
                      <span
                        className="scheduled-message-status"
                        title={`Scheduled for ${new Date(scheduledAt).toLocaleString()}`}
                      >
                        <ClockCircleOutlined />

                        <span>
                          {formatCountdown(scheduledAt)}
                        </span>

                        <span className="scheduled-message-time">
                          {new Date(scheduledAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>
                    ) : scheduleStatus === "SENDING" ? (
                      <span className="scheduled-message-status">
                        <ClockCircleOutlined />
                        Sending...
                      </span>
                    ) : scheduleStatus === "FAILED" ? (
                      <span className="scheduled-message-failed">
                        <ExclamationCircleFilled />
                        Failed
                      </span>
                    ) : scheduleStatus === "CANCELLED" ? (
                      <span className="scheduled-message-failed">
                        Cancelled
                      </span>
                    ) : (
                      <>
                        {messageDate && (
                          <span className="message-time">
                            {getTimeLabel(messageDate)}
                          </span>
                        )}

                        {message.mine &&
                          !message.deleted &&
                          !message.deletedForEveryone &&
                          !hasPendingAttachments && (
                            <span
                              className={`message-ticks ${message.status ?? "sent"}`}
                              title={
                                message.status === "read"
                                  ? "Read"
                                  : message.status === "delivered"
                                    ? "Delivered"
                                    : "Sent"
                              }
                            >
                              {message.status === "sent" || !message.status
                                ? "✓"
                                : "✓✓"}
                            </span>
                          )}
                      </>
                    )}

                  </div>



                </div>
              </Dropdown>
            </Fragment>
          );
        })

      )}
      {showLatestButton && (
        <button
          type="button"
          className="scroll-to-latest-button"
          onClick={scrollToLatestMessage}
          title="Scroll to latest message"
          aria-label="Scroll to latest message"
        />
      )}
    </div>
  );
}
