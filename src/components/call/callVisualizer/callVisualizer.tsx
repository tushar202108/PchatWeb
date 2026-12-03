import { useEffect, useState } from "react";
import type { UseVoiceLevelsOptions } from "../../../types/calling.types";
import "../callingStyle.css"


export function useVoiceLevels({
  localStream,
  remoteStream,
  isMuted,
  isActive,
  barCount = 7,
  speakingThreshold = 0.045,
}: UseVoiceLevelsOptions) {
  const [levels, setLevels] = useState<number[]>(() =>
    Array.from({ length: barCount }, () => 0.15)
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setLevels(Array.from({ length: barCount }, () => 0.15));
      setIsSpeaking(false);
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) return;

    const audioContext = new AudioCtx();
    const analysers: AnalyserNode[] = [];

    const attachStream = (stream: MediaStream | null, skipIfMuted: boolean) => {
      if (!stream) return;
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;
      if (skipIfMuted && (isMuted || !audioTracks[0].enabled)) return;

      try {
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        analysers.push(analyser);
      } catch (err) {
        console.warn("Unable to attach audio analyser:", err);
      }
    };

    attachStream(localStream, true);
    attachStream(remoteStream, false);

    if (analysers.length === 0) {
      void audioContext.close();
      setLevels(Array.from({ length: barCount }, () => 0.15));
      setIsSpeaking(false);
      return;
    }

    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => {});
    }

    let rafId = 0;
    const dataArrays = analysers.map(
      (analyser) => new Uint8Array(analyser.frequencyBinCount)
    );

    const tick = () => {
      let maxAvg = 0;
      const combinedBins = new Array<number>(barCount).fill(0);

      analysers.forEach((analyser, idx) => {
        const buf = dataArrays[idx];
        analyser.getByteFrequencyData(buf);

        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          sum += buf[i];
        }
        const avg = sum / buf.length / 255;
        if (avg > maxAvg) maxAvg = avg;

        // Focus on lower/mid vocal frequencies
        const usableLength = Math.max(barCount, Math.floor(buf.length * 0.6));
        const step = Math.max(1, Math.floor(usableLength / barCount));

        for (let b = 0; b < barCount; b++) {
          const start = b * step;
          const end = Math.min(buf.length, start + step);
          let binSum = 0;
          for (let j = start; j < end; j++) {
            binSum += buf[j];
          }
          const norm = end > start ? binSum / (end - start) / 255 : 0;
          combinedBins[b] = Math.max(combinedBins[b], norm);
        }
      });

      const speakingNow = maxAvg > speakingThreshold;
      setIsSpeaking(speakingNow);

      // Shape bars with a center-emphasis curve for natural speech motion
      const center = (barCount - 1) / 2;
      const nextLevels = combinedBins.map((val, idx) => {
        if (!speakingNow) return 0.15;
        const distFromCenter = Math.abs(idx - center) / (center || 1);
        const archBoost = 1.18 - distFromCenter * 0.28;
        return Math.min(1, Math.max(0.18, val * 2.4 * archBoost));
      });

      setLevels(nextLevels);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      void audioContext.close().catch(() => {});
    };
  }, [localStream, remoteStream, isMuted, isActive, barCount, speakingThreshold]);

  return { levels, isSpeaking };
}

export interface VoiceVisualizerProps {
  levels: number[];
  isSpeaking: boolean;
  label?: string;
  className?: string;
}

export function VoiceVisualizer({
  levels,
  isSpeaking,
  label = "Speaking",
  className = "",
}: VoiceVisualizerProps) {
return (
    <div
      className={`voice-visualizer ${isSpeaking ? "is-speaking" : ""} ${className}`.trim()}
      aria-live="polite"
    >
      {levels.map((level, i) => (
        <span
          key={i}
          className="voice-visualizer-bar"
          style={{ height: `${Math.round(5 + Number(level) * 13)}px` }}
        />
      ))}
      {isSpeaking && <span className="voice-visualizer-label">{label}</span>}
    </div>
  );
}

export default VoiceVisualizer;