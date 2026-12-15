import {
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { webSocketService } from "../Axios/webSocketService";
import CallingModal from "../components/call/CallingModal";
import { useWebRTCCall } from "../hooks/useWebRTCCall";
import {
    CallContext,
    type ActiveCall,
    type CallContextValue,
    type CallSignalType,
    type CallType,
    type GroupCallSignal,
    type IncomingCall,
    type IncomingCallSignal,
} from "../types/calling.types";
import { callService } from "../services/Calling/callService";

export function CallProvider({ children }: { children: ReactNode }) {
    const {
        localStream,
        remoteStream,
        mediaError,
        isMuted,
        isCameraOff,
        prepareOutgoingCall,
        acceptIncomingMedia,
        handleWebRTCSignal,
        cleanup,
        toggleMute,
        toggleCamera,
    } = useWebRTCCall();

    const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
    const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
    const [callDuration, setCallDuration] = useState(0);
    const incomingAudioRef = useRef<HTMLAudioElement | null>(null);
    const callStartedAtRef = useRef<number | null>(null);
    const ringbackAudioRef = useRef<HTMLAudioElement | null>(null);
    const [incomingGroupCall, setIncomingGroupCall] =
        useState<GroupCallSignal | null>(null);
    const resetCall = useCallback(() => {
        cleanup();
        callStartedAtRef.current = null;
        setActiveCall(null);
        setIncomingCall(null);
        setIncomingGroupCall(null);
        setCallDuration(0);
    }, [cleanup]);

    const formatCallDuration = useCallback((seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remainingSeconds,
        ).padStart(2, "0")}`;
    }, []);

    // Start an outgoing call.
    const startCall = useCallback(
        async (peerId: string, callType: CallType, callerName?: string) => {
            if (activeCall || incomingCall || incomingGroupCall) {
                console.warn("Another call is already active.");
                return;
            }

            const callId = crypto.randomUUID();

            try {
                await prepareOutgoingCall({
                    callId,
                    peerId,
                    callType,
                });

                setActiveCall({
                    callId,
                    receiverId: peerId,
                    callType,
                    status: "RINGING",
                    callerName,
                });

                callService.sendSignal({
                    callId,
                    receiverId: peerId,
                    signalType: "CALL_REQUEST",
                    callType,
                });
            } catch (error) {
                console.error("Unable to start call:", error);
                resetCall();
            }
        },
        [
            activeCall,
            incomingCall,
            prepareOutgoingCall,
            resetCall,
        ],
    );
    // Play ringback tone while waiting for the receiver to answer.
    useEffect(() => {
        const shouldPlay =
            !!activeCall && activeCall.status === "RINGING";

        if (!shouldPlay) {
            if (ringbackAudioRef.current) {
                ringbackAudioRef.current.pause();
                ringbackAudioRef.current.currentTime = 0;
            }
            return;
        }

        const audio = ringbackAudioRef.current;

        if (!audio) return;

        audio.loop = true;
        audio.volume = 1;

        void audio.play().catch((error) => {
            console.error("Unable to play outgoing ringback:", error);
        });

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, [activeCall?.callId, activeCall?.status]);

    // Accept an incoming call.
    const acceptIncomingCall = useCallback(async () => {
        if (!incomingCall) return;

        const call = incomingCall;

        setActiveCall({
            callId: call.callId,
            receiverId: call.callerId,
            callType: call.callType,
            status: "ACCEPTED",
        });

        setIncomingCall(null);
        callStartedAtRef.current = Date.now();

        try {
            await acceptIncomingMedia({
                callId: call.callId,
                peerId: call.callerId,
                callType: call.callType,
            });
        } catch (error) {
            console.error("Unable to accept call:", error);
            resetCall();
        }
    }, [incomingCall, acceptIncomingMedia, resetCall]);
    useEffect(() => {
        const audio = incomingAudioRef.current;
        if (!audio) return;

        if (incomingCall || incomingGroupCall) {
            audio.loop = true;
            audio.volume = 1;

            void audio.play().catch((error) => {
                console.error("Incoming ringtone playback failed:", error);
            });
        } else {
            audio.pause();
            audio.currentTime = 0;
        }

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, [incomingCall?.callId, incomingGroupCall?.callId]);

    // Reject an incoming call.
    const rejectIncomingCall = useCallback(() => {
        if (!incomingCall) return;

        callService.sendSignal({
            callId: incomingCall.callId,
            receiverId: incomingCall.callerId,
            signalType: "CALL_REJECT",
            callType: incomingCall.callType,
        });

        resetCall();
    }, [incomingCall, resetCall]);

    // End an active call.
    const endActiveCall = useCallback(() => {
        if (activeCall) {
            callService.sendSignal({
                callId: activeCall.callId,
                receiverId: activeCall.receiverId,
                signalType: "CALL_END",
                callType: activeCall.callType,
            });
        }

        resetCall();
    }, [activeCall, resetCall]);

    const acceptIncomingGroupCall = useCallback(
    (senderId: string) => {
        if (!incomingGroupCall || !senderId) return;

        const payload = {
            callId: incomingGroupCall.callId,
            groupId: incomingGroupCall.groupId,
            senderId,
            signalType: "CALL_ACCEPT",
            callType: incomingGroupCall.callType,
        };

        console.log("[GROUP CALL] Accepting invitation:", payload);

        webSocketService.publish("/app/group.call", payload);

        setIncomingGroupCall(null);
    },
    [incomingGroupCall]
);



    const rejectIncomingGroupCall = useCallback(() => {
        if (!incomingGroupCall) return;

        webSocketService.publish("/app/group.call", {
            callId: incomingGroupCall.callId,
            groupId: incomingGroupCall.groupId,
            signalType: "CALL_REJECT",
            callType: incomingGroupCall.callType,
        });

        setIncomingGroupCall(null);
    }, [incomingGroupCall]);


    const handleIncomingCallSignal = useCallback(
        async (signal: IncomingCallSignal) => {
            if (!signal?.callId || !signal.signalType) return;

            // Handle group calls separately from private calls.
            const groupId = signal.groupId;
            if (groupId) {
                switch (signal.signalType as CallSignalType) {
                    case "CALL_REQUEST": {
                        if (activeCall || incomingCall || incomingGroupCall) {
                            console.warn("Already handling another call.");
                            return;
                        }
                        setIncomingGroupCall({
                            callId: signal.callId,
                            groupId,
                            senderId: signal.senderId,
                            senderName: signal.senderName,
                            signalType: "CALL_REQUEST",
                            callType: signal.callType,
                        });

                        break;
                    }

                    case "CALL_REJECT":
                    case "CALL_BUSY":
                    case "CALL_END": {
                        setIncomingGroupCall((current) =>
                            current?.callId === signal.callId ? null : current,
                        );
                        break;
                    }

                    default:
                        console.log("Group call signal:", signal);
                }

                return;
            }

            // Existing one-to-one call handling.
            const senderId = signal.senderId;

            switch (signal.signalType as CallSignalType) {
                case "CALL_REQUEST": {
                    if (!senderId) {
                        console.error("Incoming call has no senderId:", signal);
                        return;
                    }

                    if (activeCall || incomingCall || incomingGroupCall) {
                        callService.sendSignal({
                            callId: signal.callId,
                            receiverId: senderId,
                            signalType: "CALL_BUSY",
                            callType: signal.callType,
                        });
                        return;
                    }

                    setIncomingCall({
                        callId: signal.callId,
                        callerId: senderId,
                        callType: signal.callType,
                    });
                    break;
                }

                case "CALL_ACCEPT": {
                    if (activeCall?.callId !== signal.callId) return;

                    setActiveCall((current) =>
                        current
                            ? { ...current, status: "ACCEPTED" }
                            : current,
                    );

                    callStartedAtRef.current = Date.now();
                    await handleWebRTCSignal(signal);
                    break;
                }

                case "CALL_OFFER":
                case "CALL_ANSWER":
                case "ICE_CANDIDATE": {
                    if (activeCall?.callId === signal.callId) {
                        await handleWebRTCSignal(signal);
                    }
                    break;
                }

                case "CALL_REJECT":
                case "CALL_BUSY":
                case "CALL_END": {
                    if (
                        activeCall?.callId === signal.callId ||
                        incomingCall?.callId === signal.callId
                    ) {
                        resetCall();
                    }
                    break;
                }

                default:
                    console.warn("Unhandled call signal:", signal);
            }
        },
        [
            activeCall,
            incomingCall,
            incomingGroupCall,
            handleWebRTCSignal,
            resetCall,
        ],
    );
    // Listen globally; this provider remains mounted during route changes.
    useEffect(() => {
        const handleCallSignalEvent = (event: Event) => {
            const signal = (event as CustomEvent<IncomingCallSignal>).detail;

            if (signal) {
                void handleIncomingCallSignal(signal);
            }
        };

        window.addEventListener(
            "pchat:call-signal",
            handleCallSignalEvent,
        );

        return () => {
            window.removeEventListener(
                "pchat:call-signal",
                handleCallSignalEvent,
            );
        };
    }, [handleIncomingCallSignal]);

    // Update the duration only while a call is accepted.
    useEffect(() => {
        if (!activeCall || activeCall.status !== "ACCEPTED") {
            setCallDuration(0);
            return;
        }

        if (!callStartedAtRef.current) {
            callStartedAtRef.current = Date.now();
        }

        const updateDuration = () => {
            if (callStartedAtRef.current) {
                setCallDuration(
                    Math.floor((Date.now() - callStartedAtRef.current) / 1000),
                );
            }
        };

        updateDuration();

        const interval = window.setInterval(updateDuration, 1000);

        return () => window.clearInterval(interval);
    }, [activeCall?.callId, activeCall?.status]);

    // Clean up only when the global provider itself is removed.
    useEffect(() => {
        return () => cleanup();
    }, [cleanup]);

    const value: CallContextValue = {
        activeCall,
        incomingCall,
        localStream,
        remoteStream,
        mediaError,
        isMuted,
        isCameraOff,
        callDuration,
        formatCallDuration,
        startCall,
        acceptIncomingCall,
        rejectIncomingCall,
        endActiveCall,
        toggleMute,
        toggleCamera,
        incomingGroupCall,
        acceptIncomingGroupCall,
        rejectIncomingGroupCall,
    };

    return (
        <CallContext.Provider value={value}>
            {children}
            <audio
                ref={ringbackAudioRef}
                src="/RingBack.mp3"
                preload="auto"
            />
            <audio
                ref={incomingAudioRef}
                src="/ringtone.mp3"
                preload="auto"
            />
            <CallingModal
                activeCall={activeCall}
                incomingCall={incomingCall}
                localStream={localStream}
                remoteStream={remoteStream}
                mediaError={mediaError}
                isMuted={isMuted}
                isCameraOff={isCameraOff}
                callDuration={callDuration}
                formatCallDuration={formatCallDuration}
                onToggleMute={toggleMute}
                onToggleCamera={toggleCamera}
                onEndCall={endActiveCall}
                onAcceptCall={() => void acceptIncomingCall()}
                onRejectCall={rejectIncomingCall}
            />
        </CallContext.Provider>
    );
}

export function useCall() {
    const context = useContext(CallContext);

    if (!context) {
        throw new Error("useCall must be used inside CallProvider");
    }

    return context;
}
