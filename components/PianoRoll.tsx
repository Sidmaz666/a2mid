"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  PolySynth, Synth, MonoSynth, FMSynth, AMSynth, Player, Transport,
  Frequency, start as toneStart, getContext, Reverb, Sampler, Compressor
} from "tone";
import { NoteEvent, createStreamingTranscription, TranscriptionConfig, TranscriptionProgressEvent } from "@/lib/api";
import {
  Play, Pause, RotateCcw, Download, Home,
  Activity, Pencil, Eraser, Plus, Minus, MousePointer2,
  History, Save, Check,
  Music, Guitar, Layout, Settings, Sliders, Layers
} from "lucide-react";
import MusicScore from "./MusicScore";
import GuitarTab from "./GuitarTab";
import { Canvg } from "canvg";

interface PianoRollProps {
  notes: NoteEvent[];
  sourceAudioUrl?: string | null;
  onDownload?: () => void;
  onHome?: () => void;
  onHistory?: () => void;
  onSave?: (notes: NoteEvent[], bpm: number) => void;
  projectId?: string;
  projectName?: string;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const INSTRUMENTS = [
  { id: "grand-piano", name: "Grand Piano", sf: "acoustic_grand_piano" },
  { id: "bright-piano", name: "Bright Piano", sf: "bright_acoustic_piano" },
  { id: "electric-piano", name: "Electric Piano", sf: "electric_piano_1" },
  { id: "rhodes", name: "Rhodes", sf: "electric_piano_2" },
  { id: "harpsichord", name: "Harpsichord", sf: "harpsichord" },
  { id: "clavi", name: "Clavinet", sf: "clavi" },
  { id: "music-box", name: "Music Box", sf: "music_box" },
  { id: "xylophone", name: "Xylophone", sf: "xylophone" },
  { id: "vibraphone", name: "Vibraphone", sf: "vibraphone" },
  { id: "marimba", name: "Marimba", sf: "marimba" },
  { id: "steel-drums", name: "Steel Drums", sf: "steel_drums" },
  { id: "acoustic-guitar", name: "Acoustic Guitar (Nylon)", sf: "acoustic_guitar_nylon" },
  { id: "steel-guitar", name: "Acoustic Guitar (Steel)", sf: "acoustic_guitar_steel" },
  { id: "jazz-guitar", name: "Jazz Guitar", sf: "electric_guitar_jazz" },
  { id: "clean-guitar", name: "Clean Guitar", sf: "electric_guitar_clean" },
  { id: "muted-guitar", name: "Muted Guitar", sf: "electric_guitar_muted" },
  { id: "overdrive-guitar", name: "Overdrive Guitar", sf: "overdriven_guitar" },
  { id: "distortion-guitar", name: "Distortion Guitar", sf: "distortion_guitar" },
  { id: "acoustic-bass", name: "Acoustic Bass", sf: "acoustic_bass" },
  { id: "electric-bass", name: "Electric Bass (Finger)", sf: "electric_bass_finger" },
  { id: "pick-bass", name: "Electric Bass (Pick)", sf: "electric_bass_pick" },
  { id: "fretless-bass", name: "Fretless Bass", sf: "fretless_bass" },
  { id: "slap-bass", name: "Slap Bass", sf: "slap_bass_1" },
  { id: "synth-bass-1", name: "Synth Bass 1", sf: "synth_bass_1" },
  { id: "synth-bass-2", name: "Synth Bass 2", sf: "synth_bass_2" },
  { id: "violin", name: "Violin", sf: "violin" },
  { id: "viola", name: "Viola", sf: "viola" },
  { id: "cello", name: "Cello", sf: "cello" },
  { id: "contrabass", name: "Contrabass", sf: "contrabass" },
  { id: "strings-ensemble", name: "Strings Ensemble", sf: "string_ensemble_1" },
  { id: "synth-strings", name: "Synth Strings", sf: "synth_strings_1" },
  { id: "choir", name: "Choir Aahs", sf: "choir_aahs" },
  { id: "voice", name: "Voice Oohs", sf: "voice_oohs" },
  { id: "trumpet", name: "Trumpet", sf: "trumpet" },
  { id: "trombone", name: "Trombone", sf: "trombone" },
  { id: "tuba", name: "Tuba", sf: "tuba" },
  { id: "french-horn", name: "French Horn", sf: "french_horn" },
  { id: "brass-section", name: "Brass Section", sf: "brass_section" },
  { id: "soprano-sax", name: "Soprano Sax", sf: "soprano_sax" },
  { id: "alto-sax", name: "Alto Sax", sf: "alto_sax" },
  { id: "tenor-sax", name: "Tenor Sax", sf: "tenor_sax" },
  { id: "oboe", name: "Oboe", sf: "oboe" },
  { id: "flute", name: "Flute", sf: "flute" },
  { id: "clarinet", name: "Clarinet", sf: "clarinet" },
  { id: "recorder", name: "Recorder", sf: "recorder" },
  { id: "pan-flute", name: "Pan Flute", sf: "pan_flute" },
  { id: "square-lead", name: "Square Lead", sf: "lead_1_square" },
  { id: "saw-lead", name: "Sawtooth Lead", sf: "lead_2_sawtooth" },
  { id: "calliope", name: "Calliope Lead", sf: "lead_3_calliope" },
  { id: "charang", name: "Charang Lead", sf: "lead_5_charang" },
  { id: "fifths", name: "Fifths Lead", sf: "lead_7_fifths" },
  { id: "space-voice", name: "Space Voice", sf: "fx_4_atmosphere" },
  { id: "brightness", name: "Brightness FX", sf: "fx_5_brightness" },
  { id: "sitar", name: "Sitar", sf: "sitar" },
  { id: "banjo", name: "Banjo", sf: "banjo" },
  { id: "shamisen", name: "Shamisen", sf: "shamisen" },
  { id: "koto", name: "Koto", sf: "koto" },
  { id: "kalimba", name: "Kalimba", sf: "kalimba" },
  { id: "bagpipe", name: "Bagpipe", sf: "bagpipe" },
  { id: "fiddle", name: "Fiddle", sf: "fiddle" },
  { id: "shanai", name: "Shanai", sf: "shanai" },
  { id: "tinkle-bell", name: "Tinkle Bell", sf: "tinkle_bell" },
  { id: "agogo", name: "Agogo", sf: "agogo" },
  { id: "steel-drums-2", name: "Steel Drums (Alt)", sf: "steel_drums" },
  { id: "bird-tweet", name: "Bird Tweet", sf: "bird_tweet" },
  { id: "seashore", name: "Seashore", sf: "seashore" }
];

function midiToNoteName(midiNumber: number): string {
  const octave = Math.floor(midiNumber / 12) - 1;
  const note = NOTE_NAMES[midiNumber % 12];
  return `${note}${octave}`;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export default function PianoRoll({ notes: initialNotes, sourceAudioUrl, onDownload, onHome, onHistory, onSave, projectId, projectName }: PianoRollProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const synthRef = useRef<Sampler | null>(null); // Changed to Sampler
  const playerRef = useRef<Player | null>(null);

  const [localNotes, setLocalNotes] = useState<NoteEvent[]>(initialNotes);
  const [selectedNoteIndices, setSelectedNoteIndices] = useState<Set<number>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [playOriginal, setPlayOriginal] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [hZoom, setHZoom] = useState(1.5);
  const [vZoom, setVZoom] = useState(1.2);
  const [currentTime, setCurrentTime] = useState(0);
  const [hoveredNote, setHoveredNote] = useState<number | null>(null);
  const [activeInstrument, setActiveInstrument] = useState(INSTRUMENTS[0].id);
  const [octaveShift, setOctaveShift] = useState(0);
  const [selectedTool, setSelectedTool] = useState<"pointer" | "pencil" | "eraser">("pointer");
  const [activeView, setActiveView] = useState<"piano-roll" | "score" | "tabs">("piano-roll");

  const [gridSize, setGridSize] = useState("1/4");
  const [timeSignature, setTimeSignature] = useState("4/4");
  const [activeKey, setActiveKey] = useState("D Major");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Property Panel State
  const [notationQuantization, setNotationQuantization] = useState("1/16");
  const [notationClef, setNotationClef] = useState("treble");
  const [tabTuning, setTabTuning] = useState("standard");
  const [showPropertyPanel, setShowPropertyPanel] = useState(true);
  const [isViewLoading, setIsViewLoading] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaSubtitle, setMetaSubtitle] = useState("");
  const [metaComposer, setMetaComposer] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transProgress, setTransProgress] = useState<number>(0);
  const [transStage, setTransStage] = useState<string>("");
  const [eventLog, setEventLog] = useState<string[]>([]);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [localMidiBase64, setLocalMidiBase64] = useState<string | null>(null);
  const [isSheetDownloading, setIsSheetDownloading] = useState(false);
  const [noteSensitivity, setNoteSensitivity] = useState(0.5);
  const [splitSensitivity, setSplitSensitivity] = useState(0.5);
  const [minMidiNoteCfg, setMinMidiNoteCfg] = useState(36);
  const [maxMidiNoteCfg, setMaxMidiNoteCfg] = useState(96);
  const [enableNoteQuantization, setEnableNoteQuantization] = useState(true);
  const [enableTimeQuantization, setEnableTimeQuantization] = useState(true);
  const [timeDivision, setTimeDivision] = useState("1/16");
  const [quantizationForce, setQuantizationForce] = useState(0.5);

