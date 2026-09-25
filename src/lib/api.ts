const configuredApiUrl = import.meta.env?.VITE_API_URL
const fallbackApiUrl = import.meta.env?.DEV
  ? 'http://localhost:4000/api'
  : '/api'
const API_BASE_URL = (configuredApiUrl || fallbackApiUrl).replace(/\/+$/, '')

export interface ApiResponse<T> {
  success: boolean
  data?: T
  count?: number
  totalCount?: number
  limit?: number
  message?: string
}

export interface TrustStatusApiRecord {
  success: boolean
  network: string
  status: string
  blockchain: string
  database: string
  blocks: number
  transactions: number
  confirmedTransactions: number
  latestBlock: {
    blockNumber: number
    blockHash: string
    timestamp: string
  } | null
}

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_STATUS_UPDATED'
  | BaggageEventType
  | 'FLIGHT_DELAYED'
  | 'FLIGHT_CANCELLED'
  | 'INSURANCE_CLAIM_CREATED'
  | 'REFUND_INITIATED'
  | 'REFUND_COMPLETED'

export interface NotificationApiRecord {
  notificationId: string
  type: NotificationType
  title: string
  message: string
  severity: 'INFO' | 'WARNING' | 'SUCCESS'
  read: boolean
  metadata: Record<string, unknown>
  createdAt: string
  updatedAt: string
  traveler: { travelerId: string; name: string } | null
  booking: {
    bookingId: string
    type: ApiBookingType
    status: ApiBookingStatus
    traveler: { travelerId: string; name: string }
  } | null
}

export interface BlockchainTransactionBase {
  transactionId: string
  type: string
  entityType: string
  entityId: string
  payload: string
  hash: string
  status: string
  createdAt: string
  blockNumber: number | null
  blockHash: string | null
}

export interface BlockchainBlockSummary {
  blockNumber: number
  blockHash: string
  previousHash: string
  timestamp: string
  nonce: number
  createdAt: string
}

export interface BlockchainBlockRecord extends BlockchainBlockSummary {
  transactions: BlockchainTransactionBase[]
}

export interface BlockchainTransactionRecord extends BlockchainTransactionBase {
  block: BlockchainBlockSummary | null
}

export type TravelerVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED'
export type TravelerTravelStatus = 'UPCOMING' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED'
export type ApiBookingType = 'FLIGHT' | 'HOTEL'
export type ApiBookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'REFUND_PENDING' | 'REFUNDED'
export type BaggageStatus = 'CHECKED_IN' | 'SECURITY_SCREENING' | 'LOADED' | 'IN_TRANSIT' | 'ARRIVED' | 'DELIVERED' | 'DELAYED'
export type BaggageEventType =
  | 'BAGGAGE_CHECKED_IN'
  | 'BAGGAGE_SECURITY_SCREENING'
  | 'BAGGAGE_LOADED'
  | 'BAGGAGE_IN_TRANSIT'
  | 'BAGGAGE_ARRIVED'
  | 'BAGGAGE_DELIVERED'
  | 'BAGGAGE_DELAYED'

/** Public traveler response. Prisma's internal `id` is never part of this contract. */
export interface TravelerApiRecord {
  travelerId: string
  name: string
  email: string
  phone: string
  nationality: string | null
  dateOfBirth: string | null
  verificationStatus: TravelerVerificationStatus
  travelStatus: TravelerTravelStatus
  trustScore: number
  totalTrips: number
  completedTrips: number
  cancelledTrips: number
  createdAt: string
  updatedAt: string
}

export interface BookingApiRecord {
  bookingId: string
  pnr: string
  /** Public traveler identifier, never the internal Prisma foreign key. */
  travelerId: string
  type: ApiBookingType
  status: ApiBookingStatus
  provider: string
  origin: string | null
  destination: string | null
  travelDate: string | null
  amount: number
  currency: string
  details: string | null
  blockchainHash: string | null
  createdAt: string
  updatedAt: string
  traveler: Pick<TravelerApiRecord, 'travelerId' | 'name' | 'email'>
}

export interface CreateTravelerInput {
  travelerId: string
  name: string
  email: string
  phone: string
  nationality?: string
  dateOfBirth?: string
  verificationStatus?: TravelerVerificationStatus
  travelStatus?: TravelerTravelStatus
  trustScore?: number
}

export interface CreateBookingInput {
  bookingId: string
  pnr: string
  travelerId: string
  type: ApiBookingType
  provider: string
  origin?: string
  destination?: string
  travelDate?: string
  amount: number
  currency?: string
  details?: string
}

