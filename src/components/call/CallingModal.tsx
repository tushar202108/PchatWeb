
// import { useEffect, useRef, useState } from "react";
// import { Avatar, Button, Dropdown, Modal, message as antdMessage } from "antd";
// import {
//     AudioMutedOutlined,
//     AudioOutlined,
//     PhoneOutlined,
//     SoundOutlined,
//     UserOutlined,
//     VideoCameraAddOutlined,
//     VideoCameraOutlined,
// } from "@ant-design/icons";
// import "./callingStyle.css"
// import type { AudioOutputElement, CallingModalProps } from "../../types/calling.types";
// import { useVoiceLevels, VoiceVisualizer } from "./callVisualizer/callVisualizer";



// export default function CallingModal({
//     activeCall,
//     incomingCall,
//     localStream,
//     remoteStream,
//     mediaError,
//     isMuted,
//     isCameraOff,
//     callDuration,
//     formatCallDuration,
//     onToggleMute,
//     onToggleCamera,
//     onEndCall,
//     onAcceptCall,
//     onRejectCall,
// }: CallingModalProps) {
//     const localVideoRef = useRef<HTMLVideoElement>(null);
//     const remoteVideoRef = useRef<HTMLVideoElement>(null);
//     const remoteAudioRef = useRef<HTMLAudioElement>(null);

//     const [speakerDevices, setSpeakerDevices] = useState<MediaDeviceInfo[]>([]);
//     const [speakerDeviceId, setSpeakerDeviceId] = useState("");
//     const isOpen = Boolean(activeCall || incomingCall);
//     const { levels, isSpeaking } = useVoiceLevels({
//         localStream,
//         remoteStream,
//         isMuted,
//         isActive: Boolean(activeCall),
//     });

//     // Attach local and remote media streams.
//     useEffect(() => {
//         if (localVideoRef.current) {
//             localVideoRef.current.srcObject = localStream;
//         }
//     }, [localStream]);

//     useEffect(() => {
//         if (remoteVideoRef.current) {
//             remoteVideoRef.current.srcObject = remoteStream;

//             if (remoteStream) {
//                 void remoteVideoRef.current.play().catch((error) => {
//                     console.warn("Remote video playback failed:", error);
//                 });
//             }
//         }

//         if (remoteAudioRef.current) {
//             remoteAudioRef.current.srcObject = remoteStream;

//             if (remoteStream) {
//                 void remoteAudioRef.current.play().catch((error) => {
//                     console.warn("Remote audio playback failed:", error);
//                 });
//             }
//         }
//     }, [remoteStream, activeCall?.callType]);

//     // Load available audio output devices.
//     useEffect(() => {
//         if (!navigator.mediaDevices?.enumerateDevices) return;

//         const loadSpeakerDevices = async () => {
//             try {
//                 const devices = await navigator.mediaDevices.enumerateDevices();
//                 const outputs = devices.filter(
//                     (device) => device.kind === "audiooutput"
//                 );

//                 setSpeakerDevices(outputs);

//                 if (
//                     speakerDeviceId &&
//                     !outputs.some((device) => device.deviceId === speakerDeviceId)
//                 ) {
//                     setSpeakerDeviceId("");
//                 }
//             } catch (error) {
//                 console.error("Unable to load speaker devices:", error);
//             }
//         };

//         void loadSpeakerDevices();

//         navigator.mediaDevices.addEventListener("devicechange", loadSpeakerDevices);

//         return () => {
//             navigator.mediaDevices.removeEventListener(
//                 "devicechange",
//                 loadSpeakerDevices
//             );
//         };
//     }, [localStream, isOpen, speakerDeviceId]);

//     // Apply the selected speaker when the remote stream or device changes.
//     useEffect(() => {
//         const applySpeaker = async () => {
//             const elements: AudioOutputElement[] = [
//                 remoteAudioRef.current,
//                 remoteVideoRef.current,
//             ].filter(
//                 (element): element is HTMLMediaElement => Boolean(element)
//             );

//             for (const element of elements) {
//                 const audioElement = element as AudioOutputElement;

//                 if (typeof audioElement.setSinkId === "function") {
//                     try {
//                         await audioElement.setSinkId(speakerDeviceId);
//                     } catch (error) {
//                         console.error("Unable to apply speaker:", error);
//                     }
//                 }
//             }
//         };

//         void applySpeaker();
//     }, [speakerDeviceId, remoteStream, activeCall?.callType]);

