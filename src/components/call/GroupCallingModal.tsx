
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Button,
    Modal,
    Spin,
    Tooltip,
    Typography,
    message as antdMessage,
} from "antd";

import {
    AudioOutlined,
    AudioMutedOutlined,
    VideoCameraOutlined,
    VideoCameraAddOutlined,
    VideoCameraFilled,
    SoundOutlined,
    PhoneOutlined,
    UserOutlined,
    CloseOutlined,
    ExpandOutlined,
    TeamOutlined,
} from "@ant-design/icons";

import { groupService } from "../../services/groupServices";
import { ProfileImage } from "../../services/ProfileImageService";

import type { Conversation } from "../../types/chats.type";
import type { GroupMember } from "../../types/groupInfoModal.types";

import "./groupCalling.css";
import { webSocketService } from "../../Axios/webSocketService";

const { Text, Title } = Typography;

export interface GroupCallContact {
    id: string;
    name: string;
    email?: string;
}

interface GroupCallingModalProps {
    open: boolean;
    group: Conversation | null;
    currentUserId: string;
    contacts?: GroupCallContact[];
    callType: "AUDIO" | "VIDEO";
    onClose: () => void;
}

interface Participant {
    id: string;
    name: string;
    role: string;
    isMe: boolean;
    avatar?: string;
}

