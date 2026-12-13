export default function NotConfigured({ what }: { what: string }) {
  return (
    <div className="notice notice-warning" role="status">
      <p>
        <strong>{what} isn&rsquo;t switched on yet.</strong> The site still needs its Supabase connection
        (see the Kiota README). Until then you can read about the programme and email your questions to the Kiota team.
      </p>
    </div>
  );
}