  const handleViewSwitch = (view: "piano-roll" | "score" | "tabs") => {
    if (view === activeView) return;
    setIsViewLoading(true);
    // Instant switch with micro-requestAnimationFrame for UI smoothness
    requestAnimationFrame(() => {
      setActiveView(view);
      setIsViewLoading(false);
    });
  };

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number, y: number, noteIdx: number | null, type: "move" | "resize" | "select" } | null>(null);
  const [selectionRect, setSelectionRect] = useState<{ x1: number, y1: number, x2: number, y2: number } | null>(null);

  const [hoveredKey, setHoveredKey] = useState<number | null>(null);
  const [activeKeys, setActiveKeys] = useState<Set<number>>(new Set());
  const [isInstrumentLoading, setIsInstrumentLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);

  // Constants
  const BASE_NOTE_HEIGHT = 18;
  const PIANO_WIDTH = 70;
  const HEADER_HEIGHT = 32;

  const minMidi = useMemo(() => Math.max(0, Math.min(...localNotes.map(n => n.pitch), 48) - 4), [localNotes]);
  const maxMidi = useMemo(() => Math.min(127, Math.max(...localNotes.map(n => n.pitch), 72) + 4), [localNotes]);
  const noteRange = maxMidi - minMidi + 1;
  const maxTime = useMemo(() => Math.max(...localNotes.map(n => n.start_time + n.duration), 8), [localNotes]);

  const noteHeight = BASE_NOTE_HEIGHT * vZoom;
  const pixelsPerSecond = 100 * hZoom;

  const canvasHeight = noteRange * noteHeight + HEADER_HEIGHT;
  const canvasWidth = Math.max(maxTime * pixelsPerSecond + PIANO_WIDTH + 400, 1200);

  // Audio Init
  useEffect(() => {
    const inst = INSTRUMENTS.find(i => i.id === activeInstrument) || INSTRUMENTS[0];

    setIsInstrumentLoading(true);
    setLoadProgress(0);

    const timeoutId = setTimeout(() => {
      if (isInstrumentLoading) setIsInstrumentLoading(false);
    }, 15000);

    // Use the official GitHub Pages domain for better CORS and caching
    const baseUrl = `https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/${inst.sf}-mp3/`;

    // Simplified sample map (C notes only) for faster loading and better stability
    const samples: Record<string, string> = {
      "C1": "C1.mp3", "C2": "C2.mp3", "C3": "C3.mp3", "C4": "C4.mp3",
      "C5": "C5.mp3", "C6": "C6.mp3", "C7": "C7.mp3"
    };

    const newSampler = new Sampler({
      urls: samples,
      baseUrl: baseUrl,
      onload: () => {
        setIsInstrumentLoading(false);
        setLoadProgress(100);
        clearTimeout(timeoutId);
      },
      onerror: () => {
        console.warn(`Sampler failed for ${inst.name}, falling back to synthesis.`);

        // Synthesis Fallback Logic
        const fallbackSynth = new PolySynth(FMSynth, {
          modulationIndex: 8,
          harmonicity: 3,
          oscillator: { type: "triangle" },
          envelope: { attack: 0.01, decay: 0.1, sustain: 0.2, release: 1 }
        });

        const reverb = new Reverb({ decay: 1.5, wet: 0.2 }).toDestination();
        fallbackSynth.connect(reverb);

        if (synthRef.current) synthRef.current.dispose();
        synthRef.current = fallbackSynth as any;

        setIsInstrumentLoading(false);
        setLoadProgress(100);
        clearTimeout(timeoutId);
      }
    });

    // Real-time progress simulation while buffering
    const progressInterval = setInterval(() => {
      setLoadProgress(prev => {
        if (prev >= 98) return 98;
        return prev + (100 - prev) * 0.1;
      });
    }, 200);

    const reverb = new Reverb({ decay: 1.5, wet: 0.15 });
    const compressor = new Compressor({ threshold: -20, ratio: 4 });
    newSampler.chain(compressor, reverb, getContext().destination);

    if (synthRef.current) synthRef.current.dispose();
    synthRef.current = newSampler;

    return () => {
      clearInterval(progressInterval);
      clearTimeout(timeoutId);
      newSampler.dispose();
      reverb.dispose();
      compressor.dispose();
    };
  }, [activeInstrument]);

  useEffect(() => {
    if (sourceAudioUrl) playerRef.current = new Player(sourceAudioUrl).toDestination();
    return () => { playerRef.current?.dispose(); };
  }, [sourceAudioUrl]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedNoteIndices.size > 0) {
          setLocalNotes(prev => prev.filter((_, i) => !selectedNoteIndices.has(i)));
          setSelectedNoteIndices(new Set());
          setHoveredNote(null);
          setHasUnsavedChanges(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNoteIndices]);

  // Playback logic
  const togglePlay = useCallback(async () => {
    if (getContext().state !== "running") await toneStart();

    // Safety check for sampler buffer
    if (!playOriginal && (!synthRef.current || !synthRef.current.loaded)) {
      console.warn("Audio buffer not ready");
      return;
    }

    if (!isPlaying) {
      Transport.cancel();
      setCurrentTime(0);
      if (playOriginal && playerRef.current?.loaded) {
        playerRef.current.start(0);
      } else {
        localNotes.forEach(note => {
          Transport.schedule((time: number) => {
            if (synthRef.current && synthRef.current.loaded) {
              synthRef.current.triggerAttackRelease(
                Frequency(note.pitch + (octaveShift * 12), "midi").toNote(),
                note.duration,
                time,
                note.velocity || 0.8
              );
            }
          }, note.start_time);
        });
      }
      Transport.bpm.value = bpm;
      Transport.start();
      setIsPlaying(true);
    } else {
      Transport.stop();
      playerRef.current?.stop();
      setIsPlaying(false);
    }
  }, [isPlaying, localNotes, bpm, playOriginal, octaveShift]);

  // Playhead update
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPlaying) {
        setCurrentTime(Transport.seconds);
        if (Transport.seconds > maxTime + 1) {
          Transport.stop();
          playerRef.current?.stop();
          setIsPlaying(false);
          setCurrentTime(0);
        }
      }
    }, 30);
    return () => clearInterval(interval);
  }, [isPlaying, maxTime]);

  // Canvas Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Grid Background
    for (let i = 0; i < noteRange; i++) {
      const y = HEADER_HEIGHT + i * noteHeight;
      const midiNote = maxMidi - i;
      const isBlackKey = [1, 3, 6, 8, 10].includes(midiNote % 12);
      ctx.fillStyle = isBlackKey ? "#1a1a1a" : "#242424";
      ctx.fillRect(PIANO_WIDTH, y, canvasWidth - PIANO_WIDTH, noteHeight);
      ctx.strokeStyle = "#121212";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PIANO_WIDTH, y); ctx.lineTo(canvasWidth, y); ctx.stroke();
    }

    // Vertical Grid Lines
    const beatWidth = (60 / bpm) * pixelsPerSecond;
    const gridDiv = gridSize === "1/4" ? 1 : gridSize === "1/8" ? 0.5 : 0.25;
    for (let x = PIANO_WIDTH; x < canvasWidth; x += (beatWidth * gridDiv)) {
      const relX = x - PIANO_WIDTH;
      const isBar = Math.abs((relX % (beatWidth * 4))) < 0.1;
      const isBeat = Math.abs((relX % beatWidth)) < 0.1;
      ctx.strokeStyle = isBar ? "#444" : isBeat ? "#333" : "#282828";
      ctx.lineWidth = isBar ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvasHeight); ctx.stroke();
    }

    // Notes
    localNotes.forEach((note, idx) => {
      const nx = PIANO_WIDTH + note.start_time * pixelsPerSecond;
      const ny = HEADER_HEIGHT + (maxMidi - note.pitch) * noteHeight;
      const nw = Math.max(2, note.duration * pixelsPerSecond);
      const isHovered = hoveredNote === idx;
      const isSelected = selectedNoteIndices.has(idx);

      if (isSelected) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = "rgba(255, 255, 255, 0.4)";
      }

      ctx.fillStyle = isSelected ? "#fff" : isHovered ? "#60a5fa" : "#3b82f6";
      ctx.beginPath(); ctx.roundRect(nx + 1, ny + 1, nw - 2, noteHeight - 2, 2); ctx.fill();
      ctx.shadowBlur = 0;

      if (nw > 30) {
        ctx.fillStyle = isSelected ? "#000" : "#fff";
        ctx.font = "bold 9px Inter";
        ctx.fillText(midiToNoteName(note.pitch), nx + 5, ny + noteHeight - 6);
      }
    });

    // Timeline Header
    ctx.fillStyle = "#252525";
    ctx.fillRect(0, 0, canvasWidth, HEADER_HEIGHT);
    ctx.strokeStyle = "#000";
    ctx.beginPath(); ctx.moveTo(0, HEADER_HEIGHT); ctx.lineTo(canvasWidth, HEADER_HEIGHT); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px Inter";
    for (let t = 0; t <= maxTime + 2; t++) {
      const x = PIANO_WIDTH + t * pixelsPerSecond;
      if (t % 1 === 0) ctx.fillText(Math.floor(t / (4 * (60 / bpm))) + 1 + "", x + 4, 18);
    }

    // Piano Keys Sidebar
    const playingNotesAtTime = localNotes.filter(n => isPlaying && currentTime >= n.start_time && currentTime <= n.start_time + n.duration).map(n => n.pitch);

    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, HEADER_HEIGHT, PIANO_WIDTH, canvasHeight - HEADER_HEIGHT);

    for (let i = 0; i < noteRange; i++) {
      const y = HEADER_HEIGHT + i * noteHeight;
      const midiNote = maxMidi - i;
      const isBlackKey = [1, 3, 6, 8, 10].includes(midiNote % 12);
      const isHovered = hoveredKey === midiNote;
      const isActive = activeKeys.has(midiNote) || playingNotesAtTime.includes(midiNote);

      ctx.fillStyle = isBlackKey ? "#000" : "#fff";
      if (isHovered) ctx.fillStyle = isBlackKey ? "#333" : "#eee";
      if (isActive) ctx.fillStyle = "#3b82f6";

      ctx.fillRect(0, y, PIANO_WIDTH, noteHeight);

      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(0, y, PIANO_WIDTH, noteHeight);

      if (!isBlackKey) {
        ctx.fillStyle = "#000";
        ctx.font = "bold 8px Inter";
        ctx.fillText(midiToNoteName(midiNote), 5, y + noteHeight - 5);
      }
    }

    // Selection Rect
    if (selectionRect) {
      ctx.fillStyle = "rgba(59, 130, 246, 0.2)";
      ctx.strokeStyle = "rgba(59, 130, 246, 0.5)";
      ctx.lineWidth = 1;
      const x = Math.min(selectionRect.x1, selectionRect.x2);
      const y = Math.min(selectionRect.y1, selectionRect.y2);
      const w = Math.abs(selectionRect.x1 - selectionRect.x2);
      const h = Math.abs(selectionRect.y1 - selectionRect.y2);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }

  }, [localNotes, hZoom, vZoom, hoveredNote, selectedNoteIndices, canvasWidth, canvasHeight, maxMidi, noteRange, pixelsPerSecond, noteHeight, maxTime, bpm, gridSize, selectionRect, hoveredKey, activeKeys]);

  // Event Handlers
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.nativeEvent.offsetX;
    const y = e.nativeEvent.offsetY;

    // Handle Piano Keys Interaction
    if (x <= PIANO_WIDTH && y > HEADER_HEIGHT) {
      const midiNote = maxMidi - Math.floor((y - HEADER_HEIGHT) / noteHeight);
      if (!activeKeys.has(midiNote) && synthRef.current && synthRef.current.loaded) {
        setActiveKeys(prev => new Set(prev).add(midiNote));
        const freq = Frequency(midiNote + (octaveShift * 12), "midi").toNote();
        synthRef.current.triggerAttack(freq);
      }
      return;
    }

    // Handle Timeline/Header Interaction (Scrubbing)
    if (y <= HEADER_HEIGHT && x > PIANO_WIDTH) {
      const scrubTime = (x - PIANO_WIDTH) / pixelsPerSecond;
      setCurrentTime(scrubTime);
      Transport.seconds = scrubTime;
      return;
    }

    const time = (x - PIANO_WIDTH) / pixelsPerSecond;
    const pitch = maxMidi - Math.floor((y - HEADER_HEIGHT) / noteHeight);
    const noteIdx = localNotes.findIndex(n => n.pitch === pitch && time >= n.start_time && time <= n.start_time + n.duration);

    if (selectedTool === "eraser" && noteIdx !== -1) {
      setLocalNotes(prev => prev.filter((_, i) => i !== noteIdx));
      setHoveredNote(null);
      setHasUnsavedChanges(true);
      return;
    }

    if (selectedTool === "pencil" && noteIdx === -1) {
      const newNote: NoteEvent = { pitch, start_time: time, duration: 0.25, velocity: 0.8 };
      setLocalNotes(prev => [...prev, newNote]);
      setDragStart({ x, y, noteIdx: localNotes.length, type: "resize" });
      setIsDragging(true);
      setSelectedNoteIndices(new Set([localNotes.length]));
      setHasUnsavedChanges(true);
      return;
    }

    if (selectedTool === "pointer") {
      if (noteIdx !== -1) {
        const note = localNotes[noteIdx];
        const isResize = (x - (PIANO_WIDTH + (note.start_time + note.duration) * pixelsPerSecond)) > -12;
        setDragStart({ x, y, noteIdx, type: isResize ? "resize" : "move" });
        setIsDragging(true);
        if (!selectedNoteIndices.has(noteIdx)) {
          setSelectedNoteIndices(new Set([noteIdx]));
        }
      } else {
        setSelectedNoteIndices(new Set());
        setDragStart({ x, y, noteIdx: null, type: "select" });
        setSelectionRect({ x1: x, y1: y, x2: x, y2: y });
        setIsDragging(true);
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.nativeEvent.offsetX;
    const y = e.nativeEvent.offsetY;

    if (x <= PIANO_WIDTH) {
      const midiNote = maxMidi - Math.floor((y - HEADER_HEIGHT) / noteHeight);
      setHoveredKey(midiNote);
    } else {
      setHoveredKey(null);
    }

    if (isDragging && dragStart) {
      if (dragStart.type === "select") {
        setSelectionRect({ ...dragStart, x1: dragStart.x, y1: dragStart.y, x2: x, y2: y });
        const xMin = Math.min(dragStart.x, x), xMax = Math.max(dragStart.x, x);
        const yMin = Math.min(dragStart.y, y), yMax = Math.max(dragStart.y, y);
        const selected = new Set<number>();
        localNotes.forEach((n, i) => {
          const nx = PIANO_WIDTH + n.start_time * pixelsPerSecond;
          const ny = HEADER_HEIGHT + (maxMidi - n.pitch) * noteHeight;
          const nw = n.duration * pixelsPerSecond;
          if (!(nx + nw < xMin || nx > xMax || ny + noteHeight < yMin || ny > yMax)) {
            selected.add(i);
          }
        });
        setSelectedNoteIndices(selected);
        return;
      }

      if (dragStart.noteIdx !== null) {
        const dx = (x - dragStart.x) / pixelsPerSecond;
        const dy = Math.round((dragStart.y - y) / noteHeight);

        setLocalNotes(prev => prev.map((n, i) => {
          if (!selectedNoteIndices.has(i)) return n;
          if (dragStart.type === "move") {
            return { ...n, start_time: Math.max(0, n.start_time + dx), pitch: n.pitch + dy };
          }
          return { ...n, duration: Math.max(0.05, n.duration + dx) };
        }));
        setDragStart({ ...dragStart, x, y });
        setHasUnsavedChanges(true);
      }
      return;
    }

    const tx = (x - PIANO_WIDTH) / pixelsPerSecond;
    const ty = maxMidi - Math.floor((y - HEADER_HEIGHT) / noteHeight);
    const idx = localNotes.findIndex(n => n.pitch === ty && tx >= n.start_time && tx <= n.start_time + n.duration);
    setHoveredNote(idx !== -1 ? idx : null);

    if (idx !== -1) {
      const note = localNotes[idx];
      const isResizeEdge = (x - (PIANO_WIDTH + (note.start_time + note.duration) * pixelsPerSecond)) > -12;
      canvasRef.current!.style.cursor = isResizeEdge ? "ew-resize" : (selectedTool === "eraser" ? "not-allowed" : "pointer");
    } else {
      canvasRef.current!.style.cursor = selectedTool === "pencil" ? "crosshair" : "default";
    }
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
    setDragStart(null);
    setSelectionRect(null);

    if (activeKeys.size > 0) {
      activeKeys.forEach(note => {
        const freq = Frequency(note + (octaveShift * 12), "midi").toNote();
        synthRef.current?.triggerRelease(freq);
      });
      setActiveKeys(new Set());
    }
  };

  const handleDownloadSheet = () => {
    // 1. Get the content to print
    const contentId = activeView === "score" ? "printable-score-root" : "printable-tab-root";
    const sourceEl = document.getElementById(contentId);
    if (!sourceEl) {
      alert("Note sheet not ready");
      return;
    }

    // 2. clone it deeply
    const clone = sourceEl.cloneNode(true) as HTMLElement;

    // 3. Clean up the clone for print
    // Force specific styles on the clone to ensure it looks right on paper
    clone.style.width = "100%";
    clone.style.height = "auto";
    clone.style.padding = "20mm"; // Add padding here
    // Fix Header Colors in Clone
    const texts = clone.querySelectorAll("h2, span, div");
    texts.forEach((el) => {
      (el as HTMLElement).style.color = "black";
    });
    const blueTexts = clone.querySelectorAll(".text-blue-500");
    blueTexts.forEach((el) => {
      (el as HTMLElement).style.color = "black";
      (el as HTMLElement).classList.remove("text-blue-500"); // Remove tailwind class influence
    });

    // Resize SVG metadata text (Title/Subtitle inside SVG) for Print readability
    const svgTexts = clone.querySelectorAll("svg text");
    svgTexts.forEach((textEl) => {
      const fs = textEl.getAttribute("font-size");
      // Main Title is usually 20, Subtitle is 9 or 10.
      if (fs && parseInt(fs) < 12) {
        textEl.setAttribute("font-size", "14"); // Make subtitle readable (approx 50% bigger)
        textEl.setAttribute("font-weight", "600");
        // Adjust Y slightly if needed, but often text-anchor handles it well enough
      } else if (fs && parseInt(fs) >= 20) {
        textEl.setAttribute("font-size", "28"); // Make title even bigger
      }
    });

    // Set a friendly filename for "Save as PDF"
    const originalTitle = document.title;
    document.title = activeView === "score" ? "Sheet_Music_Score" : "Guitar_Tablature";

    clone.style.margin = "0";
    clone.style.background = "white";
    clone.style.color = "black";
    clone.style.boxShadow = "none";
    clone.style.border = "none";
    clone.style.display = "flex";
    clone.style.flexDirection = "column";
    clone.style.alignItems = "center";

    // Aggressively scrub all children for shadows, gradients, and masks
    const allElements = clone.querySelectorAll("*");
    allElements.forEach((el) => {
      const e = el as HTMLElement;
      e.style.boxShadow = "none";
      e.style.textShadow = "none";
      e.style.backgroundImage = "none";
      e.style.backgroundColor = "transparent"; // Let parent white shine through
      e.style.maskImage = "none";
      e.style.webkitMaskImage = "none"; // Remove gradients/fades
      e.style.color = "#000000 !important"; // Force pure black
      e.classList.remove("text-blue-500", "text-gray-400", "text-gray-700", "shadow-xl", "bg-gradient-to-t");

      // Fix headings specifically
      if (e.tagName === 'H2' || e.tagName === 'SPAN') {
        e.style.opacity = "1";
        e.style.color = "#000000 !important";
      }
    });

    // 4. Create a print overlay container
    const printContainer = document.createElement("div");
    printContainer.id = "print-overlay-container";

    // Layout logic: This container acts as the "Page"
    const css = `
      #print-overlay-container {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        z-index: 99999;
        background: white;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        overflow: auto; /* Allow scrolling for preview if needed */
      }
      
      @media print {
        @page {
          size: auto;
          margin: 0mm; /* Mandatory to hide browser header/footer */
        }
        body > *:not(#print-overlay-container) {
          display: none !important;
        }
        #print-overlay-container {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: auto; /* Allow multi-page expansion */
          overflow: visible;
          display: block;
          background: white;
        }
        /* Ensure cloned content breaks pages naturally */
        #print-overlay-container > * {
          page-break-inside: auto;
        }
      }
    `;

    // 5. Inject CSS for the overlay
    const style = document.createElement("style");
    style.id = "temp-print-style";
    style.textContent = css;
    document.head.appendChild(style);

    document.body.appendChild(printContainer);
    printContainer.appendChild(clone);

    // 6. Print
    window.print();

    // 7. Cleanup after print dialog usage (user cancels or prints)
    // We use a small timeout to allow the print dialog to register content
    setTimeout(() => {
      document.body.removeChild(printContainer);
      document.head.removeChild(style);
    }, 500);
  };



  return (
    <div className="flex flex-col h-screen w-screen bg-[#111] overflow-hidden select-none">
      <div className="h-14 bg-[#1a1a1a] border-b border-black flex items-center px-4 gap-6 shrink-0 z-30 shadow-2xl">
        <div className="flex items-center gap-2 pr-6 border-r border-white/10 h-8">
          <Activity className="w-5 h-5 text-blue-500" />
          <span className="text-white font-black italic uppercase text-sm tracking-tighter">A2MID</span>
        </div>

        <div className="flex items-center bg-black/40 rounded-lg border border-white/5 divide-x divide-white/5">
          <div className="px-5 py-1.5 flex flex-col items-center">
            <span className="text-[7px] text-gray-500 font-bold uppercase mb-0.5">BPM</span>
            <input type="number" value={bpm} onChange={e => setBpm(parseInt(e.target.value))} className="bg-transparent text-blue-400 font-mono text-xs w-12 text-center outline-none cursor-pointer" />
          </div>
          <div className="px-5 py-1.5 flex flex-col items-center">
            <span className="text-[7px] text-gray-500 font-bold uppercase mb-0.5">OCTAVE</span>
            <div className="flex items-center gap-3 text-blue-400 font-mono text-xs">
              <button onClick={() => setOctaveShift(s => s - 1)} className="hover:text-white transition-colors cursor-pointer"><Minus className="w-3 h-3" /></button>
              <span className="w-4 text-center">{octaveShift > 0 ? `+${octaveShift}` : octaveShift}</span>
              <button onClick={() => setOctaveShift(s => s + 1)} className="hover:text-white transition-colors cursor-pointer"><Plus className="w-3 h-3" /></button>
            </div>
          </div>
          <div className="px-5 py-1.5 flex flex-col items-center min-w-[150px] relative overflow-hidden">
            <span className="text-[7px] text-gray-500 font-bold uppercase mb-0.5">Instrument</span>
            <select
              value={activeInstrument} onChange={e => setActiveInstrument(e.target.value)}
              className="bg-transparent border-none text-[10px] font-black uppercase text-gray-300 outline-none hover:text-white transition-all cursor-pointer w-full text-center"
            >
              {INSTRUMENTS.map(inst => <option key={inst.id} value={inst.id} className="bg-gray-900 text-white">{inst.name}</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-gray-500 font-mono text-[10px] w-10 text-right">{formatTime(currentTime)}</span>
          <div className="flex items-center gap-3">
            <button onClick={() => setCurrentTime(0)} className="p-2 hover:bg-white/5 rounded-md text-gray-400 cursor-pointer"><RotateCcw className="w-4 h-4" /></button>
            <button
              onClick={togglePlay}
              disabled={isInstrumentLoading && !isPlaying}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-lg active:scale-95 ${isInstrumentLoading && !isPlaying ? "bg-gray-800 cursor-wait opacity-50" :
                isPlaying ? "bg-red-600 shadow-red-900/40 cursor-pointer" : "bg-blue-600 shadow-blue-900/40 cursor-pointer"
                }`}
            >
              {isInstrumentLoading && !isPlaying ? (
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 text-white fill-white" />
              ) : (
                <Play className="w-5 h-5 text-white fill-white ml-0.5" />
              )}
            </button>
          </div>
          <span className="text-gray-500 font-mono text-[10px] w-10 text-left">{formatTime(maxTime)}</span>
        </div>

        <div className="flex items-center gap-1 bg-black/20 p-1 rounded-full border border-white/5">
          <button onClick={() => setPlayOriginal(false)} className={`px-5 py-1.5 rounded-full text-[9px] font-black uppercase transition-all cursor-pointer ${!playOriginal ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-300"}`}>MIDI</button>
          <button onClick={() => setPlayOriginal(true)} className={`px-5 py-1.5 rounded-full text-[9px] font-black uppercase transition-all cursor-pointer ${playOriginal ? "bg-green-600 text-white" : "text-gray-500 hover:text-gray-300"}`}>Audio</button>
        </div>

        <div className="flex-1" />
        <div className="flex items-center gap-3">
          <button
            onClick={onHistory}
            className="p-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400 transition-all cursor-pointer group"
            title="Project History"
          >
            <History className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>



          <button
            onClick={() => {
              if (localMidiBase64) {
                const byteCharacters = atob(localMidiBase64);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                  byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: "audio/midi" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "transcription.mid";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              } else {
                onDownload?.();
              }
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export MIDI
          </button>

          <button
            onClick={async () => {
              if (onSave) {
                setIsSaving(true);
                await onSave(localNotes, bpm);
                setHasUnsavedChanges(false);
                setIsSaving(false);
              }
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all cursor-pointer ${hasUnsavedChanges
              ? "bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-500/30"
              : "bg-white/5 hover:bg-white/10 text-gray-500 border border-white/10"
              }`}
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-green-500/20 border-t-green-500 rounded-full animate-spin" />
            ) : hasUnsavedChanges ? (
              <Save className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {hasUnsavedChanges ? "Save Changes" : "Project Saved"}
          </button>

          <button onClick={onHome} className="p-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer"><Home className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-12 bg-[#1a1a1a] border-r border-black flex flex-col items-center py-6 gap-6 z-20 shadow-2xl">
          <div className="flex flex-col gap-4 mb-4 border-b border-white/5 pb-4">
            <button
              title="Piano Roll"
              onClick={() => handleViewSwitch("piano-roll")}
              className={`p-2 rounded-md transition-all cursor-pointer ${activeView === "piano-roll" ? "text-blue-500 bg-blue-500/10" : "text-gray-600 hover:text-white"}`}
            >
              <Layout className="w-4 h-4" />
            </button>
            <button
              title="Music Score"
              onClick={() => handleViewSwitch("score")}
              className={`p-2 rounded-md transition-all cursor-pointer ${activeView === "score" ? "text-blue-500 bg-blue-500/10" : "text-gray-600 hover:text-white"}`}
            >
              <Music className="w-4 h-4" />
            </button>
            <button
              title="Guitar Tabs"
              onClick={() => handleViewSwitch("tabs")}
              className={`p-2 rounded-md transition-all cursor-pointer ${activeView === "tabs" ? "text-blue-500 bg-blue-500/10" : "text-gray-600 hover:text-white"}`}
            >
              <Guitar className="w-4 h-4" />
            </button>
          </div>

          {activeView === "piano-roll" && (
            <div className="flex flex-col gap-4">
              <button title="Pointer (V)" onClick={() => setSelectedTool("pointer")} className={`p-2 rounded-md transition-all cursor-pointer ${selectedTool === "pointer" ? "text-blue-500 bg-blue-500/10 shadow-inner" : "text-gray-600 hover:text-white"}`}><MousePointer2 className="w-4 h-4" /></button>
              <button title="Pencil (P)" onClick={() => setSelectedTool("pencil")} className={`p-2 rounded-md transition-all cursor-pointer ${selectedTool === "pencil" ? "text-blue-500 bg-blue-500/10 shadow-inner" : "text-gray-600 hover:text-white"}`}><Pencil className="w-4 h-4" /></button>
              <button title="Eraser (E)" onClick={() => setSelectedTool("eraser")} className={`p-2 rounded-md transition-all cursor-pointer ${selectedTool === "eraser" ? "text-blue-500 bg-blue-500/10 shadow-inner" : "text-gray-600 hover:text-white"}`}><Eraser className="w-4 h-4" /></button>
            </div>
          )}

          {(
            <button
              title="Toggle Properties"
              onClick={() => setShowPropertyPanel(!showPropertyPanel)}
              className={`p-2 rounded-md transition-all cursor-pointer ${showPropertyPanel ? "text-blue-500 bg-blue-500/10 shadow-inner" : "text-gray-600 hover:text-white"}`}
            >
              <Sliders className="w-4 h-4" />
            </button>
          )}
          <div className="flex-1" />
        </div>

        <div
          ref={containerRef} className="flex-1 overflow-auto bg-[#0f0f0f] custom-scrollbar relative"
          onContextMenu={(e) => e.preventDefault()}
          onMouseUp={handleCanvasMouseUp}
        >
          {/* View Loader Overlay */}
          {isViewLoading && (
            <div className="absolute inset-0 z-50 bg-[#0a0a0a]/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
              <div className="w-12 h-12 border-2 border-white/5 border-t-blue-500 rounded-full animate-spin" />
            </div>
          )}
          {isTranscribing && (
            <div className="fixed inset-0 z-[100] bg-[#0a0a0a]/90 flex flex-col p-12 backdrop-blur-md animate-in fade-in zoom-in duration-300">
              <div className="max-w-4xl mx-auto w-full flex flex-col h-full">
                <div className="flex justify-between items-start mb-12">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-black italic tracking-tighter text-white uppercase">Audio Transcription Engine Activated</h2>
                    <p className="text-blue-500 font-mono text-xs uppercase tracking-widest animate-pulse">{(transStage || "Processing Signal...").toString()}</p>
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
                        <span className="text-4xl font-black font-mono text-white">{Math.round(transProgress)}%</span>
                        <span className="text-[10px] text-gray-400 font-mono">COMPLETE</span>
                      </div>
                      <div className="w-full bg-gray-900 rounded-full h-4 overflow-hidden border-4 border-gray-800">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all duration-700 ease-out shadow-[0_0_30px_rgba(37,99,235,0.6)]"
                          style={{ width: `${Math.round(transProgress)}%` }}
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

          {/* Persistent View Containers for Instant Switching */}
          <div className={activeView === "piano-roll" ? "contents" : "hidden"}>
            <div className="relative" style={{ width: canvasWidth, height: canvasHeight }}>
              <canvas
                ref={canvasRef}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                className="block"
              />
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-red-500 z-10 pointer-events-none shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                style={{
                  left: 0,
                  transform: `translateX(${PIANO_WIDTH + currentTime * pixelsPerSecond}px)`
                }}
              />
            </div>
          </div>

          <div className={activeView === "score" ? "contents" : "hidden"}>
            <MusicScore
              notes={localNotes}
              bpm={bpm}
              timeSignature={timeSignature}
              currentTime={currentTime}
              quantization={notationQuantization}
              clef={notationClef}
              metadata={{ title: metaTitle, subtitle: metaSubtitle, composer: metaComposer }}
            />
          </div>

          <div className={activeView === "tabs" ? "contents" : "hidden"}>
            <GuitarTab
              notes={localNotes}
              bpm={bpm}
              timeSignature={timeSignature}
              currentTime={currentTime}
              quantization={notationQuantization}
              tuning={tabTuning}
              metadata={{ title: metaTitle, subtitle: metaSubtitle, composer: metaComposer }}
            />
          </div>
        </div>

        {/* Right Property Panel */}
        {showPropertyPanel && (
          <div className="w-80 bg-[#161616] border-l border-black flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.3)] animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Properties</span>
              </div>
              <button
                onClick={() => setShowPropertyPanel(false)}
                className="text-gray-600 hover:text-white transition-colors"
              >
                <Plus className="w-4 h-4 rotate-45" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              {/* Piano Roll Re-Transcribe Settings */}
              {activeView === "piano-roll" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Settings className="w-3 h-3" />
                    <label className="text-[9px] font-black uppercase tracking-widest">Transcription Settings</label>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500">Note Sensitivity</span>
                        <span className="text-[10px] font-mono text-blue-500">{noteSensitivity.toFixed(2)}</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.01" value={noteSensitivity} onChange={(e) => setNoteSensitivity(parseFloat(e.target.value))} className="w-full accent-blue-600" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500">Split Sensitivity</span>
                        <span className="text-[10px] font-mono text-blue-500">{splitSensitivity.toFixed(2)}</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.01" value={splitSensitivity} onChange={(e) => setSplitSensitivity(parseFloat(e.target.value))} className="w-full accent-blue-600" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] uppercase tracking-widest text-gray-500 mb-1.5">Min MIDI</label>
                        <input type="number" value={minMidiNoteCfg} onChange={(e) => setMinMidiNoteCfg(parseInt(e.target.value))} className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-2 text-[10px] font-bold text-gray-300 outline-none" />
                      </div>
                      <div>
                        <label className="block text-[9px] uppercase tracking-widest text-gray-500 mb-1.5">Max MIDI</label>
                        <input type="number" value={maxMidiNoteCfg} onChange={(e) => setMaxMidiNoteCfg(parseInt(e.target.value))} className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-2 text-[10px] font-bold text-gray-300 outline-none" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Note Quantization</span>
                      <button onClick={() => setEnableNoteQuantization(v => !v)} className={`w-8 h-4 rounded-full border ${enableNoteQuantization ? "bg-blue-600/20 border-blue-500/30" : "bg-white/[0.04] border-white/10"}`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${enableNoteQuantization ? "bg-blue-500 ml-4" : "bg-gray-500 ml-1"}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Time Quantization</span>
                      <button onClick={() => setEnableTimeQuantization(v => !v)} className={`w-8 h-4 rounded-full border ${enableTimeQuantization ? "bg-blue-600/20 border-blue-500/30" : "bg-white/[0.04] border-white/10"}`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${enableTimeQuantization ? "bg-blue-500 ml-4" : "bg-gray-500 ml-1"}`} />
                      </button>
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase tracking-widest text-gray-500 mb-1.5">Time Division</label>
                      <select value={timeDivision} onChange={(e) => setTimeDivision(e.target.value)} className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-3 text-[10px] font-bold text-gray-300 outline-none">
                        {["1/8", "1/12", "1/16", "1/24", "1/32"].map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500">Quantization Force</span>
                        <span className="text-[10px] font-mono text-blue-500">{quantizationForce.toFixed(2)}</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.01" value={quantizationForce} onChange={(e) => setQuantizationForce(parseFloat(e.target.value))} className="w-full accent-blue-600" />
                    </div>
                  </div>
                </div>
              )}
              {/* Quantization Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-gray-400">
                  <Layers className="w-3 h-3" />
                  <label className="text-[9px] font-black uppercase tracking-widest">Quantization</label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {["1/4", "1/8", "1/16", "1/32"].map((q) => (
                    <button
                      key={q}
                      onClick={() => setNotationQuantization(q)}
                      className={`py-2 rounded-lg text-[10px] font-bold border transition-all ${notationQuantization === q
                        ? "bg-blue-600/10 border-blue-500/50 text-blue-400"
                        : "bg-white/2 border-white/5 text-gray-500 hover:border-white/10"
                        }`}
                    >
                      {q} Note
                    </button>
                  ))}
                </div>
                <p className="text-[8px] text-gray-600 leading-relaxed italic">
                  Resolution of the grid used to snap MIDI events to notation ticks.
                </p>
              </div>

              {/* Metadata Section */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-2 text-gray-400">
                  <Settings className="w-3 h-3" />
                  <label className="text-[9px] font-black uppercase tracking-widest">Sheet Metadata</label>
                </div>
                <div className="space-y-3">
                  <input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder={activeView === "score" ? "Title (e.g., Standard Notation)" : "Title (e.g., Guitar Tablature)"}
                    className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-3 text-[10px] font-bold text-gray-300 outline-none hover:border-blue-500/30 transition-all"
                  />
                  <input
                    value={metaSubtitle}
                    onChange={(e) => setMetaSubtitle(e.target.value)}
                    placeholder="Subtitle or description"
                    className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-3 text-[10px] font-bold text-gray-300 outline-none hover:border-blue-500/30 transition-all"
                  />
                  <input
                    value={metaComposer}
                    onChange={(e) => setMetaComposer(e.target.value)}
                    placeholder="Composer"
                    className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-3 text-[10px] font-bold text-gray-300 outline-none hover:border-blue-500/30 transition-all"
                  />
                </div>
                <p className="text-[8px] text-gray-600 leading-relaxed italic">
                  These fields render over the sheet and are included in export.
                </p>
              </div>

              {/* Clef Section (Only for Score) */}
              {activeView === "score" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Music className="w-3 h-3" />
                    <label className="text-[9px] font-black uppercase tracking-widest">Active Clef</label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {["treble", "bass"].map((c) => (
                      <button
                        key={c}
                        onClick={() => setNotationClef(c)}
                        className={`py-2 rounded-lg text-[10px] font-bold border uppercase transition-all ${notationClef === c
                          ? "bg-blue-600/10 border-blue-500/50 text-blue-400"
                          : "bg-white/[0.02] border-white/5 text-gray-500 hover:border-white/10"
                          }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tuning Section (Only for Tabs) */}
              {activeView === "tabs" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Guitar className="w-3 h-3" />
                    <label className="text-[9px] font-black uppercase tracking-widest">Guitar Tuning</label>
                  </div>
                  <select
                    value={tabTuning}
                    onChange={(e) => setTabTuning(e.target.value)}
                    className="w-full bg-[#0d0d0d] border border-white/5 rounded-lg p-3 text-[10px] font-bold text-gray-300 outline-none hover:border-blue-500/30 transition-all appearance-none cursor-pointer"
                  >
                    <option value="standard">E Standard (E A D G B E)</option>
                    <option value="drop_d">Drop D (D A D G B E)</option>
                    <option value="open_g">Open G (D G D G B D)</option>
                    <option value="dadgad">DADGAD</option>
                  </select>
                </div>
              )}

              {/* Display Options */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Show Time Markers</span>
                  <div className="w-8 h-4 bg-blue-600/20 rounded-full relative cursor-pointer border border-blue-500/30">
                    <div className="absolute right-1 top-0.5 w-2.5 h-2.5 bg-blue-500 rounded-full" />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-black/20 border-t border-white/5 mt-auto space-y-3">
              {activeView === "piano-roll" ? (
                <button
                  onClick={async () => {
                    if (!sourceAudioUrl) { alert("Source audio unavailable"); return; }
                    try {
                      setIsTranscribing(true);
                      setTransStage("Preparing Audio");
                      setTransProgress(5);
                      setEventLog([]);
                      setElapsedTime(0);
                      const res = await fetch(sourceAudioUrl);
                      const blob = await res.blob();
                      const file = new File([blob], projectName ? `${projectName}.wav` : "audio.wav", { type: blob.type || "audio/wav" });
                      const [num, denom] = timeSignature.split("/").map(Number);
                      const cfg: TranscriptionConfig = {
                        note_sensitivity: noteSensitivity,
                        split_sensitivity: splitSensitivity,
                        enable_note_quantization: enableNoteQuantization,
                        min_midi_note: minMidiNoteCfg,
                        max_midi_note: maxMidiNoteCfg,
                        enable_time_quantization: enableTimeQuantization,
                        time_division: (() => {
                          const TD_MAP: Record<number, number> = { 1: 0, 2: 1, 3: 2, 4: 3, 6: 4, 8: 5, 12: 6, 16: 7, 24: 8, 32: 9, 48: 10, 64: 11 };
                          const denomVal = parseInt(timeDivision.split("/")[1]);
                          return TD_MAP[denomVal] ?? 5;
                        })(),
                        quantization_force: quantizationForce,
                        bpm,
                        time_signature_num: num,
                        time_signature_denom: denom
                      };
                      const startTs = Date.now();
                      const result = await createStreamingTranscription(file, cfg, (ev: TranscriptionProgressEvent) => {
                        const stage = ev.event ? ev.event.toUpperCase() : "PROCESSING";
                        setTransStage(stage);
                        setEventLog(prev => [...prev.slice(-199), stage]);
                        if ((ev as any).progress !== undefined) {
                          setTransProgress(Math.max(2, Math.min(100, ((ev as any).progress as number) * 100)));
                        } else {
                          setTransProgress(p => Math.min(95, p + 1));
                        }
                        setElapsedTime(Math.floor((Date.now() - startTs) / 1000));
                      });
                      setLocalNotes(result.notes);
                      setLocalMidiBase64(result.midi_base64 || null);
                      setHasUnsavedChanges(true);
                    } catch (e) {
                      alert("Transcription failed");
                    } finally {
                      setIsTranscribing(false);
                      setTransStage("");
                      setTransProgress(0);
                    }
                  }}
                  className={`w-full py-3 ${isTranscribing ? "bg-gray-700" : "bg-blue-600 hover:bg-blue-500"} text-white rounded-xl text-[10px] font-black tracking-[0.2em] uppercase transition-all shadow-lg shadow-blue-900/20 active:scale-95`}
                >
                  {isTranscribing ? "Running Engine..." : "Re-Transcribe Audio → MIDI"}
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleDownloadSheet()}
                    disabled={isSheetDownloading}
                    className={`w-full py-3 ${isSheetDownloading ? "bg-blue-900/40 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-500"} text-white rounded-xl text-[10px] font-black tracking-[0.2em] uppercase transition-all shadow-lg shadow-blue-900/20 ${isSheetDownloading ? "" : "active:scale-95"} cursor-pointer`}
                  >
                    {isSheetDownloading ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Preparing...
                      </span>
                    ) : (
                      "Print / Save PDF"
                    )}
                  </button>
                  <button className="w-full py-3 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl text-[10px] font-black tracking-[0.2em] uppercase transition-all cursor-pointer">
                    Apply Global Changes
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="h-10 bg-[#161616] border-t border-black flex items-center px-6 gap-8 shrink-0 z-30 shadow-2xl text-[9px] font-black uppercase tracking-widest text-gray-500">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">GRID: <select value={gridSize} onChange={e => setGridSize(e.target.value)} className="bg-black text-blue-500 outline-none cursor-pointer hover:text-blue-400"><option value="1/4" className="bg-black">1/4 Beat</option><option value="1/8" className="bg-black">1/8 Beat</option><option value="1/16" className="bg-black">1/16 Beat</option></select></div>
          <div className="flex items-center gap-2">SIG: <select value={timeSignature} onChange={e => setTimeSignature(e.target.value)} className="bg-black text-blue-500 outline-none cursor-pointer hover:text-blue-400"><option value="4/4" className="bg-black">4/4</option><option value="3/4" className="bg-black">3/4</option><option value="6/8" className="bg-black">6/8</option></select></div>
          <div className="flex items-center gap-2">KEY: <select value={activeKey} onChange={e => setActiveKey(e.target.value)} className="bg-black text-blue-500 outline-none cursor-pointer hover:text-blue-400"><option value="D Major" className="bg-black">D Major</option><option value="C Major" className="bg-black">C Major</option><option value="A Minor" className="bg-black">A Minor</option></select></div>
        </div>
        <div className="h-4 w-[1px] bg-white/5" />
        <div className="flex items-center gap-8">
          <div className="flex flex-col w-24 gap-1"><span className="text-[6px] text-gray-600">H-ZOOM</span><input type="range" min="0.5" max="4" step="0.1" value={hZoom} onChange={e => setHZoom(parseFloat(e.target.value))} className="h-0.5 bg-gray-800 appearance-none accent-blue-600 cursor-pointer" /></div>
          <div className="flex flex-col w-24 gap-1"><span className="text-[6px] text-gray-600">V-ZOOM</span><input type="range" min="0.5" max="3" step="0.1" value={vZoom} onChange={e => setVZoom(parseFloat(e.target.value))} className="h-0.5 bg-gray-800 appearance-none accent-blue-600 cursor-pointer" /></div>
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-6 text-[11px] font-mono text-blue-400 min-w-[300px] justify-end">
          {isInstrumentLoading ? (
            <div className="flex gap-2 animate-pulse">
              <span className="text-gray-500">LOADING</span>
              <span className="font-black text-white">{INSTRUMENTS.find(i => i.id === activeInstrument)?.name}</span>
              <span className="text-blue-500">{Math.round(loadProgress)}%</span>
            </div>
          ) : (hoveredNote !== null && localNotes[hoveredNote]) && (
            <div className="flex gap-4 animate-in fade-in slide-in-from-right-2 duration-300">
              <span className="font-black">{midiToNoteName(localNotes[hoveredNote].pitch)}</span>
              <span className="opacity-20">|</span>
              <span>{localNotes[hoveredNote].start_time.toFixed(3)}s</span>
              <span className="opacity-20">|</span>
              <span>LEN: {localNotes[hoveredNote].duration.toFixed(3)}s</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
