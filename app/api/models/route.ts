import { NextResponse } from 'next/server';

const KIRITTS_BASE = 'https://api.kiritts.com/v1';
const API_KEY = process.env.KIRITTS_API_KEY;

// Models the API doesn't enumerate but are available per the pricing page.
const KNOWN_MODELS = [
  { id: 'kiritts-1', name: 'KiriTTS-1', description: 'Standard quality', price_per_1k: 0.015, max_characters: 50000 },
  { id: 'kiritts-2', name: 'KiriTTS-2', description: 'Enhanced neural quality', price_per_1k: 0.030, max_characters: 50000 },
  { id: 'kiritts',   name: 'KiriTTS (Latest)', description: 'Always the newest version', price_per_1k: 0.060, max_characters: 50000 },
];

export async function GET() {
  if (!API_KEY) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
  }

  try {
    const upstream = await fetch(`${KIRITTS_BASE}/models`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
      next: { revalidate: 3600 },
    });

    if (upstream.ok) {
      const apiData = await upstream.json();
      const apiIds: string[] = (apiData.data ?? []).map((m: { id: string }) => m.id);

      // Merge: keep KNOWN_MODELS order, add any extra IDs the API returns that we don't know about.
      const known = KNOWN_MODELS;
      const extras = (apiData.data ?? []).filter((m: { id: string }) =>
        !known.some((k) => k.id === m.id)
      ).map((m: { id: string; name?: string; max_characters?: number }) => ({
        id: m.id,
        name: m.name ?? m.id,
        description: '',
        price_per_1k: null,
        max_characters: m.max_characters ?? 50000,
      }));

      return NextResponse.json({ data: [...known, ...extras], api_ids: apiIds });
    }
  } catch {
    // Fall through to static list
  }

  return NextResponse.json({ data: KNOWN_MODELS, api_ids: [] });
}