//     const getActiveAudioElement = (): AudioOutputElement | null => {
//         if (activeCall?.callType === "VIDEO") {
//             return remoteVideoRef.current;
//         }

//         return remoteAudioRef.current;
//     };

//     useEffect(() => {
//         const applySpeaker = async () => {
//             const element = getActiveAudioElement();

//             if (!element || typeof element.setSinkId !== "function") return;

//             try {
//                 await element.setSinkId(speakerDeviceId);
//             } catch (error) {
//                 console.error("Unable to apply speaker:", error);
//             }
//         };

//         void applySpeaker();
//     }, [speakerDeviceId, remoteStream, activeCall?.callType]);

//     const changeSpeaker = async (deviceId: string) => {
//         const element = getActiveAudioElement();

//         if (!element) {
//             setSpeakerDeviceId(deviceId);
//             return;
//         }

//         if (typeof element.setSinkId !== "function") {
//             antdMessage.warning("Speaker selection is not supported on this device.");
//             return;
//         }

//         try {
//             await element.setSinkId(deviceId);
//             setSpeakerDeviceId(deviceId);
//         } catch (error) {
//             console.error("Unable to change speaker:", error);
//             antdMessage.error("Unable to switch speaker");
//         }
//     };

//     const speakerOptions = [
//         {
//             label: "System Default",
//             value: "",
//         },
//         ...speakerDevices.map((device, index) => ({
//             label: device.label || `Speaker ${index + 1}`,
//             value: device.deviceId,
//         })),
//     ];

//     return (
//         <Modal
//             open={isOpen}
//             centered
//             closable={false}
//             footer={null}
//             maskClosable={false}
//             width={activeCall?.callType === "VIDEO" ? 520 : 380}
//             className="calling-modal"
//             destroyOnHidden={false}
//         >
//             {activeCall && (
//                 <div className="calling-screen">
//                     {activeCall.callType === "VIDEO" ? (
//                         <div className="call-video-container">
//                             <video
//                                 ref={remoteVideoRef}
//                                 autoPlay
//                                 playsInline
//                                 className="remote-video"
//                             />

//                             <video
//                                 ref={localVideoRef}
//                                 autoPlay
//                                 muted
//                                 playsInline
//                                 className="local-video"
//                             />

//                             {!remoteStream && (
//                                 <div className="video-waiting">
//                                     <Avatar size={80} icon={<UserOutlined />} />

//                                     <h3>
//                                         {activeCall.callerName || activeCall.receiverId}
//                                     </h3>

//                                     <p>
//                                         {activeCall.status === "RINGING"
//                                             ? "Calling..."
//                                             : "Connecting..."}
//                                     </p>
//                                 </div>
//                             )}

//                             {activeCall.status === "ACCEPTED" && (
//                                 <div className="call-duration">
//                                     {formatCallDuration(callDuration)}
//                                 </div>
//                             )}
//                         </div>
//                     ) : (
//                         <>
//                             <Avatar size={100} icon={<UserOutlined />} />

//                             <h2>
//                                 {activeCall.callerName || activeCall.receiverId}
//                             </h2>
//                             <VoiceVisualizer levels={levels} isSpeaking={isSpeaking} />
//                             <p>
//                                 {activeCall.status === "RINGING"
//                                     ? "Calling..."
//                                     :""}
//                             </p>
//                             <audio ref={remoteAudioRef} autoPlay />
//                             {activeCall.status === "ACCEPTED" && (
//                                 <div className="call-duration">
//                                     {formatCallDuration(callDuration)}
//                                 </div>
//                             )}
//                         </>
//                     )}

//                     {mediaError && (
//                         <p className="call-error">{mediaError}</p>
//                     )}

//                     <div className="call-controls">
//                         <Button
//                             shape="circle"
//                             size="large"
//                             onClick={onToggleMute}
//                             disabled={!localStream}
//                             title={isMuted ? "Unmute microphone" : "Mute microphone"}
//                         >
//                             {isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
//                         </Button>

//                         {activeCall.callType === "VIDEO" && (
//                             <Button
//                                 shape="circle"
//                                 size="large"
//                                 onClick={onToggleCamera}
//                                 disabled={!localStream}
//                                 title={isCameraOff ? "Turn camera on" : "Turn camera off"}
//                             >
//                                 {isCameraOff
//                                     ? <VideoCameraAddOutlined />
//                                     : <VideoCameraOutlined />}
//                             </Button>
//                         )}

