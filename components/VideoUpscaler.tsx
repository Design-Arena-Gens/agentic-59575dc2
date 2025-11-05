"use client";

import React from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const coreVersion = '0.12.6';

export default function VideoUpscaler() {
  const [ffmpeg] = React.useState(() => new FFmpeg());
  const [ready, setReady] = React.useState(false);
  const [loadingMsg, setLoadingMsg] = React.useState<string>('');
  const [inputFile, setInputFile] = React.useState<File | null>(null);
  const [outputUrl, setOutputUrl] = React.useState<string>('');
  const [logLines, setLogLines] = React.useState<string[]>([]);
  const [progressPct, setProgressPct] = React.useState<number>(0);
  const [scaleMode, setScaleMode] = React.useState<'factor' | 'absolute'>('factor');
  const [factor, setFactor] = React.useState<number>(2);
  const [targetWidth, setTargetWidth] = React.useState<string>('1920');
  const [targetHeight, setTargetHeight] = React.useState<string>('1080');
  const [filter, setFilter] = React.useState<'lanczos' | 'bicubic' | 'spline36'>('lanczos');
  const [format, setFormat] = React.useState<'mp4' | 'webm'>('mp4');
  const [isProcessing, setIsProcessing] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      if (ready) return;
      setLoadingMsg('Loading FFmpeg core...');
      const baseURL = `https://unpkg.com/@ffmpeg/core@${coreVersion}/dist/umd`;
      ffmpeg.on('log', ({ message }) => {
        setLogLines(prev => {
          const next = [...prev, message];
          return next.slice(-200);
        });
      });
      ffmpeg.on('progress', ({ progress }) => {
        setProgressPct(Math.round(progress * 100));
      });
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
      });
      setReady(true);
      setLoadingMsg('');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runUpscale = async () => {
    if (!inputFile || !ready) return;
    setIsProcessing(true);
    setOutputUrl('');
    setProgressPct(0);
    setLogLines([]);
    try {
      const inName = 'input';
      const outNameMp4 = 'output.mp4';
      const outNameWebm = 'output.webm';
      const inFileName = `${inName}.${(inputFile.name.split('.').pop() || 'mp4').toLowerCase()}`;
      await ffmpeg.writeFile(inFileName, await fetchFile(inputFile));

      const vf = scaleMode === 'factor'
        ? `scale=iw*${factor}:ih*${factor}:flags=${filter}`
        : `scale=${parseInt(targetWidth || '0', 10)}:${parseInt(targetHeight || '0', 10)}:flags=${filter}`;

      const commonArgs = ['-i', inFileName, '-vf', vf, '-movflags', 'faststart'];

      let ok = false;
      let data: Uint8Array | null = null;

      if (format === 'mp4') {
        // Try H.264 first; fallback to MPEG-4 if unavailable
        try {
          await ffmpeg.exec([...commonArgs, '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', outNameMp4]);
          data = (await ffmpeg.readFile(outNameMp4)) as Uint8Array;
          ok = true;
        } catch (e) {
          // fallback
          await ffmpeg.exec([...commonArgs, '-c:v', 'mpeg4', '-qscale:v', '3', '-pix_fmt', 'yuv420p', outNameMp4]);
          data = (await ffmpeg.readFile(outNameMp4)) as Uint8Array;
          ok = true;
        }
      } else {
        // WEBM via VP9 fallback
        try {
          await ffmpeg.exec([...commonArgs, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', outNameWebm]);
          data = (await ffmpeg.readFile(outNameWebm)) as Uint8Array;
          ok = true;
        } catch (e) {
          await ffmpeg.exec([...commonArgs, '-c:v', 'libvpx', '-b:v', '2M', outNameWebm]);
          data = (await ffmpeg.readFile(outNameWebm)) as Uint8Array;
          ok = true;
        }
      }

      if (ok && data) {
        const blob = new Blob([data], { type: format === 'mp4' ? 'video/mp4' : 'video/webm' });
        const url = URL.createObjectURL(blob);
        setOutputUrl(url);
      }
    } catch (err) {
      setLogLines(prev => [...prev, String(err)]);
    } finally {
      setIsProcessing(false);
    }
  };

  const headerStyle: React.CSSProperties = {
    padding: 16,
    border: '1px solid #223041',
    borderRadius: 12,
    background: '#0f1520'
  };

  return (
    <div style={headerStyle}>
      {!ready && (
        <div style={{ padding: 16 }}>
          <strong>Initializing...</strong>
          <div style={{ marginTop: 8 }}>{loadingMsg}</div>
        </div>
      )}

      <div style={{ display: 'grid', gap: 16, opacity: ready ? 1 : 0.6 }}>
        <label style={{ display: 'block' }}>
          <div style={{ marginBottom: 8 }}>Select video</div>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setInputFile(f);
            }}
          />
        </label>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <label>
            <span style={{ display: 'block', marginBottom: 8 }}>Scale mode</span>
            <select value={scaleMode} onChange={(e) => setScaleMode(e.target.value as any)}>
              <option value="factor">Factor</option>
              <option value="absolute">Absolute</option>
            </select>
          </label>

          {scaleMode === 'factor' ? (
            <label>
              <span style={{ display: 'block', marginBottom: 8 }}>Factor</span>
              <input type="number" min={1} max={4} step={0.5} value={factor} onChange={(e) => setFactor(Number(e.target.value))} />
            </label>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <label>
                <span style={{ display: 'block', marginBottom: 8 }}>Target width</span>
                <input type="number" min={16} step={2} value={targetWidth} onChange={(e) => setTargetWidth(e.target.value)} />
              </label>
              <label>
                <span style={{ display: 'block', marginBottom: 8 }}>Target height</span>
                <input type="number" min={16} step={2} value={targetHeight} onChange={(e) => setTargetHeight(e.target.value)} />
              </label>
            </div>
          )}

          <label>
            <span style={{ display: 'block', marginBottom: 8 }}>Filter</span>
            <select value={filter} onChange={(e) => setFilter(e.target.value as any)}>
              <option value="lanczos">lanczos (sharp)</option>
              <option value="bicubic">bicubic</option>
              <option value="spline36">spline36</option>
            </select>
          </label>

          <label>
            <span style={{ display: 'block', marginBottom: 8 }}>Format</span>
            <select value={format} onChange={(e) => setFormat(e.target.value as any)}>
              <option value="mp4">MP4 (H.264 fallback)</option>
              <option value="webm">WebM (VP9 fallback)</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button
            onClick={runUpscale}
            disabled={!inputFile || !ready || isProcessing}
            style={{
              background: 'linear-gradient(135deg, #22d3ee, #a78bfa)',
              color: '#0b0f14',
              border: 'none',
              padding: '10px 16px',
              borderRadius: 8,
              cursor: (!inputFile || !ready || isProcessing) ? 'not-allowed' : 'pointer',
              fontWeight: 600
            }}
          >
            {isProcessing ? 'Upscaling...' : 'Upscale video'}
          </button>
          {isProcessing && (
            <div style={{ fontSize: 12, opacity: 0.8 }}>{progressPct}%</div>
          )}
        </div>

        {outputUrl && (
          <div style={{ marginTop: 8 }}>
            <video src={outputUrl} controls style={{ width: '100%', maxHeight: 360, background: '#000', borderRadius: 8 }} />
            <div style={{ marginTop: 8 }}>
              <a href={outputUrl} download={`upscaled.${format}`} style={{ color: '#22d3ee' }}>Download upscaled video</a>
            </div>
          </div>
        )}

        <details style={{ marginTop: 8 }}>
          <summary>Logs</summary>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#0b1220', padding: 12, borderRadius: 8, border: '1px solid #223041', maxHeight: 240, overflow: 'auto' }}>
            {logLines.join('\n')}
          </pre>
        </details>

        <div style={{ fontSize: 12, opacity: 0.7 }}>
          Tip: Large videos may take a while and use significant memory. Prefer short clips when testing.
        </div>
      </div>
    </div>
  );
}
