import api from './api';

export type WalletKind = 'main' | 'donations';

export interface WalletFigures {
  balance: number;
  total_earned: number;
  total_withdrawn: number;
  pending_withdrawals: number;
  // Owed back after a reversal took money already withdrawn; blocks payouts.
  debt: number;
}

/** Top-level figures are the main wallet; donations have their own. */
export interface WalletSummary extends WalletFigures {
  donations?: WalletFigures & {
    total_donated: number; // what donors gave
    total_fees: number; // Spotlight's cut
    fee_percentage: number;
  };
}

export interface Withdrawal {
  id: number;
  wallet?: WalletKind;
  amount: number;
  fee_amount: number;
  payable_amount: number;
  bank_name: string | null;
  bank_code: string | null;
  account_number: string | null;
  account_name: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  admin_notes: string | null;
  auto_processed: boolean;
  created_at: string;
  user?: { id: number; name: string; email: string };
}

export interface GatewayBalances {
  balance: number | null; // Paystack (payouts are sent from it)
  paystack: number | null;
  flutterwave: { available: number; ledger: number } | null; // NGN
  stripe: { available: number; pending: number } | null; // USD
}

export interface Bank {
  name: string;
  code: string;
}

export const wallet = {
  async summary(): Promise<WalletSummary> {
    const { data } = await api.get('/organizer/wallet');
    return data;
  },

  async earnings(page = 1, walletKind?: WalletKind) {
    const { data } = await api.get('/organizer/wallet/earnings', { params: { page, wallet: walletKind } });
    return data;
  },

  async withdrawals(page = 1, walletKind?: WalletKind) {
    const { data } = await api.get('/organizer/wallet/withdrawals', { params: { page, wallet: walletKind } });
    return data;
  },

  async getBanks(): Promise<Bank[]> {
    const { data } = await api.get('/banks');
    return data;
  },

  async resolveAccount(accountNumber: string, bankCode: string) {
    const { data } = await api.post('/organizer/wallet/resolve-account', { account_number: accountNumber, bank_code: bankCode });
    return data as { account_name: string; account_number: string };
  },

  async requestWithdrawal(payload: { amount: number; wallet?: WalletKind; bank_name: string; bank_code: string; account_number: string; account_name: string }) {
    const { data } = await api.post('/organizer/wallet/withdrawals', payload);
    return data as Withdrawal;
  },

  async adminList(status?: string) {
    const { data } = await api.get('/admin/withdrawals', { params: { status } });
    return data;
  },

  async adminApprove(id: number) {
    const { data } = await api.post(`/admin/withdrawals/${id}/approve`);
    return data;
  },

  async adminMarkPaid(id: number) {
    const { data } = await api.post(`/admin/withdrawals/${id}/paid`);
    return data;
  },

  async adminReject(id: number, reason: string) {
    const { data } = await api.post(`/admin/withdrawals/${id}/reject`, { reason });
    return data;
  },

  async adminPayViaPaystack(id: number) {
    const { data } = await api.post(`/admin/withdrawals/${id}/pay-via-paystack`);
    return data as Withdrawal;
  },

  /** Each gateway account's balance; null = not configured or unreachable. */
  async adminPayoutBalance() {
    const { data } = await api.get('/admin/withdrawals-payout-balance');
    return data as GatewayBalances;
  },

  async adminOrganizerOverview(userId: number) {
    const { data } = await api.get(`/admin/organizers/${userId}/overview`);
    return data as WalletSummary & {
      donations_balance?: number;
      organizer: { id: number; name: string; email: string; phone: string | null; kyc_status: string | null; is_verified: boolean };
      events_count: number;
      recent_withdrawals: Withdrawal[];
    };
  },
};
