import { useEffect, useRef, useState } from 'react';
import {
  FileAudio,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { getLanguageByCode } from '../data/languages';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

interface AudioInputPanelProps {
  sourceLang: string;
  isLoading: boolean;
  onProcessAudio: (payload: {
    audioBlob: Blob;
    fileName: string;
    clientTranscript?: string;
  }) => void;
  onError: (message: string) => void;
}

const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg'];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AudioInputPanel({
  sourceLang,
  isLoading,
  onProcessAudio,
  onError,
}: AudioInputPanelProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(16).fill(12));
  const [liveTranscript, setLiveTranscript] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLabel, setAudioLabel] = useState<string>('');
  const [audioSize, setAudioSize] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>('');

  const revokeAudioUrl = (url: string | null) => {
    if (url) URL.revokeObjectURL(url);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioContextRef.current?.close().catch(() => {});
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    return () => revokeAudioUrl(audioUrl);
  }, [audioUrl]);

  const clearAudio = () => {
    revokeAudioUrl(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setAudioLabel('');
    setAudioSize(0);
    setLiveTranscript('');
    finalTranscriptRef.current = '';
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setLevels(Array(16).fill(12));

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    setIsRecording(false);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Microphone recording (MediaRecorder API) is not supported in this browser.');
      return;
    }

    clearAudio();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/ogg')
          ? 'audio/ogg'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mimeType.includes('ogg') ? 'ogg' : 'webm';
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setAudioLabel(`mic-recording.${ext}`);
        setAudioSize(blob.size);
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setElapsedSeconds(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      // Visual audio analyzer
      try {
        const ctx = new AudioContext();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          const nextLevels = Array.from({ length: 16 }, (_, idx) => {
            const val = dataArray[idx] || 0;
            return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
          });
          setLevels(nextLevels);
          rafRef.current = window.requestAnimationFrame(updateMeter);
        };
        rafRef.current = window.requestAnimationFrame(updateMeter);
      } catch {
        // AudioContext meter is purely visual
      }

      // Browser-native Web Speech API live transcription fallback
      const win = window as WindowWithSpeech;
      const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechCtor) {
        try {
          const recognition = new SpeechCtor();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = sourceLang === 'auto'
            ? (navigator.language || 'en-US')
            : getLanguageByCode(sourceLang).speechCode;

          finalTranscriptRef.current = '';
          recognition.onresult = (event) => {
            let interim = '';
            let finalPart = finalTranscriptRef.current;
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const res = event.results[i];
              const chunk = res[0]?.transcript || '';
              if (res.isFinal) {
                finalPart += (finalPart ? ' ' : '') + chunk.trim();
              } else {
                interim += chunk;
              }
            }
            finalTranscriptRef.current = finalPart;
            setLiveTranscript([finalPart, interim.trim()].filter(Boolean).join(' '));
          };
          recognition.onerror = () => {
            // Keep MediaRecorder running even if SpeechRecognition errors
          };
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // SpeechRecognition unavailable
        }
      }
    } catch (err) {
      const error = err as DOMException;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        onError(
          'Microphone permission was denied. Please allow microphone access in your browser site settings or upload an audio file instead.',
        );
      } else if (error.name === 'NotFoundError') {
        onError('No microphone device was detected. Please connect a microphone or upload an audio file.');
      } else {
        onError(`Could not access microphone: ${error.message || 'Unknown error'}`);
      }
    }
  };

  const handleSelectedFile = (file: File) => {
    const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
    const validExt = ACCEPTED_EXTENSIONS.includes(ext);
    const validMime = file.type.startsWith('audio/');
    if (!validExt && !validMime) {
      onError('Unsupported file format. Please upload an .mp3, .wav, .m4a, or .ogg audio file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      onError('Audio file exceeds the 25 MB upload limit.');
      return;
    }
    if (isRecording) stopRecording();

    clearAudio();
    const url = URL.createObjectURL(file);
    setAudioBlob(file);
    setAudioUrl(url);
    setAudioLabel(file.name);
    setAudioSize(file.size);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectedFile(file);
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Live Mic Recorder Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isLoading}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  Stop Recording
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  Record Mic
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              {isRecording && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
              )}
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Visual Audio Meter */}
          <div
            aria-label="Audio level indicator"
            className="flex items-end gap-1 h-8 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
          >
            {levels.map((height, idx) => (
              <span
                key={idx}
                style={{ height: `${isRecording ? height : 14}%` }}
                className={`w-1 rounded-full transition-all duration-75 ${
                  isRecording
                    ? 'bg-indigo-500 dark:bg-indigo-400'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {liveTranscript && (
          <div className="mt-3 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400 mr-1.5">
              Live speech:
            </span>
            {liveTranscript}
          </div>
        )}
      </div>

      {/* Drag & Drop File Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex-1 min-h-[130px] rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
            : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/40 dark:bg-slate-950/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.ogg,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/ogg"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleSelectedFile(file);
          }}
        />
        <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2.5">
          <Upload className="w-5 h-5" />
        </div>
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          Drop an audio file here, or <span className="text-indigo-600 dark:text-indigo-400">browse</span>
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Supports .mp3, .wav, .m4a, and .ogg up to 25 MB
        </p>
      </div>

      {/* Inline Audio Player Preview */}
      {audioUrl && audioBlob && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileAudio className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                {audioLabel}
              </span>
              <span className="text-xs text-slate-400 shrink-0">
                ({formatFileSize(audioSize)})
              </span>
            </div>
            <button
              type="button"
              onClick={clearAudio}
              aria-label="Remove audio"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <audio controls src={audioUrl} className="w-full h-9" />
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
        <button
          type="button"
          onClick={() => {
            if (!audioBlob || isRecording) return;
            onProcessAudio({
              audioBlob,
              fileName: audioLabel || 'audio.webm',
              clientTranscript: liveTranscript.trim() || undefined,
            });
          }}
          disabled={!audioBlob || isRecording || isLoading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-white shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Transcribing & Translating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Transcribe & Translate
            </>
          )}
        </button>
      </div>
    </div>
  );
}
