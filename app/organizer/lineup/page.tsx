'use client';

import { useCallback, useEffect, useState } from 'react';
import { EventPickerPage } from '@/components/organizer/EventPickerPage';
import { EventGuestsManager } from '@/components/organizer/EventGuestsManager';
import { Loader } from '@/components/Loader';
import { events, Event } from '@/lib/events';

/** The lineup (artists, speakers, special guests) shown on each event's page. */
export default function OrganizerLineupPage() {
  return (
    <EventPickerPage
      title="Lineup & Guests"
      description="Add the artists, speakers and special guests to show on your event page."
      emptyText="No events yet. Create an event to add its lineup."
      basePath="/organizer/lineup"
    >
      {(event) => <EventLineup key={event.id} eventId={event.id} />}
    </EventPickerPage>
  );
}

function EventLineup({ eventId }: { eventId: number }) {
  const [event, setEvent] = useState<Event | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    events.getOne(eventId).then(setEvent).catch(() => setFailed(true));
  }, [eventId]);

  useEffect(load, [load]);

  if (failed) return <p className="text-sm text-muted-foreground">Couldn&apos;t load this event. Refresh to try again.</p>;
  if (!event) return <div className="py-10 flex justify-center"><Loader size={28} /></div>;

  return <EventGuestsManager eventId={event.id} guests={event.guests ?? []} onChange={load} />;
}
