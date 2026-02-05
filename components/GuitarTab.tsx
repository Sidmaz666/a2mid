"use client";

import { useEffect, useRef } from "react";
import { Renderer, TabStave, TabNote, Formatter, Stave, StaveNote, Voice } from "vexflow";
import { NoteEvent } from "@/lib/api";

interface GuitarTabProps {
    notes: NoteEvent[];
    bpm: number;
    timeSignature: string;
    currentTime: number;
    width?: number;
    quantization?: string;
    tuning?: string;
    metadata?: {
        title?: string;
        subtitle?: string;
        composer?: string;
        notes?: string;
    };
}

const TUNINGS: Record<string, number[]> = {
    standard: [64, 59, 55, 50, 45, 40],
    drop_d: [64, 59, 55, 50, 45, 38],
    open_g: [62, 59, 55, 50, 43, 38],
    dadgad: [62, 57, 55, 50, 45, 38]
};

function getFret(pitch: number, activeTuning: number[]): { string: number; fret: number } {
    for (let i = 0; i < activeTuning.length; i++) {
        const fret = pitch - activeTuning[i];
        if (fret >= 0 && fret <= 22) {
            return { string: i + 1, fret };
        }
    }
    return { string: 6, fret: 0 };
}

export default function GuitarTab({
    notes,
    bpm,
    timeSignature,
    currentTime,
    width = 800,
    quantization = "1/16",
    tuning = "standard",
    metadata
}: GuitarTabProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        containerRef.current.innerHTML = "";

        const renderer = new Renderer(containerRef.current, Renderer.Backends.SVG);
        const context = renderer.getContext();
        (context as any).element.id = "guitar-tab-svg";

        const [num, denom] = timeSignature.split("/").map(Number);
        const beatDuration = 60 / bpm;
        const measureSeconds = beatDuration * num;

        const totalDuration = Math.max(...notes.map(n => n.start_time + n.duration), 4);
        const numMeasures = Math.ceil(totalDuration / measureSeconds);

        renderer.resize(width, numMeasures * 220 + 80);

        // Make SVG responsive for print
        const svg = containerRef.current.querySelector('svg');
        if (svg) {
            svg.setAttribute("viewBox", `0 0 ${width} ${numMeasures * 220 + 80}`);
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
        titleText.textContent = metadata?.title && metadata.title.trim().length > 0 ? metadata.title : "Guitar Tablature";
        (context as any).element.appendChild(titleText);

        const subtitleDefault = `${bpm} BPM • ${tuning.replace("_", " ").toUpperCase()} TUNING • SNAP ${quantization}`;
        const subtitleText = document.createElementNS("http://www.w3.org/2000/svg", "text");
        subtitleText.setAttribute("x", (width / 2).toString());
        subtitleText.setAttribute("y", "40");
        subtitleText.setAttribute("text-anchor", "middle");
        subtitleText.setAttribute("fill", "#666");
        subtitleText.setAttribute("font-size", "9");
        subtitleText.setAttribute("font-weight", "800");
        subtitleText.setAttribute("font-family", "Inter, system-ui, sans-serif");
        subtitleText.textContent = metadata?.subtitle || subtitleDefault;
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
            const yBase = m * 220 + 60;

            // Standard Stave (Notation)
            const stave = new Stave(10, yBase, width - 20);
            if (m === 0) stave.addClef("treble").addTimeSignature(timeSignature);
            stave.setContext(context).draw();

            // Tab Stave
            const tabStave = new TabStave(10, yBase + 70, width - 20);
            if (m === 0) tabStave.addTabGlyph().addTimeSignature(timeSignature);
            tabStave.setContext(context).draw();

            const measureStart = m * measureSeconds;
            const measureEnd = (m + 1) * measureSeconds;
            const measureNotes = notes.filter(n => n.start_time >= measureStart && n.start_time < measureEnd);

            if (measureNotes.length > 0 || true) {
                const qDiv = parseInt(quantization.split("/")[1]) || 16;
                const ticksPerMeasure = num * (qDiv / denom);
                const vexDuration = qDiv.toString();
                const activeTuningArr = TUNINGS[tuning] || TUNINGS.standard;

                const tickDuration = measureSeconds / ticksPerMeasure;
                const grid: number[][] = Array.from({ length: ticksPerMeasure }, () => []);

                measureNotes.forEach(note => {
                    const relStart = note.start_time - measureStart;
                    const tickIdx = Math.round(relStart / tickDuration);
                    if (tickIdx >= 0 && tickIdx < ticksPerMeasure) {
                        grid[tickIdx].push(note.pitch);
                    }
                });

                const tabNotes: TabNote[] = [];
                const staveNotes: StaveNote[] = [];

                for (let i = 0; i < ticksPerMeasure; i++) {
                    if (grid[i].length > 0) {
                        const uniquePitches = Array.from(new Set(grid[i])).sort((a, b) => a - b);

                        // Tab Note Entry
                        const positions = uniquePitches.map(p => {
                            const pos = getFret(p, activeTuningArr);
                            return { str: pos.string, fret: pos.fret };
                        });
                        tabNotes.push(new TabNote({ positions, duration: vexDuration }));

                        // Notation Entry
                        const keys = uniquePitches.map(p => {
                            const { key, octave } = { key: ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"][p % 12], octave: Math.floor(p / 12) - 1 };
                            return `${key}/${octave}`;
                        });
                        staveNotes.push(new StaveNote({ keys, duration: vexDuration }));
                    } else {
                        // Rests
                        tabNotes.push(new TabNote({ positions: [{ str: 6, fret: -1 }], duration: vexDuration + "r" })); // -1 fret is rest in tab
                        staveNotes.push(new StaveNote({ keys: ["b/4"], duration: vexDuration + "r" }));
                    }
                }

                const tabVoice = new Voice({ numBeats: num, beatValue: denom });
                tabVoice.setStrict(false);
                tabVoice.addTickables(tabNotes);
                new Formatter().joinVoices([tabVoice]).format([tabVoice], width - 100);
                tabVoice.draw(context, tabStave);

                const notationVoice = new Voice({ numBeats: num, beatValue: denom });
                notationVoice.setStrict(false);
                notationVoice.addTickables(staveNotes);
                new Formatter().joinVoices([notationVoice]).format([notationVoice], width - 100);
                notationVoice.draw(context, stave);
            }
        }

        // Playback cursor
        const cursor = document.createElementNS("http://www.w3.org/2000/svg", "line");
        cursor.id = "tab-cursor";
        cursor.setAttribute("stroke", "#ff4444");
        cursor.setAttribute("stroke-width", "2");
        (context as any).element.appendChild(cursor);

    }, [notes, bpm, timeSignature, width, quantization, tuning, metadata]);

    useEffect(() => {
        const cursor = document.getElementById("tab-cursor");
        if (!cursor) return;

        const [num] = timeSignature.split("/").map(Number);
        const beatDuration = 60 / bpm;
        const measureSeconds = beatDuration * num;

        const mIdx = Math.floor(currentTime / measureSeconds);
        const timeInMeasure = currentTime % measureSeconds;
        const xPos = 10 + (timeInMeasure / measureSeconds) * (width - 20);
        const yStart = mIdx * 220 + 60;

        cursor.setAttribute("x1", xPos.toString());
        cursor.setAttribute("y1", yStart.toString());
        cursor.setAttribute("x2", xPos.toString());
        cursor.setAttribute("y2", (yStart + 150).toString());
    }, [currentTime, bpm, timeSignature, width]);

    return (
        <div id="printable-tab-root" className="w-full flex flex-col items-center py-12 px-8 min-h-full bg-[#0f0f0f]">
            <div className="text-center space-y-2 mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
                <h2 className="text-2xl font-black italic tracking-tighter text-white uppercase opacity-50">
                    {metadata?.title && metadata.title.trim().length > 0 ? metadata.title : "Guitar Tablature"}
                </h2>
                {metadata?.subtitle && metadata.subtitle.trim().length > 0 && (
                    <p className="text-gray-400 font-bold text-xs tracking-widest uppercase">
                        {metadata.subtitle}
                    </p>
                )}
                <div className="flex items-center justify-center gap-4 text-[9px] font-mono uppercase tracking-[0.2em]">
                    <span className="text-blue-500 font-black">{bpm} BPM</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-blue-500 font-black">{tuning.replace("_", " ")} TUNING</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-gray-400">SNAP: {quantization} NOTE</span>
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
