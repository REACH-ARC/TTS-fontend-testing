import { NextResponse } from 'next/server';

const API_KEY = process.env.KIRITTS_API_KEY;

export async function GET() {
  if (!API_KEY) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
  }

  const upstream = await fetch('https://api.kiritts.com/voices', {
    headers: { Authorization: `Bearer ${API_KEY}` },
    next: { revalidate: 3600 },
  });

  if (!upstream.ok) {
    return NextResponse.json({ error: 'Failed to fetch voices' }, { status: upstream.status });
  }

  const voices = await upstream.json();
  return NextResponse.json(voices);
}
