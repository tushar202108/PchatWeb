
// import { useCallback, useEffect, useMemo, useState } from "react";
// import {
//     // Avatar,
//     Button,
//     Modal,
//     Spin,
//     Tooltip,
//     Typography,
//     message as antdMessage,
// } from "antd";

// import {
//     AudioOutlined,
//     AudioMutedOutlined,
//     VideoCameraOutlined,
//     VideoCameraAddOutlined,
//     // VideoCameraFilled,
//     SoundOutlined,
//     PhoneOutlined,
//     // UserOutlined,
//     CloseOutlined,
//     ExpandOutlined,
//     TeamOutlined,
// } from "@ant-design/icons";

// import { groupService } from "../../services/groupServices";
// import { ProfileImage } from "../../services/ProfileImageService";

// import type { GroupMember } from "../../types/groupInfoModal.types";

// import "./groupCalling.css";
// import { webSocketService } from "../../Axios/webSocketService";
// import type { GroupCallingModalProps, Participant } from "../../types/GroupCall.types";
// import { ParticipantTile } from "./groupcallTileFunction";

// const { Text, Title } = Typography;



// export default function GroupCallingModal({
//     open,
//     group,
//     currentUserId,
//     contacts = [],
//     callType,
//     onClose,
// }: GroupCallingModalProps) {
//     const [members, setMembers] = useState<GroupMember[]>([]);
//     const [participants, setParticipants] = useState<Participant[]>([]);
//     const [loading, setLoading] = useState(false);

//     const [callStarted, setCallStarted] = useState(false);
//     const [muted, setMuted] = useState(false);
//     const [cameraEnabled, setCameraEnabled] = useState(
//         callType === "VIDEO"
//     );
//     const [speakerEnabled, setSpeakerEnabled] = useState(true);
//     const [expanded, setExpanded] = useState(false);

//     const groupId = useMemo(
//         () => group?.groupId || group?.id || "",
//         [group]
//     );

//     const loadMembers = useCallback(async () => {
//         if (!groupId) return;

//         try {
//             setLoading(true);

//             const response = await groupService.getGroupMembers(groupId);
//             // console.log("GroupMemberresponse",responseGetGroupMembers)
//             const result: GroupMember[] = Array.isArray(response)
//                 ? response
//                 : Array.isArray(response?.members)
//                     ? response.members
//                     : Array.isArray(response?.data)
//                         ? response.data
//                         : Array.isArray(response?.data?.members)
//                             ? response.data.members
//                             : [];

//             const activeMembers = result.filter(
//                 (member) =>
//                     member.status?.toUpperCase() === "ACTIVE"
//             );

//             setMembers(activeMembers);
//         } catch (error) {
//             console.error("Unable to load group call participants:", error);
//             antdMessage.error("Unable to load group participants");
//         } finally {
//             setLoading(false);
//         }
//     }, [groupId]);

//     useEffect(() => {
//         if (!open || !groupId) return;

//         setCallStarted(false);
//         setMuted(false);
//         setCameraEnabled(callType === "VIDEO");
//         setSpeakerEnabled(true);

//         void loadMembers();
//     }, [open, groupId, callType, loadMembers]);

//     useEffect(() => {
//         if (!members.length) {
//             setParticipants([]);
//             return;
//         }

//         let cancelled = false;

//         const loadParticipantDetails = async () => {
//             const result = await Promise.all(
//                 members.map(async (member) => {
//                     const memberId = String(member.userId);

//                     const contact = contacts.find(
//                         (item) =>
//                             String(item.id) === memberId ||
//                             item.email?.toLowerCase() === memberId.toLowerCase()
//                     );
//                     const creator = member.chatGroup?.createdBy;

//                     const name =
//                         contact?.name ||
//                         (creator && String(creator.id) === memberId
//                             ? creator.username
//                             : "") ||
//                         (memberId === String(currentUserId)
//                             ? "You"
//                             : `User ${memberId}`);

//                     let avatar: string | undefined;

//                     try {
//                         avatar = await ProfileImage.getProfileImage(memberId);
//                     } catch {
//                         avatar = undefined;
//                     }

//                     return {
//                         id: memberId,
//                         name,
//                         role: member.role || "MEMBER",
//                         isMe: memberId === String(currentUserId),
//                         avatar,
//                     };
//                 })
//             );
//                     console.log("resultOfGroupMember",result)


//             if (!cancelled) {
//                 setParticipants(result);
//             }
//         };

