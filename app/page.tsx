'use client';

import { useEffect, useRef, useState } from 'react';

interface Voice {
  id: number;
  name: string;
  category: string;
  is_active: boolean;
  status: string;
}

interface Model {
  id: string;
  name: string;
  description: string;
  price_per_1k: number | null;
  max_characters: number;
}

export default function TTSPage() {
  const [text, setText] = useState('');
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const prevAudioUrl = useRef<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/voices').then((r) => r.json()),
      fetch('/api/models').then((r) => r.json()),
    ])
      .then(([voiceData, modelData]: [Voice[], { data: Model[]; api_ids: string[] }]) => {
        const active = voiceData.filter((v) => v.is_active && v.status === 'ready');
        setVoices(active);
        if (active.length > 0) setSelectedVoice(active[0].name);

        const modelList = modelData.data ?? [];
        setModels(modelList);
        if (modelList.length > 0) setSelectedModel(modelList[0].id);
      })
      .catch(() => setError('Failed to load voices or models'))
      .finally(() => setDataLoading(false));
  }, []);

  useEffect(() => {
    return () => {
      if (prevAudioUrl.current) URL.revokeObjectURL(prevAudioUrl.current);
    };
  }, []);

  async function handleGenerate() {
    if (!text.trim() || !selectedVoice || !selectedModel) return;
    setLoading(true);
    setError(null);

    if (prevAudioUrl.current) {
      URL.revokeObjectURL(prevAudioUrl.current);
      prevAudioUrl.current = null;
      setAudioUrl(null);
    }

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), voice: selectedVoice, model: selectedModel }),
      });

      if (!res.ok) {
        const { error: msg } = await res.json();
        throw new Error(msg || 'Speech generation failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      prevAudioUrl.current = url;
      setAudioUrl(url);
      setTimeout(() => audioRef.current?.play(), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  const maxChars = models.find((m) => m.id === selectedModel)?.max_characters ?? 5000;
  const charCount = text.length;
  const charPct = Math.min((charCount / maxChars) * 100, 100);
  const nearLimit = charCount >= maxChars * 0.9;
  const atLimit = charCount >= maxChars;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-2xl space-y-5">

        {/* Header */}
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 mb-3 shadow-md">
            <SoundWaveIcon />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Kiri TTS</h1>
          <p className="text-gray-500 text-sm">Convert text to natural-sounding speech in seconds</p>
        </div>

        {/* Main card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">

          {/* Textarea */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">Your text</label>
            <textarea
              className="w-full h-44 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              placeholder="Type or paste the text you want to convert to speech…"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, maxChars))}
            />
            {/* Character progress bar */}
            <div className="space-y-1">
              <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    atLimit ? 'bg-red-500' : nearLimit ? 'bg-amber-400' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${charPct}%` }}
                />
              </div>
              <div className="flex justify-end">
                <span className={`text-xs tabular-nums ${atLimit ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                  {charCount.toLocaleString()} / {maxChars.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Model + Voice */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-gray-700">Model</label>
              {dataLoading ? (
                <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
              ) : (
                <select
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition shadow-sm"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.price_per_1k != null ? ` — $${m.price_per_1k.toFixed(3)}/1K` : ''}
                    </option>
                  ))}
                </select>
              )}
              {!dataLoading && selectedModel && (
                <p className="text-xs text-gray-400">
                  {models.find((m) => m.id === selectedModel)?.description}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-gray-700">Voice</label>
              {dataLoading ? (
                <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
              ) : (
                <select
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition shadow-sm"
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.name}>{v.name} — {v.category}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-start gap-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <span className="mt-0.5">⚠</span>
              <span>{error}</span>
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={loading || !text.trim() || !selectedVoice || !selectedModel || dataLoading}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner /> Generating speech…
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <MicIcon /> Generate Speech
              </span>
            )}
          </button>
        </div>

        {/* Audio output */}
        {audioUrl && (
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-semibold text-gray-700">Ready to play</span>
              </div>
              <a
                href={audioUrl}
                download="speech.mp3"
                className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                <DownloadIcon /> Download MP3
              </a>
            </div>
            <audio ref={audioRef} controls src={audioUrl} className="w-full" />
          </div>
        )}

        <p className="text-center text-xs text-gray-400">
          Powered by <span className="font-medium text-gray-500">Kiri TTS API</span>
        </p>
      </div>
    </main>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

function SoundWaveIcon() {
  return (
    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  );
}
