export default function SetupNotice() {
  return (
    <main className="wrap narrow">
      <section className="card">
        <h2>Connect Supabase</h2>
        <p className="muted">
          Copy <code>.env.example</code> to <code>.env.local</code>, fill in your Supabase project URL and
          publishable key, then restart <code>npm run dev</code>. The steps are in the README.
        </p>
      </section>
    </main>
  );
}
