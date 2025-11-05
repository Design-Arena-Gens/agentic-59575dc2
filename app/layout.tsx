export const metadata = {
  title: 'Video Upscaler',
  description: 'Client-side video upscaling with ffmpeg.wasm',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif', background: '#0b0f14', color: '#e6edf3' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
