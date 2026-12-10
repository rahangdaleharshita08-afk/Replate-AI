import {
  ActualVsPredictedPoint,
  AdminComplaint,
  AnalyticsDateRange,
  AnalyticsOverview,
  AppNotification,
  AssistantCitation,
  AssistantConversation,
  AssistantMessage,
  AuditLogEntry,
  AuthResponse,
  ClaimRequest,
  CreateDonationPayload,
  DistributionRecord,
  Donation,
  DonationStats,
  FoodSafetyRecord,
  LoginRequest,
  ModelMetricsSummary,
  NgoMatchRecommendation,
  NgoProfile,
  RegisterRequest,
  SafetyStatus,
  SurplusPredictionInput,
  SurplusPredictionResult,
  User,
  VerificationStatus,
  VolunteerTask,
  PickupTaskStatus,
} from '@/types';
import {
  MOCK_ACTUAL_VS_PREDICTED,
  MOCK_ANALYTICS,
  MOCK_CLAIMS,
  MOCK_COMPLAINTS,
  MOCK_AUDIT_LOGS,
  MOCK_CONVERSATIONS,
  MOCK_DISTRIBUTIONS,
  MOCK_DONATIONS,
  MOCK_MODEL_METRICS,
  MOCK_NGOS,
  MOCK_NOTIFICATIONS,
  MOCK_SAFETY_RECORDS,
  MOCK_USERS,
  MOCK_VOLUNTEER_TASKS,
} from './mockData';
import { assessStorageTemperature, isDonationExpired } from '@/utils/foodSafetyUtils';

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

// In-memory stateful store for the sandbox session
let usersStore: User[] = [...MOCK_USERS];
let donationsStore: Donation[] = [...MOCK_DONATIONS];
let ngosStore: NgoProfile[] = [...MOCK_NGOS];
let claimsStore: ClaimRequest[] = [...MOCK_CLAIMS];
let distributionsStore: DistributionRecord[] = [...MOCK_DISTRIBUTIONS];
let tasksStore: VolunteerTask[] = [...MOCK_VOLUNTEER_TASKS];
let safetyStore: FoodSafetyRecord[] = [...MOCK_SAFETY_RECORDS];
let conversationsStore: AssistantConversation[] = [...MOCK_CONVERSATIONS];
let notificationsStore: AppNotification[] = [...MOCK_NOTIFICATIONS];
let complaintsStore: AdminComplaint[] = [...MOCK_COMPLAINTS];
let auditLogsStore: AuditLogEntry[] = [...MOCK_AUDIT_LOGS];

function buildMockTokens() {
  return {
    accessToken: `mock-jwt-${Math.random().toString(36).slice(2)}`,
    refreshToken: `mock-refresh-${Math.random().toString(36).slice(2)}`,
    expiresAt: Date.now() + 2 * 60 * 60 * 1000, // 2 hours
    tokenType: 'Bearer' as const,
  };
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const x = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 10) / 10;
}