//                         <Dropdown
//                             trigger={["click"]}
//                             placement="top"
//                             overlayClassName="call-speaker-dropdown"
//                             menu={{
//                                 selectable: true,
//                                 selectedKeys: [speakerDeviceId],
//                                 items: speakerOptions.map((opt) => ({
//                                     key: opt.value,
//                                     label: opt.label,
//                                 })),
//                                 onClick: ({ key }) => {
//                                     void changeSpeaker(String(key));
//                                 },
//                             }}
//                         >
//                             <Button
//                                 shape="circle"
//                                 size="large"
//                                 icon={<SoundOutlined />}
//                                 title="Select speaker"
//                                 aria-label="Select speaker"
//                             />
//                         </Dropdown>

//                         <Button
//                             danger
//                             shape="circle"
//                             size="large"
//                             onClick={onEndCall}
//                             title="End call"
//                         >
//                             <PhoneOutlined />
//                         </Button>
//                     </div>
//                 </div>
//             )}

//             {!activeCall && incomingCall && (
//                 <div className="calling-screen">
//                     <Avatar size={100} icon={<UserOutlined />} />

//                     <h2>{incomingCall.callerId}</h2>

//                     <p>Incoming {incomingCall.callType} Call</p>

//                     <div className="incoming-call-actions">
//                         <Button
//                             danger
//                             shape="circle"
//                             size="large"
//                             onClick={onRejectCall}
//                             title="Reject call"
//                         >
//                             <PhoneOutlined />
//                         </Button>

//                         <Button
//                             type="primary"
//                             shape="circle"
//                             size="large"
//                             onClick={onAcceptCall}
//                             title="Accept call"
//                         >
//                             <PhoneOutlined />
//                         </Button>
//                     </div>
//                 </div>
//             )}
//         </Modal>
//     );
// }


import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Avatar, Button, Dropdown, Modal, message as antdMessage } from "antd";
import {
    AudioMutedOutlined,
    AudioOutlined,
    ExpandAltOutlined,
    HolderOutlined,
    MinusOutlined,
    PhoneOutlined,
    SoundOutlined,
    UserOutlined,
    VideoCameraAddOutlined,
    VideoCameraOutlined,
} from "@ant-design/icons";
import "./callingStyle.css";
import type { AudioOutputElement, CallingModalProps } from "../../types/calling.types";
import { useVoiceLevels, VoiceVisualizer } from "./callVisualizer/callVisualizer";