export interface BookingCreationReceipt {
  transactionId: string
  transactionHash: string
  blockNumber: number
  blockHash: string
}

export interface TravelEventPayload {
  eventId: string
  baggageTagId?: string | null
  bookingId: string
  travelerId: string
  previousStatus?: BaggageStatus | null
  currentStatus?: BaggageStatus
  description?: string | null
  source?: 'TRUSTTRAVEL_PROTOTYPE_SIMULATION'
  delayMinutes?: number
}

export interface TravelEventApiRecord {
  eventId: string
  type: BaggageEventType | string
  entityType: string
  entityId: string
  bookingId: string | null
  baggageTagId: string | null
  payload: TravelEventPayload
  transactionId: string
  blockchainHash: string
  transactionStatus: string
  timestamp: string
}

export interface BaggageApiRecord {
  tagId: string
  bookingId: string
  travelerId: string
  status: BaggageStatus
  resumeStatus: BaggageStatus | null
  description: string | null
  createdAt: string
  updatedAt: string
  booking: BookingApiRecord
  traveler: Pick<TravelerApiRecord, 'travelerId' | 'name' | 'email'>
  events: TravelEventApiRecord[]
}

export interface CreateBaggageInput {
  bookingId: string
  description?: string
}

export interface CreateBaggageTravelEventInput {
  type: BaggageEventType
  entityType: 'BAGGAGE'
  entityId: string
  payload: { description?: string }
}

export type CreateTravelEventInput = CreateBaggageTravelEventInput
  | { type: 'FLIGHT_CANCELLED'; entityType: 'BOOKING'; entityId: string; idempotencyKey?: string; payload: { source: 'TRUSTTRAVEL_PROTOTYPE_SIMULATION' } }
  | { type: 'FLIGHT_DELAYED'; entityType: 'BOOKING'; entityId: string; idempotencyKey?: string; payload: { source: 'TRUSTTRAVEL_PROTOTYPE_SIMULATION'; delayMinutes: number } }

export interface PrototypeEligibilityApiRecord {
  eligible: boolean
  status: 'ELIGIBLE' | 'REJECTED'
  reason: string
  triggerType: string
  compensationAmount: number | null
  currency: string
  existingClaim: InsuranceClaimApiRecord | null
}

export interface InsuranceClaimApiRecord {
  claimId: string
  bookingId: string
  triggerEventId: string
  triggerType: string
  eligibilityStatus: 'ELIGIBLE' | 'REJECTED'
  compensationAmount: number
  currency: string
  status: 'COMPLETED' | 'PROCESSING' | 'REJECTED'
  claimCreatedTransactionId: string
  claimCreatedHash: string
  refundInitiatedTransactionId: string
  refundInitiatedHash: string
  refundCompletedTransactionId: string
  refundCompletedHash: string
  createdAt: string
  updatedAt: string
  triggerEvent: TravelEventApiRecord
}

export interface EvaluateInsuranceInput {
  bookingId: string
  triggerEventId: string
}

export interface PrototypeCompensationRulesApiRecord {
  flightCancellation: { triggerType: string; description: string; maximumCompensation: number }
  baggageDelay: { triggerType: string; description: string; compensation: number }
  flightDelay: { triggerType: string; description: string; minimumDelayMinutes: number; compensation: number }
}

export interface BlockchainReceipt {
  transactionId: string
  transactionHash: string
  blockNumber: number
  blockHash: string
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    })
  } catch (cause) {
    if (cause instanceof TypeError) {
      throw new Error('TrustTravel API is unavailable. Check that the backend is running and VITE_API_URL is configured correctly.')
    }
    throw cause
  }

  let result: unknown
  try {
    result = await response.json()
  } catch {
    throw new Error('TrustTravel API returned an invalid response. Check that the backend is running and VITE_API_URL points to the API.')
  }
  if (!response.ok) {
    const message =
      isApiError(result) ? result.message : `API request failed (${response.status})`
    throw new Error(message)
  }
  if (isApiError(result) && result.success === false) {
    throw new Error(result.message)
  }

  if (typeof window !== 'undefined' && ['POST', 'PATCH'].includes((options.method ?? 'GET').toUpperCase())) {
    window.dispatchEvent(new Event('trusttravel:notifications-changed'))
  }

  return result as T
}

function isApiError(value: unknown): value is { success?: boolean; message: string } {
  return typeof value === 'object' && value !== null && 'message' in value
    && typeof value.message === 'string'
}

