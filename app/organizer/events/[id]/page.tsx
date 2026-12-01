'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/AuthProvider';
import { isAdminLevelRole, isStaffRole, hasPermission } from '@/lib/auth';
import { events, Event } from '@/lib/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Trash2, Edit2, Tag, Calendar, MapPin, Ticket, Info, ChevronUp, ChevronDown, Users, Eye, EyeOff, Pause, Play, Mic, Megaphone, HeartHandshake, Contact } from 'lucide-react';
import { sanitize } from '@/lib/sanitize';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { tickets as ticketsApi } from '@/lib/tickets';
import { coupons as couponsApi, Coupon } from '@/lib/coupons';
import { NairaSign } from '@/components/icons/NairaSign';
import { RichTextEditor } from '@/components/RichTextEditor';
import { toast } from 'sonner';
import { ShareEvent } from '@/components/events/ShareEvent';
import { EventGuestsManager } from '@/components/organizer/EventGuestsManager';
import { EventDonationsPanel } from '@/components/organizer/EventDonationsPanel';
import { EventPromotersPanel } from '@/components/organizer/EventPromotersPanel';
import Link from 'next/link';
import { loginHref } from '@/lib/redirect';

interface TicketVariation {
  id?: number;
  name: string;
  description: string;
  price: number;
  quantity: number;
  sold?: number;
}

const BASE_CATEGORIES = ['Movie', 'Concert', 'Conference', 'Workshop', 'Sports', 'Theater', 'Festival'];
const TIER_PRESETS = ['Regular', 'VIP', 'VVIP', 'Early Bird', 'Table', 'Group', 'Student', 'Season Pass'];

