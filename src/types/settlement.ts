export type SettleMember = {
  id: string;
  name: string;
  isCurrentUser: boolean;
  hasLeft: boolean;
  /** Added by name, without an account. */
  isGuest: boolean;
};

export type SettlementPeriod = {
  id: string;
  year: number;
  month: number;
  status: "open" | "finalized";
};

export type PeriodBalance = {
  periodId: string;
  memberId: string;
  /** Paid minus share owed. Negative means the member owes the group. */
  expenses: number;
  /** Settlements sent minus settlements received. */
  settled: number;
};

export type SettlementRecord = {
  id: string;
  settlementId: string;
  periodStatus: "open" | "finalized";
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  periodId: string;
  periodYear: number;
  periodMonth: number;
  note: string | null;
  /** YYYY-MM-DD, null for settlements recorded before dates were stored. */
  settledOn: string | null;
  isConfirmed: boolean;
  createdAt: string;
};

/** A payment the current member has to confirm, over one or more months. */
export type PaymentToConfirm = {
  settlementIds: string[];
  fromMemberId: string;
  amount: number;
  note: string | null;
  /** YYYY-MM-DD */
  date: string;
};

export type SettlementPageData = {
  currentUserMemberId: string;
  isAdmin: boolean;
  members: SettleMember[];
  periods: SettlementPeriod[];
  closedPeriods: SettlementPeriod[];
  balances: PeriodBalance[];
  settlements: SettlementRecord[];
};
