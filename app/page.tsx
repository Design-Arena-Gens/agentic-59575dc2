"use client";

import VideoUpscaler from "../components/VideoUpscaler";

export default function Page() {
  return (
    <main>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }} />
        <h1 style={{ margin: 0, fontSize: 28 }}>Video Upscaler</h1>
      </header>
      <p style={{ opacity: 0.9, marginBottom: 24 }}>Upscale videos in your browser using high-quality filters. No upload, your files never leave your device.</p>
      <VideoUpscaler />
      <footer style={{ marginTop: 48, opacity: 0.7, fontSize: 12 }}>
        Built with Next.js and ffmpeg.wasm
      </footer>
    </main>
  );
}