export default function CallingModal({
    activeCall,
    incomingCall,
    localStream,
    remoteStream,
    mediaError,
    isMuted,
    isCameraOff,
    callDuration,
    formatCallDuration,
    onToggleMute,
    onToggleCamera,
    onEndCall,
    onAcceptCall,
    onRejectCall,
}: CallingModalProps) {
    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);
    const remoteAudioRef = useRef<HTMLAudioElement>(null);
    const minimizedBoxRef = useRef<HTMLDivElement>(null);

    const [speakerDevices, setSpeakerDevices] = useState<MediaDeviceInfo[]>([]);
    const [speakerDeviceId, setSpeakerDeviceId] = useState("");
    const [isMinimized, setIsMinimized] = useState(false);

    // Dragging state
    const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const hasDraggedRef = useRef(false);

    const isOpen = Boolean(activeCall || incomingCall);
    const { levels, isSpeaking } = useVoiceLevels({
        localStream,
        remoteStream,
        isMuted,
        isActive: Boolean(activeCall),
    });

    // Reset minimized and drag state when call ends or modal closes.
    useEffect(() => {
        if (!isOpen || !activeCall) {
            setIsMinimized(false);
            setDragPosition(null);
            setIsDragging(false);
        }
    }, [isOpen, activeCall]);

    

    // Keep dragged widget inside viewport on window resize.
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
        // Don't initiate drag when clicking action buttons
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
        // Only expand if it was a click, not the end of a drag
        if (!hasDraggedRef.current) {
            setIsMinimized(false);
        }
    };

    // Attach local and remote media streams.
    useEffect(() => {
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream]);

    useEffect(() => {
        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;

            if (remoteStream) {
                void remoteVideoRef.current.play().catch((error) => {
                    console.warn("Remote video playback failed:", error);
                });
            }
        }

        if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStream;

            if (remoteStream) {
                void remoteAudioRef.current.play().catch((error) => {
                    console.warn("Remote audio playback failed:", error);
                });
            }
        }
    }, [remoteStream, activeCall?.callType]);

    // Load available audio output devices.
    useEffect(() => {
        if (!navigator.mediaDevices?.enumerateDevices) return;

        const loadSpeakerDevices = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const outputs = devices.filter(
                    (device) => device.kind === "audiooutput"
                );

                setSpeakerDevices(outputs);

                if (
                    speakerDeviceId &&
                    !outputs.some((device) => device.deviceId === speakerDeviceId)
                ) {
                    setSpeakerDeviceId("");
                }
            } catch (error) {
                console.error("Unable to load speaker devices:", error);
            }
        };

        void loadSpeakerDevices();

        navigator.mediaDevices.addEventListener("devicechange", loadSpeakerDevices);

        return () => {
            navigator.mediaDevices.removeEventListener(
                "devicechange",
                loadSpeakerDevices
            );
        };
    }, [localStream, isOpen, speakerDeviceId]);

    const getActiveAudioElement = (): AudioOutputElement | null => {
        if (activeCall?.callType === "VIDEO") {
            return remoteVideoRef.current;
        }

        return remoteAudioRef.current;
    };

    // Apply the selected speaker when the remote stream or device changes.
    useEffect(() => {
        const applySpeaker = async () => {
            const elements: AudioOutputElement[] = [
                remoteAudioRef.current,
                remoteVideoRef.current,
            ].filter(
                (element): element is HTMLMediaElement => Boolean(element)
            );

            for (const element of elements) {
                const audioElement = element as AudioOutputElement;

                if (typeof audioElement.setSinkId === "function") {
                    try {
                        await audioElement.setSinkId(speakerDeviceId);
                    } catch (error) {
                        console.error("Unable to apply speaker:", error);
                    }
                }
            }
        };

        void applySpeaker();
    }, [speakerDeviceId, remoteStream, activeCall?.callType]);

    const changeSpeaker = async (deviceId: string) => {
        const element = getActiveAudioElement();

        if (!element) {
            setSpeakerDeviceId(deviceId);
            return;
        }

        if (typeof element.setSinkId !== "function") {
            antdMessage.warning("Speaker selection is not supported on this device.");
            return;
        }

        try {
            await element.setSinkId(deviceId);
            setSpeakerDeviceId(deviceId);
        } catch (error) {
            console.error("Unable to change speaker:", error);
            antdMessage.error("Unable to switch speaker");
        }
    };

    const speakerOptions = [
        {
            label: "System Default",
            value: "",
        },
        ...speakerDevices.map((device, index) => ({
            label: device.label || `Speaker ${index + 1}`,
            value: device.deviceId,
        })),
    ];

    const speakerDropdownMenu = {
        selectable: true,
        selectedKeys: [speakerDeviceId],
        items: speakerOptions.map((opt) => ({
            key: opt.value,
            label: opt.label,
        })),
        onClick: ({ key }: { key: string }) => {
            void changeSpeaker(String(key));
        },
    };

    const isConnected = activeCall?.status === "ACCEPTED";
    const statusText = isConnected
        ? formatCallDuration(callDuration)
        : activeCall?.status === "RINGING"
          ? "Calling..."
          : "Connecting...";

    return (
        <>
            <Modal
                open={isOpen}
                centered
                closable={false}
                footer={null}
                maskClosable={false}
                mask={!isMinimized}
                width={activeCall?.callType === "VIDEO" ? 520 : 380}
                className={`calling-modal ${isMinimized ? "calling-modal-minimized" : ""}`}
                destroyOnHidden={false}
            >
                {activeCall && (
                    <div className="calling-screen">
                        <Button
                            type="text"
                            shape="circle"
                            icon={<MinusOutlined />}
                            onClick={() => setIsMinimized(true)}
                            title="Minimize call"
                            aria-label="Minimize call"
                            className="minimize-call-btn"
                        />

                        {activeCall.callType === "VIDEO" ? (
                            <div className="call-video-container">
                                <video
                                    ref={remoteVideoRef}
                                    autoPlay
                                    playsInline
                                    className="remote-video"
                                />

                                <video
                                    ref={localVideoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="local-video"
                                />

                                {!remoteStream && (
                                    <div className="video-waiting">
                                        <Avatar size={80} icon={<UserOutlined />} />

                                        <h3>
                                            {activeCall.callerName || activeCall.receiverId}
                                        </h3>

                                        <p>
                                            {activeCall.status === "RINGING"
                                                ? "Calling..."
                                                : "Connecting..."}
                                        </p>
                                    </div>
                                )}

                                {isConnected && (
                                    <div className="call-duration">
                                        {formatCallDuration(callDuration)}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <Avatar size={100} icon={<UserOutlined />} />

                                <h2>
                                    {activeCall.callerName || activeCall.receiverId}
                                </h2>
                                <VoiceVisualizer levels={levels} isSpeaking={isSpeaking} />
                                <p>
                                    {activeCall.status === "RINGING"
                                        ? "Calling..."
                                        : ""}
                                </p>
                                <audio ref={remoteAudioRef} autoPlay />
                                {isConnected && (
                                    <div className="call-duration">
                                        {formatCallDuration(callDuration)}
                                    </div>
                                )}
                            </>
                        )}

                        {mediaError && (
                            <p className="call-error">{mediaError}</p>
                        )}

                        <div className="call-controls">
                            <Button
                                shape="circle"
                                size="large"
                                onClick={onToggleMute}
                                disabled={!localStream}
                                title={isMuted ? "Unmute microphone" : "Mute microphone"}
                            >
                                {isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
                            </Button>

                            {activeCall.callType === "VIDEO" && (
                                <Button
                                    shape="circle"
                                    size="large"
                                    onClick={onToggleCamera}
                                    disabled={!localStream}
                                    title={isCameraOff ? "Turn camera on" : "Turn camera off"}
                                >
                                    {isCameraOff
                                        ? <VideoCameraAddOutlined />
                                        : <VideoCameraOutlined />}
                                </Button>
                            )}

                            <Dropdown
                                trigger={["click"]}
                                placement="top"
                                overlayClassName="call-speaker-dropdown"
                                menu={speakerDropdownMenu}
                            >
                                <Button
                                    shape="circle"
                                    size="large"
                                    icon={<SoundOutlined />}
                                    title="Select speaker"
                                    aria-label="Select speaker"
                                />
                            </Dropdown>

                            <Button
                                danger
                                shape="circle"
                                size="large"
                                onClick={onEndCall}
                                title="End call"
                            >
                                <PhoneOutlined />
                            </Button>
                        </div>
                    </div>
                )}

                {!activeCall && incomingCall && (
                    <div className="calling-screen">
                        <Avatar size={100} icon={<UserOutlined />} />

                        <h2>{incomingCall.callerId}</h2>

                        <p>Incoming {incomingCall.callType} Call</p>

                        <div className="incoming-call-actions">
                            <Button
                                danger
                                shape="circle"
                                size="large"
                                onClick={onRejectCall}
                                title="Reject call"
                            >
                                <PhoneOutlined />
                            </Button>

                            <Button
                                type="primary"
                                shape="circle"
                                size="large"
                                onClick={onAcceptCall}
                                title="Accept call"
                            >
                                <PhoneOutlined />
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {isOpen && activeCall && isMinimized && (
                <div
                    ref={minimizedBoxRef}
                    role="region"
                    aria-label="Active call controls"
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
                                icon={<UserOutlined />}
                                className="minimized-avatar"
                            />
                            <span
                                className={`minimized-status-dot ${
                                    isConnected ? "is-live" : "is-ringing"
                                }`}
                            />
                        </div>

                        <div className="minimized-call-text">
                            <span className="minimized-call-name">
                                {activeCall.callerName || activeCall.receiverId}
                            </span>
                            <span
                                className={`minimized-call-duration ${
                                    isConnected ? "is-live" : ""
                                }`}
                            >
                                {statusText}
                            </span>
                        </div>
                    </div>

                    <div className="minimized-call-divider" />

                    <div className="minimized-call-actions">
                        <Button
                            shape="circle"
                            size="middle"
                            onClick={onToggleMute}
                            disabled={!localStream}
                            className={`mini-ctrl-btn ${isMuted ? "is-muted" : ""}`}
                            title={isMuted ? "Unmute microphone" : "Mute microphone"}
                            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                        >
                            {isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
                        </Button>

                        <Dropdown
                            trigger={["click"]}
                            placement="top"
                            overlayClassName="call-speaker-dropdown"
                            menu={speakerDropdownMenu}
                        >
                            <Button
                                shape="circle"
                                size="middle"
                                icon={<SoundOutlined />}
                                className="mini-ctrl-btn"
                                title="Select speaker"
                                aria-label="Select speaker"
                            />
                        </Dropdown>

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
                            onClick={onEndCall}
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