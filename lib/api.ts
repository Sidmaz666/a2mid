const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_API_URL || 'https://sidmaz666-audio-to-midi.hf.space';

export interface TranscriptionConfig {
  note_sensitivity?: number;
  split_sensitivity?: number;
  minimum_note_duration_ms?: number;
  pitch_bend_mode?: "no" | "single" | "poly";
  enable_note_quantization?: boolean;
  min_midi_note?: number;
  max_midi_note?: number;
  key_root_note?: number;
  key_type?: number;
  key_snap_mode?: number;
  enable_time_quantization?: boolean;
  time_division?: number;
  quantization_force?: number;
  bpm?: number;
  time_signature_num?: number;
  time_signature_denom?: number;
}

export interface NoteEvent {
  pitch: number;
  start_time: number;
  duration: number;
  velocity?: number;
}

export interface TranscriptionResponse {
  notes: NoteEvent[];
  num_notes: number;
  midi_base64?: string;
  duration?: number;
}

function mapNotes(notes: any[]): NoteEvent[] {
  return notes.map(n => ({
    pitch: n.pitch,
    start_time: n.start_time ?? n.start ?? 0,
    duration: n.duration ?? (n.end !== undefined ? (n.end - (n.start ?? 0)) : 0),
    velocity: n.velocity ?? n.amplitude ?? 0.8
  }));
}

export interface TranscriptionProgressEvent {
  event: string;
  [key: string]: any;
}

export async function transcribeAudio(
  file: File,
  config: TranscriptionConfig = {},
  stream: boolean = true
): Promise<TranscriptionResponse> {
  const formData = new FormData();
  formData.append('file', file);

  if (Object.keys(config).length > 0) {
    formData.append('config', JSON.stringify(config));
  }

  const url = new URL(`${BASE_API_URL}/transcribe`);
  url.searchParams.append('stream', stream.toString());

  const response = await fetch(url.toString(), {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP error! status: ${response.status}`);
  }

  if (stream) {
    // Handle streaming response
    return handleStreamingResponse(response);
  } else {
    return await response.json();
  }
}

async function handleStreamingResponse(
  response: Response
): Promise<TranscriptionResponse> {
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new Error('No response body');
  }

  let finalResult: TranscriptionResponse | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n').filter((line) => line.trim());

    for (const line of lines) {
      try {
        const event: TranscriptionProgressEvent = JSON.parse(line);

        if (event.event === 'result') {
          finalResult = {
            ...event.data,
            notes: mapNotes(event.data.notes || [])
          };
        } else if (event.event === 'error') {
          throw new Error(event.detail || 'Transcription failed');
        }
      } catch (e) {
        // Skip invalid JSON lines
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }

  if (!finalResult) {
    throw new Error('No result received from transcription');
  }

  return finalResult;
}

export function createStreamingTranscription(
  file: File,
  config: TranscriptionConfig = {},
  onProgress?: (event: TranscriptionProgressEvent) => void
): Promise<TranscriptionResponse> {
  return new Promise(async (resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    if (Object.keys(config).length > 0) {
      formData.append('config', JSON.stringify(config));
    }

    const url = new URL(`${BASE_API_URL}/transcribe`);
    url.searchParams.append('stream', 'true');

    try {
      const response = await fetch(url.toString(), {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
        reject(new Error(error.detail || `HTTP error! status: ${response.status}`));
        return;
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        reject(new Error('No response body'));
        return;
      }

      let finalResult: TranscriptionResponse | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((line) => line.trim());

        for (const line of lines) {
          try {
            const event: TranscriptionProgressEvent = JSON.parse(line);

            if (onProgress) {
              onProgress(event);
            }

            if (event.event === 'result') {
              finalResult = {
                ...event.data,
                notes: mapNotes(event.data.notes || [])
              };
            } else if (event.event === 'error') {
              reject(new Error(event.detail || 'Transcription failed'));
              return;
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            reject(e);
            return;
          }
        }
      }

      if (!finalResult) {
        reject(new Error('No result received from transcription'));
        return;
      }

      resolve(finalResult);
    } catch (error) {
      reject(error);
    }
  });
}
