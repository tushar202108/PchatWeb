
import { useEffect, useState } from "react";
import { Avatar, Button, Tooltip } from "antd";
import {
  ArrowLeftOutlined,
  TeamOutlined,
  UserOutlined,
  PhoneOutlined,
  VideoCameraOutlined,
  AppstoreOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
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

  const isGroup = Boolean(
    selected.isGroup ||
    selected.groupId ||
    selected.id.startsWith("group-")
  );

  const peerUserId = !isGroup ? selected.id : undefined;
  const navigate = useNavigate();
  const isOnline = !isGroup && onlineUsers.some(
    (username) =>
      username.trim().toLowerCase() ===
      String(selected.username ?? "").trim().toLowerCase()
  );

  // Load personal or group image.
  useEffect(() => {
    let cancelled = false;

    setProfileImage("");

    const loadImage = async () => {
      try {
        const imageUrl = isGroup
          ? selected.groupImage
            ? await ProfileImage.getGroupProfileImage(selected.groupImage)
            : ""
          : await ProfileImage.getProfileImage(selected.id);

        if (!cancelled) {
          setProfileImage(imageUrl || "");
        }
      } catch (error) {
        if (!cancelled) {
          setProfileImage("");
        }

        console.error("Chat header image loading failed:", error);
      }
    };

    void loadImage();

    return () => {
      cancelled = true;
    };
  }, [selected.id, selected.groupImage, isGroup]);

  // Listen for personal profile image updates.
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

  // Listen for group image updates.
  useEffect(() => {
    if (!isGroup || !selected.groupImage) return;

    const unsubscribe = ProfileImage.subscribeGroup(
      (updatedFileName, imageUrl) => {
        if (updatedFileName === selected.groupImage) {
          setProfileImage(imageUrl);
        }
      }
    );

    return unsubscribe;
  }, [isGroup, selected.groupImage]);

  return (
    <div className="chat-header" >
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
          src={profileImage || undefined}
          icon={
            profileImage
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

            {!isGroup && (
              <span className={isOnline ? "online-status" : "offline-status"}>
                <span
                  className={`status-dot ${isOnline ? "online-dot" : "offline-dot"
                    }`}
                />
                {isOnline ? "Online" : "Offline"}
              </span>
            )}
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
      {isGroup && selected?.boardId && (
        <Tooltip title="Open Group Whiteboard">
          <Button
            className="white-board-button"
            icon={<AppstoreOutlined />}
            onClick={() =>
              navigate(`/whiteboard/${selected.boardId}`, {
                state: {
                  groupId: selected.groupId ?? selected.id,
                  groupName: selected.name,
                },
              })
            }
          />
        </Tooltip>
      )}
    </div>
  );
}
