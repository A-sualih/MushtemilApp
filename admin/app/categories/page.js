'use client';

import { useState } from 'react';

const INITIAL_CATEGORIES = [
  { id: '1', name_am: 'አቂዳ', name_ar: 'العقيدة', name_en: 'Aqeedah', active: true },
  { id: '2', name_am: 'መንሀጅ', name_ar: 'المنهج', name_en: 'Manhaj', active: true },
  { id: '3', name_am: 'ተፍሲር', name_ar: 'التفسير', name_en: 'Tafsir', active: true },
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [form, setForm] = useState({ name_am: '', name_ar: '', name_en: '', parent_id: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name_am || !form.name_ar || !form.name_en) return;
    setCategories((prev) => [
      ...prev,
      { id: String(Date.now()), ...form, active: true },
    ]);
    setForm({ name_am: '', name_ar: '', name_en: '', parent_id: '' });
  };

  return (
    <div>
      <h1>Manage Categories (FR-ADM-18)</h1>

      <form onSubmit={handleAdd} className="card form-grid">
        <div>
          <label>Amharic Name</label>
          <input
            value={form.name_am}
            onChange={(e) => setForm({ ...form, name_am: e.target.value })}
            placeholder="e.g. ተፍሲር"
          />
        </div>
        <div>
          <label>Arabic Name (RTL)</label>
          <input
            dir="rtl"
            value={form.name_ar}
            onChange={(e) => setForm({ ...form, name_ar: e.target.value })}
            placeholder="مثال: التفسير"
          />
        </div>
        <div>
          <label>English Name</label>
          <input
            value={form.name_en}
            onChange={(e) => setForm({ ...form, name_en: e.target.value })}
            placeholder="e.g. Tafsir"
          />
        </div>
        <div>
          <label>Optional Parent Category (Max 2 Levels)</label>
          <select
            value={form.parent_id}
            onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
          >
            <option value="">None (Top-level)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_en} ({c.name_am})
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Add Category</button>
      </form>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Amharic</th>
              <th>Arabic</th>
              <th>English</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>{c.name_am}</td>
                <td dir="rtl">{c.name_ar}</td>
                <td>{c.name_en}</td>
                <td>{c.active ? 'Active' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
