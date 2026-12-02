import { useCallback, useRef, useState } from "react";
import {
  callService,
  type CallSignal,
  type CallType,
} from "../services/Calling/callService";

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

  const getLocalMedia = useCallback(async () => {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }

    const call = callInfoRef.current;
    if (!call) throw new Error("Call information is missing.");

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: call.callType === "VIDEO"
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

    return stream;
  }, []);

  const createPeerConnection = useCallback(async () => {
    if (peerConnectionRef.current) {
      return peerConnectionRef.current;
    }

    const call = callInfoRef.current;
    if (!call) throw new Error("Call information is missing.");

    const stream = await getLocalMedia();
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
      let incomingStream = remoteStreamRef.current;

      if (!incomingStream) {
        incomingStream = new MediaStream();
        remoteStreamRef.current = incomingStream;
        setRemoteStream(incomingStream);
      }

      const alreadyAdded = incomingStream
        .getTracks()
        .some((track) => track.id === event.track.id);

      if (!alreadyAdded) {
        incomingStream.addTrack(event.track);
      }

      // Also handle browsers that provide the complete stream.
      if (event.streams[0]) {
        event.streams[0].getTracks().forEach((track) => {
          if (!incomingStream!.getTracks().some((item) => item.id === track.id)) {
            incomingStream!.addTrack(track);
          }
        });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log("WebRTC connection state:", pc.connectionState);

      if (
        pc.connectionState === "failed" ||
        pc.connectionState === "closed"
      ) {
        console.warn("WebRTC connection ended:", pc.connectionState);
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("WebRTC ICE state:", pc.iceConnectionState);
    };

    peerConnectionRef.current = pc;
    return pc;
  }, [getLocalMedia, sendSignal]);

  const flushPendingCandidates = useCallback(async (pc: RTCPeerConnection) => {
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
  }, []);

  // Call this when the caller receives CALL_ACCEPT.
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

  // Call this when the receiver presses Accept.
  const acceptIncomingMedia = useCallback(
    async (call: WebRTCCallInfo) => {
      try {
        callInfoRef.current = call;
        pendingCandidatesRef.current = [];

        await getLocalMedia();
        await createPeerConnection();

        sendSignal("CALL_ACCEPT", {});
      } catch (error) {
        console.error("Unable to access call media:", error);

        setMediaError(
          error instanceof Error
            ? error.message
            : "Microphone or camera access failed."
        );

        sendSignal("CALL_REJECT", {
          reason: "MEDIA_PERMISSION_DENIED",
        });
      }
    },
    [createPeerConnection, getLocalMedia, sendSignal]
  );

  // Call this for CALL_ACCEPT, CALL_OFFER, CALL_ANSWER and ICE_CANDIDATE.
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