export const api = {
  health: () => request<{ success: boolean; service: string; status: string; database: string; timestamp: string }>('/health'),
  trustStatus: () => request<TrustStatusApiRecord>('/trust/status'),

  travelers: {
    getAll: () => request<ApiResponse<TravelerApiRecord[]>>('/travelers'),
    getById: (travelerId: string) => request<ApiResponse<TravelerApiRecord>>(`/travelers/${encodeURIComponent(travelerId)}`),
    create: (traveler: CreateTravelerInput) => request<ApiResponse<TravelerApiRecord>>('/travelers', {
      method: 'POST',
      body: JSON.stringify(traveler),
    }),
    update: (travelerId: string, traveler: Partial<Omit<CreateTravelerInput, 'travelerId'>>) => request<ApiResponse<TravelerApiRecord>>(`/travelers/${encodeURIComponent(travelerId)}`, {
      method: 'PATCH',
      body: JSON.stringify(traveler),
    }),
  },

  bookings: {
    getAll: () => request<ApiResponse<BookingApiRecord[]>>('/bookings'),
    getById: (bookingId: string) => request<ApiResponse<BookingApiRecord>>(`/bookings/${encodeURIComponent(bookingId)}`),
    create: (booking: CreateBookingInput) => request<ApiResponse<BookingApiRecord> & { blockchain?: BookingCreationReceipt }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(booking),
    }),
    updateStatus: (bookingId: string, status: ApiBookingStatus) => request<ApiResponse<BookingApiRecord>>(`/bookings/${encodeURIComponent(bookingId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
    delete: (bookingId: string) => request<ApiResponse<BookingApiRecord>>(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    }),
  },

  baggage: {
    getAll: () => request<ApiResponse<BaggageApiRecord[]>>('/baggage'),
    getByTagId: (tagId: string) => request<ApiResponse<BaggageApiRecord>>(`/baggage/${encodeURIComponent(tagId)}`),
    create: (input: CreateBaggageInput) => request<ApiResponse<BaggageApiRecord> & { blockchain?: BlockchainReceipt }>('/baggage', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  },

  travelEvents: {
    getAll: (filter?: { entityType: string; entityId: string }) => {
      const query = filter
        ? `?entityType=${encodeURIComponent(filter.entityType)}&entityId=${encodeURIComponent(filter.entityId)}`
        : ''
      return request<ApiResponse<TravelEventApiRecord[]>>(`/travel-events${query}`)
    },
    create: (input: CreateTravelEventInput) => request<ApiResponse<{
      event: TravelEventApiRecord
      baggage?: BaggageApiRecord
      blockchain?: BlockchainReceipt
    }> & { duplicate?: boolean }>('/travel-events', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  },

  insurance: {
    rules: () => request<ApiResponse<PrototypeCompensationRulesApiRecord>>('/insurance/rules'),
    claims: (bookingId?: string) => request<ApiResponse<InsuranceClaimApiRecord[]>>(
      bookingId ? `/insurance/claims?bookingId=${encodeURIComponent(bookingId)}` : '/insurance/claims',
    ),
    evaluate: (input: EvaluateInsuranceInput) => request<ApiResponse<PrototypeEligibilityApiRecord>>('/insurance/evaluate', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
    createClaim: (input: EvaluateInsuranceInput) => request<ApiResponse<InsuranceClaimApiRecord> & { duplicate?: boolean }>('/insurance/claims', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  },

  blockchain: {
    blocks: (limit = 100) => request<ApiResponse<BlockchainBlockRecord[]>>(`/blockchain/blocks?limit=${encodeURIComponent(limit)}`),
    transactions: (limit = 100) => request<ApiResponse<BlockchainTransactionRecord[]>>(`/blockchain/transactions?limit=${encodeURIComponent(limit)}`),
    transactionById: (transactionId: string) => request<ApiResponse<BlockchainTransactionRecord>>(`/blockchain/transactions/${encodeURIComponent(transactionId)}`),
  },

  notifications: {
    getAll: (travelerId?: string) => request<ApiResponse<NotificationApiRecord[]>>(
      travelerId ? `/notifications?travelerId=${encodeURIComponent(travelerId)}` : '/notifications',
    ),
    unreadCount: () => request<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count'),
    markRead: (notificationId: string) => request<ApiResponse<NotificationApiRecord>>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'PATCH' },
    ),
    markAllRead: () => request<ApiResponse<{ updatedCount: number; unreadCount: number }>>(
      '/notifications/read-all',
      { method: 'PATCH', body: JSON.stringify({}) },
    ),
  },
}
