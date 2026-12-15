import { Deal, Payment } from '../types/crm';

export interface CommissionBreakdown {
  grossCommission: number;
  agentCommission: number;
  secondaryAgentCommission: number;
  agencyNetShare: number;
  reconciled: boolean;
}

export function calculateCommissionBreakdown(params: {
  finalPrice: number;
  commissionType: 'Percentage' | 'Fixed';
  commissionRatePercent: number;
  fixedCommissionAmount: number;
  agentSplitPercent: number;
  secondaryAgentSplitPercent?: number;
}): CommissionBreakdown {
  const {
    finalPrice,
    commissionType,
    commissionRatePercent,
    fixedCommissionAmount,
    agentSplitPercent,
    secondaryAgentSplitPercent = 0,
  } = params;

  const grossCommission =
    commissionType === 'Fixed'
      ? Math.max(0, Math.round(fixedCommissionAmount))
      : Math.max(0, Math.round((finalPrice * commissionRatePercent) / 100));

  const clampedPrimary = Math.min(100, Math.max(0, agentSplitPercent));
  const clampedSecondary = Math.min(100 - clampedPrimary, Math.max(0, secondaryAgentSplitPercent));

  const agentCommission = Math.round((grossCommission * clampedPrimary) / 100);
  const secondaryAgentCommission = Math.round((grossCommission * clampedSecondary) / 100);
  const agencyNetShare = grossCommission - agentCommission - secondaryAgentCommission;

  return {
    grossCommission,
    agentCommission,
    secondaryAgentCommission,
    agencyNetShare,
    reconciled: agentCommission + secondaryAgentCommission + agencyNetShare === grossCommission,
  };
}

export function calculateDealPaidAndRemaining(deal: Deal, payments: Payment[]): {
  totalPaid: number;
  approvedPaid: number;
  pendingApproval: number;
  remainingBalance: number;
} {
  const dealPayments = payments.filter(
    (p) => p.dealId === deal.id && p.type !== 'Commission Receipt' && p.status !== 'Reversed'
  );
  const approvedPaid = dealPayments
    .filter((p) => p.status === 'Approved')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingApproval = dealPayments
    .filter((p) => p.status === 'Pending Approval')
    .reduce((sum, p) => sum + p.amount, 0);

  const price = deal.finalAgreedPrice > 0 ? deal.finalAgreedPrice : deal.askingPrice;
  const remainingBalance = Math.max(0, price - approvedPaid);

  return {
    totalPaid: approvedPaid + pendingApproval,
    approvedPaid,
    pendingApproval,
    remainingBalance,
  };
}
