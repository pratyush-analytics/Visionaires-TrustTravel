import crypto from "crypto";
import type { Prisma } from "../generated/prisma/client";

export type NotificationType =
  | "BOOKING_CONFIRMED"
  | "BOOKING_STATUS_UPDATED"
  | "BAGGAGE_CHECKED_IN"
  | "BAGGAGE_SECURITY_SCREENING"
  | "BAGGAGE_LOADED"
  | "BAGGAGE_IN_TRANSIT"
  | "BAGGAGE_ARRIVED"
  | "BAGGAGE_DELIVERED"
  | "BAGGAGE_DELAYED"
  | "FLIGHT_DELAYED"
  | "FLIGHT_CANCELLED"
  | "INSURANCE_CLAIM_CREATED"
  | "REFUND_INITIATED"
  | "REFUND_COMPLETED";

interface CreateNotificationInput {
  idempotencyKey: string;
  travelerId?: string | null;
  bookingId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  severity?: "INFO" | "WARNING" | "SUCCESS";
  metadata?: Record<string, string | number | boolean | null>;
}

export async function createNotification(
  tx: Prisma.TransactionClient,
  input: CreateNotificationInput,
) {
  return tx.notification.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    update: {},
    create: {
      notificationId: `NT-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      idempotencyKey: input.idempotencyKey,
      travelerId: input.travelerId ?? null,
      bookingId: input.bookingId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      severity: input.severity ?? "INFO",
      metadata: JSON.stringify(input.metadata ?? {}),
    },
  });
}

export const BAGGAGE_NOTIFICATION_COPY = {
  BAGGAGE_CHECKED_IN: ["Baggage checked in", "Baggage tracking has started for this booking.", "INFO"],
  BAGGAGE_SECURITY_SCREENING: ["Baggage in security screening", "The baggage record moved to security screening.", "INFO"],
  BAGGAGE_LOADED: ["Baggage loaded", "Baggage has been recorded as loaded for the flight.", "INFO"],
  BAGGAGE_IN_TRANSIT: ["Baggage in transit", "Baggage is recorded as in transit.", "INFO"],
  BAGGAGE_ARRIVED: ["Baggage arrived", "Baggage has been recorded as arrived.", "SUCCESS"],
  BAGGAGE_DELIVERED: ["Baggage delivered", "Baggage has been recorded as delivered.", "SUCCESS"],
  BAGGAGE_DELAYED: ["Baggage delayed", "Baggage tracking recorded a delay.", "WARNING"],
} as const;
