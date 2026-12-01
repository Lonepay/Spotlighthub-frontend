'use client';

import { useState, useEffect, useMemo } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/AuthProvider';
import { StatCard } from '@/components/dashboard/StatCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { wallet, WalletSummary, WalletFigures, WalletKind, Withdrawal, Bank } from '@/lib/wallet';
import { NairaSign } from '@/components/icons/NairaSign';
import { TrendingUp, Clock, Send, CheckCircle2, HeartHandshake, Wallet as WalletIcon, Loader2 } from 'lucide-react';

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG')}`;

export default function OrganizerWalletPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [active, setActive] = useState<WalletKind>('main');
  const [earnings, setEarnings] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankFilter, setBankFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [resolvedName, setResolvedName] = useState('');
  const [form, setForm] = useState({ amount: '', bank_code: '', account_number: '' });

  const loadSummary = async () => setSummary(await wallet.summary());

  const loadLists = async (kind: WalletKind) => {
    const [e, w] = await Promise.all([wallet.earnings(1, kind), wallet.withdrawals(1, kind)]);
    setEarnings(e.data || e);
    setWithdrawals(w.data || w);
  };

  useEffect(() => {
    Promise.all([loadSummary(), wallet.getBanks().then(setBanks).catch(() => setBanks([]))]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLists(active).catch(() => {});
  }, [active]);

  // Look the account up as soon as it's a full 10-digit NUBAN at a chosen bank.
  useEffect(() => {
    setResolvedName('');
    setError('');
    if (!form.bank_code || form.account_number.length !== 10) return;
    let cancelled = false;
    setVerifying(true);
    wallet.resolveAccount(form.account_number, form.bank_code)
      .then((r) => !cancelled && setResolvedName(r.account_name))
      .catch((err: any) => !cancelled && setError(err.response?.data?.message || 'Could not verify this account'))
      .finally(() => !cancelled && setVerifying(false));
    return () => {
      cancelled = true;
    };
  }, [form.bank_code, form.account_number]);

  const shownBanks = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    return q ? banks.filter((b) => b.name.toLowerCase().includes(q) || b.code === form.bank_code) : banks;
  }, [banks, bankFilter, form.bank_code]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!resolvedName) {
      setError('Enter a 10-digit account number and pick the bank, so we can confirm the account name.');
      return;
    }
    setRequesting(true);
    try {
      const bankName = banks.find((b) => b.code === form.bank_code)?.name || form.bank_code;
      await wallet.requestWithdrawal({ amount: Number(form.amount), wallet: active, bank_name: bankName, bank_code: form.bank_code, account_number: form.account_number, account_name: resolvedName });
      setForm({ amount: '', bank_code: '', account_number: '' });
      setResolvedName('');
      setShowForm(false);
      await Promise.all([loadSummary(), loadLists(active)]);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to request withdrawal');
    } finally {
      setRequesting(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'paid') return <Badge variant="default">Paid</Badge>;
    if (status === 'approved') return <Badge variant="secondary">Approved</Badge>;
    if (status === 'rejected') return <Badge variant="destructive">Rejected</Badge>;
    return <Badge variant="outline" className="text-amber-600 border-amber-300">Pending</Badge>;
  };

  if (loading || !summary) {
    return (
      <DashboardShell title="Wallet">
        <p className="text-muted-foreground">Loading...</p>
      </DashboardShell>
    );
  }

  const donations = summary.donations;
  // Vendors don't take donations; only show that wallet if it has ever held money.
  const showDonations = !!donations && (user?.role !== 'vendor' || donations.total_earned !== 0);
  const figures: WalletFigures = active === 'donations' && donations ? donations : summary;

  return (
    <DashboardShell title="Wallet" description="Your earnings and withdrawal history">
      <div className="space-y-6">
        {/* The two wallets: sales money and donations, withdrawn separately. */}
        {showDonations && <div className="grid sm:grid-cols-2 gap-4">
          <WalletChoice
            icon={WalletIcon}
            title="Main wallet"
            balance={summary.balance}
            note="Ticket sales, shop orders and commissions"
            selected={active === 'main'}
            onSelect={() => setActive('main')}
          />
          <WalletChoice
            icon={HeartHandshake}
            title="Donations wallet"
            balance={donations?.balance ?? 0}
            note={donations
              ? `${naira(donations.total_donated)} donated, less Spotlight's ${donations.fee_percentage}% (${naira(donations.total_fees)})`
              : 'Support from your audience, less the donation fee'}
            selected={active === 'donations'}
            onSelect={() => setActive('donations')}
          />
        </div>}

        {figures.debt > 0 && (
          <div className="border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <p className="font-semibold text-destructive">You owe {naira(figures.debt)}{active === 'donations' ? ' on donations' : ''}</p>
            <p className="text-muted-foreground">Money was taken back after it had already been withdrawn (a reversed order or an adjustment; see the entry below). New earnings clear this first; withdrawals are paused until it&apos;s covered. Contact support with any questions.</p>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={NairaSign} label="Available Balance" value={naira(figures.balance)} />
          <StatCard icon={TrendingUp} label={active === 'donations' ? 'Total Received' : 'Total Earned'} value={naira(figures.total_earned)} />
          <StatCard icon={Send} label="Total Withdrawn" value={naira(figures.total_withdrawn)} />
          <StatCard icon={Clock} label="Pending Withdrawals" value={naira(figures.pending_withdrawals)} />
        </div>

        <Card className="shadow-none">
          <CardContent className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display font-bold text-lg">Withdraw from {active === 'donations' ? 'donations' : 'main wallet'}</h2>
              <Button onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : 'New Withdrawal'}</Button>
            </div>

            {showForm && (
              <form onSubmit={handleRequest} className="space-y-4 p-4 rounded-xl border border-border bg-muted/30">
                {error && <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm">{error}</div>}
                {banks.length === 0 && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-700 dark:text-amber-400 text-sm">
                    The bank list couldn&apos;t be loaded from Paystack right now. Refresh the page in a moment; if it keeps happening, contact support.
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="wd-amount">Amount (₦)</Label>
                    <Input id="wd-amount" type="number" required min={1} max={figures.balance} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={`Max ${naira(figures.balance)}`} />
                  </div>
                  <div>
                    <Label htmlFor="wd-bank">Bank (Nigerian, NGN accounts)</Label>
                    {banks.length > 12 && (
                      <Input className="mb-2" value={bankFilter} onChange={(e) => setBankFilter(e.target.value)} placeholder="Search banks" aria-label="Search banks" />
                    )}
                    <select
                      id="wd-bank"
                      required
                      className="w-full h-10 rounded-none border border-input bg-background px-3 text-sm"
                      value={form.bank_code}
                      onChange={(e) => setForm({ ...form, bank_code: e.target.value })}
                    >
                      <option value="">Select bank...</option>
                      {shownBanks.map((b) => (
                        <option key={b.code} value={b.code}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="wd-acct-num">Account number</Label>
                    <Input
                      id="wd-acct-num"
                      required
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={10}
                      placeholder="10-digit NUBAN"
                      value={form.account_number}
                      onChange={(e) => setForm({ ...form, account_number: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    />
                    {verifying && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-2"><Loader2 className="w-4 h-4 animate-spin" /> Checking with the bank…</p>
                    )}
                    {resolvedName && (
                      <p className="text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mt-2">
                        <CheckCircle2 className="w-4 h-4" /> {resolvedName}
                      </p>
                    )}
                  </div>
                </div>
                <Button type="submit" disabled={requesting || !resolvedName}>{requesting ? 'Submitting...' : 'Submit Request'}</Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="p-6">
            <h2 className="font-display font-bold text-lg mb-4">Withdrawal History</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Bank</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-semibold">{naira(w.amount)}</TableCell>
                    <TableCell className="text-muted-foreground">{w.bank_name} · {w.account_number}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{statusBadge(w.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {withdrawals.length === 0 && <p className="text-muted-foreground text-center py-8">No withdrawals yet.</p>}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="p-6">
            <h2 className="font-display font-bold text-lg mb-4">{active === 'donations' ? 'Donations Received' : 'Recent Earnings'}</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>{active === 'donations' ? 'Donated' : 'Gross'}</TableHead>
                  <TableHead>{active === 'donations' ? 'Spotlight fee' : 'Commission'}</TableHead>
                  <TableHead>{active === 'donations' ? 'You receive' : 'Net'}</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {earnings.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-muted-foreground">{e.description}</TableCell>
                    <TableCell>{naira(e.gross_amount)}</TableCell>
                    <TableCell className="text-muted-foreground">{naira(e.commission_amount)}</TableCell>
                    {/* Debits (reversals, admin debits, promoter commission) show in red with a minus. */}
                    <TableCell className={`font-semibold ${Number(e.amount) < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {Number(e.amount) < 0 ? '−' : ''}{naira(Math.abs(Number(e.amount)))}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(e.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {earnings.length === 0 && <p className="text-muted-foreground text-center py-8">{active === 'donations' ? 'No donations yet.' : 'No earnings yet.'}</p>}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

function WalletChoice({ icon: Icon, title, balance, note, selected, onSelect }: {
  icon: any;
  title: string;
  balance: number;
  note: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`text-left p-5 border rounded-[0.7rem] transition-colors ${selected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-muted/40'}`}
    >
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="w-4 h-4" /> {title}
      </div>
      <div className="font-display font-bold text-2xl mt-1 tabular-nums">{naira(balance)}</div>
      <p className="text-xs text-muted-foreground mt-1">{note}</p>
    </button>
  );
}
