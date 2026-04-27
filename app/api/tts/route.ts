import { NextRequest, NextResponse } from 'next/server';

const KIRITTS_BASE = 'https://api.kiritts.com/v1';
const API_KEY = process.env.KIRITTS_API_KEY;

export async function POST(req: NextRequest) {
  if (!API_KEY) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
  }

  const { text, voice, model } = await req.json();

  if (!text || !voice || !model) {
    return NextResponse.json({ error: 'text, voice and model are required' }, { status: 400 });
  }

  if (text.length > 50000) {
    return NextResponse.json({ error: 'Text exceeds 50000 character limit' }, { status: 400 });
  }

  const upstream = await fetch(`${KIRITTS_BASE}/audio/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({ model, input: text, voice }),
  });

  if (!upstream.ok) {
    const err = await upstream.text();
    return NextResponse.json({ error: err }, { status: upstream.status });
  }

  const audioBuffer = await upstream.arrayBuffer();
  return new NextResponse(audioBuffer, {
    headers: { 'Content-Type': 'audio/mpeg' },
  });
}
