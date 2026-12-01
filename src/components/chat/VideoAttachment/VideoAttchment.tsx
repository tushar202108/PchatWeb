
import React, { useRef, useState } from "react";
import { Progress, Tooltip } from "antd";
import {
  ExclamationCircleFilled,
  PlayCircleFilled,
  EyeInvisibleOutlined,
} from "@ant-design/icons";

import type { AttachmentComponentProps } from "../../../types/attachment.types";
import { getAttachment } from "../../../utils/attachment.utils";
import "../AttachmentPicker.css";

const VideoAttachment: React.FC<AttachmentComponentProps> = ({
  file,
  previewUrl,
  onRetry,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const attachment = getAttachment(file);

  const isUploading = attachment.uploadStatus === "uploading";
  const isFailed = attachment.uploadStatus === "failed";
  const isViewOnce = attachment.viewOnce === true;
  const uploadProgress = attachment.uploadProgress ?? 0;

  const handlePlayVideo = async () => {
    try {
      const video = videoRef.current;

      if (!video || !previewUrl || isUploading || isFailed || isViewOnce) {
        return;
      }

      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
    } catch (error) {
      console.error("Unable to play video:", error);
    }
  };

  const handleRetry = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    onRetry?.(file);
  };

  // View Once video: do not render the actual video or its preview.
  if (isViewOnce) {
    return (
      <div
        className="message-video-attachment"
        style={{
          width: 260,
          minHeight: 150,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: "#172b32",
          color: "#fff",
          borderRadius: 12,
        }}
      >
        <EyeInvisibleOutlined style={{ fontSize: 34 }} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>
          View Once Video
        </span>
        <span style={{ fontSize: 11, opacity: 0.7 }}>
          Video can only be viewed once
        </span>

        {isUploading && (
          <Progress
            percent={uploadProgress}
            size="small"
            style={{ width: 150 }}
          />
        )}

        {isFailed && (
          <Tooltip title="Video upload failed. Click to retry.">
            <button
              type="button"
              className="attachment-retry-button"
              onClick={handleRetry}
            >
              <ExclamationCircleFilled />
            </button>
          </Tooltip>
        )}
      </div>
    );
  }

  // Normal video attachment.
  return (
    <div className="message-video-attachment upload-attachment-wrapper">
      <video
        ref={videoRef}
        src={previewUrl || undefined}
        className="message-video-preview"
        controls={!isUploading && !isFailed}
        playsInline
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={(event) => {
          console.error(
            "Video loading failed:",
            event.currentTarget.error
          );
        }}
      />

      {isUploading && (
        <div className="attachment-upload-overlay">
          <Progress
            type="circle"
            percent={uploadProgress}
            size={48}
            strokeColor="#10b981"
            trailColor="rgba(255,255,255,0.3)"
          />
        </div>
      )}

      {isFailed && (
        <Tooltip title="Video upload failed. Click to retry.">
          <button
            type="button"
            className="attachment-retry-button"
            onClick={handleRetry}
          >
            <ExclamationCircleFilled />
          </button>
        </Tooltip>
      )}

      {!isUploading && !isFailed && !isPlaying && previewUrl && (
        <PlayCircleFilled
          className="video-play-indicator"
          onClick={handlePlayVideo}
        />
      )}
    </div>
  );
};

export default VideoAttachment;