export const mockAdapter = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    await delay();
    const found = usersStore.find(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase().trim()
    );
    if (!found) {
      throw new Error('Invalid email or password. Try a sandbox account or register.');
    }
    if (!found.isActive) {
      throw new Error('This account has been suspended by an administrator.');
    }
    return { user: found, tokens: buildMockTokens() };
  },

  async register(payload: RegisterRequest): Promise<AuthResponse> {
    await delay(280);
    const exists = usersStore.some(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase().trim()
    );
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      organizationName: payload.organizationName || payload.name,
      phone: payload.phone,
      address: payload.address,
      city: payload.city,
      verificationStatus: 'pending',
      isActive: true,
      createdAt: new Date().toISOString(),
      ngoCapacityKg: payload.role === 'ngo' ? 150 : undefined,
      ngoCurrentLoadKg: payload.role === 'ngo' ? 0 : undefined,
      volunteerAvailability: payload.role === 'volunteer' ? 'available' : undefined,
    };
    usersStore = [newUser, ...usersStore];
    return { user: newUser, tokens: buildMockTokens() };
  },

  async getDonations(): Promise<Donation[]> {
    await delay(180);
    return [...donationsStore];
  },

  async getDonationById(id: string): Promise<Donation> {
    await delay(150);
    const found = donationsStore.find((d) => d.id === id);
    if (!found) throw new Error('Donation not found.');
    return { ...found };
  },

  async createDonation(payload: CreateDonationPayload, user: User): Promise<Donation> {
    await delay(260);
    const tempEval = assessStorageTemperature(payload.storageCondition, payload.storageTempC);
    const expired = isDonationExpired(payload.expiryDeadline);
    const id = `don-${Math.floor(200 + Math.random() * 799)}`;
    const nowIso = new Date().toISOString();

    const newDonation: Donation = {
      id,
      donorId: user.id,
      donorName: user.name,
      donorOrganization: user.organizationName || user.name,
      foodName: payload.foodName,
      category: payload.category,
      quantityKg: payload.quantityKg,
      servings: payload.servings,
      preparedAt: payload.preparedAt,
      expiryDeadline: payload.expiryDeadline,
      storageCondition: payload.storageCondition,
      storageTempC: payload.storageTempC,
      allergens: payload.allergens,
      pickupAddress: payload.pickupAddress,
      city: payload.city,
      coordinates: { lat: 37.788, lng: -122.404 },
      notes: payload.notes,
      imageUrl: payload.imageUrl,
      status: expired ? 'expired' : 'listed',
      safetyStatus: expired
        ? 'expired'
        : tempEval.withinRange
          ? 'pending'
          : 'flagged_unsafe',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    donationsStore = [newDonation, ...donationsStore];

    const safetyRecord: FoodSafetyRecord = {
      id: `saf-${id}`,
      donationId: id,
      foodName: payload.foodName,
      category: payload.category,
      preparedAt: payload.preparedAt,
      expiryDeadline: payload.expiryDeadline,
      storageCondition: payload.storageCondition,
      recordedTempC: payload.storageTempC,
      recommendedTempMinC: tempEval.minC,
      recommendedTempMaxC: tempEval.maxC,
      allergens: payload.allergens,
      status: newDonation.safetyStatus,
      checklist: [
        {
          id: 'chk-1',
          label: 'Time-Temperature Control Verified',
          description: `Target range: ${tempEval.recommendedRangeLabel}`,
          passed: tempEval.withinRange,
        },
        {
          id: 'chk-2',
          label: 'Tamper-Evident Food-Grade Packaging',
          description: 'Clean, sealed containers with batch timestamp.',
          passed: false,
        },
        {
          id: 'chk-3',
          label: 'Allergen Declaration Attached',
          description: 'Allergens clearly visible on exterior label.',
          passed: payload.allergens.length > 0,
        },
        {
          id: 'chk-4',
          label: 'Zero Cross-Contamination Risk',
          description: 'Separated from raw foods and chemicals.',
          passed: false,
        },
      ],
      inspectorNotes:
        tempEval.warningMessage || 'Created with donation; complete checklist before dispatch.',
      aiDisclaimer:
        'Important: RePlate AI surplus models estimate food volume only. AI predictions NEVER certify food safety—qualified human verification and temperature checks are mandatory.',
    };
    safetyStore = [safetyRecord, ...safetyStore];
    return newDonation;
  },

  async cancelDonation(id: string): Promise<Donation> {
    await delay(180);
    const idx = donationsStore.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Donation not found.');
    donationsStore[idx] = {
      ...donationsStore[idx],
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    };
    return donationsStore[idx];
  },

  async getDonorStats(donorId?: string): Promise<DonationStats> {
    await delay(180);
    const list = donorId ? donationsStore.filter((d) => d.donorId === donorId) : donationsStore;
    const activeListings = list.filter((d) =>
      ['listed', 'matched', 'claimed', 'pickup_scheduled', 'in_transit'].includes(d.status)
    ).length;
    const totalKg = list.reduce((acc, d) => acc + d.quantityKg, 0);
    const totalMeals = list.reduce((acc, d) => acc + d.servings, 0);

    return {
      totalDonations: list.length,
      totalKgRescued: totalKg,
      totalMealsServed: totalMeals,
      activeListings,
      co2AvoidedKg: Math.round(totalKg * 2.5),
      monthlyTrends: [
        { month: 'Jul', kgRescued: 180, meals: 450, donations: 7 },
        { month: 'Aug', kgRescued: 240, meals: 600, donations: 9 },
        { month: 'Sep', kgRescued: 295, meals: 740, donations: 11 },
        { month: 'Oct', kgRescued: 340, meals: 850, donations: 13 },
        { month: 'Nov', kgRescued: 410, meals: 1025, donations: 16 },
        { month: 'Dec', kgRescued: Math.max(144, totalKg), meals: Math.max(365, totalMeals), donations: list.length },
      ],
      categoryBreakdown: [
        { category: 'Cooked Meals', kg: 57, percentage: 36 },
        { category: 'Fresh Produce', kg: 58, percentage: 37 },
        { category: 'Bakery & Pastry', kg: 26, percentage: 16 },
        { category: 'Dairy & Chilled', kg: 18, percentage: 11 },
      ],
    };
  },

  async getNgos(): Promise<NgoProfile[]> {
    await delay(150);
    return [...ngosStore];
  },

  async getNgoMatchesForDonation(donationId: string): Promise<NgoMatchRecommendation[]> {
    await delay(220);
    const donation = donationsStore.find((d) => d.id === donationId) ?? donationsStore[0];
    if (!donation) return [];

    const existingClaims = claimsStore.filter((c) => c.donationId === donation.id);

    return ngosStore
      .map((ngo): NgoMatchRecommendation => {
        const distanceKm = haversineKm(donation.coordinates, ngo.coordinates);
        const availableCapacityKg = Math.max(0, ngo.dailyCapacityKg - ngo.currentLoadKg);
        const categoryCompatible = ngo.acceptedCategories.includes(donation.category);
        const deadlineCompatible = !isDonationExpired(donation.expiryDeadline);
        const capacityOk = availableCapacityKg >= donation.quantityKg;

        let score = 45;
        if (categoryCompatible) score += 25;
        if (capacityOk) score += 18;
        if (deadlineCompatible) score += 12;
        score = Math.max(15, Math.min(98, Math.round(score - distanceKm * 3)));

        const claim = existingClaims.find((c) => c.ngoId === ngo.id);
        const matchStatus: NgoMatchRecommendation['matchStatus'] =
          claim?.status === 'confirmed' || claim?.status === 'completed'
            ? 'confirmed_claim'
            : claim?.status === 'requested'
              ? 'claim_requested'
              : 'estimated_recommendation';

        const rationale: string[] = [
          categoryCompatible
            ? `Accepts ${donation.category.replace('_', ' ')}`
            : `Does not typically list ${donation.category.replace('_', ' ')}`,
          capacityOk
            ? `${availableCapacityKg} kg remaining capacity fits ${donation.quantityKg} kg load`
            : `Capacity tight (${availableCapacityKg} kg free vs ${donation.quantityKg} kg)`,
          `${distanceKm} km from donor pickup location`,
        ];

        return {
          ngo,
          donationId: donation.id,
          distanceKm,
          availableCapacityKg,
          categoryCompatible,
          deadlineCompatible,
          estimatedMatchScore: score,
          matchStatus,
          rationale,
        };
      })
      .sort((a, b) => b.estimatedMatchScore - a.estimatedMatchScore);
  },

  async claimDonation(donationId: string, ngoId: string): Promise<ClaimRequest> {
    await delay(240);
    const dIdx = donationsStore.findIndex((d) => d.id === donationId);
    const ngo = ngosStore.find((n) => n.id === ngoId) ?? ngosStore[0];
    if (dIdx === -1) throw new Error('Donation not found.');
    const donation = donationsStore[dIdx];
    if (donation.safetyStatus === 'expired' || donation.safetyStatus === 'flagged_unsafe') {
      throw new Error('Cannot claim expired or unsafe food. Safety clearance is required.');
    }

    donationsStore[dIdx] = {
      ...donation,
      status: 'claimed',
      matchedNgoId: ngo.id,
      matchedNgoName: ngo.name,
      assignedVolunteerId: 'usr-vol-1',
      assignedVolunteerName: 'Devon Brooks',
      updatedAt: new Date().toISOString(),
    };

    const claim: ClaimRequest = {
      id: `clm-${Date.now()}`,
      donationId: donation.id,
      foodName: donation.foodName,
      donorName: donation.donorOrganization,
      ngoId: ngo.id,
      ngoName: ngo.name,
      quantityKg: donation.quantityKg,
      servings: donation.servings,
      status: 'confirmed',
      requestedAt: new Date().toISOString(),
      pickupWindow: 'Within 90 mins',
      donationStatus: 'claimed',
      safetyStatus: donation.safetyStatus,
    };
    claimsStore = [claim, ...claimsStore];

    const newTask: VolunteerTask = {
      id: `tsk-${Date.now()}`,
      donationId: donation.id,
      foodName: donation.foodName,
      quantityKg: donation.quantityKg,
      servings: donation.servings,
      donorName: donation.donorOrganization,
      donorAddress: `${donation.pickupAddress}, ${donation.city}`,
      donorPhone: '+1 (415) 555-0142',
      ngoName: ngo.name,
      ngoAddress: ngo.address,
      ngoPhone: ngo.contactPhone,
      distanceKm: haversineKm(donation.coordinates, ngo.coordinates),
      scheduledPickupAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      expiryDeadline: donation.expiryDeadline,
      storageCondition: donation.storageCondition,
      requiredTempRangeC:
        donation.storageCondition === 'refrigerated'
          ? '0°C – 5°C'
          : donation.storageCondition === 'hot_held'
            ? '60°C+'
            : '10°C – 26°C',
      status: 'assigned',
    };
    tasksStore = [newTask, ...tasksStore];

    return claim;
  },

  async getNgoClaims(): Promise<ClaimRequest[]> {
    await delay(150);
    return [...claimsStore];
  },

  async getNgoDistributions(): Promise<DistributionRecord[]> {
    await delay(150);
    return [...distributionsStore];
  },

  async updateNgoCapacity(
    ngoId: string,
    updates: Pick<NgoProfile, 'dailyCapacityKg' | 'currentLoadKg' | 'pickupWindowStart' | 'pickupWindowEnd'>
  ): Promise<NgoProfile> {
    await delay(200);
    const idx = ngosStore.findIndex((n) => n.id === ngoId);
    const targetIdx = idx === -1 ? 0 : idx;
    ngosStore[targetIdx] = { ...ngosStore[targetIdx], ...updates };
    return ngosStore[targetIdx];
  },

  async getVolunteerTasks(): Promise<VolunteerTask[]> {
    await delay(160);
    return [...tasksStore];
  },

  async getVolunteerTaskById(taskId: string): Promise<VolunteerTask> {
    await delay(120);
    const found = tasksStore.find((t) => t.id === taskId);
    if (!found) throw new Error('Pickup task not found.');
    return { ...found };
  },

  async updateVolunteerTaskStatus(
    taskId: string,
    status: PickupTaskStatus,
    details?: { collectionNotes?: string; deliveryNotes?: string; recipientSignOff?: string; proofImageUrl?: string }
  ): Promise<VolunteerTask> {
    await delay(220);
    const idx = tasksStore.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error('Pickup task not found.');
    const nowIso = new Date().toISOString();
    const updated: VolunteerTask = {
      ...tasksStore[idx],
      status,
      ...(status === 'collected' ? { collectedAt: nowIso } : {}),
      ...(status === 'delivered' ? { deliveredAt: nowIso } : {}),
      ...details,
    };
    tasksStore[idx] = updated;

    // Sync linked donation status
    const dIdx = donationsStore.findIndex((d) => d.id === updated.donationId);
    if (dIdx !== -1) {
      donationsStore[dIdx] = {
        ...donationsStore[dIdx],
        status:
          status === 'collected' || status === 'en_route_to_ngo'
            ? 'in_transit'
            : status === 'delivered'
              ? 'delivered'
              : 'pickup_scheduled',
        updatedAt: nowIso,
      };
    }

    return updated;
  },

  async getSafetyRecords(): Promise<FoodSafetyRecord[]> {
    await delay(150);
    return [...safetyStore];
  },

  async updateSafetyRecord(
    donationId: string,
    updates: {
      checklist: FoodSafetyRecord['checklist'];
      recordedTempC: number;
      inspectorNotes: string;
      status: SafetyStatus;
      verifierName: string;
    }
  ): Promise<FoodSafetyRecord> {
    await delay(200);
    const idx = safetyStore.findIndex((s) => s.donationId === donationId);
    if (idx === -1) throw new Error('Safety record not found.');
    const expired = isDonationExpired(safetyStore[idx].expiryDeadline);
    const effectiveStatus: SafetyStatus = expired ? 'expired' : updates.status;

    safetyStore[idx] = {
      ...safetyStore[idx],
      checklist: updates.checklist,
      recordedTempC: updates.recordedTempC,
      inspectorNotes: updates.inspectorNotes,
      status: effectiveStatus,
      verifiedBy: updates.verifierName,
      verifiedAt: new Date().toISOString(),
    };

    const dIdx = donationsStore.findIndex((d) => d.id === donationId);
    if (dIdx !== -1) {
      donationsStore[dIdx] = {
        ...donationsStore[dIdx],
        safetyStatus: effectiveStatus,
        storageTempC: updates.recordedTempC,
        updatedAt: new Date().toISOString(),
      };
    }

    return safetyStore[idx];
  },

  async runSurplusPrediction(input: SurplusPredictionInput): Promise<SurplusPredictionResult> {
    await delay(280);
    const weatherFactor =
      input.weatherCondition === 'rainy'
        ? 1.18
        : input.weatherCondition === 'extreme_heat'
          ? 1.12
          : input.weatherCondition === 'cold'
            ? 1.05
            : 1.0;
    const weekendFactor = input.isWeekendOrHoliday ? 1.15 : 0.96;
    const eventFactor = input.specialEventActive ? 1.24 : 1.0;
    const coverComponent = input.expectedCovers * 0.085;
    const blended = (input.historicalAvgSurplusKg * 0.65 + coverComponent * 0.35) * weatherFactor * weekendFactor * eventFactor;
    const predictedKg = Math.round(blended * 10) / 10;
    const predictedServings = Math.round(predictedKg * 2.5);

    return {
      predictedSurplusKg: predictedKg,
      predictedServings,
      confidenceLowerKg: Math.max(1, Math.round(predictedKg * 0.84 * 10) / 10),
      confidenceUpperKg: Math.round(predictedKg * 1.16 * 10) / 10,
      recommendedAction:
        predictedKg >= 35
          ? 'Pre-notify Bay Area Harvest Kitchen and schedule an insulated van pickup 45 mins prior to service close.'
          : 'Schedule standard local NGO alert 30 mins prior to close.',
      generatedAt: new Date().toISOString(),
      sourceLabel: 'sample_baseline',
    };
  },

  async getModelMetrics(): Promise<{
    metrics: ModelMetricsSummary;
    series: ActualVsPredictedPoint[];
  }> {
    await delay(150);
    return { metrics: MOCK_MODEL_METRICS, series: MOCK_ACTUAL_VS_PREDICTED };
  },

  async getAnalytics(range: AnalyticsDateRange, categoryFilter: string): Promise<AnalyticsOverview> {
    await delay(200);
    const multiplier = range === '7d' ? 0.3 : range === '30d' ? 1 : range === '90d' ? 2.8 : 9.4;
    const catFactor = categoryFilter === 'all' ? 1 : 0.38;
    const scale = multiplier * catFactor;

    return {
      kpis: {
        totalRescuedKg: Math.round(MOCK_ANALYTICS.kpis.totalRescuedKg * scale),
        mealsRedistributed: Math.round(MOCK_ANALYTICS.kpis.mealsRedistributed * scale),
        avgMatchTimeMins: MOCK_ANALYTICS.kpis.avgMatchTimeMins,
        wasteReductionRatePct: MOCK_ANALYTICS.kpis.wasteReductionRatePct,
      },
      timeSeries: MOCK_ANALYTICS.timeSeries.map((pt) => ({
        ...pt,
        rescuedKg: Math.round(pt.rescuedKg * scale),
        predictedSurplusKg: Math.round(pt.predictedSurplusKg * scale),
        meals: Math.round(pt.meals * scale),
      })),
      categoryDistribution:
        categoryFilter === 'all'
          ? MOCK_ANALYTICS.categoryDistribution
          : MOCK_ANALYTICS.categoryDistribution.filter((c) =>
              c.name.toLowerCase().includes(categoryFilter.replace('_', ' ').split(' ')[0])
            ),
      donorPerformance: MOCK_ANALYTICS.donorPerformance,
      ngoPerformance: MOCK_ANALYTICS.ngoPerformance,
    };
  },

  async getConversations(): Promise<AssistantConversation[]> {
    await delay(140);
    return [...conversationsStore];
  },

  async sendAssistantMessage(conversationId: string, prompt: string): Promise<AssistantConversation> {
    await delay(420);
    const lower = prompt.toLowerCase();
    let answer =
      'Based on RePlate AI operational guidelines, coordinate pickup within 90 minutes for perishable items, verify storage temperatures with a calibrated probe, and attach allergen labels before NGO handoff.';
    let citations: AssistantCitation[] = [
      {
        id: `cit-${Date.now()}`,
        title: 'RePlate Standard Operating Procedures',
        section: 'Section 2.1 — Perishable Dispatch Window',
        excerpt: 'Perishable cooked donations should be matched and picked up within 90 minutes of listing.',
        sourceType: 'sop',
      },
    ];

    if (lower.includes('allergen') || lower.includes('label')) {
      answer =
        'All bulk and packaged donations must declare the major food allergens (milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soybeans, sesame) on every container along with the preparation timestamp and use-by deadline.';
      citations = [
        {
          id: `cit-${Date.now()}-a`,
          title: 'Food Donation Allergen & Labelling Guide',
          section: 'Section 4.1 — Mandatory Container Labels',
          excerpt: 'Donated prepared foods require legible ingredient/allergen flags and prep time.',
          sourceType: 'guideline',
        },
      ];
    } else if (lower.includes('predict') || lower.includes('surplus') || lower.includes('model')) {
      answer =
        'Surplus predictions combine historical kitchen surplus, expected covers, day-of-week seasonality, and weather/event signals. Note that ML predictions estimate volume only—they never replace human food safety verification.';
      citations = [
        {
          id: `cit-${Date.now()}-b`,
          title: 'RePlate AI Prediction & Governance Policy',
          section: 'Section 1.4 — AI Scope & Safety Boundary',
          excerpt: 'Forecasting models provide volume guidance only and are explicitly barred from certifying food safety.',
          sourceType: 'policy',
        },
      ];
    }

    const userMsg: AssistantMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };
    const botMsg: AssistantMessage = {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      content: `${answer} (Offline Sandbox Assistant response)`,
      createdAt: new Date().toISOString(),
      citations,
    };

    const idx = conversationsStore.findIndex((c) => c.id === conversationId);
    if (idx === -1) {
      const created: AssistantConversation = {
        id: conversationId,
        title: prompt.slice(0, 48),
        updatedAt: new Date().toISOString(),
        messages: [userMsg, botMsg],
      };
      conversationsStore = [created, ...conversationsStore];
      return created;
    }

    conversationsStore[idx] = {
      ...conversationsStore[idx],
      updatedAt: new Date().toISOString(),
      messages: [...conversationsStore[idx].messages, userMsg, botMsg],
    };
    return conversationsStore[idx];
  },

  async createConversation(title = 'New Conversation'): Promise<AssistantConversation> {
    await delay(100);
    const created: AssistantConversation = {
      id: `conv-${Date.now()}`,
      title,
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    conversationsStore = [created, ...conversationsStore];
    return created;
  },

  async deleteConversation(id: string): Promise<void> {
    await delay(100);
    conversationsStore = conversationsStore.filter((c) => c.id !== id);
  },

  async getNotifications(): Promise<AppNotification[]> {
    await delay(120);
    return [...notificationsStore];
  },

  async markNotificationRead(id: string): Promise<void> {
    notificationsStore = notificationsStore.map((n) => (n.id === id ? { ...n, isRead: true } : n));
  },

  async markAllNotificationsRead(): Promise<void> {
    notificationsStore = notificationsStore.map((n) => ({ ...n, isRead: true }));
  },

  async deleteNotification(id: string): Promise<void> {
    notificationsStore = notificationsStore.filter((n) => n.id !== id);
  },

  async getAdminOverview(): Promise<{
    users: User[];
    complaints: AdminComplaint[];
    auditLogs: AuditLogEntry[];
  }> {
    await delay(180);
    return {
      users: [...usersStore],
      complaints: [...complaintsStore],
      auditLogs: [...auditLogsStore],
    };
  },

  async updateUserVerification(userId: string, status: VerificationStatus): Promise<User> {
    await delay(160);
    const idx = usersStore.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    usersStore[idx] = { ...usersStore[idx], verificationStatus: status };
    auditLogsStore = [
      {
        id: `aud-${Date.now()}`,
        actorName: 'Elena Rostova',
        actorRole: 'admin',
        action: `USER_VERIFICATION_${status.toUpperCase()}`,
        target: usersStore[idx].organizationName || usersStore[idx].name,
        timestamp: new Date().toISOString(),
        outcome: status === 'verified' ? 'success' : 'warning',
      },
      ...auditLogsStore,
    ];
    return usersStore[idx];
  },

  async toggleUserActive(userId: string): Promise<User> {
    await delay(140);
    const idx = usersStore.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    usersStore[idx] = { ...usersStore[idx], isActive: !usersStore[idx].isActive };
    return usersStore[idx];
  },

  async resolveComplaint(complaintId: string, resolutionNotes: string): Promise<AdminComplaint> {
    await delay(160);
    const idx = complaintsStore.findIndex((c) => c.id === complaintId);
    if (idx === -1) throw new Error('Complaint not found.');
    complaintsStore[idx] = {
      ...complaintsStore[idx],
      status: 'resolved',
      resolutionNotes,
    };
    return complaintsStore[idx];
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    await delay(180);
    const idx = usersStore.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new Error('User not found.');
    }
    usersStore[idx] = { ...usersStore[idx], ...updates };
    return usersStore[idx];
  },
};