export default function OrganizerEventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  // Arrived straight from "create event" (?created=1): lead with the share link.
  const [justCreated, setJustCreated] = useState(false);
  useEffect(() => {
    setJustCreated(new URLSearchParams(window.location.search).get('created') === '1');
  }, []);
  const [variations, setVariations] = useState<TicketVariation[]>([]);
  const [soldTickets, setSoldTickets] = useState<any[]>([]);
  const [ticketsPage, setTicketsPage] = useState({ current_page: 1, last_page: 1 });
  const [showVariationForm, setShowVariationForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [customTierName, setCustomTierName] = useState(false);
  const [savingVariation, setSavingVariation] = useState(false);
  const [variationError, setVariationError] = useState('');
  const [formData, setFormData] = useState<TicketVariation>({
    name: '',
    description: '',
    price: 0,
    quantity: 0,
  });

  const [showEditEvent, setShowEditEvent] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventImage, setEventImage] = useState<File | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<string[]>(BASE_CATEGORIES);
  const [customCategory, setCustomCategory] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    category: '',
    venue: '',
    date: '',
    time: '',
    price: '',
    total_tickets: '',
    is_virtual: false,
    fee_payer: 'organizer' as 'organizer' | 'attendee',
    accepts_donations: false,
  });

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<number | null>(null);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 0,
    max_uses: '' as number | '',
    expires_at: '',
  });

  // Partnership codes are a separate concept from discount coupons — a
  // partner shares a code to earn a per-ticket commission, and doesn't need
  // to also discount the buyer. Kept as its own state/form/list rather than
  // folded into the coupon UI, which was confusing when they were merged.
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [editingPartnerId, setEditingPartnerId] = useState<number | null>(null);
  const [savingPartner, setSavingPartner] = useState(false);
  const [partnerError, setPartnerError] = useState('');
  const [partnerForm, setPartnerForm] = useState({
    code: '',
    partner_email: '',
    commission_per_ticket: '' as number | '',
  });

  // Shared confirmation-dialog state for the destructive "Delete" actions
  // below (partner code/coupon/ticket/variation/event) — only one can be
  // open at a time, so a single busy flag is enough.
  const [deletePartnerCodeTarget, setDeletePartnerCodeTarget] = useState<{ id: number; code: string } | null>(null);
  const [deleteCouponTarget, setDeleteCouponTarget] = useState<{ id: number; code: string } | null>(null);
  const [deleteTicketTarget, setDeleteTicketTarget] = useState<{ id: number; code?: string } | null>(null);
  const [deleteVariationTarget, setDeleteVariationTarget] = useState<{ id: number; name: string } | null>(null);
  const [confirmingDeleteEvent, setConfirmingDeleteEvent] = useState(false);
  const [confirmingUnpublish, setConfirmingUnpublish] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [salesBusy, setSalesBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (authLoading) return; // a reload starts with no user while the auth check runs
    if (!user || (user.role !== 'organizer' && !isStaffRole(user.role))) {
      router.push(loginHref());
    } else {
      loadEvent();
      loadVariations();
      loadTickets(1);
      loadCoupons();
    }
  }, [params.id, user, authLoading]);

  const loadCoupons = async () => {
    try {
      setCoupons(await couponsApi.list(Number(params.id)));
    } catch (error) {
      console.error('Failed to load coupons:', error);
    }
  };

  const resetCouponForm = () => {
    setCouponForm({ code: '', discount_type: 'percentage', discount_value: 0, max_uses: '', expires_at: '' });
    setEditingCouponId(null);
    setCouponError('');
  };

  const handleSaveCoupon = async () => {
    setCouponError('');
    if (!couponForm.code.trim()) {
      setCouponError('Enter a code buyers will type at checkout, e.g. EARLYBIRD.');
      return;
    }
    if (couponForm.discount_value <= 0) {
      setCouponError('Discount value must be greater than 0.');
      return;
    }
    if (couponForm.discount_type === 'percentage' && couponForm.discount_value > 100) {
      setCouponError("A percentage discount can't exceed 100%.");
      return;
    }

    setSavingCoupon(true);
    try {
      const payload = {
        code: couponForm.code.trim().toUpperCase(),
        discount_type: couponForm.discount_type,
        discount_value: couponForm.discount_value,
        max_uses: couponForm.max_uses === '' ? null : Number(couponForm.max_uses),
        expires_at: couponForm.expires_at || null,
      };
      if (editingCouponId) {
        await couponsApi.update(Number(params.id), editingCouponId, payload);
      } else {
        await couponsApi.create(Number(params.id), payload);
      }
      resetCouponForm();
      setShowCouponForm(false);
      await loadCoupons();
    } catch (error: any) {
      setCouponError(error.response?.data?.message || 'Failed to save coupon');
    } finally {
      setSavingCoupon(false);
    }
  };

  const resetPartnerForm = () => {
    setPartnerForm({ code: '', partner_email: '', commission_per_ticket: '' });
    setEditingPartnerId(null);
    setPartnerError('');
  };

  const handleSavePartnerCode = async () => {
    setPartnerError('');
    if (!partnerForm.code.trim()) {
      setPartnerError('Enter a code the partner will share, e.g. JANE20.');
      return;
    }
    if (!partnerForm.partner_email.trim()) {
      setPartnerError("Enter the partner's account email — they must already have a Spotlighticket account.");
      return;
    }
    if (!partnerForm.commission_per_ticket || Number(partnerForm.commission_per_ticket) <= 0) {
      setPartnerError('Set how much the partner earns per ticket sold through this code.');
      return;
    }

    setSavingPartner(true);
    try {
      const payload = {
        code: partnerForm.code.trim().toUpperCase(),
        discount_type: 'fixed' as const,
        discount_value: 0,
        partner_email: partnerForm.partner_email.trim(),
        commission_per_ticket: Number(partnerForm.commission_per_ticket),
      };
      if (editingPartnerId) {
        await couponsApi.update(Number(params.id), editingPartnerId, payload);
      } else {
        await couponsApi.create(Number(params.id), payload);
      }
      resetPartnerForm();
      setShowPartnerForm(false);
      await loadCoupons();
    } catch (error: any) {
      setPartnerError(error.response?.data?.message || 'Failed to save partnership code');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleEditPartnerCode = (coupon: Coupon) => {
    setPartnerForm({
      code: coupon.code,
      partner_email: coupon.partner?.email ?? '',
      commission_per_ticket: coupon.commission_per_ticket ?? '',
    });
    setEditingPartnerId(coupon.id);
    setPartnerError('');
    setShowPartnerForm(true);
  };

  const confirmDeletePartnerCode = async () => {
    if (!deletePartnerCodeTarget) return;
    setDeleteBusy(true);
    try {
      await couponsApi.delete(Number(params.id), deletePartnerCodeTarget.id);
      setDeletePartnerCodeTarget(null);
      await loadCoupons();
    } catch (error) {
      toast.error('Failed to delete partnership code');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleEditCoupon = (coupon: Coupon) => {
    setCouponForm({
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      max_uses: coupon.max_uses ?? '',
      expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
    });
    setEditingCouponId(coupon.id);
    setCouponError('');
    setShowCouponForm(true);
  };

  const confirmDeleteCoupon = async () => {
    if (!deleteCouponTarget) return;
    setDeleteBusy(true);
    try {
      await couponsApi.delete(Number(params.id), deleteCouponTarget.id);
      setDeleteCouponTarget(null);
      await loadCoupons();
    } catch (error) {
      toast.error('Failed to delete coupon');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleToggleCouponActive = async (coupon: Coupon) => {
    try {
      await couponsApi.update(Number(params.id), coupon.id, { is_active: !coupon.is_active });
      await loadCoupons();
    } catch (error) {
      toast.error('Failed to update coupon');
    }
  };

  const loadTickets = async (page: number) => {
    try {
      const data = await ticketsApi.getForEvent(Number(params.id), page);
      setSoldTickets(data.data || data);
      setTicketsPage({ current_page: data.current_page ?? 1, last_page: data.last_page ?? 1 });
    } catch (error) {
      console.error('Failed to load tickets:', error);
    }
  };

  const handleTicketStatusChange = async (ticketId: number, status: 'valid' | 'checked_in' | 'invalid' | 'revoked') => {
    const reason = (status === 'invalid' || status === 'revoked') ? window.prompt(`Reason for marking this ticket ${status}?`) || undefined : undefined;
    try {
      await ticketsApi.updateStatus(ticketId, status, reason);
      await loadTickets(ticketsPage.current_page);
    } catch (error) {
      toast.error('Failed to update ticket status');
    }
  };

  const confirmDeleteTicket = async () => {
    if (!deleteTicketTarget) return;
    setDeleteBusy(true);
    try {
      await ticketsApi.deleteTicket(deleteTicketTarget.id);
      setDeleteTicketTarget(null);
      await loadTickets(ticketsPage.current_page);
    } catch (error) {
      toast.error('Failed to delete ticket');
    } finally {
      setDeleteBusy(false);
    }
  };

  const loadEvent = async () => {
    try {
      const data = await events.getOne(Number(params.id));
      setEvent(data);
    } catch (error) {
      console.error('Failed to load event:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    events.getCategories().then((data) => {
      const merged = Array.from(new Set([...BASE_CATEGORIES, ...data.map((c) => c.category)])).sort();
      setCategoryOptions(merged);
    }).catch(() => {});
  }, []);

  // Stop sales: the event stays listed (and donations keep running) but no tickets sell until restarted.
  const setSalesPaused = async (paused: boolean) => {
    if (!event) return;
    if (paused && !window.confirm('Stop ticket sales? The event stays listed and sold tickets stay valid; buyers just can\'t buy until you restart sales.')) return;
    setSalesBusy(true);
    try {
      const res = await events.setSalesPaused(event.id, paused);
      setEvent({ ...event, ...res });
      toast.success(paused ? 'Ticket sales stopped' : 'Ticket sales restarted');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not change ticket sales');
    } finally {
      setSalesBusy(false);
    }
  };

  // Unpublish hides the event and stops sales; tickets, sales and history stay.
  const setPublished = async (isPublished: boolean) => {
    if (!event) return;
    setPublishBusy(true);
    try {
      const res = await events.setPublished(event.id, isPublished);
      setEvent({ ...event, ...res });
      toast.success(isPublished ? 'Published - your event is live again' : 'Unpublished - hidden from the public and off sale');
      setConfirmingUnpublish(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not update the event');
    } finally {
      setPublishBusy(false);
    }
  };

  const handleOpenEditEvent = () => {
    if (!event) return;
    setCustomCategory(!!event.category && !categoryOptions.includes(event.category));
    setEventForm({
      title: event.title,
      description: event.description,
      category: event.category,
      venue: event.venue,
      date: event.date?.slice(0, 10) || '',
      time: event.time || '',
      price: String(event.price ?? ''),
      total_tickets: String(event.total_tickets ?? ''),
      is_virtual: !!event.is_virtual,
      fee_payer: event.fee_payer || 'organizer',
      accepts_donations: !!event.accepts_donations,
    });
    setEventImage(null);
    setShowEditEvent(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const data = new FormData();
      data.append('title', eventForm.title);
      data.append('description', eventForm.description);
      data.append('category', eventForm.category);
      data.append('venue', eventForm.venue);
      data.append('date', eventForm.date);
      data.append('time', eventForm.time);
      data.append('price', eventForm.price);
      data.append('total_tickets', eventForm.total_tickets);
      data.append('is_virtual', eventForm.is_virtual ? '1' : '0');
      data.append('fee_payer', eventForm.fee_payer);
      data.append('accepts_donations', eventForm.accepts_donations ? '1' : '0');
      if (eventImage) {
        data.append('image', eventImage);
      }
      await events.update(Number(params.id), data);
      setShowEditEvent(false);
      await loadEvent();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save event');
    } finally {
      setSavingEvent(false);
    }
  };

  const confirmDeleteEvent = async () => {
    setDeleteBusy(true);
    try {
      await events.delete(Number(params.id));
      router.push('/organizer');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete event');
    } finally {
      setDeleteBusy(false);
    }
  };

  const loadVariations = async () => {
    try {
      const data = await events.getVariations(Number(params.id));
      setVariations(data.map((v) => ({ ...v, description: v.description || '' })));
    } catch (error) {
      console.error('Failed to load variations:', error);
    }
  };

  const handleAddVariation = async () => {
    setVariationError('');
    if (!formData.name.trim()) {
      setVariationError('Pick or type a ticket type name.');
      return;
    }
    if (!formData.quantity || formData.quantity < 1) {
      setVariationError('Enter how many of this ticket type you\'re making available (at least 1).');
      return;
    }
    if (formData.price < 0) {
      setVariationError('Price can\'t be negative — use 0 for a free ticket type.');
      return;
    }

    setSavingVariation(true);
    try {
      const payload = { name: formData.name, description: formData.description, price: formData.price, quantity: formData.quantity };
      if (editingId) {
        await events.updateVariation(Number(params.id), editingId, payload);
      } else {
        await events.createVariation(Number(params.id), payload);
      }
      setFormData({ name: '', description: '', price: 0, quantity: 0 });
      setCustomTierName(false);
      setShowVariationForm(false);
      setEditingId(null);
      await loadVariations();
    } catch (error: any) {
      setVariationError(error.response?.data?.message || 'Failed to save variation');
    } finally {
      setSavingVariation(false);
    }
  };

  const handleMoveVariation = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= variations.length) return;
    const reordered = [...variations];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setVariations(reordered);
    try {
      await events.reorderVariations(Number(params.id), reordered.map((v) => v.id!));
    } catch (error) {
      toast.error('Failed to save the new order');
      await loadVariations();
    }
  };

  const confirmDeleteVariation = async () => {
    if (!deleteVariationTarget) return;
    setDeleteBusy(true);
    try {
      await events.deleteVariation(Number(params.id), deleteVariationTarget.id);
      setDeleteVariationTarget(null);
      await loadVariations();
    } catch (error) {
      toast.error('Failed to delete variation');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleEditVariation = (variation: TicketVariation) => {
    setCustomTierName(!!variation.name && !TIER_PRESETS.includes(variation.name));
    setVariationError('');
    setFormData({
      name: variation.name,
      description: variation.description,
      price: variation.price,
      quantity: variation.quantity,
    });
    setEditingId(variation.id || null);
    setShowVariationForm(true);
  };

  if (loading) {
    return (
      <DashboardShell title="Manage Event">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="h-64 bg-muted rounded-xl" />
        </div>
      </DashboardShell>
    );
  }

  if (!event) {
    return (
      <DashboardShell title="Manage Event">
        <p className="text-muted-foreground">Event not found</p>
      </DashboardShell>
    );
  }

  // Mirrors EventPolicy on the backend: owner, admin-level, or staff with
  // the 'operations' permission. Ids are compared as numbers in case either
  // side arrives as a string.
  const canManage = Number(user?.id) === Number(event.user_id) || isAdminLevelRole(user?.role) || hasPermission(user, 'operations');

  return (
    <DashboardShell title={event.title} description="Manage event details and ticket types">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            &larr; Back to events
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/organizer/attendees?event=${event.id}`}><Users className="w-4 h-4" /> Attendees &amp; export</Link>
          </Button>
        </div>

        {/* Share link - front and centre right after the event is created */}
        <Card className={justCreated ? 'border-2 border-primary' : undefined}>
          <CardContent className="p-6 space-y-3">
            <div>
              <h2 className="font-display font-bold text-lg">{justCreated ? '🎉 Your event is live. Share it!' : 'Share your event'}</h2>
              <p className="text-sm text-muted-foreground">
                The link shows your event&apos;s name, and its preview on WhatsApp, Facebook and X shows your event image.
              </p>
            </div>
            <ShareEvent event={event} />
          </CardContent>
        </Card>

        {/* Event Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-2">
              <h2 className="font-display font-bold text-xl flex flex-wrap items-center gap-2">
                {event.title}
                {event.is_published === false && <Badge variant="secondary">Unpublished · hidden from the public</Badge>}
                {event.is_published !== false && event.sales_paused && <Badge variant="destructive">Ticket sales stopped</Badge>}
                {event.sales_status === 'ended' && <Badge variant="outline">Ended</Badge>}
              </h2>
              {(() => {
                // A staff account without 'operations' shouldn't see an
                // enabled button that just 403s.
                if (!canManage) return null;
                return (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => (showEditEvent ? setShowEditEvent(false) : handleOpenEditEvent())}>
                      <Edit2 className="w-4 h-4" /> {showEditEvent ? 'Cancel' : 'Edit Event'}
                    </Button>
                    {/* Stopping sales is for the organizer, super-admins and developers only (mirrors the backend). */}
                    {(Number(user?.id) === Number(event.user_id) || user?.role === 'super-admin' || user?.role === 'developer') && event.sales_status !== 'ended' && (
                      <Button variant={event.sales_paused ? 'default' : 'outline'} size="sm" disabled={salesBusy} onClick={() => setSalesPaused(!event.sales_paused)}>
                        {event.sales_paused ? <><Play className="w-4 h-4" /> Restart sales</> : <><Pause className="w-4 h-4" /> Stop sales</>}
                      </Button>
                    )}
                    {event.is_published === false ? (
                      <Button variant="default" size="sm" disabled={publishBusy} onClick={() => setPublished(true)}>
                        <Eye className="w-4 h-4" /> Publish
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" disabled={publishBusy} onClick={() => setConfirmingUnpublish(true)}>
                        <EyeOff className="w-4 h-4" /> Unpublish
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setConfirmingDeleteEvent(true)}
                    >
                      <Trash2 className="w-4 h-4" /> Delete
                    </Button>
                  </div>
                );
              })()}
            </div>

            {showEditEvent ? (
              <form onSubmit={handleSaveEvent} className="space-y-5 mt-4 p-4 rounded-xl border border-border bg-muted/30">
                <div>
                  <Label htmlFor="edit-title">Event title *</Label>
                  <Input id="edit-title" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
                </div>

                <div>
                  <Label htmlFor="edit-description">Description *</Label>
                  <RichTextEditor value={eventForm.description} onChange={(html) => setEventForm({ ...eventForm, description: html })} />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-category">Category *</Label>
                    {customCategory ? (
                      <div className="flex gap-2">
                        <Input
                          id="edit-category"
                          required
                          autoFocus
                          value={eventForm.category}
                          onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                          placeholder="Type your category"
                        />
                        <Button type="button" variant="outline" onClick={() => { setCustomCategory(false); setEventForm({ ...eventForm, category: '' }); }}>
                          List
                        </Button>
                      </div>
                    ) : (
                      <select
                        id="edit-category"
                        required
                        value={eventForm.category}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setCustomCategory(true);
                            setEventForm({ ...eventForm, category: '' });
                          } else {
                            setEventForm({ ...eventForm, category: e.target.value });
                          }
                        }}
                        className="w-full h-11 rounded-xl border border-input bg-background/50 px-4 text-sm"
                      >
                        <option value="">Select category</option>
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                        <option value="__custom__">Other (type your own)…</option>
                      </select>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="edit-venue">{eventForm.is_virtual ? 'Meeting link *' : 'Venue *'}</Label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="edit-venue"
                        required
                        type={eventForm.is_virtual ? 'url' : 'text'}
                        value={eventForm.venue}
                        onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                        className="pl-12"
                        placeholder={eventForm.is_virtual ? 'https://zoom.us/j/... or https://meet.google.com/...' : undefined}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 p-3 bg-background rounded-xl">
                  <input
                    type="checkbox"
                    id="edit-is-virtual"
                    checked={eventForm.is_virtual}
                    onChange={(e) => setEventForm({ ...eventForm, is_virtual: e.target.checked, venue: '' })}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <label htmlFor="edit-is-virtual" className="text-sm font-medium cursor-pointer">This is a virtual event (online) — attendees get a meeting link instead of a venue</label>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-date">Date *</Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input id="edit-date" type="date" required value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} className="pl-12" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-time">Time</Label>
                    <Input id="edit-time" type="time" value={eventForm.time} onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })} />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-price">Price per ticket (NGN) *</Label>
                    <div className="relative">
                      <NairaSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input id="edit-price" type="number" required min="0" step="0.01" value={eventForm.price} onChange={(e) => setEventForm({ ...eventForm, price: e.target.value })} className="pl-12" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-total-tickets">Total tickets *</Label>
                    <Input id="edit-total-tickets" type="number" required min="1" value={eventForm.total_tickets} onChange={(e) => setEventForm({ ...eventForm, total_tickets: e.target.value })} />
                  </div>
                </div>

                <div>
                  <Label>Who covers the platform fee?</Label>
                  <div className="grid md:grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setEventForm({ ...eventForm, fee_payer: 'organizer' })}
                      className={`rounded-xl border-2 px-4 py-3 text-sm font-medium text-left transition-colors ${eventForm.fee_payer === 'organizer' ? 'border-primary bg-primary/5' : 'border-border'}`}
                    >
                      You (the organizer)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventForm({ ...eventForm, fee_payer: 'attendee' })}
                      className={`rounded-xl border-2 px-4 py-3 text-sm font-medium text-left transition-colors ${eventForm.fee_payer === 'attendee' ? 'border-primary bg-primary/5' : 'border-border'}`}
                    >
                      Attendees
                    </button>
                  </div>
                </div>

                <label htmlFor="edit-accepts-donations" className="flex items-start gap-3 rounded-xl border-2 border-border px-4 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    id="edit-accepts-donations"
                    className="mt-1"
                    checked={eventForm.accepts_donations}
                    onChange={(e) => setEventForm({ ...eventForm, accepts_donations: e.target.checked })}
                  />
                  <span className="text-sm font-medium">
                    Accept donations
                    <span className="block text-xs text-muted-foreground font-normal mt-0.5">Shows &quot;Donate to show support&quot; on your event page and lets buyers add a donation at checkout.</span>
                  </span>
                </label>

                <div>
                  <Label htmlFor="edit-image">Replace event image (optional)</Label>
                  <input
                    id="edit-image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEventImage(e.target.files?.[0] || null)}
                    className="w-full text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={savingEvent}>{savingEvent ? 'Saving...' : 'Save changes'}</Button>
                  <Button type="button" variant="outline" onClick={() => setShowEditEvent(false)}>Cancel</Button>
                </div>
              </form>
            ) : (
              <>
                <div
                  className="prose prose-sm max-w-none text-muted-foreground mb-6 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                  dangerouslySetInnerHTML={{ __html: sanitize(event.description) }}
                />
                <div className="grid sm:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Date</p>
                    <p className="font-medium text-sm">{new Date(event.date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Time</p>
                    <p className="font-medium text-sm">{event.time}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Venue</p>
                    <p className="font-medium text-sm">{event.venue}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Category</p>
                    <p className="font-medium text-sm">{event.category}</p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Lineup, promoters and donations - near the top so they're easy to find. */}
        {canManage && (
          <>
            <nav aria-label="Event tools" className="flex flex-wrap gap-2">
              {[
                { href: '#lineup', label: 'Lineup & guests', icon: Mic },
                { href: '#promoters', label: 'Promoters', icon: Megaphone },
                { href: '#donations', label: 'Donations', icon: HeartHandshake },
                { href: '#ticket-types', label: 'Ticket types', icon: Ticket },
                { href: '#coupons', label: 'Coupons', icon: Tag },
                { href: '#sold-tickets', label: 'Sold tickets', icon: Users },
              ].map(({ href, label, icon: Icon }) => (
                <a key={href} href={href} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted/50">
                  <Icon className="w-4 h-4" /> {label}
                </a>
              ))}
              <Link href={`/organizer/attendees?event=${event.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted/50">
                <Contact className="w-4 h-4" /> Attendees
              </Link>
            </nav>
            <div id="lineup" className="scroll-mt-24">
              <EventGuestsManager eventId={event.id} guests={event.guests ?? []} onChange={loadEvent} />
            </div>
            <div id="promoters" className="scroll-mt-24">
              <EventPromotersPanel event={event} />
            </div>
            <div id="donations" className="scroll-mt-24">
              <EventDonationsPanel eventId={event.id} acceptsDonations={!!event.accepts_donations} showWhenEmpty />
            </div>
          </>
        )}

        {/* Ticket Variations */}
        <Card id="ticket-types" className="scroll-mt-24">
          <CardContent className="p-6">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div>
                <h2 className="font-display font-bold text-lg">Ticket Types</h2>
                <p className="text-sm text-muted-foreground mt-1">Create different ticket tiers (VIP, General, etc.) with unique pricing</p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setShowVariationForm(!showVariationForm);
                  setEditingId(null);
                  setCustomTierName(false);
                  setVariationError('');
                  setFormData({ name: '', description: '', price: 0, quantity: 0 });
                }}
              >
                <Plus className="w-4 h-4" /> Add Type
              </Button>
            </div>

            {showVariationForm && (
              <div className="p-5 sm:p-6 mb-6 rounded-xl border border-primary/30 bg-muted/30">
                <div className="flex items-start gap-3 mb-5 pb-4 border-b border-border">
                  <div className="w-9 h-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Ticket className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold">{editingId ? 'Edit ticket type' : 'Add a ticket type'}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Each type is sold separately with its own price and stock — e.g. Regular ₦5,000 and VIP ₦15,000 for the same event.
                    </p>
                  </div>
                </div>

                {variationError && (
                  <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm">
                    {variationError}
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4 mb-1">
                  <div>
                    <Label htmlFor="var-name">Ticket type *</Label>
                    {customTierName ? (
                      <div className="flex gap-2">
                        <Input
                          id="var-name"
                          autoFocus
                          placeholder="Type your ticket type"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                        <Button type="button" variant="outline" onClick={() => { setCustomTierName(false); setFormData({ ...formData, name: '' }); }}>
                          List
                        </Button>
                      </div>
                    ) : (
                      <select
                        id="var-name"
                        value={formData.name}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setCustomTierName(true);
                            setFormData({ ...formData, name: '' });
                          } else {
                            setFormData({ ...formData, name: e.target.value });
                          }
                        }}
                        className="w-full h-11 rounded-xl border border-input bg-background/50 px-4 text-sm"
                      >
                        <option value="">Select ticket type</option>
                        {TIER_PRESETS.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                        <option value="__custom__">Other (type your own)…</option>
                      </select>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">What buyers will see and choose between at checkout.</p>
                  </div>
                  <div>
                    <Label htmlFor="var-price">Price *</Label>
                    <div className="relative">
                      <NairaSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="var-price"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                        className="pl-10"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Per single ticket of this type. Use 0 for a free tier.</p>
                  </div>
                </div>

                <div className="mb-1 mt-4">
                  <Label htmlFor="var-quantity">Quantity available *</Label>
                  <Input
                    id="var-quantity"
                    type="number"
                    min="1"
                    placeholder="e.g. 100"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">How many of this specific ticket type you're releasing for sale.</p>
                </div>

                <div className="mb-1 mt-4">
                  <Label htmlFor="var-description">Description (optional)</Label>
                  <textarea
                    id="var-description"
                    rows={3}
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                    placeholder="e.g., Includes early entry, free drinks, front-row seating"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 shrink-0" /> Shown to buyers to help them pick the right tier — perks, seating, access, etc.
                  </p>
                </div>

                <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    disabled={savingVariation}
                    onClick={() => {
                      setShowVariationForm(false);
                      setEditingId(null);
                      setVariationError('');
                      setFormData({ name: '', description: '', price: 0, quantity: 0 });
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleAddVariation} disabled={savingVariation}>
                    {savingVariation ? 'Saving…' : editingId ? 'Update ticket type' : 'Create ticket type'}
                  </Button>
                </div>
              </div>
            )}

            {variations.length > 0 ? (
              <div className="space-y-3">
                {variations.length > 1 && (
                  <p className="text-xs text-muted-foreground">Auto-sorted by price — use the arrows to set a custom order instead.</p>
                )}
                {variations.map((variation, index) => (
                  <div key={variation.id} className="p-4 rounded-xl border border-border">
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div className="flex items-start gap-2">
                        {variations.length > 1 && (
                          <div className="flex flex-col shrink-0 -mt-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === 0} onClick={() => handleMoveVariation(index, -1)}>
                              <ChevronUp className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === variations.length - 1} onClick={() => handleMoveVariation(index, 1)}>
                              <ChevronDown className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                        <div>
                          <h3 className="font-medium">{variation.name}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{variation.description}</p>
                          <div className="flex gap-4 text-sm">
                            <span className="font-semibold">₦{variation.price.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
                            <span className="text-muted-foreground">{variation.sold || 0} sold / {variation.quantity} total</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="icon" onClick={() => handleEditVariation(variation)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteVariationTarget({ id: variation.id!, name: variation.name })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No ticket types yet. Create one to get started!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coupons */}
        <Card id="coupons" className="scroll-mt-24">
          <CardContent className="p-6">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div>
                <h2 className="font-display font-bold text-lg">Coupons</h2>
                <p className="text-sm text-muted-foreground mt-1">Create discount codes buyers can apply at checkout</p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setShowCouponForm(!showCouponForm);
                  resetCouponForm();
                }}
              >
                <Plus className="w-4 h-4" /> Add Coupon
              </Button>
            </div>

            {showCouponForm && (
              <div className="p-5 sm:p-6 mb-6 rounded-xl border border-primary/30 bg-muted/30">
                <div className="flex items-start gap-3 mb-5 pb-4 border-b border-border">
                  <div className="w-9 h-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold">{editingCouponId ? 'Edit coupon' : 'Add a coupon'}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">Buyers type this code at checkout to get the discount you set here.</p>
                  </div>
                </div>

                {couponError && (
                  <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm">
                    {couponError}
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4 mb-1">
                  <div>
                    <Label htmlFor="coupon-code-input">Code *</Label>
                    <Input
                      id="coupon-code-input"
                      placeholder="e.g., EARLYBIRD"
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                      className="uppercase"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Not case-sensitive at checkout — shown here in caps for clarity.</p>
                  </div>
                  <div>
                    <Label htmlFor="coupon-type">Discount type *</Label>
                    <select
                      id="coupon-type"
                      className="w-full h-11 rounded-xl border border-input bg-background px-4 text-sm"
                      value={couponForm.discount_type}
                      onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value as 'percentage' | 'fixed' })}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed amount (₦)</option>
                    </select>
                    <p className="text-xs text-muted-foreground mt-1">Percentage takes a cut off the price; fixed knocks off a flat Naira amount.</p>
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-4 mt-4 mb-1">
                  <div>
                    <Label htmlFor="coupon-value">
                      {couponForm.discount_type === 'percentage' ? 'Discount % *' : 'Discount ₦ *'}
                    </Label>
                    <Input
                      id="coupon-value"
                      type="number"
                      min={0}
                      max={couponForm.discount_type === 'percentage' ? 100 : undefined}
                      value={couponForm.discount_value}
                      onChange={(e) => setCouponForm({ ...couponForm, discount_value: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="coupon-max-uses">Max uses</Label>
                    <Input
                      id="coupon-max-uses"
                      type="number"
                      min={1}
                      placeholder="Unlimited"
                      value={couponForm.max_uses}
                      onChange={(e) => setCouponForm({ ...couponForm, max_uses: e.target.value === '' ? '' : Number(e.target.value) })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Leave blank for no cap.</p>
                  </div>
                  <div>
                    <Label htmlFor="coupon-expires">Expires</Label>
                    <Input
                      id="coupon-expires"
                      type="date"
                      value={couponForm.expires_at}
                      onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Leave blank to never expire.</p>
                  </div>
                </div>

                <div className="flex justify-end space-x-2 mt-5 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    disabled={savingCoupon}
                    onClick={() => {
                      setShowCouponForm(false);
                      resetCouponForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSaveCoupon} disabled={savingCoupon}>
                    {savingCoupon ? 'Saving…' : editingCouponId ? 'Update coupon' : 'Create coupon'}
                  </Button>
                </div>
              </div>
            )}

            {coupons.filter((c) => !c.partner).length > 0 ? (
              <div className="space-y-3">
                {coupons.filter((c) => !c.partner).map((coupon) => (
                  <div key={coupon.id} className="p-4 rounded-xl border border-border">
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div>
                        <h3 className="font-medium flex items-center gap-1.5">
                          <Tag className="w-4 h-4 text-primary" /> {coupon.code}
                          {!coupon.is_active && <Badge variant="outline">Disabled</Badge>}
                        </h3>
                        <div className="flex flex-wrap gap-4 text-sm mt-1">
                          <span className="font-semibold">
                            {coupon.discount_type === 'percentage' ? `${coupon.discount_value}% off` : `₦${Number(coupon.discount_value).toLocaleString('en-NG')} off`}
                          </span>
                          <span className="text-muted-foreground">
                            {coupon.used_count} used{coupon.max_uses ? ` / ${coupon.max_uses}` : ''}
                          </span>
                          {coupon.expires_at && (
                            <span className="text-muted-foreground">Expires {new Date(coupon.expires_at).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleToggleCouponActive(coupon)}>
                          {coupon.is_active ? 'Disable' : 'Enable'}
                        </Button>
                        <Button variant="outline" size="icon" onClick={() => handleEditCoupon(coupon)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteCouponTarget({ id: coupon.id, code: coupon.code })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No coupons yet. Create one to offer a discount!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {user && isAdminLevelRole(user.role) && (
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
                <div>
                  <h2 className="font-display font-bold text-lg">Partnership Codes</h2>
                  <p className="text-sm text-muted-foreground mt-1">Admin-only. A partner shares this code on their socials and earns a flat commission per ticket sold — paid by the platform, separate from the organizer&apos;s payout.</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setShowPartnerForm(!showPartnerForm);
                    resetPartnerForm();
                  }}
                >
                  <Plus className="w-4 h-4" /> Add Partner Code
                </Button>
              </div>

              {showPartnerForm && (
                <div className="p-5 my-4 rounded-xl border border-border bg-muted/30">
                  {partnerError && (
                    <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm">{partnerError}</div>
                  )}
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="partner-code-input">Code *</Label>
                      <Input
                        id="partner-code-input"
                        placeholder="e.g., JANE20"
                        value={partnerForm.code}
                        onChange={(e) => setPartnerForm({ ...partnerForm, code: e.target.value.toUpperCase() })}
                        className="uppercase"
                      />
                      <p className="text-xs text-muted-foreground mt-1">What the partner shares with their audience.</p>
                    </div>
                    <div>
                      <Label htmlFor="partner-email-input">Partner&apos;s account email *</Label>
                      <Input
                        id="partner-email-input"
                        type="email"
                        placeholder="partner@example.com"
                        value={partnerForm.partner_email}
                        onChange={(e) => setPartnerForm({ ...partnerForm, partner_email: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Must already have a Spotlighticket account — this is who gets paid.</p>
                    </div>
                    <div>
                      <Label htmlFor="partner-commission-input">Commission per ticket (₦) *</Label>
                      <Input
                        id="partner-commission-input"
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="e.g. 500"
                        value={partnerForm.commission_per_ticket}
                        onChange={(e) => setPartnerForm({ ...partnerForm, commission_per_ticket: e.target.value === '' ? '' : Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 mt-5 pt-4 border-t border-border">
                    <Button
                      variant="outline"
                      disabled={savingPartner}
                      onClick={() => {
                        setShowPartnerForm(false);
                        resetPartnerForm();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleSavePartnerCode} disabled={savingPartner}>
                      {savingPartner ? 'Saving…' : editingPartnerId ? 'Update partner code' : 'Create partner code'}
                    </Button>
                  </div>
                </div>
              )}

              {coupons.filter((c) => !!c.partner).length > 0 ? (
                <div className="space-y-3">
                  {coupons.filter((c) => !!c.partner).map((coupon) => (
                    <div key={coupon.id} className="p-4 rounded-xl border border-border">
                      <div className="flex flex-wrap justify-between items-start gap-3">
                        <div>
                          <h3 className="font-medium flex items-center gap-1.5">
                            <Tag className="w-4 h-4 text-primary" /> {coupon.code}
                            {!coupon.is_active && <Badge variant="outline">Disabled</Badge>}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {coupon.used_count} used{coupon.max_uses ? ` / ${coupon.max_uses}` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Earns {coupon.partner?.name} (<span className="break-all">{coupon.partner?.email}</span>) ₦{Number(coupon.commission_per_ticket).toLocaleString('en-NG')} per ticket
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleToggleCouponActive(coupon)}>
                            {coupon.is_active ? 'Disable' : 'Enable'}
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleEditPartnerCode(coupon)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setDeletePartnerCodeTarget({ id: coupon.id, code: coupon.code })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <p className="text-muted-foreground">No partnership codes yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card id="sold-tickets" className="scroll-mt-24">
          <CardContent className="p-6">
            <h2 className="font-display font-bold text-xl mb-4">Sold Tickets</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Attendee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Update Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {soldTickets.map((ticket: any) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-mono text-xs">{ticket.code}</TableCell>
                    <TableCell className="font-medium">{ticket.user?.name || ticket.attendee_name || '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{ticket.variation?.name || 'General'}</TableCell>
                    <TableCell>
                      <Badge variant={ticket.status === 'checked_in' ? 'success' : (ticket.status === 'revoked' || ticket.status === 'invalid') ? 'destructive' : 'outline'}>
                        {ticket.status || 'valid'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <select
                          className="h-9 rounded-none border border-input bg-background px-2 text-sm"
                          value={ticket.status || 'valid'}
                          onChange={(e) => handleTicketStatusChange(ticket.id, e.target.value as any)}
                        >
                          <option value="valid">Valid</option>
                          <option value="checked_in">Checked</option>
                          <option value="invalid">Invalid</option>
                          <option value="revoked">Revoked</option>
                        </select>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteTicketTarget({ id: ticket.id, code: ticket.code })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {soldTickets.length === 0 && <p className="text-muted-foreground text-center py-8">No tickets sold yet.</p>}
            {ticketsPage.last_page > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
                <span className="text-xs text-muted-foreground">Page {ticketsPage.current_page} of {ticketsPage.last_page}</span>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" disabled={ticketsPage.current_page <= 1} onClick={() => loadTickets(ticketsPage.current_page - 1)}>Previous</Button>
                  <Button variant="outline" size="sm" disabled={ticketsPage.current_page >= ticketsPage.last_page} onClick={() => loadTickets(ticketsPage.current_page + 1)}>Next</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={!!deletePartnerCodeTarget}
        onOpenChange={(open) => !open && setDeletePartnerCodeTarget(null)}
        title="Delete this partnership code?"
        description={deletePartnerCodeTarget ? `"${deletePartnerCodeTarget.code}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeletePartnerCode}
      />

      <ConfirmDialog
        open={!!deleteCouponTarget}
        onOpenChange={(open) => !open && setDeleteCouponTarget(null)}
        title="Delete this coupon?"
        description={deleteCouponTarget ? `"${deleteCouponTarget.code}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeleteCoupon}
      />

      <ConfirmDialog
        open={!!deleteTicketTarget}
        onOpenChange={(open) => !open && setDeleteTicketTarget(null)}
        title="Delete this ticket?"
        description={`This cannot be undone.${deleteTicketTarget?.code ? ` (${deleteTicketTarget.code})` : ''}`}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeleteTicket}
      />

      <ConfirmDialog
        open={!!deleteVariationTarget}
        onOpenChange={(open) => !open && setDeleteVariationTarget(null)}
        title="Delete this ticket variation?"
        description={deleteVariationTarget ? `"${deleteVariationTarget.name}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeleteVariation}
      />

      <ConfirmDialog
        open={confirmingUnpublish}
        onOpenChange={setConfirmingUnpublish}
        title="Unpublish this event?"
        description="It disappears from Explore, search and its link, and ticket sales stop. Tickets already sold stay valid and nothing is deleted - you can publish it again any time."
        confirmLabel="Unpublish"
        onConfirm={() => setPublished(false)}
        loading={publishBusy}
      />
      <ConfirmDialog
        open={confirmingDeleteEvent}
        onOpenChange={setConfirmingDeleteEvent}
        title="Delete this event?"
        description="This cannot be undone and will remove all its ticket types and coupons."
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={confirmDeleteEvent}
      />
    </DashboardShell>
  );
}