export default function GroupCallingModal({
    open,
    group,
    currentUserId,
    contacts = [],
    callType,
    onClose,
}: GroupCallingModalProps) {
    const [members, setMembers] = useState<GroupMember[]>([]);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [loading, setLoading] = useState(false);

    const [callStarted, setCallStarted] = useState(false);
    const [muted, setMuted] = useState(false);
    const [cameraEnabled, setCameraEnabled] = useState(
        callType === "VIDEO"
    );
    const [speakerEnabled, setSpeakerEnabled] = useState(true);
    const [expanded, setExpanded] = useState(false);

    const groupId = useMemo(
        () => group?.groupId || group?.id || "",
        [group]
    );

    const loadMembers = useCallback(async () => {
        if (!groupId) return;

        try {
            setLoading(true);

            const response = await groupService.getGroupMembers(groupId);

            const result: GroupMember[] = Array.isArray(response)
                ? response
                : Array.isArray(response?.members)
                    ? response.members
                    : Array.isArray(response?.data)
                        ? response.data
                        : Array.isArray(response?.data?.members)
                            ? response.data.members
                            : [];

            const activeMembers = result.filter(
                (member) =>
                    member.status?.toUpperCase() === "ACTIVE"
            );

            setMembers(activeMembers);
        } catch (error) {
            console.error("Unable to load group call participants:", error);
            antdMessage.error("Unable to load group participants");
        } finally {
            setLoading(false);
        }
    }, [groupId]);

    useEffect(() => {
        if (!open || !groupId) return;

        setCallStarted(false);
        setMuted(false);
        setCameraEnabled(callType === "VIDEO");
        setSpeakerEnabled(true);

        void loadMembers();
    }, [open, groupId, callType, loadMembers]);

    useEffect(() => {
        if (!members.length) {
            setParticipants([]);
            return;
        }

        let cancelled = false;

        const loadParticipantDetails = async () => {
            const result = await Promise.all(
                members.map(async (member) => {
                    const memberId = String(member.userId);

                    const contact = contacts.find(
                        (item) =>
                            String(item.id) === memberId ||
                            item.email?.toLowerCase() === memberId.toLowerCase()
                    );

                    const creator = member.chatGroup?.createdBy;

                    const name =
                        contact?.name ||
                        (creator && String(creator.id) === memberId
                            ? creator.username
                            : "") ||
                        (memberId === String(currentUserId)
                            ? "You"
                            : `User ${memberId}`);

                    let avatar: string | undefined;

                    try {
                        avatar = await ProfileImage.getProfileImage(memberId);
                    } catch {
                        avatar = undefined;
                    }

                    return {
                        id: memberId,
                        name,
                        role: member.role || "MEMBER",
                        isMe: memberId === String(currentUserId),
                        avatar,
                    };
                })
            );

            if (!cancelled) {
                setParticipants(result);
            }
        };

        void loadParticipantDetails();

        return () => {
            cancelled = true;
        };
    }, [members, contacts, currentUserId]);

const handleStartCall = () => {
    if (!groupId || !participants.length) {
        antdMessage.warning("No active group members found");
        return;
    }

    const callId = crypto.randomUUID();

    const payload = {
        callId,
        groupId,
        senderId: String(currentUserId),
        signalType: "GROUP_CALL_REQUEST",
        callType,
        participants: participants.map((member) => member.id),
    };

    // This needs a matching backend message handler.
    webSocketService.publish("/app/group.call", payload);

    setCallStarted(true);
};

    const handleEndCall = () => {
        setCallStarted(false);
        setMuted(false);
        setCameraEnabled(callType === "VIDEO");
        onClose();
    };

    const callTitle =
        callType === "VIDEO" ? "Group video call" : "Group audio call";

    if (!group) return null;

    return (
        <Modal
            open={open}
            onCancel={handleEndCall}
            footer={null}
            width={expanded ? "96vw" : "min(900px, 94vw)"}
            centered
            destroyOnHidden
            closable={false}
            className="group-calling-modal"
            styles={{
                container: {
                    background: "var(--bg-gradient)",
                    border: "1px solid var(--border)",
                    borderRadius: 18,
                    padding: 0,
                    overflow: "hidden",
                },
                body: {
                    padding: 0,
                },
            }}
        >
            <div className="group-call-container">
                <div className="group-call-header">
                    <div className="group-call-header-info">
                        <div className="group-call-icon">
                            <TeamOutlined />
                        </div>

                        <div>
                            <Title level={5}>
                                {group.name}
                            </Title>

                            <Text type="secondary">
                                {callStarted
                                    ? callTitle
                                    : `${participants.length} participants`}
                            </Text>
                        </div>
                    </div>

                    <div className="group-call-header-actions">
                        <Tooltip title="Expand">
                            <Button
                                type="text"
                                icon={<ExpandOutlined />}
                                onClick={() => setExpanded((value) => !value)}
                            />
                        </Tooltip>

                        <Tooltip title="Close">
                            <Button
                                type="text"
                                icon={<CloseOutlined />}
                                onClick={handleEndCall}
                            />
                        </Tooltip>
                    </div>
                </div>

                <div className="group-call-content">
                    {loading ? (
                        <div className="group-call-loading">
                            <Spin size="large" />
                            <Text type="secondary">
                                Loading group participants...
                            </Text>
                        </div>
                    ) : (
                        <>
                            {!callStarted ? (
                                <div className="group-call-lobby">
                                    <div className="group-call-lobby-heading">
                                        <Title level={3}>
                                            Start a {callType.toLowerCase()} call
                                        </Title>

                                        <Text type="secondary">
                                            All active group members are included.
                                        </Text>
                                    </div>

                                    <div className="group-call-preview">
                                        <div className="group-call-preview-icon">
                                            <TeamOutlined />
                                        </div>

                                        <Title level={4}>
                                            {group.name}
                                        </Title>

                                        <Text type="secondary">
                                            {participants.length} active participants
                                        </Text>
                                    </div>

                                    <div className="group-call-participant-heading">
                                        <Text strong>
                                            Participants
                                        </Text>

                                        <Text type="secondary">
                                            {participants.length} members
                                        </Text>
                                    </div>

                                    <div className="group-call-participant-grid">
                                        {participants.map((participant) => (
                                            <ParticipantTile
                                                key={participant.id}
                                                participant={participant}
                                                inCall={false}
                                            />
                                        ))}
                                    </div>

                                    <div className="group-call-lobby-actions">
                                        <Button
                                            type="primary"
                                            size="large"
                                            icon={
                                                callType === "VIDEO"
                                                    ? <VideoCameraOutlined />
                                                    : <AudioOutlined />
                                            }
                                            onClick={handleStartCall}
                                            disabled={!participants.length}
                                        >
                                            Start group call
                                        </Button>

                                        <Button
                                            size="large"
                                            onClick={onClose}
                                        >
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="group-call-active">
                                    <div className="group-call-active-status">
                                        <div className="group-call-status-dot" />
                                        <Text type="secondary">
                                            Group call interface preview
                                        </Text>
                                    </div>

                                    <div className="group-call-participant-grid active">
                                        {participants.map((participant) => (
                                            <ParticipantTile
                                                key={participant.id}
                                                participant={participant}
                                                inCall
                                                muted={participant.isMe ? muted : false}
                                            />
                                        ))}
                                    </div>

                                    <div className="group-call-media-notice">
                                        Media connection will be enabled when
                                        the group-call backend is integrated.
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {callStarted && (
                    <div className="group-call-controls">
                        <Tooltip title={muted ? "Unmute" : "Mute"}>
                            <Button
                                shape="circle"
                                size="large"
                                className={muted ? "control-active" : ""}
                                icon={
                                    muted
                                        ? <AudioMutedOutlined />
                                        : <AudioOutlined />
                                }
                                onClick={() => setMuted((value) => !value)}
                            />
                        </Tooltip>

                        {callType === "VIDEO" && (
                            <Tooltip
                                title={
                                    cameraEnabled
                                        ? "Turn camera off"
                                        : "Turn camera on"
                                }
                            >
                                <Button
                                    shape="circle"
                                    size="large"
                                    className={
                                        !cameraEnabled ? "control-active" : ""
                                    }
                                    icon={
                                        cameraEnabled
                                            ? <VideoCameraOutlined />
                                            : <VideoCameraAddOutlined />
                                    }
                                    onClick={() =>
                                        setCameraEnabled((value) => !value)
                                    }
                                />
                            </Tooltip>
                        )}

                        <Tooltip title={speakerEnabled ? "Speaker on" : "Speaker off"}>
                            <Button
                                shape="circle"
                                size="large"
                                className={
                                    !speakerEnabled ? "control-active" : ""
                                }
                                icon={<SoundOutlined />}
                                onClick={() =>
                                    setSpeakerEnabled((value) => !value)
                                }
                            />
                        </Tooltip>

                        <Tooltip title="End call">
                            <Button
                                danger
                                type="primary"
                                shape="circle"
                                size="large"
                                icon={<PhoneOutlined />}
                                onClick={handleEndCall}
                                className="group-call-end-button"
                            />
                        </Tooltip>
                    </div>
                )}
            </div>
        </Modal>
    );
}

function ParticipantTile({
    participant,
    inCall,
    muted = false,
}: {
    participant: Participant;
    inCall: boolean;
    muted?: boolean;
}) {
    return (
        <div className={`group-participant-tile ${inCall ? "in-call" : ""}`}>
            <div className="group-participant-avatar">
                <Avatar
                    size={inCall ? 66 : 48}
                    src={participant.avatar || undefined}
                    icon={<UserOutlined />}
                />
            </div>

            <div className="group-participant-details">
                <Text strong ellipsis>
                    {participant.name}
                </Text>

                <Text type="secondary">
                    {participant.isMe ? "You" : participant.role}
                </Text>
            </div>

            {inCall && (
                <div
                    className="group-participant-mic"
                    style={{ color: muted ? "var(--danger)" : "var(--online)" }}
                >
                    {muted ? <AudioMutedOutlined /> : <AudioOutlined />}
                </div>
            )}
        </div>
    );
}
