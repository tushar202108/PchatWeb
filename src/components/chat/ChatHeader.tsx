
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

  // Group calling
  onGroupAudioCall?: () => void;
  onGroupVideoCall?: () => void;
}

export default function ChatHeader({
  selected,
  onlineUsers,
  onBack,
  onOpenDetails,
  onAudioCall,
  onVideoCall,
  onGroupAudioCall,
  onGroupVideoCall,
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
                  className={`status-dot ${
                    isOnline ? "online-dot" : "offline-dot"
                  }`}
                />
                {isOnline ? "Online" : "Offline"}
              </span>
            )}
          </div>
        </div>
      </button>

      {!isGroup ? (
        <div className="chat-header-call-actions">
          <Tooltip title="Voice call">
            <Button
              type="text"
              icon={<PhoneOutlined />}
              className="chat-header-call-btn"
              aria-label="Start voice call"
              onClick={onAudioCall}
            />
          </Tooltip>

          <Tooltip title="Video call">
            <Button
              type="text"
              icon={<VideoCameraOutlined />}
              className="chat-header-call-btn"
              aria-label="Start video call"
              onClick={onVideoCall}
            />
          </Tooltip>
        </div>
      ) : (
        <div className="chat-header-call-actions">
          <Tooltip title="Start group voice call">
            <Button
              type="text"
              icon={<PhoneOutlined />}
              className="chat-header-call-btn group-call-btn"
              aria-label="Start group voice call"
              onClick={onGroupAudioCall}
            />
          </Tooltip>

          <Tooltip title="Start group video call">
            <Button
              type="text"
              icon={<VideoCameraOutlined />}
              className="chat-header-call-btn group-call-btn"
              aria-label="Start group video call"
              onClick={onGroupVideoCall}
            />
          </Tooltip>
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
