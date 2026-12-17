'use client';

import { useState } from 'react';

export default function NewsPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [dir, setDir] = useState('ltr');
  const [pinned, setPinned] = useState(false);

  return (
    <div>
      <h1>News, Announcements & Schedule (FR-ADM-20 to 22)</h1>
      <div className="card form-grid">
        <div>
          <label>Text Direction (Ge&apos;ez LTR / Arabic RTL)</label>
          <select value={dir} onChange={(e) => setDir(e.target.value)}>
            <option value="ltr">LTR (Amharic / English)</option>
            <option value="rtl">RTL (Arabic)</option>
          </select>
        </div>
        <div>
          <label>Headline</label>
          <input dir={dir} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label>Body</label>
          <textarea dir={dir} rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            style={{ width: 'auto' }}
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
          Pin announcement on Home screen (FR-ADM-21)
        </label>
        <button type="button">Publish News</button>
      </div>
    </div>
  );
}
