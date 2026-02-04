"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import WaveformPlayer from "@/components/WaveformPlayer";
import { ArrowLeft } from "lucide-react";
import { TranscriptionConfig, createStreamingTranscription, TranscriptionProgressEvent } from "@/lib/api";

const ROOT_NOTES = ["A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"];
const KEY_TYPES = ["Chromatic", "Major", "Minor", "Dorian", "Phrygian", "Lydian", "Mixolydian", "Locrian", "MajPent", "MinPent", "MajBlues", "MinBlues", "Whole", "Dim"];
const TIME_DIVISIONS = ["1/1", "1/2", "1/3", "1/4", "1/5", "1/8", "1/12", "1/16", "1/24", "1/32", "1/48", "1/64"];

export default function TranscribePage() {
  const router = useRouter();
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [config, setConfig] = useState<TranscriptionConfig>({
    note_sensitivity: 0.7,
    split_sensitivity: 0.5,
    minimum_note_duration_ms: 127.8,
    pitch_bend_mode: "no",
    enable_note_quantization: false,
    min_midi_note: 21,
    max_midi_note: 108,
    key_root_note: 3,
    key_type: 0,
    key_snap_mode: 0,
    enable_time_quantization: false,
    time_division: 5,
    quantization_force: 0.0,
    bpm: 120.0,
    time_signature_num: 4,
    time_signature_denom: 4,
  });

  // Transcription status states
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const [eventLog, setEventLog] = useState<string[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTranscribing) {
      const start = Date.now();
      timer = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - start) / 1000));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTranscribing]);

  useEffect(() => {
    // Load file from sessionStorage
    const storedFile = sessionStorage.getItem("audioFile");
    const storedFileName = sessionStorage.getItem("audioFileName");
    const storedFileType = sessionStorage.getItem("audioFileType");

    if (storedFile && storedFileName) {
      setFileName(storedFileName);

      // Convert base64 to blob and create File object
      fetch(storedFile)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File([blob], storedFileName, { type: storedFileType || "audio/wav" });
          setAudioFile(file);
          setAudioUrl(storedFile);
        });
    } else {
      // No file found, redirect to home
      router.push("/");
    }
  }, [router]);

  const handleTranscribe = async () => {
    if (!audioFile) return;

    setIsTranscribing(true);
    setTranscriptionError(null);
    setProgress(0);
    setEventLog(["Initializing transcription..."]);

    try {
      const result = await createStreamingTranscription(
        audioFile,
        config,
        (event: TranscriptionProgressEvent) => {
          if (event.event === "transcription_started") {
            setCurrentStep("Starting transcription engine...");
            setProgress(10);
            setEventLog(prev => [...prev, "Engine started"]);
          } else if (event.event === "audio_loaded") {
            setCurrentStep("Analyzing audio data...");
            setProgress(25);
            setEventLog(prev => [...prev, "Audio data loaded"]);
          } else if (event.event === "config_parsed") {
            setCurrentStep("Applying configuration...");
            setProgress(40);
            setEventLog(prev => [...prev, "Config applied"]);
          } else if (event.event === "onsets_frames_done") {
            setCurrentStep("Pitch detection complete, generating notes...");
            setProgress(70);
            setEventLog(prev => [...prev, "Pitch detection complete"]);
          } else if (event.event === "result") {
            setCurrentStep("Transcription complete!");
            setProgress(100);
            setEventLog(prev => [...prev, "Result received"]);
          } else if (event.event && event.event.includes("error")) {
            setTranscriptionError(event.detail || "Transcription error");
          }
        }
      );

      // Store result and navigate to results page
      sessionStorage.setItem("transcriptionResult", JSON.stringify(result));
      sessionStorage.setItem("transcriptionConfig", JSON.stringify(config));
      router.push("/results");
    } catch (err) {
      console.error("Transcription error:", err);
      setTranscriptionError(err instanceof Error ? err.message : "Transcription failed");
      setIsTranscribing(false);
    }
  };

  if (!audioFile || !audioUrl) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400">Loading audio file...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0a0a0a] text-white overflow-hidden flex flex-col">
      <main className="flex-1 overflow-hidden">
        <div className="w-full h-full bg-[#1a1a1a] overflow-hidden flex flex-col">
          <div className="flex flex-1 overflow-hidden relative">
            {/* Top Status Overlay when Transcribing */}
            {isTranscribing && (
              <div className="absolute inset-0 z-50 bg-[#0a0a0a]/90 flex flex-col p-12 backdrop-blur-md animate-in fade-in zoom-in duration-300">
                <div className="max-w-4xl mx-auto w-full flex flex-col h-full">
                  <div className="flex justify-between items-start mb-12">
                    <div className="space-y-2">
                      <h2 className="text-3xl font-black italic tracking-tighter text-white uppercase">Audio Transcription Engine Activated</h2>
                      <p className="text-blue-500 font-mono text-xs uppercase tracking-widest animate-pulse">{currentStep || "Processing Signal..."}</p>
                    </div>
                    <button
                      onClick={() => setIsTranscribing(false)}
                      className="px-6 py-2 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-900/50 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all shadow-xl shadow-red-900/20"
                    >
                      Abort Mission
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 flex-1 min-h-0">
                    <div className="flex flex-col justify-center space-y-8">
                      <div className="space-y-4">
                        <div className="flex justify-between items-end px-1">
                          <span className="text-4xl font-black font-mono text-white">{progress}%</span>
                          <span className="text-[10px] text-gray-400 font-mono">COMPLETE</span>
                        </div>
                        <div className="w-full bg-gray-900 rounded-full h-4 overflow-hidden border-4 border-gray-800">
                          <div
                            className="bg-blue-600 h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_30px_rgba(37,99,235,0.6)]"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-[#121212] p-4 rounded-xl border border-gray-800">
                          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Time Elapsed</p>
                          <p className="text-2xl font-mono text-white">{elapsedTime}s</p>
                        </div>
                        <div className="bg-[#121212] p-4 rounded-xl border border-gray-800">
                          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Est. Remaining</p>
                          <p className="text-2xl font-mono text-blue-500">~{Math.max(15 - elapsedTime, 2)}s</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/60 rounded-2xl border border-white/5 flex flex-col overflow-hidden shadow-2xl">
                      <div className="bg-white/5 px-6 py-3 border-b border-white/5 flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-gray-400">
                        <span>Event Log</span>
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-ping"></span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-6 font-mono text-[11px] space-y-3 custom-scrollbar">
                        {eventLog.map((log, i) => (
                          <div key={i} className={`flex gap-4 items-start ${i === eventLog.length - 1 ? "text-blue-400 font-bold" : "text-gray-500"}`}>
                            <span className="text-gray-700 select-none shrink-0 inline-block w-8 border-r border-gray-800 mr-2">{i.toString().padStart(2, '0')}</span>
                            <span className="uppercase tracking-wide">{log}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Left Panel - Audio View - Fixed height distribution */}
            <div className="w-1/2 p-12 border-r border-gray-800 flex flex-col">
              <div className="space-y-8">
                <div>
                  <button
                    onClick={() => router.push("/")}
                    className="flex items-center gap-2 text-gray-500 hover:text-blue-400 transition-colors mb-8 group cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                    <span className="text-[10px] uppercase font-black tracking-[0.2em]">Go Back</span>
                  </button>
                  <h2 className="text-3xl font-black mb-1 italic tracking-tight uppercase">Convert audio to MIDI</h2>
                  <p className="text-gray-500 text-sm">Analyze and transcribe your audio file</p>
                </div>

                <div className="bg-[#0a0a0a] p-4 rounded-lg border border-gray-800/50">
                  <p className="truncate text-[10px] text-gray-500 uppercase tracking-widest mb-1">Source File</p>
                  <p className="truncate font-mono text-sm text-blue-400">{fileName}</p>
                </div>

                <div className="py-2">
                  <WaveformPlayer audioUrl={audioUrl} />
                </div>
              </div>

              {/* Spacer to push button to bottom */}
              <div className="flex-1" />

              <div className="mt-8 pt-6 border-t border-gray-800">
                <button
                  onClick={handleTranscribe}
                  className="w-full py-5 bg-blue-600 hover:bg-blue-700 rounded-2xl text-white font-black text-xl transition-all transform hover:scale-[1.01] active:scale-[0.99] shadow-2xl shadow-blue-900/40 flex items-center justify-center gap-3 group cursor-pointer"
                >
                  START ENGINE
                  <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </button>
              </div>
            </div>

            {/* Right Panel - All Settings - Scrollable */}
            <div className="w-1/2 overflow-y-auto p-12 bg-[#161616] custom-scrollbar">
              <div className="space-y-10 pb-4">
                {/* Section 1: Transcription Engine */}
                <section>
                  <h3 className="text-lg font-bold border-b border-gray-700 pb-3 mb-6 flex items-center justify-between">
                    <span>Transcription Parameters</span>
                    <span className="text-[10px] uppercase tracking-widest text-gray-400">Engine Settings</span>
                  </h3>

                  <div className="space-y-8">
                    {/* Note Sensitivity */}
                    <div>
                      <div className="flex justify-between mb-2.5">
                        <label className="text-sm font-medium text-gray-300">Note Sensitivity</label>
                        <span className="text-sm font-mono text-blue-500">{(config.note_sensitivity || 0).toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.95"
                        step="0.01"
                        value={config.note_sensitivity}
                        onChange={(e) => setConfig({ ...config, note_sensitivity: parseFloat(e.target.value) })}
                        className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    {/* Split Sensitivity */}
                    <div>
                      <div className="flex justify-between mb-2.5">
                        <label className="text-sm font-medium text-gray-300">Split Sensitivity</label>
                        <span className="text-sm font-mono text-blue-500">{(config.split_sensitivity || 0).toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.95"
                        step="0.01"
                        value={config.split_sensitivity}
                        onChange={(e) => setConfig({ ...config, split_sensitivity: parseFloat(e.target.value) })}
                        className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    {/* Min Note Duration */}
                    <div className="flex gap-6 items-end">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-300 mb-3">Min Note Duration (ms)</label>
                        <input
                          type="range"
                          min="11.0"
                          max="580.0"
                          step="0.1"
                          value={config.minimum_note_duration_ms}
                          onChange={(e) => setConfig({ ...config, minimum_note_duration_ms: parseFloat(e.target.value) })}
                          className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                      <div className="w-20">
                        <input
                          type="number"
                          value={config.minimum_note_duration_ms}
                          onChange={(e) => setConfig({ ...config, minimum_note_duration_ms: parseFloat(e.target.value) })}
                          className="w-full px-2 py-1.5 bg-[#0a0a0a] border border-gray-800 rounded text-xs text-center font-mono text-blue-400"
                        />
                      </div>
                    </div>

                    {/* Pitch Bend Mode */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-3">Pitch Bend Mode</label>
                      <div className="flex p-1 bg-[#0a0a0a] rounded-xl border border-gray-800">
                        {["no", "single", "poly"].map((mode) => (
                          <button
                            key={mode}
                            onClick={() => setConfig({ ...config, pitch_bend_mode: mode as any })}
                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all ${config.pitch_bend_mode === mode
                              ? "bg-blue-600 text-white shadow-xl"
                              : "text-gray-500 hover:text-gray-300"
                              }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 2: Scale/Key */}
                <section>
                  <h3 className="text-lg font-bold border-b border-gray-700 pb-3 mb-6 flex items-center justify-between">
                    <span>Note & Key Strategy</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] uppercase tracking-widest text-gray-500">Enable</span>
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded-sm bg-gray-800 border-gray-700 text-blue-600 focus:ring-offset-0 focus:ring-1"
                        checked={config.enable_note_quantization}
                        onChange={(e) => setConfig({ ...config, enable_note_quantization: e.target.checked })}
                      />
                    </div>
                  </h3>

                  <div className={`space-y-6 transition-all duration-300 ${config.enable_note_quantization ? 'opacity-100' : 'opacity-25 grayscale pointer-events-none'}`}>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-1.5">Key Root</label>
                        <select
                          value={config.key_root_note}
                          onChange={(e) => setConfig({ ...config, key_root_note: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white outline-none focus:border-blue-500/50"
                        >
                          {ROOT_NOTES.map((note, i) => (
                            <option key={note} value={i}>{note}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-1.5">Scale Type</label>
                        <select
                          value={config.key_type}
                          onChange={(e) => setConfig({ ...config, key_type: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white outline-none focus:border-blue-500/50"
                        >
                          {KEY_TYPES.map((type, i) => (
                            <option key={type} value={i}>{type}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-1.5">Snap Mode</label>
                      <select
                        value={config.key_snap_mode}
                        onChange={(e) => setConfig({ ...config, key_snap_mode: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white outline-none focus:border-blue-500/50"
                      >
                        <option value={0}>Adjust to nearest scale note</option>
                        <option value={1}>Remove non-scale notes</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Section 3: Note Range */}
                <section>
                  <h3 className="text-lg font-bold border-b border-gray-700 pb-3 mb-6 flex items-center justify-between">
                    <span>MIDI Range</span>
                    <span className="text-[10px] uppercase tracking-widest text-gray-400">Pitch Limit</span>
                  </h3>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-2">Min Note</label>
                      <input
                        type="number"
                        value={config.min_midi_note}
                        onChange={(e) => setConfig({ ...config, min_midi_note: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white focus:border-blue-500/50 outline-none font-mono"
                        min="21" max="108"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-2">Max Note</label>
                      <input
                        type="number"
                        value={config.max_midi_note}
                        onChange={(e) => setConfig({ ...config, max_midi_note: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white focus:border-blue-500/50 outline-none font-mono"
                        min="21" max="108"
                      />
                    </div>
                  </div>
                </section>

                {/* Section 4: Rhythm/Timing */}
                <section className="pb-4">
                  <h3 className="text-lg font-bold border-b border-gray-700 pb-3 mb-6 flex items-center justify-between">
                    <span>Time & BPM</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] uppercase tracking-widest text-gray-500">Enable</span>
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded-sm bg-gray-800 border-gray-700 text-blue-600 focus:ring-offset-0 focus:ring-1"
                        checked={config.enable_time_quantization}
                        onChange={(e) => setConfig({ ...config, enable_time_quantization: e.target.checked })}
                      />
                    </div>
                  </h3>

                  <div className="space-y-8">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-2">BPM</label>
                        <input
                          type="number"
                          value={config.bpm}
                          onChange={(e) => setConfig({ ...config, bpm: parseFloat(e.target.value) })}
                          className="w-full px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white focus:border-blue-500/50 outline-none font-mono"
                          step="0.1"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-2">Time Sig</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={config.time_signature_num}
                            onChange={(e) => setConfig({ ...config, time_signature_num: parseInt(e.target.value) })}
                            className="w-full px-1 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white text-center focus:border-blue-500/50 outline-none font-mono"
                          />
                          <span className="text-gray-700 font-bold">/</span>
                          <input
                            type="number"
                            value={config.time_signature_denom}
                            onChange={(e) => setConfig({ ...config, time_signature_denom: parseInt(e.target.value) })}
                            className="w-full px-1 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white text-center focus:border-blue-500/50 outline-none font-mono"
                          />
                        </div>
                      </div>
                      <div className={`transition-all ${config.enable_time_quantization ? 'opacity-100' : 'opacity-25 grayscale'}`}>
                        <label className="block text-[10px] uppercase tracking-wider text-gray-500 mb-2">Division</label>
                        <select
                          disabled={!config.enable_time_quantization}
                          value={config.time_division}
                          onChange={(e) => setConfig({ ...config, time_division: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded-lg text-sm text-white outline-none focus:border-blue-500/50"
                        >
                          {TIME_DIVISIONS.map((div, i) => (
                            <option key={div} value={i}>{div}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className={`transition-all ${config.enable_time_quantization ? 'opacity-100' : 'opacity-25 grayscale'}`}>
                      <div className="flex justify-between mb-2.5">
                        <label className="text-sm font-medium text-gray-300">Quantization Force</label>
                        <span className="text-sm font-mono text-blue-500">{(config.quantization_force || 0).toFixed(2)}</span>
                      </div>
                      <input
                        disabled={!config.enable_time_quantization}
                        type="range"
                        min="0.0"
                        max="1.0"
                        step="0.01"
                        value={config.quantization_force}
                        onChange={(e) => setConfig({ ...config, quantization_force: parseFloat(e.target.value) })}
                        className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
