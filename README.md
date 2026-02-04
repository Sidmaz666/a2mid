# A2MID – Audio to MIDI Transcription

A modern web app that converts audio to MIDI and visualizes results as piano roll, music notation, and guitar tablature. Built for fast iteration with configurable transcription, streaming progress, and export tools.

## Features

- Upload audio files (WAV, AIFF, FLAC, MP3, OGG, WEBA)
- Real-time waveform visualization
- Configurable transcription parameters with streaming progress
- Piano roll DAW-style visualization
- Music notation rendering with live metadata (title, subtitle, composer)
- Guitar tablature rendering with live metadata
- PNG export for notation and tab from the property panel only
- Download transcribed MIDI
- Re-transcribe original audio from the Piano Roll property panel

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Configure environment:
Create `.env.local` in the project root and set:

```
NEXT_PUBLIC_BASE_API_URL=https://sidmaz666-audio-to-midi.hf.space
```

3. Run the dev server:

```bash
npm run dev
```

4. Open http://localhost:3000

## Usage

- Upload audio on the Home page and configure transcription on the Transcribe page
- Track progress on the Loading page
- Review results on the Results page; switch views within the results UI:
  - Piano Roll: inspect notes; use the property panel to adjust transcription settings and re-transcribe the original audio
  - Music Score: edit title, subtitle, and composer in the property panel; export PNG
  - Guitar Tab: edit title, subtitle, and composer in the property panel; export PNG
- Download MIDI from the property panel

### Notes

- Export format: PNG only
- Export and metadata controls are available exclusively in the property panel
- SVG export is intentionally not provided

## Project Structure

- `app/` – Next.js app router pages
  - `page.tsx` – Home/upload
  - `transcribe/page.tsx` – Configuration and audio player
  - `loading/page.tsx` – Progress indicator
  - `results/page.tsx` – Results view (piano roll, score, tabs)
- `components/` – React components
  - `Header.tsx` – Navigation header
  - `WaveformPlayer.tsx` – Audio waveform visualization
  - `PianoRoll.tsx` – Results UI and views controller (piano roll, score, tabs, property panel)
  - `MusicScore.tsx` – VexFlow-based notation rendering with metadata and PNG export
  - `GuitarTab.tsx` – VexFlow-based tab rendering with metadata and PNG export
- `lib/`
  - `api.ts` – API integration, transcription config, streaming

## API Integration

Connects to a FastAPI backend:
- Accepts audio uploads
- Receives transcription configuration (sensitivity, quantization, BPM, time signature)
- Streams progress updates while processing

## Technologies

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- WaveSurfer.js
- shadcn/ui
