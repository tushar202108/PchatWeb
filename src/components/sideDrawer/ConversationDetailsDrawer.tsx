
import { useEffect, useState } from "react";
import {
  Avatar,
  Button,
  Drawer,
  Modal,
} from "antd";
import {
  CloseOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";

import type {
  ChatMessage,
  Conversation,
} from "../../types/chats.type";

import { ProfileImage } from "../../services/ProfileImageService";
import ConversationWallpaperPicker from "../chat/ConversationWallpaperPicker";
import SharedConversationContent from "../ConversationContent/ConversationContent";
import "./sideDrawer.css";

interface Props {
  selected: Conversation | null;
  onlineUsers: string[];
  open: boolean;
  messages: ChatMessage[];
  userId: string;
  onClose: () => void;
  onWallpaperChange: (url: string) => void;
}

export default function ConversationDetailsDrawer({
  selected,
  onlineUsers,
  open,
  userId,
  onClose,
  onWallpaperChange,
}: Props) {
  const [profileImage, setProfileImage] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const isGroup = Boolean(
    selected?.isGroup ||
    selected?.groupId ||
    String(selected?.id ?? "").startsWith("group-")
  );

  const peerUserId = selected && !isGroup
    ? String(selected.id)
    : undefined;

  const groupImageFile = isGroup
    ? selected?.groupImage
    : undefined;

  useEffect(() => {
    let cancelled = false;

    setProfileImage("");
    setPreviewOpen(false);

    const loadImage = async () => {
      try {
        let imageUrl: string;

        if (isGroup) {
          if (!groupImageFile) {
            console.warn("Group image filename is missing:", selected?.name);
            return;
          }

          console.log("Loading group image:", groupImageFile);

          imageUrl = await ProfileImage.getGroupProfileImage(
            groupImageFile
          );
          console.log("GROUP IMAGE FILE:", groupImageFile);
          console.log("GROUP IMAGE URL:", imageUrl);
          console.log("DRAWER GROUP IMAGE:", {
            groupName: selected?.name,
            groupImageFile: groupImageFile,
            imageUrl,
          });

          const testImage = new Image();

          testImage.onload = () => {
            console.log("DRAWER IMAGE RENDERED:", testImage.naturalWidth, testImage.naturalHeight);
          };

          testImage.onerror = () => {
            console.error("DRAWER IMAGE FAILED TO RENDER:", imageUrl);
          };

          testImage.src = imageUrl;

          if (!cancelled) {
            setProfileImage(imageUrl);
          }
        } else {
          if (!peerUserId) return;

          console.log("Loading personal profile image:", peerUserId);

          imageUrl = await ProfileImage.getProfileImage(peerUserId);
        }

        if (!cancelled) {
          setProfileImage(imageUrl);
        }
      } catch (error) {
        console.error(
          "Conversation details image loading failed:",
          isGroup ? groupImageFile : peerUserId,
          error
        );

        if (!cancelled) {
          setProfileImage("");
        }
      }
    };

    void loadImage();

    return () => {
      cancelled = true;
    };
  }, [
    selected?.id,
    selected?.name,
    isGroup,
    peerUserId,
    groupImageFile,
  ]);

  if (!selected) return null;

  const username = String(selected.username ?? "")
    .trim()
    .toLowerCase();

  const isOnline = onlineUsers.some(
    (user) => String(user).trim().toLowerCase() === username
  );
  

  return (
    
    <>
      <Drawer
        placement="right"
        width={600}
        open={open}
        onClose={onClose}
        closable={false}
        destroyOnHidden
        className="conversation-details-drawer"
        title={
          <div className="conversation-details-title">
            <span>{isGroup ? "Group information" : "Contact details"}</span>

            <Button
              type="text"
              aria-label="Close contact details"
              icon={<CloseOutlined />}
              onClick={onClose}
              className="conversation-details-close"
            />
          </div>
        }
      >
        <div className="conversation-details">
          <div className="conversation-details-profile">
            <button
              type="button"
              onClick={() => {
                if (profileImage) {
                  setPreviewOpen(true);
                }
              }}
              disabled={!profileImage}
              aria-label="View profile picture"
              style={{
                border: "none",
                padding: 0,
                background: "transparent",
                cursor: profileImage ? "pointer" : "default",
                borderRadius: "50%",
              }}
            >
              
              <Avatar
                size={100}
                src={profileImage || undefined}
                icon={
                  profileImage
                    ? undefined
                    : isGroup
                      ? <TeamOutlined />
                      : <UserOutlined />
                }
              />
            </button>

            <h3>{selected.name}</h3>

            {!isGroup && (
              <>
                <span
                  className={
                    isOnline
                      ? "conversation-online"
                      : "conversation-offline"
                  }
                >
                  <span className="conversation-status-dot" />
                  {isOnline ? "Online" : "Offline"}
                </span>

                {selected.username && <p>{selected.username}</p>}
              </>
            )}

            {isGroup && <span>Group</span>}
          </div>

          <ConversationWallpaperPicker
            conversationId={selected.id}
            onWallpaperChange={onWallpaperChange}
          />

          <SharedConversationContent
            key={selected.id}
            userId={userId}
            conversationId={String(selected.id)}
          />
        </div>
      </Drawer>

      <Modal
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        closable
        centered
        width="100vw"
        className="profile-image-fullscreen-modal"
        styles={{
          mask: {
            backgroundColor: "rgba(0, 0, 0, 0.95)",
          },
          content: {
            background: "transparent",
            boxShadow: "none",
            padding: 0,
          },
          body: {
            height: "90vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
          },
        } as any}
      >
        {profileImage && (
          <img
            src={profileImage}
            alt={`${selected.name} profile`}
            style={{
              maxWidth: "95vw",
              maxHeight: "90vh",
              objectFit: "contain",
              borderRadius: 8,
            }}
          />
        )}
      </Modal>
    </>
  );
}
