
import { useEffect, useState } from "react";
import {
  Avatar,
  Button,
  Dropdown,
  List,
} from "antd";
import {
  ContainerOutlined,
  RollbackOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";

import type { Conversation } from "../../types/chats.type";
import { ProfileImage } from "../../services/ProfileImageService";
import "../../index.css";

interface Props {
  item: Conversation;
  selected: boolean;
  onSelect: (item: Conversation) => void;
  onDelete: (item: Conversation) => void;
  onArchive: (id: string) => void;
}

export default function ConversationItem({
  item,
  selected,
  onSelect,
  onDelete,
  onArchive,
}: Props) {
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const isGroup = Boolean(
    item.isGroup || item.groupId || item.id.startsWith("group-")
  );
  // const profileUserId = String(item.userId ?? item.id);
console.log("itemOfUserDetails",item)

useEffect(() => {
    let cancelled = false;

    const loadImage = async () => {
        setProfileImage(null);

        try {
            if (isGroup) {
                if (!item.groupImage) return;

                const imageUrl =
                    await ProfileImage.getGroupProfileImage(
                        item.groupImage
                    );

                if (!cancelled) {
                    setProfileImage(imageUrl);
                }

                return;
            }

            // Use the actual peer user ID, not conversation ID.
            const peerUserId = item.id;

            if (peerUserId == null) {
                console.error(
                    "Missing peer user ID for conversation:",
                    item
                );
                return;
            }

            console.log("Loading profile image:", {
                conversationId: item.id,
                peerUserId: String(peerUserId),
                username: item.username,
            });

            const imageUrl =
                await ProfileImage.getProfileImage(peerUserId);

            if (!cancelled) {
                setProfileImage(imageUrl);
            }
        } catch (error) {
            console.error("Profile image loading failed:", error);

            if (!cancelled) {
                setProfileImage(null);
            }
        }
    };

    void loadImage();

    return () => {
        cancelled = true;
    };
}, [
    item.id,
    item.uniqueId,
    item.userId,
    item.groupImage,
    item.username,
    isGroup,
]);


  return (
    <Dropdown
      trigger={["contextMenu"]}
      overlayClassName="stylish-dropdown-overlay"
      menu={{
        style: {
          background: "var(--primary-hover)",
          padding: "4px",
          borderRadius: "12px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        },
        items: [
          {
            key: "delete",
            label: isGroup ? "Delete group" : "Delete conversation",
            danger: true,
          },
             {
            key: "archive",
            label: item.archived ? "Unarchive" : "Archive",
          },
        ],
        onClick: ({ key }) => {
          if (key === "delete") onDelete(item);
          if (key === "archive") onArchive(item.id);
        },
      }}
    >
      <div style={{ width: "100%" }}>
        <List.Item
          className={`conversation-item ${selected ? "selected" : ""}`}
          onClick={() => onSelect(item)}
          actions={[
            <div key="meta" className="conversation-side">
              {(item.unread ?? 0) > 0 && (
                <span className="conversation-unread">
                  {item.unread}
                </span>
              )}

              <Button
                type="text"
                size="small"
                className="conversation-archive-btn"
                icon={
                  item.archived ? (
                    <RollbackOutlined />
                  ) : (
                    <ContainerOutlined />
                  )
                }
                title={item.archived ? "Unarchive" : "Archive"}
                onClick={(event) => {
                  event.stopPropagation();
                  onArchive(item.id);
                }}
              />
            </div>,
          ]}
        >
          <List.Item.Meta
            className="conversation-last-message"
            avatar={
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
            }
            title={item.name}
            description={item.lastMessage}
          />
        </List.Item>
      </div>
    </Dropdown>
  );
}
