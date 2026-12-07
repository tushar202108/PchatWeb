
import { useCallback, useRef, useState } from "react";
import {
  type CallSignal,
  type CallType,
} from "../types/calling.types";
import { callService } from "../services/Calling/callService";
interface WebRTCCallInfo {
  callId: string;
  peerId: string;
  callType: CallType;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTCCall() {
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const callInfoRef = useRef<WebRTCCallInfo | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const sendSignal = useCallback(
    (signalType: CallSignal["signalType"], data: any = {}) => {
      const call = callInfoRef.current;
      if (!call) return;

      callService.sendSignal({
        callId: call.callId,
        receiverId: call.peerId,
        signalType,
        callType: call.callType,
        data,
      });
    },
    []
  );

  // Request media only once per call.
  const getLocalMedia = useCallback(async (callType: CallType) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Media access is unavailable. Check that the app is running in a secure context."
      );
    }

    const existingStream = localStreamRef.current;

    if (
      existingStream &&
      existingStream.getTracks().some((track) => track.readyState === "live")
    ) {
      return existingStream;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video:
          callType === "VIDEO"
            ? {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 },
              }
            : false,
      });

      localStreamRef.current = stream;
      setLocalStream(stream);
      setMediaError(null);

      console.log(
        "Media devices:",
        stream.getTracks().map((track) => ({
          kind: track.kind,
          label: track.label,
          enabled: track.enabled,
          readyState: track.readyState,
        }))
      );

      return stream;
    } catch (error: any) {
      console.error("Media access error:", error.name, error.message);

      if (error.name === "NotFoundError") {
        throw new Error(
          callType === "VIDEO"
            ? "Microphone or camera not found. Check your connected devices."
            : "Microphone not found. Connect or select a microphone."
        );
      }

      if (
        error.name === "NotAllowedError" ||
        error.name === "PermissionDeniedError"
      ) {
        throw new Error(
          "Microphone or camera permission denied. Allow access in your app settings."
        );
      }

      if (error.name === "NotReadableError") {
        throw new Error(
          "Microphone or camera is being used by another application."
        );
      }

      if (error.name === "OverconstrainedError") {
        throw new Error(
          "The selected microphone or camera does not support the requested settings."
        );
      }

      throw new Error(
        error.message || "Unable to access microphone or camera."
      );
    }
  }, []);

  const createPeerConnection = useCallback(async () => {
    if (peerConnectionRef.current) {
      return peerConnectionRef.current;
    }

    const call = callInfoRef.current;
    if (!call) {
      throw new Error("Call information is missing.");
    }

    // Reuse the already-requested stream.
    const stream =
      localStreamRef.current ?? (await getLocalMedia(call.callType));

    const pc = new RTCPeerConnection(ICE_SERVERS);

    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal("ICE_CANDIDATE", {
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (event) => {
      if (event.streams?.[0]) {
        remoteStreamRef.current = event.streams[0];
        setRemoteStream(event.streams[0]);
        return;
      }

      let incomingStream = remoteStreamRef.current;

      if (!incomingStream) {
        incomingStream = new MediaStream();
        remoteStreamRef.current = incomingStream;
      }

      if (
        !incomingStream.getTracks().some(
          (track) => track.id === event.track.id
        )
      ) {
        incomingStream.addTrack(event.track);
      }

      setRemoteStream(incomingStream);
    };

    pc.onconnectionstatechange = () => {
      console.log("WebRTC connection state:", pc.connectionState);

      if (pc.connectionState === "failed") {
        setMediaError(
          "Connection failed. Check your internet connection and try again."
        );
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("WebRTC ICE state:", pc.iceConnectionState);
    };

    peerConnectionRef.current = pc;
    return pc;
  }, [getLocalMedia, sendSignal]);

  const flushPendingCandidates = useCallback(
    async (pc: RTCPeerConnection) => {
      if (!pc.remoteDescription) return;

      const candidates = [...pendingCandidatesRef.current];
      pendingCandidatesRef.current = [];

      for (const candidate of candidates) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
          console.error("Unable to add queued ICE candidate:", error);
        }
      }
    },
    []
  );

  // Caller starts WebRTC after receiving CALL_ACCEPT.
  const startCallerMedia = useCallback(async () => {
    try {
      const pc = await createPeerConnection();

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      sendSignal("CALL_OFFER", {
        sdp: pc.localDescription,
      });
    } catch (error) {
      console.error("Unable to start caller WebRTC:", error);

      setMediaError(
        error instanceof Error ? error.message : "Unable to start call."
      );
    }
  }, [createPeerConnection, sendSignal]);

  // Receiver presses Accept.
  const acceptIncomingMedia = useCallback(
    async (call: WebRTCCallInfo) => {
      callInfoRef.current = call;
      pendingCandidatesRef.current = [];
      setMediaError(null);

      try {
        // Request microphone/camera once, using the correct call type.
        await getLocalMedia(call.callType);

        // This reuses the stream above; it does not request media again.
        await createPeerConnection();

        // Tell caller to start sending the offer.
        sendSignal("CALL_ACCEPT", {});
      } catch (error) {
        console.error("Unable to access call media:", error);

        const message =
          error instanceof Error
            ? error.message
            : "Microphone or camera permission failed.";

        setMediaError(message);

        peerConnectionRef.current?.close();
        peerConnectionRef.current = null;

        localStreamRef.current?.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
        setLocalStream(null);

        callInfoRef.current = null;
        pendingCandidatesRef.current = [];

        throw new Error(message);
      }
    },
    [createPeerConnection, getLocalMedia, sendSignal]
  );

  const handleWebRTCSignal = useCallback(
    async (signal: any) => {
      const call = callInfoRef.current;

      if (!call || signal.callId !== call.callId) return;

      try {
        switch (signal.signalType) {
          case "CALL_ACCEPT": {
            await startCallerMedia();
            break;
          }

          case "CALL_OFFER": {
            const pc = await createPeerConnection();
            const offer = signal.data?.sdp ?? signal.data;

            await pc.setRemoteDescription(
              new RTCSessionDescription(offer)
            );

            await flushPendingCandidates(pc);

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            sendSignal("CALL_ANSWER", {
              sdp: pc.localDescription,
            });

            break;
          }

          case "CALL_ANSWER": {
            const pc = peerConnectionRef.current;
            if (!pc) return;

            const answer = signal.data?.sdp ?? signal.data;

            await pc.setRemoteDescription(
              new RTCSessionDescription(answer)
            );

            await flushPendingCandidates(pc);
            break;
          }

          case "ICE_CANDIDATE": {
            const candidate =
              signal.data?.candidate ?? signal.data;

            if (!candidate) return;

            const pc = peerConnectionRef.current;

            if (!pc || !pc.remoteDescription) {
              pendingCandidatesRef.current.push(candidate);
              return;
            }

            await pc.addIceCandidate(
              new RTCIceCandidate(candidate)
            );

            break;
          }
        }
      } catch (error) {
        console.error(
          `WebRTC ${signal.signalType} handling failed:`,
          error
        );

        setMediaError(
          error instanceof Error
            ? error.message
            : "WebRTC connection failed."
        );
      }
    },
    [
      createPeerConnection,
      flushPendingCandidates,
      sendSignal,
      startCallerMedia,
    ]
  );

  const prepareOutgoingCall = useCallback((call: WebRTCCallInfo) => {
    callInfoRef.current = call;
    pendingCandidatesRef.current = [];
    setMediaError(null);
  }, []);

  const cleanup = useCallback(() => {
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    remoteStreamRef.current?.getTracks().forEach((track) => track.stop());
    remoteStreamRef.current = null;

    callInfoRef.current = null;
    pendingCandidatesRef.current = [];

    setLocalStream(null);
    setRemoteStream(null);
    setMediaError(null);
    setIsMuted(false);
    setIsCameraOff(false);
  }, []);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const nextMuted = !isMuted;

    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    setIsMuted(nextMuted);
  }, [isMuted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const nextCameraOff = !isCameraOff;

    stream.getVideoTracks().forEach((track) => {
      track.enabled = !nextCameraOff;
    });

    setIsCameraOff(nextCameraOff);
  }, [isCameraOff]);

  return {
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
  };
}
