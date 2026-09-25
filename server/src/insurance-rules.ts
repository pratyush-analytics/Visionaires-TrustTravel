export const PROTOTYPE_COMPENSATION_RULES = {
  flightCancellation: {
    triggerType: "FLIGHT_CANCELLED",
    description: "Eligible up to the booking amount, capped at the configured maximum.",
    maximumCompensation: 10000,
  },
  baggageDelay: {
    triggerType: "BAGGAGE_DELAYED",
    description: "Eligible for the configured fixed prototype amount.",
    compensation: 2500,
  },
  flightDelay: {
    triggerType: "FLIGHT_DELAYED",
    description: "Eligible when a recorded flight delay meets the configured threshold.",
    minimumDelayMinutes: 180,
    compensation: 1500,
  },
} as const

export interface PrototypeEvaluationInput {
  bookingType: string
  bookingAmount: number
  eventType: string
  delayMinutes?: number
  hasRelatedBaggage?: boolean
}

export interface PrototypeEvaluation {
  eligible: boolean
  reason: string
  compensationAmount: number | null
}

export function evaluatePrototypeCompensation(input: PrototypeEvaluationInput): PrototypeEvaluation {
  if (!Number.isFinite(input.bookingAmount) || input.bookingAmount <= 0) {
    return { eligible: false, reason: "The booking amount is unavailable or invalid.", compensationAmount: null }
  }

  if (input.eventType === PROTOTYPE_COMPENSATION_RULES.flightCancellation.triggerType) {
    if (input.bookingType !== "FLIGHT") {
      return { eligible: false, reason: "Flight cancellation rules apply only to flight bookings.", compensationAmount: null }
    }
    return {
      eligible: true,
      reason: "Eligible because FLIGHT_CANCELLED was recorded for this flight booking.",
      compensationAmount: Math.min(input.bookingAmount, PROTOTYPE_COMPENSATION_RULES.flightCancellation.maximumCompensation),
    }
  }

  if (input.eventType === PROTOTYPE_COMPENSATION_RULES.baggageDelay.triggerType) {
    if (input.bookingType !== "FLIGHT" || !input.hasRelatedBaggage) {
      return { eligible: false, reason: "BAGGAGE_DELAYED must be recorded for baggage linked to this flight booking.", compensationAmount: null }
    }
    return {
      eligible: true,
      reason: "Eligible because BAGGAGE_DELAYED was recorded for baggage linked to this booking.",
      compensationAmount: Math.min(input.bookingAmount, PROTOTYPE_COMPENSATION_RULES.baggageDelay.compensation),
    }
  }

  if (input.eventType === PROTOTYPE_COMPENSATION_RULES.flightDelay.triggerType) {
    if (input.bookingType !== "FLIGHT") {
      return { eligible: false, reason: "Flight delay rules apply only to flight bookings.", compensationAmount: null }
    }
    if (!Number.isInteger(input.delayMinutes) || (input.delayMinutes ?? 0) < PROTOTYPE_COMPENSATION_RULES.flightDelay.minimumDelayMinutes) {
      return {
        eligible: false,
        reason: `The recorded delay must be at least ${PROTOTYPE_COMPENSATION_RULES.flightDelay.minimumDelayMinutes} minutes under prototype rules.`,
        compensationAmount: null,
      }
    }
    return {
      eligible: true,
      reason: "Eligible because a qualifying FLIGHT_DELAYED event was recorded for this booking.",
      compensationAmount: Math.min(input.bookingAmount, PROTOTYPE_COMPENSATION_RULES.flightDelay.compensation),
    }
  }

  return { eligible: false, reason: "This event type is not supported by prototype compensation rules.", compensationAmount: null }
}
