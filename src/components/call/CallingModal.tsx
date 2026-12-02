
import { useEffect, useRef, useState } from "react";
import { Avatar, Button, Dropdown, Modal, message as antdMessage } from "antd";
import {
    AudioMutedOutlined,
    AudioOutlined,
    PhoneOutlined,
    SoundOutlined,
    UserOutlined,
    VideoCameraAddOutlined,
    VideoCameraOutlined,
} from "@ant-design/icons";
import type { CallType } from "../../services/Calling/callService";
import "./callingStyle.css"

interface ActiveCall {
    callId: string;
    receiverId: string;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    callerName?: string;
}

interface IncomingCall {
    callId: string;
    callerId: string;
    callType: CallType;
}

interface CallingModalProps {
    activeCall: ActiveCall | null;
    incomingCall: IncomingCall | null;

    localStream: MediaStream | null;
    remoteStream: MediaStream | null;

    mediaError: string | null;
    isMuted: boolean;
    isCameraOff: boolean;

    callDuration: number;
    formatCallDuration: (seconds: number) => string;

    onToggleMute: () => void;
    onToggleCamera: () => void;
    onEndCall: () => void;
    onAcceptCall: () => void;
    onRejectCall: () => void;
}

type AudioOutputElement = HTMLMediaElement & {
    setSinkId?: (deviceId: string) => Promise<void>;
};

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

    const [speakerDevices, setSpeakerDevices] = useState<MediaDeviceInfo[]>([]);
    const [speakerDeviceId, setSpeakerDeviceId] = useState("");

    const isOpen = Boolean(activeCall || incomingCall);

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

    const getActiveAudioElement = (): AudioOutputElement | null => {
        if (activeCall?.callType === "VIDEO") {
            return remoteVideoRef.current;
        }

        return remoteAudioRef.current;
    };

    useEffect(() => {
        const applySpeaker = async () => {
            const element = getActiveAudioElement();

            if (!element || typeof element.setSinkId !== "function") return;

            try {
                await element.setSinkId(speakerDeviceId);
            } catch (error) {
                console.error("Unable to apply speaker:", error);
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

    return (
        <Modal
            open={isOpen}
            centered
            closable={false}
            footer={null}
            maskClosable={false}
            width={activeCall?.callType === "VIDEO" ? 520 : 380}
            className="calling-modal"
            destroyOnHidden={false}
        >
            {activeCall && (
                <div className="calling-screen">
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

                            {activeCall.status === "ACCEPTED" && (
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

                            <p>
                                {activeCall.status === "RINGING"
                                    ? "Calling..."
                                    : remoteStream
                                        ? "Connected"
                                        : "Connecting..."}
                            </p>

                            {activeCall.status === "ACCEPTED" && (
                                <div className="call-duration">
                                    {formatCallDuration(callDuration)}
                                </div>
                            )}

                            <audio ref={remoteAudioRef} autoPlay />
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
                            menu={{
                                selectable: true,
                                selectedKeys: [speakerDeviceId],
                                items: speakerOptions.map((opt) => ({
                                    key: opt.value,
                                    label: opt.label,
                                })),
                                onClick: ({ key }) => {
                                    void changeSpeaker(String(key));
                                },
                            }}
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
    );
}
