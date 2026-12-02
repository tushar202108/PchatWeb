
import { useEffect, useState } from "react";
import { Avatar, Button } from "antd";
import {
  ArrowLeftOutlined,
  TeamOutlined,
  UserOutlined,
  PhoneOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";

import type { Conversation } from "../../types/chats.type";
import { ProfileImage } from "../../services/ProfileImageService";
import "./chatHeader.css";

interface Props {
  selected: Conversation;
  onlineUsers: string[];
  onBack: () => void;
  onOpenDetails: () => void;
  onAudioCall: () => void;
  onVideoCall: () => void;
}

export default function ChatHeader({
  selected,
  onlineUsers,
  onBack,
  onOpenDetails,
  onAudioCall,
  onVideoCall,
}: Props) {
  const [profileImage, setProfileImage] = useState("");

  const isOnline = onlineUsers.includes(
    String(selected.username ?? "").trim().toLowerCase()
  );

  const isGroup = Boolean(
    selected.isGroup ||
    selected.groupId ||
    selected.id.startsWith("group-")
  );

  const peerUserId = !isGroup ? selected.id : undefined;

  useEffect(() => {
    let cancelled = false;

    setProfileImage("");

    if (!peerUserId) return;

    const loadProfileImage = async () => {
      try {
        const imageUrl = await ProfileImage.getProfileImage(peerUserId);

        if (!cancelled) {
          setProfileImage(imageUrl);
        }
      } catch (error) {
        if (!cancelled) {
          setProfileImage("");
        }

        console.error("Chat header profile image loading failed:", error);
      }
    };

    void loadProfileImage();

    return () => {
      cancelled = true;
    };
  }, [peerUserId]);

  useEffect(() => {
    if (isGroup || !peerUserId) return;

    const unsubscribe = ProfileImage.subscribe(
      (updatedUserId, imageUrl) => {
        if (updatedUserId === String(peerUserId)) {
          setProfileImage(imageUrl);
        }
      }
    );

    return unsubscribe;
  }, [peerUserId, isGroup]);

  return (
    <div className="chat-header">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        className="mobile-back-btn"
        onClick={onBack}
      />

      <button
        type="button"
        className="chat-header-details"
        onClick={onOpenDetails}
        aria-label="Open chat details"
      >
        <Avatar
          src={!isGroup ? profileImage || undefined : undefined}
          icon={
            profileImage && !isGroup
              ? undefined
              : isGroup
                ? <TeamOutlined />
                : <UserOutlined />
          }
        />

        <div className="user-status-container">
          <div className="user-info">
            <span className="selected-user-name">
              {selected.name}
            </span>

            <span className={isOnline ? "online-status" : "offline-status"}>
              <span
                className={`status-dot ${
                  isOnline ? "online-dot" : "offline-dot"
                }`}
              />
              {isOnline ? "Online" : "Offline"}
            </span>
          </div>
        </div>
      </button>

      {!isGroup && (
        <div className="chat-header-call-actions">
          <Button
            type="text"
            icon={<PhoneOutlined />}
            className="chat-header-call-btn"
            title="Voice call"
            aria-label="Start voice call"
            onClick={onAudioCall}
          />

          <Button
            type="text"
            icon={<VideoCameraOutlined />}
            className="chat-header-call-btn"
            title="Video call"
            aria-label="Start video call"
            onClick={onVideoCall}
          />
        </div>
      )}
    </div>
  );
}
