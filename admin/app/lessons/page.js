'use client';

import { useState } from 'react';

export default function LessonsPage() {
  const [title, setTitle] = useState('');
  const [part, setPart] = useState('');
  const [status, setStatus] = useState('published');
  const [sendPush, setSendPush] = useState(true);
  const [fileInfo, setFileInfo] = useState(null);
  const [savedMessage, setSavedMessage] = useState('');

  // Auto-read audio duration & file size on selection (FR-ADM-12)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(audio.src);
      setFileInfo({
        name: file.name,
        sizeMb,
        durationSec: Math.round(audio.duration || 0),
      });
    };
    audio.src = URL.createObjectURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSavedMessage(`Ready to upload "${title}" (${status}). Connect Supabase + R2 env vars to persist.`);
  };

  return (
    <div>
      <h1>Upload & Publish Lesson (FR-ADM-11 to 16)</h1>

      <form onSubmit={handleSubmit} className="card form-grid">
        <div>
          <label>Lesson Title (Amharic / Arabic)</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. አል-በራሂን አል-አቲዳ - ክፍል 43"
            required
          />
        </div>
        <div>
          <label>Part Number (optional for standalone khutbah)</label>
          <input
            type="number"
            min="1"
            value={part}
            onChange={(e) => setPart(e.target.value)}
            placeholder="43"
          />
        </div>
        <div>
          <label>Audio File (MP3 / M4A)</label>
          <input type="file" accept="audio/mpeg,audio/mp4,.mp3,.m4a" onChange={handleFileChange} />
          {fileInfo ? (
            <p style={{ fontSize: 13, marginTop: 6 }}>
              Detected: <strong>{fileInfo.name}</strong> — {fileInfo.durationSec}s, {fileInfo.sizeMb} MB
            </p>
          ) : null}
        </div>
        <div>
          <label>Publish State</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            style={{ width: 'auto' }}
            checked={sendPush}
            onChange={(e) => setSendPush(e.target.checked)}
          />
          Send Push Notification on Publish (default ON for lessons, FR-ADM-40)
        </label>
        <button type="submit">Save Lesson</button>
      </form>

      {savedMessage ? <div className="card">{savedMessage}</div> : null}
    </div>
  );
}
