export function AnnouncementBar({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="bg-ink px-4 py-2.5 text-center text-sm text-white" role="region" aria-label="Announcement" data-testid="site-announcement">
      {text}
    </div>
  );
}
