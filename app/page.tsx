"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Upload, Music, Mic, Square, Circle, History, GithubIcon } from "lucide-react";
import BackgroundAnimation from "@/components/BackgroundAnimation";
import { getAllProjects } from "@/lib/db";

export default function Home() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasHistory, setHasHistory] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const checkHistory = async () => {
      const projects = await getAllProjects();
      setHasHistory(projects.length > 0);
    };
    checkHistory();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], `recording_${Date.now()}.weba`, { type: 'audio/webm' });
        handleFileSelect(file);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFileSelect = async (file: File) => {
    if (!file) return;

    // Validate file type
    const validExtensions = [".wav", ".aiff", ".aif", ".flac", ".mp3", ".ogg", ".weba"];
    const fileExt = file.name.toLowerCase().substring(file.name.lastIndexOf("."));

    if (!validExtensions.includes(fileExt)) {
      alert(`Unsupported file type. Supported formats: ${validExtensions.join(", ")}`);
      return;
    }

    setIsUploading(true);

    // Store file in sessionStorage temporarily
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        sessionStorage.setItem("audioFile", base64);
        sessionStorage.setItem("audioFileName", file.name);
        sessionStorage.setItem("audioFileType", file.type);
        router.push("/transcribe");
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error reading file:", error);
      setIsUploading(false);
      alert("Failed to read file. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center font-sans selection:bg-blue-500/30 overflow-hidden relative">
      <BackgroundAnimation />
      <main className="relative z-10 flex flex-col items-center justify-center w-full max-w-5xl px-8 py-16">

        {/* Branding Section */}
        <div className="flex flex-col items-center mb-16 space-y-2">
          <div className="flex items-center gap-3 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full mb-4 animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-[0.3em] text-blue-400">Audio Transcription Engine</span>
          </div>

          <h1 className="text-7xl md:text-8xl font-black uppercase tracking-tighter text-center leading-[0.85] animate-in fade-in slide-in-from-bottom-4 duration-1000">
            A2<span className="text-blue-500 italic">MID</span>
          </h1>

          <p className="text-[11px] md:text-[13px] font-bold uppercase tracking-[0.4em] text-gray-500 text-center max-w-xl italic mt-6 opacity-80 transition-all hover:opacity-100 cursor-default">
            Convert your Audio To Midi, <span className="text-gray-300">Guitar Tab</span>, & Music Notation
          </p>
        </div>

        {/* Unified Command Center */}
        <div
          className={`relative group w-full max-w-2xl transition-all duration-500 ease-out ${isUploading || isRecording ? "scale-[1.02]" : "hover:scale-[1.005]"
            }`}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
          onDrop={(e) => {
            e.preventDefault(); e.stopPropagation(); setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFileSelect(file);
          }}
        >
          {/* Outer Glows */}
          <div className={`absolute -inset-1 bg-gradient-to-b from-blue-600/20 to-transparent rounded-[2rem] blur-xl opacity-0 transition-opacity duration-700 ${isDragging ? "opacity-100" : "group-hover:opacity-40"}`} />
          {isRecording && <div className="absolute -inset-1 bg-red-600/20 rounded-[2rem] blur-2xl animate-pulse" />}

          <div className={`relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] p-10 flex flex-col items-center justify-center transition-all duration-500 min-h-[380px] ${isDragging ? "border-blue-500/50 bg-[#121212]" :
            isRecording ? "border-red-500/50 bg-red-500/[0.02]" :
              "group-hover:border-white/10"
            }`}>

            {/* Hardware Pins */}
            <div className="absolute top-6 left-8 flex gap-2">
              <div className="w-1 h-1 rounded-full bg-white/5" />
              <div className="w-1 h-1 rounded-full bg-white/5" />
              <div className="w-1 h-1 rounded-full bg-white/5" />
            </div>

            {isUploading ? (
              <div className="flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-500">
                <div className="relative">
                  <div className="w-24 h-24 border-2 border-white/5 rounded-full" />
                  <div className="absolute inset-0 w-24 h-24 border-t-2 border-blue-500 rounded-full animate-spin" />
                </div>
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[12px] font-black uppercase tracking-[0.3em] text-blue-500 animate-pulse text-center">Engine Initializing</span>
                  <span className="text-[9px] font-bold text-gray-700 tracking-[0.1em] uppercase">DECRYPTING FREQUENCY DATA...</span>
                </div>
              </div>
            ) : isRecording ? (
              <div className="flex flex-col items-center gap-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="absolute -inset-6 bg-red-500/20 rounded-full blur-2xl animate-pulse" />
                    <button
                      onClick={stopRecording}
                      className="relative w-24 h-24 bg-red-500/10 border border-red-500/40 rounded-full flex items-center justify-center group/rec hover:bg-red-500/20 transition-all cursor-pointer"
                    >
                      <Square className="w-8 h-8 text-red-500 fill-red-500" />
                    </button>
                  </div>
                  <span className="text-[14px] font-mono text-red-500 font-black tracking-tighter transition-all">
                    {formatTime(recordingTime)}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white">Live Broadcast Active</h3>
                  <p className="text-[9px] font-medium text-gray-500 tracking-[0.1em] uppercase">Click the red terminal to finalize take</p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-10 mb-10">
                  <button
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.accept = ".wav,.aiff,.aif,.flac,.mp3,.ogg,.weba";
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) handleFileSelect(file);
                      };
                      input.click();
                    }}
                    className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.05] hover:bg-blue-500/5 hover:border-blue-500/20 hover:text-blue-500 text-gray-500 transition-all duration-300 group/btn cursor-pointer"
                  >
                    <Upload className="w-10 h-10 group-hover/btn:scale-110 transition-transform" />
                  </button>

                  <div className="h-12 w-[1px] bg-white/5" />

                  <button
                    onClick={startRecording}
                    className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.05] hover:bg-red-500/5 hover:border-red-500/20 hover:text-red-500 text-gray-500 transition-all duration-300 group/btn cursor-pointer"
                  >
                    <Mic className="w-10 h-10 group-hover/btn:scale-110 transition-transform" />
                  </button>

                  {hasHistory && (
                    <>
                      <div className="h-12 w-[1px] bg-white/5" />
                      <button
                        onClick={() => router.push('/history')}
                        className="p-8 rounded-3xl bg-white/[0.02] border border-white/[0.05] hover:bg-blue-500/5 hover:border-blue-500/20 hover:text-blue-500 text-gray-500 transition-all duration-300 group/btn cursor-pointer"
                      >
                        <History className="w-10 h-10 group-hover/btn:scale-110 transition-transform" />
                      </button>
                    </>
                  )}
                </div>

                <div className="text-center space-y-3">
                  <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white">Initialize Project</h3>
                  <p className="text-[10px] font-medium text-gray-500 tracking-[0.1em] uppercase leading-relaxed">
                    Select local file, drop audio data, or <br />
                    <span className="text-red-900/40 font-black italic">Record (initialize live capture)</span>
                  </p>
                </div>
              </>
            )}


          </div>
        </div>

        {/* Formats Bar */}
        <div className="mt-12 flex flex-col items-center gap-6 animate-in fade-in duration-1000 delay-500">
          <div className="flex flex-col items-center gap-2">
            <span className="text-[7px] font-black uppercase tracking-[0.5em] text-gray-700">Supported Audio Formats</span>
            <div className="h-[1px] w-32 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>
          <div className="flex items-center gap-10 text-[9px] font-black uppercase tracking-[0.2em] text-gray-500">
            {["WAV", "AIFF", "FLAC", "MP3", "OGG", "WEBA"].map((format) => (
              <span key={format} className="hover:text-blue-400 transition-all duration-300 cursor-default select-none hover:scale-110">{format}</span>
            ))}
          </div>
          <p className="mt-3">
            Developed by <a href="https://github.com/sidmaz666" target="_blank" className="text-blue-400 font-black capitalize text-sm">
              <GithubIcon className="w-4 h-4 inline-block" />
              sidmaz666
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