//         void loadParticipantDetails();

//         return () => {
//             cancelled = true;
//         };
//     }, [members, contacts, currentUserId]);

// const handleStartCall = () => {
//     if (!groupId || !participants.length) {
//         antdMessage.warning("No active group members found");
//         return;
//     }
//     console.log("participantsGroupCall",members)
//     const callId = crypto.randomUUID();

//     const payload = {
//         callId,
//         groupId,
//         senderId: String(currentUserId),
//         signalType: "CALL_REQUEST",
//         callType,
//         participants: participants.map((member) => member.id),
//     };

//     // This needs a matching backend message handler.
//     webSocketService.publish("/app/group.call", payload);

//     setCallStarted(true);
// };

//     const handleEndCall = () => {
//         setCallStarted(false);
//         setMuted(false);
//         setCameraEnabled(callType === "VIDEO");
//         onClose();
//     };

//     const callTitle =
//         callType === "VIDEO" ? "Group video call" : "Group audio call";

//     if (!group) return null;

//     return (
//         <Modal
//             open={open}
//             onCancel={handleEndCall}
//             footer={null}
//             width={expanded ? "96vw" : "min(900px, 94vw)"}
//             centered
//             destroyOnHidden
//             closable={false}
//             className="group-calling-modal"
//             // styles={{
//             //     container: {
//             //         background: "var(--bg-gradient)",
//             //         border: "1px solid var(--border)",
//             //         borderRadius: 18,
//             //         padding: 0,
//             //         overflow: "hidden",
//             //     },
//             //     body: {
//             //         padding: 0,
//             //     },
//             // }}
//         >
//             <div className="group-call-container">
//                 <div className="group-call-header">
//                     <div className="group-call-header-info">
//                         <div className="group-call-icon">
//                             <TeamOutlined />
//                         </div>

//                         <div>
//                             <Title level={5}>
//                                 {group.name}
//                             </Title>

//                             <Text type="secondary">
//                                 {callStarted
//                                     ? callTitle
//                                     : `${participants.length} participants`}
//                             </Text>
//                         </div>
//                     </div>

//                     <div className="group-call-header-actions">
//                         <Tooltip title="Expand">
//                             <Button
//                                 type="text"
//                                 icon={<ExpandOutlined />}
//                                 onClick={() => setExpanded((value) => !value)}
//                             />
//                         </Tooltip>

//                         <Tooltip title="Close">
//                             <Button
//                                 type="text"
//                                 icon={<CloseOutlined />}
//                                 onClick={handleEndCall}
//                             />
//                         </Tooltip>
//                     </div>
//                 </div>

//                 <div className="group-call-content">
//                     {loading ? (
//                         <div className="group-call-loading">
//                             <Spin size="large" />
//                             <Text type="secondary">
//                                 Loading group participants...
//                             </Text>
//                         </div>
//                     ) : (
//                         <>
//                             {!callStarted ? (
//                                 <div className="group-call-lobby">
//                                     <div className="group-call-lobby-heading">
//                                         <Title level={3}>
//                                             Start a {callType.toLowerCase()} call
//                                         </Title>

//                                         <Text type="secondary">
//                                             All active group members are included.
//                                         </Text>
//                                     </div>

//                                     <div className="group-call-preview">
//                                         <div className="group-call-preview-icon">
//                                             <TeamOutlined />
//                                         </div>

//                                         <Title level={4}>
//                                             {group.name}
//                                         </Title>

//                                         <Text type="secondary">
//                                             {participants.length} active participants
//                                         </Text>
//                                     </div>

//                                     <div className="group-call-participant-heading">
//                                         <Text strong>
//                                             Participants
//                                         </Text>

//                                         <Text type="secondary">
//                                             {participants.length} members
//                                         </Text>
//                                     </div>

//                                     <div className="group-call-participant-grid">
//                                         {participants.map((participant) => (
//                                             <ParticipantTile
//                                                 key={participant.id}
//                                                 participant={participant}
//                                                 inCall={false}
//                                             />
//                                         ))}
//                                     </div>

//                                     <div className="group-call-lobby-actions">
//                                         <Button
//                                             type="primary"
//                                             size="large"
//                                             icon={
//                                                 callType === "VIDEO"
//                                                     ? <VideoCameraOutlined />
//                                                     : <AudioOutlined />
//                                             }
//                                             onClick={handleStartCall}
//                                             disabled={!participants.length}
//                                         >
//                                             Start group call
//                                         </Button>

