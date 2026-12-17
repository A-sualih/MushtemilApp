'use client';

import { useState } from 'react';

export default function NotificationsPage() {
  const [topic, setTopic] = useState('lessons');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div>
      <h1>Send Push Notification (FR-ADM-41)</h1>
      <div className="card form-grid">
        <div>
          <label>Target Topic</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="lessons">lessons</option>
            <option value="news">news</option>
            <option value="fatwa">fatwa</option>
            <option value="khutbah">khutbah</option>
            <option value="announcements">announcements</option>
          </select>
        </div>
        <div>
          <label>Title (in content language)</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label>Message</label>
          <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <button type="button">Send FCM Notification</button>
      </div>
    </div>
  );
}
