"use client";

import { useEffect, useRef } from "react";

export default function BackgroundAnimation() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId: number;
        let width = window.innerWidth;
        let height = window.innerHeight;

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
        };

        window.addEventListener("resize", resize);
        resize();

        // Animation state
        const particles: any[] = [];
        const notes = ["C4", "E4", "G4", "B4", "D5", "F#5", "A5"];
        const colors = ["#3b82f6", "#2563eb", "#1d4ed8", "#1e40af"];
        // Pre-populate particles so the page starts with a 'snapshot' in the middle
        const initialParticles = 20;
        for (let i = 0; i < initialParticles; i++) {
            const startX = Math.random() * width;
            const transitionPoint = width * 0.48;
            particles.push({
                x: startX,
                y: Math.random() * height,
                type: startX > transitionPoint ? "midi" : "waveform",
                speed: 0.7 + Math.random() * 1.1,
                note: notes[Math.floor(Math.random() * notes.length)],
                color: colors[Math.floor(Math.random() * colors.length)],
                width: 60 + Math.random() * 120,
                opacity: 0.45
            });
        }

        // Localized spawning (No initial screen-fill for clean startup)
        const draw = (time: number) => {
            ctx.clearRect(0, 0, width, height);

            // Clustered Spawning: Balanced for a cleaner, steady-state stream
            const particleFloor = 10;
            if (Math.random() > 0.96 || particles.length < particleFloor) {
                const clusterSize = particles.length < particleFloor ? 2 : 1;
                const baseY = Math.random() * height;
                const baseSpeed = 0.6 + Math.random() * 0.9;

                for (let j = 0; j < clusterSize; j++) {
                    particles.push({
                        x: -500 - (j * 120), // Wider horizontal spread
                        y: baseY + (Math.random() * 100 - 50),
                        type: "waveform",
                        speed: baseSpeed + (Math.random() * 0.15),
                        note: notes[Math.floor(Math.random() * notes.length)],
                        color: colors[Math.floor(Math.random() * colors.length)],
                        width: 70 + Math.random() * 120,
                        opacity: 0
                    });
                }
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.speed;

                // Precision Edge Padding
                const fadeInEnd = width * 0.15;   // 15% Left Padding
                const fadeOutStart = width * 0.70; // 30% Right Padding (Dissolve early)
                const fadeOutEnd = width * 0.85;   // Fully gone by 85%
                const maxOp = 0.35; // Calibrated for atmospheric feel

                if (p.x < fadeInEnd) {
                    p.opacity = Math.max(0, (p.x + 100) / (fadeInEnd + 100) * maxOp);
                } else if (p.x > fadeOutStart) {
                    const progress = (p.x - fadeOutStart) / (fadeOutEnd - fadeOutStart);
                    p.opacity = Math.max(0, maxOp * (1 - progress));
                } else {
                    p.opacity = maxOp;
                }

                // Transcription Boundary
                const transitionPoint = width * 0.48;
                const isTransitioning = Math.abs(p.x - transitionPoint) < 100;

                if (p.x > transitionPoint) {
                    p.type = "midi";
                }

                ctx.globalAlpha = p.opacity;

                if (p.type === "waveform") {
                    ctx.beginPath();
                    ctx.shadowBlur = isTransitioning ? 25 : 8;
                    ctx.shadowColor = p.color;
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = 1.6;
                    ctx.lineCap = "round";

                    for (let j = 0; j < 55; j++) {
                        const xOffset = j * 3.5;
                        const waveAmp = isTransitioning ? 3 : 14;
                        const yOffset = Math.sin((p.x + xOffset) * 0.035 + time * 0.003) * waveAmp;
                        if (j === 0) ctx.moveTo(p.x + xOffset, p.y + yOffset);
                        else ctx.lineTo(p.x + xOffset, p.y + yOffset);
                    }
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                } else {
                    ctx.shadowBlur = 18;
                    ctx.shadowColor = p.color;
                    ctx.fillStyle = p.color;

                    const blockHeight = 7;
                    ctx.beginPath();
                    ctx.roundRect(p.x, p.y - blockHeight / 2, p.width, blockHeight, 4);
                    ctx.fill();

                    ctx.shadowBlur = 0;

                    ctx.font = "bold 8px 'JetBrains Mono', 'Fira Code', monospace";
                    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
                    ctx.fillText(p.note, p.x + 12, p.y + 3);
                }

                // Clean removal: Once faded out or fully off-screen
                if (p.x > width + 300 || (p.x > fadeOutStart && p.opacity <= 0)) {
                    particles.splice(i, 1);
                }
            }

            ctx.globalAlpha = 1;
            animationFrameId = requestAnimationFrame(draw);
        };

        animationFrameId = requestAnimationFrame(draw);

        return () => {
            window.removeEventListener("resize", resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0"
            style={{ opacity: 0.90 }}
        />
    );
}
