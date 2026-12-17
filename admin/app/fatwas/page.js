'use client';

import { useState } from 'react';

export default function FatwasPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  return (
    <div>
      <h1>Fatwa Management (FR-ADM-30 to 32)</h1>
      <div className="card form-grid">
        <div>
          <label>Question</label>
          <textarea rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} />
        </div>
        <div>
          <label>Answer Text</label>
          <textarea rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </div>
        <div>
          <label>Optional Audio Answer (MP3/M4A)</label>
          <input type="file" accept="audio/mpeg,audio/mp4,.mp3,.m4a" />
        </div>
        <button type="button">Save Fatwa</button>
      </div>
    </div>
  );
}
