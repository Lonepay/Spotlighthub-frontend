'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatCard } from '@/components/dashboard/StatCard';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAuth } from '@/components/AuthProvider';
import { isAdminLevelRole, isStaffRole } from '@/lib/auth';
import { getGreeting } from '@/lib/utils';
import { organizer, OrganizerDashboard } from '@/lib/organizer';
import { payments } from '@/lib/payments';
import { admin } from '@/lib/admin';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { DonutBreakdown } from '@/components/charts/DonutBreakdown';
import { Ticket, Calendar, ArrowRight, Receipt, PieChart, Trash2, Eye, X, Mic, BadgePercent, HeartHandshake, Contact } from 'lucide-react';
import { NairaSign } from '@/components/icons/NairaSign';
import { loginHref } from '@/lib/redirect';

export default function OrganizerDashboardPage() {
  // useSearchParams() below (for ?organizer_id=) requires a Suspense
  // ancestor for Next.js's production build (static generation) — without
  // it the build fails outright.
  return (
    <Suspense fallback={null}>
      <OrganizerDashboardPageInner />
    </Suspense>
  );
}

function OrganizerDashboardPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewAsOrganizerId = searchParams.get('organizer_id');
  const { user, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<OrganizerDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(loginHref());
      } else if (user.role !== 'organizer' && !isStaffRole(user.role)) {
        router.push('/dashboard');
      } else {
        loadDashboard();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, viewAsOrganizerId]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const data = await organizer.getDashboard(viewAsOrganizerId ? Number(viewAsOrganizerId) : undefined);
      setDashboard(data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const [deleteEventTarget, setDeleteEventTarget] = useState<{ id: number; title: string } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const handleDeleteEvent = (e: React.MouseEvent, eventId: number, title: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteEventTarget({ id: eventId, title });
  };

  const confirmDeleteEvent = async () => {
    if (!deleteEventTarget) return;
    setDeleteBusy(true);
    try {
      await admin.deleteEvent(deleteEventTarget.id);
      setDeleteEventTarget(null);
      await loadDashboard();
    } catch (err) {
      toast.error('Failed to delete event');
    } finally {
      setDeleteBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <DashboardShell title="Organizer Dashboard">
        <div className="animate-pulse space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-border p-5">
                <div className="h-4 bg-muted rounded w-1/2 mb-4" />
                <div className="h-8 bg-muted rounded w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (!dashboard) {
    return (
      <DashboardShell title="Organizer Dashboard">
        <p className="text-muted-foreground">Failed to load dashboard</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Organizer Dashboard" description={`${getGreeting()}, ${user?.name} — manage your events and track earnings`}>
      <div className="space-y-6">
        {dashboard.viewing_organizer && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
            <span className="flex items-center gap-2 min-w-0">
              <Eye className="w-4 h-4 text-primary shrink-0" />
              <span className="min-w-0">
                Viewing dashboard for <strong>{dashboard.viewing_organizer.name}</strong> — read-only, logged for audit.
              </span>
            </span>
            <Button variant="ghost" size="sm" className="self-end sm:self-auto shrink-0" onClick={() => router.push('/organizer')}>
              <X className="w-4 h-4" /> Exit
            </Button>
          </div>
        )}
        {/* Stats */}
        <div className={`grid sm:grid-cols-2 gap-4 ${dashboard.stats.donation_balance != null ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
          <StatCard
            icon={NairaSign}
            label="Current Balance"
            value={`₦${Number(dashboard.stats.current_balance).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
          />
          {dashboard.stats.donation_balance != null && (
            <StatCard
              icon={HeartHandshake}
              label="Donations Balance"
              value={`₦${Number(dashboard.stats.donation_balance).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
            />
          )}
          <StatCard
            icon={NairaSign}
            label="Total Earnings"
            value={`₦${Number(dashboard.stats.total_earnings).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
          />
          <StatCard icon={Ticket} label="Tickets Sold" value={String(dashboard.stats.total_tickets_sold)} />
          <StatCard icon={Calendar} label="Total Events" value={String(dashboard.stats.total_events)} />
        </div>

        {/* Per-event tools, one tap from the overview. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { href: '/organizer/lineup', label: 'Lineup & Guests', hint: 'Artists and speakers', icon: Mic },
            { href: '/organizer/promoters', label: 'Promoters', hint: 'Links that earn a %', icon: BadgePercent },
            { href: '/organizer/donations', label: 'Donations', hint: 'Support from fans', icon: HeartHandshake },
            { href: '/organizer/attendees', label: 'Attendees', hint: 'Names, emails, export', icon: Contact },
          ].map(({ href, label, hint, icon: Icon }) => (
            // Viewing as an organizer: open the tool on their events.
            <Link key={href} href={dashboard.viewing_organizer ? `${href}?organizer_id=${dashboard.viewing_organizer.id}` : href} className="flex items-center gap-3 p-4 rounded-xl border border-border hover:bg-muted/40 transition-colors">
              <Icon className="w-5 h-5 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block font-medium text-sm">{label}</span>
                <span className="block text-xs text-muted-foreground truncate">{hint}</span>
              </span>
            </Link>
          ))}
        </div>

        {/* Revenue Breakdown */}
        {dashboard.earnings_by_event.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-lg">Revenue by Event</h2>
                <PieChart className="w-5 h-5 text-muted-foreground" />
              </div>
              <DonutBreakdown
                data={dashboard.earnings_by_event.map((e: any) => ({
                  name: e.event?.title || `Event #${e.event_id}`,
                  value: Number(e.total_earnings),
                }))}
                formatter={(v) => `₦${v.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
                emptyLabel="No revenue yet."
              />
            </CardContent>
          </Card>
        )}

        {/* Events List */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <h2 className="font-display font-bold text-lg">
                {dashboard.viewing_organizer ? `${dashboard.viewing_organizer.name}'s Events` : user && isStaffRole(user.role) ? 'All Events' : 'Your Events'}
              </h2>
              <Button asChild size="sm">
                <Link href="/create-event">
                  Create event <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>

            {dashboard.events.length > 0 ? (
              <div className="space-y-2">
                {dashboard.events.map((event: any) => (
                  <Link
                    key={event.id}
                    href={`/organizer/events/${event.id}`}
                    className="block p-4 rounded-xl border border-border hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex justify-between items-center gap-3">
                      <div className="min-w-0">
                        <h3 className="font-medium truncate flex items-center gap-2">
                          <span className="truncate">{event.title}</span>
                          {event.is_published === false && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Unpublished</span>}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {event.tickets_count} bookings &middot; {new Date(event.date).toLocaleDateString()}
                          {event.user && (
                            <> &middot; by {event.user.name || event.user.email}</>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {user && isAdminLevelRole(user.role) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => handleDeleteEvent(e, event.id, event.title)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <Calendar className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <h3 className="font-semibold mb-1">No events yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Create your first event to start selling tickets</p>
                <Button asChild size="sm">
                  <Link href="/create-event">
                    Create your first event <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Payments */}
        {dashboard.recent_payments.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h2 className="font-display font-bold text-lg mb-4">Recent Payments</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboard.recent_payments.map((payment: any) => (
                    <TableRow key={payment.id}>
                      <TableCell>{payment.event?.title || payment.movie?.title || payment.venue?.name}</TableCell>
                      <TableCell className="font-medium">{payment.user?.name || payment.guest_name || payment.user?.email}</TableCell>
                      <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                        ₦{payment.amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(payment.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => { try { await payments.downloadReceipt(payment.id); } catch (e) { toast.error('Failed to download receipt'); } }}
                        >
                          <Receipt className="w-4 h-4" /> Receipt
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteEventTarget}
        onOpenChange={(open) => !open && setDeleteEventTarget(null)}
        title="Delete this event?"
        description={deleteEventTarget ? `"${deleteEventTarget.title}" will be permanently removed. This cannot be undone.` : undefined}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeleteEvent}
      />
    </DashboardShell>
  );
}
