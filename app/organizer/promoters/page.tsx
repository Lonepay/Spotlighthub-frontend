'use client';

import { EventPickerPage } from '@/components/organizer/EventPickerPage';
import { EventPromotersPanel } from '@/components/organizer/EventPromotersPanel';

/** Promoter links per event: who's promoting, their %, and the sales they brought. */
export default function OrganizerPromotersPage() {
  return (
    <EventPickerPage
      title="Promoters"
      description="Give people or organizations their own link to your event and pay them a % of the ticket sales they bring in."
      emptyText="No events yet. Create an event to start adding promoters."
      basePath="/organizer/promoters"
    >
      {(event) => <EventPromotersPanel key={event.id} event={event} />}
    </EventPickerPage>
  );
}
