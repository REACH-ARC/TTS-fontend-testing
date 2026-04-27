import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kiri TTS',
  description: 'Text-to-speech powered by KiriTTS API',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-gray-900 min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