//                                         <Button
//                                             size="large"
//                                             onClick={onClose}
//                                         >
//                                             Cancel
//                                         </Button>
//                                     </div>
//                                 </div>
//                             ) : (
//                                 <div className="group-call-active">
//                                     <div className="group-call-active-status">
//                                         <div className="group-call-status-dot" />
//                                         <Text type="secondary">
//                                             Group call interface preview
//                                         </Text>
//                                     </div>

//                                     <div className="group-call-participant-grid active">
//                                         {participants.map((participant) => (
//                                             <ParticipantTile
//                                                 key={participant.id}
//                                                 participant={participant}
//                                                 inCall
//                                                 muted={participant.isMe ? muted : false}
//                                             />
//                                         ))}
//                                     </div>

//                                     <div className="group-call-media-notice">
//                                         Media connection will be enabled when
//                                         the group-call backend is integrated.
//                                     </div>
//                                 </div>
//                             )}
//                         </>
//                     )}
//                 </div>

//                 {callStarted && (
//                     <div className="group-call-controls">
//                         <Tooltip title={muted ? "Unmute" : "Mute"}>
//                             <Button
//                                 shape="circle"
//                                 size="large"
//                                 className={muted ? "control-active" : ""}
//                                 icon={
//                                     muted
//                                         ? <AudioMutedOutlined />
//                                         : <AudioOutlined />
//                                 }
//                                 onClick={() => setMuted((value) => !value)}
//                             />
//                         </Tooltip>

//                         {callType === "VIDEO" && (
//                             <Tooltip
//                                 title={
//                                     cameraEnabled
//                                         ? "Turn camera off"
//                                         : "Turn camera on"
//                                 }
//                             >
//                                 <Button
//                                     shape="circle"
//                                     size="large"
//                                     className={
//                                         !cameraEnabled ? "control-active" : ""
//                                     }
//                                     icon={
//                                         cameraEnabled
//                                             ? <VideoCameraOutlined />
//                                             : <VideoCameraAddOutlined />
//                                     }
//                                     onClick={() =>
//                                         setCameraEnabled((value) => !value)
//                                     }
//                                 />
//                             </Tooltip>
//                         )}

//                         <Tooltip title={speakerEnabled ? "Speaker on" : "Speaker off"}>
//                             <Button
//                                 shape="circle"
//                                 size="large"
//                                 className={
//                                     !speakerEnabled ? "control-active" : ""
//                                 }
//                                 icon={<SoundOutlined />}
//                                 onClick={() =>
//                                     setSpeakerEnabled((value) => !value)
//                                 }
//                             />
//                         </Tooltip>

//                         <Tooltip title="End call">
//                             <Button
//                                 danger
//                                 type="primary"
//                                 shape="circle"
//                                 size="large"
//                                 icon={<PhoneOutlined />}
//                                 onClick={handleEndCall}
//                                 className="group-call-end-button"
//                             />
//                         </Tooltip>
//                     </div>
//                 )}
//             </div>
//         </Modal>
//     );
// }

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
} from "@ant-design/icons";

import { groupService } from "../../services/groupServices";
import { ProfileImage } from "../../services/ProfileImageService";

import type { GroupMember } from "../../types/groupInfoModal.types";

import "./groupCalling.css";
import { webSocketService } from "../../Axios/webSocketService";
import type { GroupCallingModalProps, Participant } from "../../types/GroupCall.types";
import { ParticipantTile } from "./groupcallTileFunction";

const { Text, Title } = Typography;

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
            signalType: "CALL_REQUEST",
            callType,
            participants: participants.map((member) => member.id),
        };

        webSocketService.publish("/app/group.call", payload);

        setCallStarted(true);
    };

    const handleEndCall = () => {
        setCallStarted(false);
        setMuted(false);
        setCameraEnabled(callType === "VIDEO");
        setSpeakerEnabled(true);
        setIsMinimized(false);
        setDragPosition(null);
        setIsDragging(false);
        onClose();
    };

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
                                className={`minimized-status-dot ${
                                    callStarted ? "is-live" : "is-ringing"
                                }`}
                            />
                        </div>

                        <div className="minimized-call-text">
                            <span className="minimized-call-name">
                                {group.name}
                            </span>
                            <span
                                className={`minimized-call-duration ${
                                    callStarted ? "is-live" : ""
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
        </>
    );
}