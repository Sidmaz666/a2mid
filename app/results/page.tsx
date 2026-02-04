"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PianoRoll from "@/components/PianoRoll";
import { useRef } from "react";
import { NoteEvent, TranscriptionResponse } from "@/lib/api";
import { saveProject, getProject, Project } from "@/lib/db";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white font-mono uppercase tracking-widest text-xs animate-pulse">Initializing Interface...</div>}>
      <ResultsContent />
    </Suspense>
  );
}

function ResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [transcriptionResult, setTranscriptionResult] = useState<TranscriptionResponse | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(searchParams.get("id"));
  const [projectName, setProjectName] = useState<string>("Untitled Project");
  const initializedRef = useRef(false);

  useEffect(() => {
    const init = async () => {
      const projectId = searchParams.get("id");

      // Case 1: Loading from History
      if (projectId) {
        const project = await getProject(projectId);
        if (project) {
          setTranscriptionResult({
            notes: project.notes,
            midi_base64: "",
            duration: project.duration,
            num_notes: project.notes.length
          });
          setProjectName(project.name);
          setCurrentProjectId(projectId);
          if (project.audioUrl) setAudioUrl(project.audioUrl);
          return;
        }
      }

      // Case 2: New Transcription (from SessionStorage)
      const storedResult = sessionStorage.getItem("transcriptionResult");
      const storedAudio = sessionStorage.getItem("audioFile");
      const storedFileName = sessionStorage.getItem("audioFileName");
      const storedConfig = sessionStorage.getItem("transcriptionConfig");

      if (storedAudio) setAudioUrl(storedAudio);
      if (storedFileName) setProjectName(storedFileName);

      if (storedResult && !initializedRef.current && !projectId) {
        initializedRef.current = true;
        // Immediate removal to prevent race condition from double useEffect triggers
        sessionStorage.removeItem("transcriptionResult");
        sessionStorage.removeItem("transcriptionConfig");

        try {
          const parsed = JSON.parse(storedResult);
          const config = storedConfig ? JSON.parse(storedConfig) : null;

          // Fix Nan/missing duration
          let duration = Number(parsed.duration);
          if (isNaN(duration) || duration <= 0) {
            duration = parsed.notes.reduce((max: number, n: NoteEvent) =>
              Math.max(max, n.start_time + n.duration), 0);
          }

          // Final fallback
          if (isNaN(duration)) duration = 0;

          setTranscriptionResult({ ...parsed, duration });

          // Auto-save new project
          const newId = crypto.randomUUID();
          setCurrentProjectId(newId);

          const newProject: Project = {
            id: newId,
            name: storedFileName || "New Transcription",
            date: Date.now(),
            notes: parsed.notes,
            bpm: config?.bpm || 120,
            duration: duration,
            num_notes: parsed.notes.length,
            audioUrl: storedAudio || undefined,
            sourceFile: storedFileName || undefined
          };

          await saveProject(newProject);
          router.replace(`/results?id=${newId}`);

        } catch (err) {
          console.error("Error parsing transcription result:", err);
          router.push("/");
        }
      } else if (!projectId && !storedResult && !initializedRef.current) {
        router.push("/");
      }
    };

    init();
  }, [router, searchParams]);

  const handleDownloadMIDI = () => {
    if (!transcriptionResult?.midi_base64) {
      alert("MIDI file not available");
      return;
    }

    const byteCharacters = atob(transcriptionResult.midi_base64);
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
  };

  if (!transcriptionResult) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400">Loading results...</p>
        </div>
      </div>
    );
  }

  const handleSaveProject = async (notes: NoteEvent[], bpm: number) => {
    if (!currentProjectId || !transcriptionResult) return;

    const updatedProject: Project = {
      id: currentProjectId,
      name: projectName,
      date: Date.now(),
      notes: notes,
      bpm: bpm,
      duration: transcriptionResult.duration || 0,
      num_notes: notes.length,
      audioUrl: audioUrl || undefined,
      sourceFile: projectName
    };

    await saveProject(updatedProject);
  };

  return (
    <div className="h-screen w-screen bg-[#0a0a0a] overflow-hidden">
      <PianoRoll
        notes={transcriptionResult.notes}
        onDownload={handleDownloadMIDI}
        onHome={() => router.push("/")}
        onHistory={() => router.push("/history")}
        onSave={handleSaveProject}
        projectId={currentProjectId || undefined}
        projectName={projectName}
        sourceAudioUrl={audioUrl}
      />
    </div>
  );
}
