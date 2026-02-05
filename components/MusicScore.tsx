"use client";

import { useEffect, useRef } from "react";
import { Renderer, Stave, StaveNote, Voice, Formatter, Beam } from "vexflow";
import { NoteEvent } from "@/lib/api";

interface MusicScoreProps {
    notes: NoteEvent[];
    bpm: number;
    timeSignature: string; // e.g., "4/4"
    currentTime: number;
    width?: number;
    quantization?: string;
    clef?: string;
    metadata?: {
        title?: string;
        subtitle?: string;
        composer?: string;
        notes?: string;
    };
}

const MIDI_NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function midiToSpice(midi: number): { key: string; octave: number } {
    const octave = Math.floor(midi / 12) - 1;
    const noteName = MIDI_NOTE_NAMES[midi % 12];
    // Replace # with b if needed for standard notation or keep as is? 
    // VexFlow prefers / as separator e.g. "c/4" or "c#/4"
    return { key: noteName.toLowerCase(), octave };
}

export default function MusicScore({
    notes,
    bpm,
    timeSignature,
    currentTime,
    width = 800,
    quantization = "1/16",
    clef = "treble",
    metadata
}: MusicScoreProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        containerRef.current.innerHTML = "";

        const renderer = new Renderer(containerRef.current, Renderer.Backends.SVG);
        const context = renderer.getContext();
        (context as any).element.id = "music-score-svg";

        // VexFlow styling - custom styling for SVG
        context.setFont("Inter", 10, "bold");
        context.setStrokeStyle("#333");
        context.setFillStyle("#000");

        // Calculate measure duration
        const [num, denom] = timeSignature.split("/").map(Number);
        const beatDuration = 60 / bpm;
        const measureSeconds = beatDuration * num;

        // Basic Measure Layout
        const totalDuration = Math.max(...notes.map(n => n.start_time + n.duration), 4);
        const numMeasures = Math.ceil(totalDuration / measureSeconds);

        renderer.resize(width, numMeasures * 150 + 80);

        // Make SVG responsive for print
        const svg = containerRef.current.querySelector('svg');
        if (svg) {
            svg.setAttribute("viewBox", `0 0 ${width} ${numMeasures * 150 + 80}`);
            svg.style.width = "100%";
            svg.style.height = "auto";
        }

        const titleText = document.createElementNS("http://www.w3.org/2000/svg", "text");
        titleText.setAttribute("x", (width / 2).toString());
        titleText.setAttribute("y", "22");
        titleText.setAttribute("text-anchor", "middle");
        titleText.setAttribute("fill", "#000");
        titleText.setAttribute("font-size", "20");
        titleText.setAttribute("font-weight", "900");
        titleText.setAttribute("font-family", "Inter, system-ui, sans-serif");
        titleText.textContent = metadata?.title && metadata.title.trim().length > 0 ? metadata.title : "Standard Notation";
        (context as any).element.appendChild(titleText);

        const subtitleText = document.createElementNS("http://www.w3.org/2000/svg", "text");
        subtitleText.setAttribute("x", (width / 2).toString());
        subtitleText.setAttribute("y", "40");
        subtitleText.setAttribute("text-anchor", "middle");
        subtitleText.setAttribute("fill", "#666");
        subtitleText.setAttribute("font-size", "9");
        subtitleText.setAttribute("font-weight", "800");
        subtitleText.setAttribute("font-family", "Inter, system-ui, sans-serif");
        subtitleText.textContent = metadata?.subtitle || `${bpm} BPM • ${timeSignature} • SNAP ${quantization} • ${clef.toUpperCase()} CLEF`;
        (context as any).element.appendChild(subtitleText);

        if (metadata?.composer && metadata.composer.trim().length > 0) {
            const composerText = document.createElementNS("http://www.w3.org/2000/svg", "text");
            composerText.setAttribute("x", (width - 22).toString());
            composerText.setAttribute("y", "22");
            composerText.setAttribute("text-anchor", "end");
            composerText.setAttribute("fill", "#333");
            composerText.setAttribute("font-size", "10");
            composerText.setAttribute("font-style", "italic");
            composerText.setAttribute("font-family", "Inter, system-ui, sans-serif");
            composerText.textContent = metadata.composer;
            (context as any).element.appendChild(composerText);
        }

        for (let m = 0; m < numMeasures; m++) {
            const staveY = m * 150 + 60;
            const stave = new Stave(10, staveY, width - 20);
            if (m === 0) {
                stave.addClef(clef as any).addTimeSignature(timeSignature);
            }
            stave.setContext(context).draw();

            // Find notes in this measure
            const measureStart = m * measureSeconds;
            const measureEnd = (m + 1) * measureSeconds;
            const measureNotes = notes.filter(n => n.start_time >= measureStart && n.start_time < measureEnd);

            if (measureNotes.length > 0 || true) {
                // Quantization Logic
                const qDiv = parseInt(quantization.split("/")[1]) || 16;
                const ticksPerMeasure = num * (qDiv / denom);
                const vexDuration = qDiv.toString();

                const tickDuration = measureSeconds / ticksPerMeasure;
                const grid: number[][] = Array.from({ length: ticksPerMeasure }, () => []);

                measureNotes.forEach(note => {
                    const relStart = note.start_time - measureStart;
                    const tickIdx = Math.round(relStart / tickDuration);
                    if (tickIdx >= 0 && tickIdx < ticksPerMeasure) {
                        grid[tickIdx].push(note.pitch);
                    }
                });

                const staveNotes: StaveNote[] = [];
                for (let i = 0; i < ticksPerMeasure; i++) {
                    if (grid[i].length > 0) {
                        const uniquePitches = Array.from(new Set(grid[i])).sort((a, b) => a - b);
                        const keys = uniquePitches.map(p => {
                            const { key, octave } = midiToSpice(p);
                            return `${key}/${octave}`;
                        });
                        staveNotes.push(new StaveNote({ keys, duration: vexDuration }));
                    } else {
                        // Fill empty space with rest
                        staveNotes.push(new StaveNote({ keys: ["b/4"], duration: vexDuration + "r" }));
                    }
                }

                if (staveNotes.length > 0) {
                    const voice = new Voice({ numBeats: num, beatValue: denom });
                    voice.setStrict(false); // Be lenient with ticks
                    voice.addTickables(staveNotes);
                    new Formatter().joinVoices([voice]).format([voice], width - 100);
                    voice.draw(context, stave);
                }
            }
        }

        // Playback cursor (vertical line)
        const cursor = document.createElementNS("http://www.w3.org/2000/svg", "line");
        cursor.id = "score-cursor";
        cursor.setAttribute("stroke", "#ff4444");
        cursor.setAttribute("stroke-width", "2");
        (context as any).element.appendChild(cursor);

    }, [notes, bpm, timeSignature, width, quantization, clef, metadata]);

    useEffect(() => {
        const cursor = document.getElementById("score-cursor");
        if (!cursor) return;

        const [num] = timeSignature.split("/").map(Number);
        const beatDuration = 60 / bpm;
        const measureSeconds = beatDuration * num;

        const mIdx = Math.floor(currentTime / measureSeconds);
        const timeInMeasure = currentTime % measureSeconds;
        const xPos = 10 + (timeInMeasure / measureSeconds) * (width - 20);
        const yStart = mIdx * 150 + 60;
        const yEnd = yStart + 80;

        cursor.setAttribute("x1", xPos.toString());
        cursor.setAttribute("y1", yStart.toString());
        cursor.setAttribute("x2", xPos.toString());
        cursor.setAttribute("y2", yEnd.toString());
    }, [currentTime, bpm, timeSignature, width]);

    return (
        <div id="printable-score-root" className="w-full flex flex-col items-center py-12 px-8 min-h-full bg-[#0f0f0f]">
            <div className="text-center space-y-2 mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
                <h2 className="text-2xl font-black italic tracking-tighter text-white uppercase opacity-50">
                    {metadata?.title && metadata.title.trim().length > 0 ? metadata.title : "Standard Notation"}
                </h2>
                {metadata?.subtitle && metadata.subtitle.trim().length > 0 && (
                    <p className="text-gray-400 font-bold text-xs tracking-widest uppercase">
                        {metadata.subtitle}
                    </p>
                )}
                <div className="flex items-center justify-center gap-4 text-[9px] font-mono uppercase tracking-[0.2em]">
                    <span className="text-blue-500 font-black">{bpm} BPM</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-blue-500 font-black">{timeSignature}</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-gray-400">SNAP: {quantization} NOTE</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-gray-400 capitalize">{clef} CLEF</span>
                </div>
                {metadata?.composer && metadata.composer.trim().length > 0 && (
                    <p className="text-gray-500 font-serif italic text-xs mt-1">
                        ~ by {metadata.composer}
                    </p>
                )}
            </div>
            <div ref={containerRef} className="bg-white/95 rounded-2xl shadow-[0_0_80px_rgba(0,0,0,0.6)] p-12 min-w-[800px] border border-white/10" />
        </div>
    );
}
