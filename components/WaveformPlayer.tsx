"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, Square, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import WaveSurfer from "wavesurfer.js";

interface WaveformPlayerProps {
  audioUrl: string;
}

export default function WaveformPlayer({ audioUrl }: WaveformPlayerProps) {
  const waveformRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [zoom, setZoom] = useState(0);

  useEffect(() => {
    if (!waveformRef.current) return;

    const wavesurfer = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: "#4a5568",
      progressColor: "#3b82f6",
      cursorColor: "#3b82f6",
      barWidth: 2,
      barRadius: 2,
      height: 120,
      normalize: true,
      mediaControls: false,
    });

    wavesurferRef.current = wavesurfer;

    wavesurfer.load(audioUrl).catch((err) => {
      if (err.name === "AbortError") return;
      console.error("Wavesurfer load error:", err);
    });

    wavesurfer.on("ready", () => {
      setDuration(wavesurfer.getDuration());
    });

    wavesurfer.on("play", () => setIsPlaying(true));
    wavesurfer.on("pause", () => setIsPlaying(false));
    wavesurfer.on("finish", () => setIsPlaying(false));

    wavesurfer.on("timeupdate", (time) => {
      setCurrentTime(time);
    });

    return () => {
      wavesurfer.unAll();
      try {
        wavesurfer.destroy();
      } catch (e) {
        // Silently handle destruction errors
      }
    };
  }, [audioUrl]);

  const handlePlayPause = () => {
    if (!wavesurferRef.current) return;
    wavesurferRef.current.playPause();
  };

  const handleStop = () => {
    if (!wavesurferRef.current) return;
    wavesurferRef.current.stop();
    setIsPlaying(false);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!wavesurferRef.current) return;
    const seekTo = (parseFloat(e.target.value) / 100) * duration;
    wavesurferRef.current.seekTo(seekTo / duration);
  };

  const handleZoomIn = () => {
    if (!wavesurferRef.current) return;
    const newZoom = Math.min(zoom + 1, 10);
    setZoom(newZoom);
    wavesurferRef.current.zoom(newZoom * 20);
  };

  const handleZoomOut = () => {
    if (!wavesurferRef.current) return;
    const newZoom = Math.max(zoom - 1, 0);
    setZoom(newZoom);
    wavesurferRef.current.zoom(newZoom * 20);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Waveform */}
      <div
        ref={waveformRef}
        className="bg-[#0a0a0a] rounded border border-gray-700 p-4"
      />

      {/* Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={handlePlayPause}
          className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 text-white" />
          ) : (
            <Play className="w-5 h-5 text-white" />
          )}
        </button>
        <button
          onClick={handleStop}
          className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
          aria-label="Stop"
        >
          <Square className="w-5 h-5 text-white" />
        </button>
        <button
          onClick={() => {
            if (wavesurferRef.current) {
              wavesurferRef.current.seekTo(0);
            }
          }}
          className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
          aria-label="Reset"
        >
          <RotateCcw className="w-5 h-5 text-white" />
        </button>

        {/* Progress Slider */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-gray-400 w-12">{formatTime(currentTime)}</span>
          <input
            type="range"
            min="0"
            max="100"
            value={progress}
            onChange={handleSeek}
            className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <span className="text-xs text-gray-400 w-12">{formatTime(duration)}</span>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
