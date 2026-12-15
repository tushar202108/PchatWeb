import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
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
    SoundOutlined,
    PhoneOutlined,
    MinusOutlined,
    ExpandAltOutlined,
    HolderOutlined,
    TeamOutlined,
    CloseOutlined,
} from "@ant-design/icons";

import { groupService } from "../../services/groupServices";
import { ProfileImage } from "../../services/ProfileImageService";

import type { GroupMember } from "../../types/groupInfoModal.types";

import "./groupCalling.css";
import { webSocketService } from "../../Axios/webSocketService";
import type { GroupCallingModalProps, Participant } from "../../types/GroupCall.types";
import { ParticipantTile } from "./groupcallTileFunction";
import type { GroupCallSignalType } from "../../types/calling.types";

const { Text, Title } = Typography;

export default function GroupCallingModal({
    open,
    group,
    currentUserId,
    contacts = [],
    callType,
    incomingCall = null,
    onAcceptIncoming,
    onRejectIncoming,
    onClose,
}: GroupCallingModalProps) {
    const [members, setMembers] = useState<GroupMember[]>([]);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [loading, setLoading] = useState(false);
    console.log("participantsDetails", participants)
    const [callStarted, setCallStarted] = useState(false);
    const [muted, setMuted] = useState(false);
    const [cameraEnabled, setCameraEnabled] = useState(
        callType === "VIDEO"
    );
    const [speakerEnabled, setSpeakerEnabled] = useState(true);
    const [isMinimized, setIsMinimized] = useState(false);

    // Dragging state for minimized widget (same behavior as CallingModal)
    const minimizedBoxRef = useRef<HTMLDivElement>(null);
    const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const hasDraggedRef = useRef(false);
    const groupId = useMemo(
        () => group?.groupId || group?.id || "",
        [group]
    );
    const [activeParticipants, setActiveParticipants] = useState<Participant[]>([]);
    const [ringingParticipants, setRingingParticipants] = useState<Participant[]>([]);
    const [callId, setCallId] = useState<string | null>(null);

    const ringtoneRef = useRef<HTMLAudioElement>(null);
    const ringbackRef = useRef<HTMLAudioElement>(null);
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
        setIsMinimized(false);
        setDragPosition(null);
        setIsDragging(false);

        void loadMembers();
    }, [open, groupId, callType, loadMembers]);

    // Keep dragged widget inside viewport on window resize
    useEffect(() => {
        if (!dragPosition) return;

        const handleResize = () => {
            const box = minimizedBoxRef.current;
            if (!box) return;
            const maxX = Math.max(12, window.innerWidth - box.offsetWidth - 12);
            const maxY = Math.max(12, window.innerHeight - box.offsetHeight - 12);

            setDragPosition((prev) =>
                prev
                    ? {
                        x: Math.min(Math.max(12, prev.x), maxX),
                        y: Math.min(Math.max(12, prev.y), maxY),
                    }
                    : null
            );
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [dragPosition]);

    const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("button")) return;

        const box = minimizedBoxRef.current;
        if (!box) return;

        const rect = box.getBoundingClientRect();
        dragOffsetRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
        hasDraggedRef.current = false;
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (!isDragging || !minimizedBoxRef.current) return;

        hasDraggedRef.current = true;
        const box = minimizedBoxRef.current;
        const maxX = Math.max(12, window.innerWidth - box.offsetWidth - 12);
        const maxY = Math.max(12, window.innerHeight - box.offsetHeight - 12);

        const nextX = Math.min(Math.max(12, e.clientX - dragOffsetRef.current.x), maxX);
        const nextY = Math.min(Math.max(12, e.clientY - dragOffsetRef.current.y), maxY);

        setDragPosition({ x: nextX, y: nextY });
    };

    const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        setIsDragging(false);
        e.currentTarget.releasePointerCapture(e.pointerId);
    };

    const handleMetaClick = () => {
        if (!hasDraggedRef.current) {
            setIsMinimized(false);
        }
    };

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
                    // const memberUserId = String(member.userEmail);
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
                    // (memberUserId === contact?.email)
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
                        email: contact?.email,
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

        const newCallId = crypto.randomUUID();

        const me = participants.find(
            (member) => member.isMe
        );

        if (!me) {
            antdMessage.error("Your participant details could not be found");
            return;
        }

        const invited = participants.filter(
            (member) => !member.isMe && member.email
        );

        setCallId(newCallId);
        setActiveParticipants([me]);
        setRingingParticipants(invited);
        setCallStarted(true);

        webSocketService.publish("/app/group.call", {
            callId: newCallId,
            groupId,
            senderId: String(currentUserId),
            signalType: "CALL_REQUEST",
            callType,
            participants: invited.map((member) => member.email),
        });
    };
    const handleAcceptIncoming = () => {
        if (!incomingCall) return;

        if (!groupId || !participants.length) {
            antdMessage.warning("Group participants are not loaded yet");
            return;
        }

        const me = participants.find((member) => member.isMe);

        if (!me) {
            antdMessage.error("Your participant details could not be found");
            return;
        }

        const caller = participants.find(
            (member) =>
                String(member.id).toLowerCase() ===
                String(incomingCall.senderId ?? "").toLowerCase() ||
                String(member.email ?? "").toLowerCase() ===
                String(incomingCall.senderId ?? "").toLowerCase()
        );

        setCallId(incomingCall.callId);
        setActiveParticipants(
            caller && caller.id !== me.id
                ? [me, caller]
                : [me]
        );
        setRingingParticipants([]);
        setCallStarted(true);

         onAcceptIncoming?.(String(currentUserId));
    };

    const handleRejectIncoming = () => {
        onRejectIncoming?.();
        onClose();
    };
    const handleEndCall = () => {
        if (callId && groupId) {
        webSocketService.publish("/app/group.call", {
            callId,
            groupId,
            signalType: "CALL_END",
            callType,
        });

        console.log("[GROUP CALL] CALL_END sent:", {
            callId,
            groupId,
            signalType: "CALL_END",
            callType,
        });
    }
        ringbackRef.current?.pause();
        ringtoneRef.current?.pause();

        ringbackRef.current && (ringbackRef.current.currentTime = 0);
        ringtoneRef.current && (ringtoneRef.current.currentTime = 0);

        setCallStarted(false);
        setCallId(null);
        setActiveParticipants([]);
        setRingingParticipants([]);
        setMuted(false);
        setCameraEnabled(callType === "VIDEO");
        setSpeakerEnabled(true);
        setIsMinimized(false);
        setDragPosition(null);
        setIsDragging(false);

        onClose();
    };
    useEffect(() => {
        if (!open || !callId) return;

        const handleGroupSignal = (event: Event) => {
            const signal = (event as CustomEvent).detail;

            if (!signal || signal.callId !== callId) return;

            const sender = String(signal.senderId || "").toLowerCase();

            const participant = participants.find(
                (item) =>
                    String(item.email || "").toLowerCase() === sender ||
                    String(item.id) === sender
            );

            if (!participant || participant.isMe) return;

            switch (signal.signalType as GroupCallSignalType) {
                case "CALL_ACCEPT": {
                    setActiveParticipants((previous) =>
                        previous.some((item) => item.id === participant.id)
                            ? previous
                            : [...previous, participant]
                    );

                    setRingingParticipants((previous) =>
                        previous.filter((item) => item.id !== participant.id)
                    );
                    break;
                }

                case "CALL_REJECT":
                case "CALL_BUSY":
                case "CALL_END": {
                    setRingingParticipants((previous) =>
                        previous.filter((item) => item.id !== participant.id)
                    );

                    setActiveParticipants((previous) =>
                        previous.filter((item) => item.id !== participant.id)
                    );
                    break;
                }

                default:
                    break;
            }
        };

        window.addEventListener("pchat:call-signal", handleGroupSignal);

        return () => {
            window.removeEventListener("pchat:call-signal", handleGroupSignal);
        };
    }, [open, callId, participants]);
    // Caller hears ringback while nobody has accepted.
    useEffect(() => {
        const audio = ringbackRef.current;

        if (!audio) return;

        const shouldRing =
            callStarted &&
            ringingParticipants.length > 0 &&
            activeParticipants.length <= 1;

        if (shouldRing) {
            audio.loop = true;
            audio.volume = 1;
            void audio.play().catch((error) =>
                console.warn("Group ringback playback failed:", error)
            );
        } else {
            audio.pause();
            audio.currentTime = 0;
        }

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, [callStarted, ringingParticipants.length, activeParticipants.length]);

    // Stop all audio when the call modal closes.
    useEffect(() => {
        if (open) return;

        [ringbackRef.current, ringtoneRef.current].forEach((audio) => {
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
    }, [open]);

    const callTitle =
        callType === "VIDEO" ? "Group video call" : "Group audio call";

    if (!group) return null;

    return (
        <>
            <Modal
                open={open}
                onCancel={handleEndCall}
                footer={null}
                width="min(900px, 94vw)"
                centered
                destroyOnHidden={false}
                closable={false}
                mask={!isMinimized}
                maskClosable={false}
                className={`group-calling-modal ${isMinimized ? "group-calling-modal-minimized" : ""}`}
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
                            <Tooltip title="Minimize call">
                                <Button
                                    type="text"
                                    shape="circle"
                                    icon={<MinusOutlined />}
                                    onClick={() => setIsMinimized(true)}
                                    aria-label="Minimize call"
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
                                                {incomingCall
                                                    ? "Incoming group call"
                                                    : `Start a ${callType.toLowerCase()} call`}
                                            </Title>

                                            <Text type="secondary">
                                                {incomingCall
                                                    ? `${incomingCall.senderName || incomingCall.senderId || "A group member"} is inviting you to join.`
                                                    : "All active group members are included."}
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
                                            {incomingCall ? (
                                                <>
                                                    <Button
                                                        type="primary"
                                                        size="large"
                                                        icon={<PhoneOutlined />}
                                                        onClick={handleAcceptIncoming}
                                                        disabled={loading || !participants.length}
                                                    >
                                                        Accept
                                                    </Button>

                                                    <Button
                                                        danger
                                                        size="large"
                                                        onClick={handleRejectIncoming}
                                                    >
                                                        Reject
                                                    </Button>
                                                </>
                                            ) : (
                                                <>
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
                                                </>
                                            )}
                                        </div>

                                    </div>
                                ) : (
                                    <div className="group-call-active">
                                        <div className="group-call-active-status">
                                            <div className="group-call-status-dot" />
                                            <Text type="secondary">
                                                {activeParticipants.length} joined
                                                {ringingParticipants.length > 0
                                                    ? ` · ${ringingParticipants.length} ringing`
                                                    : ""}
                                            </Text>
                                        </div>

                                        <div className="group-call-participant-grid active">
                                            {activeParticipants.map((participant) => (
                                                <ParticipantTile
                                                    key={participant.id}
                                                    participant={participant}
                                                    inCall
                                                    muted={participant.isMe ? muted : false}
                                                />
                                            ))}
                                        </div>

                                        {/* <div className="group-call-media-notice">
                                            Media connection will be enabled when
                                            the group-call backend is integrated.
                                        </div> */}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                    {ringingParticipants.length > 0 && (
                        <div className="group-call-ringing">
                            {/* <Text strong>Ringing...</Text> */}

                            <div className="group-call-ringing-list">
                                {ringingParticipants.map((participant) => (
                                    <div
                                        key={participant.id}
                                        className="group-call-ringing-item"
                                    >
                                        <Avatar src={participant.avatar}>
                                            {participant.name?.charAt(0)}
                                        </Avatar>

                                        <div>
                                            <Text strong>{participant.name}</Text>
                                            <div>
                                                <Text type="secondary">Calling...</Text>
                                            </div>
                                        </div>

                                        <Spin size="small" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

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

            {open && isMinimized && (
                <div
                    ref={minimizedBoxRef}
                    role="region"
                    aria-label="Active group call controls"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className={`minimized-call-box ${isDragging ? "is-dragging" : ""}`}
                    style={
                        dragPosition
                            ? {
                                left: `${dragPosition.x}px`,
                                top: `${dragPosition.y}px`,
                                right: "auto",
                                bottom: "auto",
                            }
                            : undefined
                    }
                >
                    <span className="minimized-drag-handle" title="Drag to move">
                        <HolderOutlined />
                    </span>

                    <div
                        className="minimized-call-meta"
                        onClick={handleMetaClick}
                        title="Click to expand call"
                    >
                        <div className="minimized-avatar-wrap">
                            <Avatar
                                size={38}
                                icon={<TeamOutlined />}
                                className="minimized-avatar"
                            />
                            <span
                                className={`minimized-status-dot ${callStarted ? "is-live" : "is-ringing"
                                    }`}
                            />
                        </div>

                        <div className="minimized-call-text">
                            <span className="minimized-call-name">
                                {group.name}
                            </span>
                            <span
                                className={`minimized-call-duration ${callStarted ? "is-live" : ""
                                    }`}
                            >
                                {callStarted
                                    ? `${participants.length} in call`
                                    : `${participants.length} in lobby`}
                            </span>
                        </div>
                    </div>

                    <div className="minimized-call-divider" />

                    <div className="minimized-call-actions">
                        {callStarted && (
                            <Button
                                shape="circle"
                                size="middle"
                                onClick={() => setMuted((value) => !value)}
                                className={`mini-ctrl-btn ${muted ? "is-muted" : ""}`}
                                title={muted ? "Unmute microphone" : "Mute microphone"}
                                aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                            >
                                {muted ? <AudioMutedOutlined /> : <AudioOutlined />}
                            </Button>
                        )}

                        <Button
                            shape="circle"
                            size="middle"
                            icon={<ExpandAltOutlined />}
                            onClick={() => setIsMinimized(false)}
                            className="mini-ctrl-btn"
                            title="Expand call"
                            aria-label="Expand call"
                        />

                        <Button
                            shape="circle"
                            size="middle"
                            onClick={handleEndCall}
                            className="mini-ctrl-btn mini-end-btn"
                            title="End call"
                            aria-label="End call"
                        >
                            <PhoneOutlined style={{ transform: "rotate(135deg)" }} />
                        </Button>
                    </div>
                </div>

            )}
            <audio
                ref={ringbackRef}
                src="/RingBack.mp3"
                preload="auto"
            />

            <audio
                ref={ringtoneRef}
                src="/ringtone.mp3"
                preload="auto"
            />
        </>
    );
}