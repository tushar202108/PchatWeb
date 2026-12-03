import { useEffect, useMemo, useState } from "react";
import { Avatar, Input, Modal, Typography } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { chatService } from "../../services/chatService";
import { useAuth } from "../../context/authContext";
import { ProfileImage } from "../../services/ProfileImageService";
import {
  AVATAR_TONES,
  type NewChatModalProps,
  type NewChatContact,
} from "../../types/NewChatModal.types";
import "../../index.css"
const { Text } = Typography;


function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function toneFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export default function NewChatModal({
  open,
  onClose,
  onSelect, onContactsLoaded,
}: NewChatModalProps) {
  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState<NewChatContact[]>([]);
  const { user } = useAuth();
  const [profileImages, setProfileImages] = useState<Record<string, string>>({});
  const fetchContacts = async (userId: any) => {
    try {
      const response = await chatService.getContacts(userId);
      const formattedContacts = response.map((contact: any) => ({
        id: String(contact.uniqueId),
        name: contact.username || contact.email,
        subtitle: contact.email,
      }));
      setContacts(formattedContacts);
      onContactsLoaded(formattedContacts);
    } catch (error) {
      console.error("Error fetching contacts:", error);
    }
  };
  useEffect(() => {
    fetchContacts(0);
  }, [user?.id]);
  useEffect(() => {
    let cancelled = false;

    const unsubscribe = ProfileImage.subscribe((userId, url) => {
      if (cancelled) return;

      setProfileImages((previous) => ({
        ...previous,
        [String(userId)]: url,
      }));
    });

    const loadImages = async () => {
      await Promise.all(
        contacts.map(async (contact) => {
          try {
            const imageUrl = await ProfileImage.getProfileImage(contact.id);

            if (!cancelled) {
              setProfileImages((previous) => ({
                ...previous,
                [contact.id]: imageUrl,
              }));
            }
          } catch (error) {
            console.warn(
              `Unable to load contact profile image: ${contact.id}`,
              error
            );
          }
        })
      );
    };

    void loadImages();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [contacts]);
  const searchedContacts = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) return contacts;

    return contacts.filter((contact) => contact.name.toLowerCase().includes(q));
  }, [contacts, query]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const handlePick = (contact: NewChatContact) => {
    setQuery("");
    onSelect(contact);
  };

  return (
    <Modal
      rootClassName="create-group-modal new-chat-modal"
      title="New Chat"
      open={open}
      centered
      footer={null}
      destroyOnHidden
      width={440}
      onCancel={handleClose}
    >
      <Input
        className="new-chat-search"
        prefix={<SearchOutlined />}
        placeholder="Search contacts"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onPressEnter={() => {
          if (searchedContacts.length === 1) {
            handlePick(searchedContacts[0]);
          }
        }}
        allowClear
        autoFocus
        size="large"
      />

      <div className="new-chat-section-label">
        {query.trim() ? "Results" : "All contacts"}
      </div>

      <div className="new-chat-list">
        {searchedContacts.length === 0 ? (
          <Text className="group-members-empty">No contacts found</Text>
        ) : (
          searchedContacts.map((contact) => (
            <div
              key={contact.id}
              role="button"
              tabIndex={0}
              className="new-chat-row"
              onClick={() => handlePick(contact)}
              onKeyDown={(event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  handlePick(contact);
                }
              }}
            >
              <span className="new-chat-avatar-wrapper">
                <Avatar
                  className="new-chat-avatar"
                  src={profileImages[contact.id] || undefined}
                  style={{
                    background: toneFor(contact.id),
                  }}
                >
                  {initialsOf(contact.name)}
                </Avatar>

                {contact.online && (
                  <span className="new-chat-online" />
                )}
              </span>

              <span className="new-chat-info">
                <span className="new-chat-name">{contact.name}</span>
                {contact.subtitle && (
                  <span className="new-chat-sub">{contact.subtitle}</span>
                )}
              </span>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}