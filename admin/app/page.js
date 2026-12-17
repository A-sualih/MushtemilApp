export default function AdminDashboardPage() {
  const stats = [
    { label: 'Total Lessons', value: '918' },
    { label: 'Active Series', value: '24' },
    { label: 'Categories', value: '9' },
    { label: 'Published Fatwas', value: '64' },
  ];

  return (
    <div>
      <h1>Admin Dashboard</h1>
      <div className="grid-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card">
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Publishing Checklist (SRS Section 5)</h2>
        <ul>
          <li>Verify Admin / Super Admin role and optional 2FA session in Supabase Auth.</li>
          <li>Manage categories in Amharic, Arabic, and English before assigning series.</li>
          <li>Upload MP3/M4A directly to Cloudflare R2 via signed resumable upload URLs.</li>
          <li>Publish or schedule content and dispatch optional FCM topic push notifications.</li>
        </ul>
      </div>
    </div>
  );
}
