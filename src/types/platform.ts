export interface AssistantCitation {
  id: string;
  title: string;
  section: string;
  excerpt: string;
  sourceType: 'guideline' | 'sop' | 'policy';
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  citations?: AssistantCitation[];
}

export interface AssistantConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AssistantMessage[];
}

export type AnalyticsDateRange = '7d' | '30d' | '90d' | '12m';

export interface AnalyticsOverview {
  kpis: {
    totalRescuedKg: number;
    mealsRedistributed: number;
    avgMatchTimeMins: number;
    wasteReductionRatePct: number;
  };
  timeSeries: Array<{ label: string; rescuedKg: number; predictedSurplusKg: number; meals: number }>;
  categoryDistribution: Array<{ name: string; valueKg: number }>;
  donorPerformance: Array<{
    donorId: string;
    name: string;
    city: string;
    donationsCount: number;
    totalKg: number;
    safetyCompliancePct: number;
  }>;
  ngoPerformance: Array<{
    ngoId: string;
    name: string;
    city: string;
    claimsCompleted: number;
    totalKgReceived: number;
    avgTurnaroundMins: number;
  }>;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: 'claims' | 'safety' | 'pickups' | 'system';
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface AdminComplaint {
  id: string;
  reporterName: string;
  reporterRole: string;
  subject: string;
  description: string;
  relatedDonationId?: string;
  severity: 'low' | 'medium' | 'high';
  status: 'open' | 'investigating' | 'resolved';
  createdAt: string;
  resolutionNotes?: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  timestamp: string;
  outcome: 'success' | 'warning' | 'denied';
}
