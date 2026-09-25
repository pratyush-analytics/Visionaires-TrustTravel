import express from "express";
import cors from "cors";
import crypto from "crypto";
import type { Prisma } from "../generated/prisma/client";
import type { BookingStatus as PrismaBookingStatus } from "../generated/prisma/enums";
import prisma from "./prisma";
import { createBlockchainTransaction } from "./blockchain";
import { evaluatePrototypeCompensation, PROTOTYPE_COMPENSATION_RULES } from "./insurance-rules";
import { BAGGAGE_NOTIFICATION_COPY, createNotification, type NotificationType } from "./notifications";

const app = express();
const PORT = 4000;

type TravelerWithBookings = Prisma.TravelerGetPayload<{ include: { bookings: true } }>;
type BookingWithTraveler = Prisma.BookingGetPayload<{ include: { traveler: true } }>;
type BaggageWithRelations = Prisma.BaggageGetPayload<{
  include: {
    booking: { include: { traveler: true } };
    traveler: true;
    events: { include: { transaction: true }; orderBy: { createdAt: "asc" } };
  };
}>;
type InsuranceClaimWithEvent = Prisma.InsuranceClaimGetPayload<{
  include: { triggerEvent: { include: { transaction: true } } };
}>;

const EXPLORER_DEFAULT_LIMIT = 100;
const EXPLORER_MAX_LIMIT = 200;

function explorerLimit(rawLimit: unknown): number {
  if (typeof rawLimit !== "string") return EXPLORER_DEFAULT_LIMIT;
  const parsed = Number(rawLimit);
  return Number.isInteger(parsed) && parsed > 0
    ? Math.min(parsed, EXPLORER_MAX_LIMIT)
    : EXPLORER_DEFAULT_LIMIT;
}

function serializeNotification(notification: Prisma.NotificationGetPayload<{
  include: { traveler: true; booking: { include: { traveler: true } } };
}>) {
  let metadata: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(notification.metadata);
    if (isRecord(parsed)) metadata = parsed;
  } catch {
    metadata = {};
  }
  return {
    notificationId: notification.notificationId,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    severity: notification.severity,
    read: notification.read,
    metadata,
    createdAt: notification.createdAt,
    updatedAt: notification.updatedAt,
    traveler: notification.traveler
      ? { travelerId: notification.traveler.travelerId, name: notification.traveler.name }
      : null,
    booking: notification.booking
      ? {
          bookingId: notification.booking.bookingId,
          type: notification.booking.type,
          status: notification.booking.status,
          traveler: {
            travelerId: notification.booking.traveler.travelerId,
            name: notification.booking.traveler.name,
          },
        }
      : null,
  };
}

const notificationInclude = { traveler: true, booking: { include: { traveler: true } } } as const;

const BAGGAGE_STATUSES = [
  "CHECKED_IN",
  "SECURITY_SCREENING",
  "LOADED",
  "IN_TRANSIT",
  "ARRIVED",
  "DELIVERED",
  "DELAYED",
] as const;
type BaggageStatusValue = (typeof BAGGAGE_STATUSES)[number];

const BAGGAGE_EVENT_TARGET = {
  BAGGAGE_CHECKED_IN: "CHECKED_IN",
  BAGGAGE_SECURITY_SCREENING: "SECURITY_SCREENING",
  BAGGAGE_LOADED: "LOADED",
  BAGGAGE_IN_TRANSIT: "IN_TRANSIT",
  BAGGAGE_ARRIVED: "ARRIVED",
  BAGGAGE_DELIVERED: "DELIVERED",
  BAGGAGE_DELAYED: "DELAYED",
} as const satisfies Record<string, BaggageStatusValue>;
type BaggageEventType = keyof typeof BAGGAGE_EVENT_TARGET;

const NEXT_BAGGAGE_STATUS: Partial<Record<BaggageStatusValue, BaggageStatusValue>> = {
  CHECKED_IN: "SECURITY_SCREENING",
  SECURITY_SCREENING: "LOADED",
  LOADED: "IN_TRANSIT",
  IN_TRANSIT: "ARRIVED",
  ARRIVED: "DELIVERED",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBoundedText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function isOptionalText(value: unknown, maxLength: number): value is string | null | undefined {
  return value === undefined || value === null || (typeof value === "string" && value.length <= maxLength);
}

function isBaggageEventType(value: unknown): value is BaggageEventType {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(BAGGAGE_EVENT_TARGET, value);
}

function isBaggageStatus(value: unknown): value is BaggageStatusValue {
  return typeof value === "string" && (BAGGAGE_STATUSES as readonly string[]).includes(value);
}

function serializeTravelEvent(event: Prisma.TravelEventGetPayload<{ include: { transaction: true } }>) {
  return {
    eventId: event.eventId,
    type: event.type,
    entityType: event.entityType,
    entityId: event.entityId,
    bookingId: event.bookingId,
    baggageTagId: event.baggageTagId,
    payload: JSON.parse(event.payload) as Record<string, unknown>,
    transactionId: event.transaction.transactionId,
    blockchainHash: event.transaction.hash,
    transactionStatus: event.transaction.status,
    timestamp: event.createdAt,
  };
}

function serializeInsuranceClaim(claim: InsuranceClaimWithEvent) {
  return {
    claimId: claim.claimId,
    bookingId: claim.bookingId,
    triggerEventId: claim.triggerEventId,
    triggerType: claim.triggerType,
    eligibilityStatus: claim.eligibilityStatus,
    compensationAmount: claim.compensationAmount,
    currency: claim.currency,
    status: claim.status,
    claimCreatedTransactionId: claim.claimCreatedTransactionId,
    claimCreatedHash: claim.claimCreatedHash,
    refundInitiatedTransactionId: claim.refundInitiatedTransactionId,
    refundInitiatedHash: claim.refundInitiatedHash,
    refundCompletedTransactionId: claim.refundCompletedTransactionId,
    refundCompletedHash: claim.refundCompletedHash,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
    triggerEvent: serializeTravelEvent(claim.triggerEvent),
  };
}

function eventPayload(event: { payload: string }): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(event.payload);
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
}

type InsuranceEventWithRelations = Prisma.TravelEventGetPayload<{
  include: {
    transaction: true;
    booking: true;
    baggage: { include: { booking: true } };
  };
}>;

function isSupportedInsuranceEvent(eventType: string): boolean {
  return ["FLIGHT_CANCELLED", "FLIGHT_DELAYED", "BAGGAGE_DELAYED"].includes(eventType);
}

function isInsuranceEventForBooking(event: InsuranceEventWithRelations, bookingId: string): boolean {
  if (event.entityType === "BOOKING") {
    return event.bookingId === bookingId && event.entityId === bookingId && event.booking?.bookingId === bookingId;
  }
  if (event.entityType === "BAGGAGE") {
    return Boolean(event.baggage && event.baggage.tagId === event.entityId && event.baggage.bookingId === bookingId);
  }
  return false;
}

function evaluateInsuranceEvent(
  booking: { bookingId: string; type: string; amount: number; currency: string },
  event: InsuranceEventWithRelations,
) {
  const payload = eventPayload(event);
  const delayMinutes = typeof payload.delayMinutes === "number" ? payload.delayMinutes : undefined;
  return evaluatePrototypeCompensation({
    bookingType: booking.type,
    bookingAmount: booking.amount,
    eventType: event.type,
    ...(delayMinutes === undefined ? {} : { delayMinutes }),
    hasRelatedBaggage: event.entityType === "BAGGAGE"
      && event.baggage?.bookingId === booking.bookingId
      && event.baggage.tagId === event.entityId,
  });
}

function insuranceEventInclude() {
  return {
    transaction: true,
    booking: true,
    baggage: { include: { booking: true } },
  } as const;
}

function insuranceClaimInclude() {
  return { triggerEvent: { include: { transaction: true } } } as const;
}

function serializeBaggage(baggage: BaggageWithRelations) {
  return {
    tagId: baggage.tagId,
    bookingId: baggage.bookingId,
    travelerId: baggage.traveler.travelerId,
    status: baggage.status,
    resumeStatus: baggage.resumeStatus,
    description: baggage.description,
    createdAt: baggage.createdAt,
    updatedAt: baggage.updatedAt,
    booking: serializeBooking(baggage.booking),
    traveler: {
      travelerId: baggage.traveler.travelerId,
      name: baggage.traveler.name,
      email: baggage.traveler.email,
    },
    events: baggage.events.map(serializeTravelEvent),
  };
}

async function persistBaggageEvent(
  tx: Prisma.TransactionClient,
  baggage: { tagId: string; bookingId: string; travelerId: string },
  type: BaggageEventType,
  previousStatus: BaggageStatusValue | null,
  description?: string,
) {
  const toStatus = BAGGAGE_EVENT_TARGET[type];
  const eventId = `TE-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const payload = {
    eventId,
    baggageTagId: baggage.tagId,
    bookingId: baggage.bookingId,
    travelerId: baggage.travelerId,
    previousStatus,
    currentStatus: toStatus,
    description: description ?? null,
  };
  const ledger = await createBlockchainTransaction({
    type,
    entityType: "BAGGAGE",
    entityId: baggage.tagId,
    payload,
  }, tx);
  await tx.travelEvent.create({
    data: {
      eventId,
      type,
      entityType: "BAGGAGE",
      entityId: baggage.tagId,
      baggageTagId: baggage.tagId,
      payload: JSON.stringify(payload),
      transactionId: ledger.transaction.transactionId,
    },
  });
  const traveler = await tx.traveler.findUniqueOrThrow({
    where: { travelerId: baggage.travelerId },
    select: { id: true },
  });
  const copy = BAGGAGE_NOTIFICATION_COPY[type];
  await createNotification(tx, {
    idempotencyKey: `travel-event:${eventId}`,
    travelerId: traveler.id,
    bookingId: baggage.bookingId,
    type,
    title: copy[0],
    message: copy[1],
    severity: copy[2],
    metadata: { eventId, baggageTagId: baggage.tagId, transactionId: ledger.transaction.transactionId, blockchainHash: ledger.transaction.hash },
  });
  return ledger;
}

function serializeTraveler(traveler: TravelerWithBookings) {
  return {
    travelerId: traveler.travelerId,
    name: traveler.name,
    email: traveler.email,
    phone: traveler.phone,
    nationality: traveler.nationality,
    dateOfBirth: traveler.dateOfBirth,
    verificationStatus: traveler.verificationStatus,
    travelStatus: traveler.travelStatus,
    trustScore: traveler.trustScore,
    totalTrips: traveler.totalTrips,
    completedTrips: traveler.completedTrips,
    cancelledTrips: traveler.cancelledTrips,
    createdAt: traveler.createdAt,
    updatedAt: traveler.updatedAt,
    bookings: traveler.bookings.map((booking) => ({
      bookingId: booking.bookingId,
      pnr: booking.pnr,
      travelerId: traveler.travelerId,
      type: booking.type,
      status: booking.status,
      provider: booking.provider,
      origin: booking.origin,
      destination: booking.destination,
      travelDate: booking.travelDate,
      amount: booking.amount,
      currency: booking.currency,
      details: booking.details,
      blockchainHash: booking.blockchainHash,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    })),
  };
}

function serializeBooking(booking: BookingWithTraveler) {
  return {
    bookingId: booking.bookingId,
    pnr: booking.pnr,
    travelerId: booking.traveler.travelerId,
    type: booking.type,
    status: booking.status,
    provider: booking.provider,
    origin: booking.origin,
    destination: booking.destination,
    travelDate: booking.travelDate,
    amount: booking.amount,
    currency: booking.currency,
    details: booking.details,
    blockchainHash: booking.blockchainHash,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    traveler: {
      travelerId: booking.traveler.travelerId,
      name: booking.traveler.name,
      email: booking.traveler.email,
    },
  };
}

function serializeBlockchainTransaction(
  transaction: Prisma.BlockchainTransactionGetPayload<object>,
  block: Prisma.BlockchainBlockGetPayload<object> | null,
) {
  return {
    transactionId: transaction.transactionId,
    type: transaction.type,
    entityType: transaction.entityType,
    entityId: transaction.entityId,
    payload: transaction.payload,
    hash: transaction.hash,
    status: transaction.status,
    createdAt: transaction.createdAt,
    blockNumber: block?.blockNumber ?? null,
    blockHash: block?.blockHash ?? null,
  };
}

app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      service: "TrustTravel API",
      status: "online",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(500).json({
      success: false,
      service: "TrustTravel API",
      status: "online",
      database: "disconnected",
    });
  }
});

// Trust network status
app.get("/api/trust/status", async (_req, res) => {
  try {
    const [blockCount, transactionCount, confirmedTransactionCount, latestBlock] = await Promise.all([
      prisma.blockchainBlock.count(),
      prisma.blockchainTransaction.count(),
      prisma.blockchainTransaction.count({ where: { status: "CONFIRMED" } }),
      prisma.blockchainBlock.findFirst({ orderBy: { blockNumber: "desc" } }),
    ]);

    res.json({
      success: true,
      network: "TrustTravel Prototype Network",
      status: "operational",
      blockchain: "prototype",
      database: "SQLite",
      blocks: blockCount,
      transactions: transactionCount,
      confirmedTransactions: confirmedTransactionCount,
      latestBlock: latestBlock
        ? {
            blockNumber: latestBlock.blockNumber,
            blockHash: latestBlock.blockHash,
            timestamp: latestBlock.timestamp,
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/trust/status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch trust network status",
    });
  }
});

app.get("/api/notifications/unread-count", async (req, res) => {
  const travelerId = typeof req.query.travelerId === "string" ? req.query.travelerId.trim() : "";
  if (travelerId && travelerId.length > 100) {
    res.status(400).json({ success: false, message: "travelerId must be 100 characters or fewer" });
    return;
  }
  try {
    const count = await prisma.notification.count({
      where: {
        read: false,
        ...(travelerId ? { traveler: { is: { travelerId } } } : {}),
      },
    });
    res.json({ success: true, count, data: { unreadCount: count } });
  } catch (error) {
    console.error("GET /api/notifications/unread-count error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch unread notification count" });
  }
});

app.get("/api/notifications", async (req, res) => {
  const travelerId = typeof req.query.travelerId === "string" ? req.query.travelerId.trim() : "";
  if (travelerId && travelerId.length > 100) {
    res.status(400).json({ success: false, message: "travelerId must be 100 characters or fewer" });
    return;
  }
  try {
    const notifications = await prisma.notification.findMany({
      where: travelerId ? { traveler: { is: { travelerId } } } : undefined,
      orderBy: [{ createdAt: "desc" }, { notificationId: "desc" }],
      take: 200,
      include: notificationInclude,
    });
    res.json({ success: true, count: notifications.length, data: notifications.map(serializeNotification) });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch notifications" });
  }
});

app.patch("/api/notifications/read-all", async (req, res) => {
  const travelerId = typeof req.body?.travelerId === "string" ? req.body.travelerId.trim() : "";
  if (travelerId && travelerId.length > 100) {
    res.status(400).json({ success: false, message: "travelerId must be 100 characters or fewer" });
    return;
  }
  try {
    const result = await prisma.notification.updateMany({
      where: {
        read: false,
        ...(travelerId ? { traveler: { is: { travelerId } } } : {}),
      },
      data: { read: true },
    });
    res.json({ success: true, count: result.count, data: { updatedCount: result.count, unreadCount: 0 } });
  } catch (error) {
    console.error("PATCH /api/notifications/read-all error:", error);
    res.status(500).json({ success: false, message: "Failed to mark notifications as read" });
  }
});

app.patch("/api/notifications/:notificationId/read", async (req, res) => {
  try {
    const notification = await prisma.notification.update({
      where: { notificationId: req.params.notificationId },
      data: { read: true },
      include: notificationInclude,
    });
    res.json({ success: true, data: serializeNotification(notification) });
  } catch (error) {
    if (isRecord(error) && error.code === "P2025") {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }
    console.error("PATCH /api/notifications/:notificationId/read error:", error);
    res.status(500).json({ success: false, message: "Failed to mark notification as read" });
  }
});

// Get all travelers
app.get("/api/travelers", async (_req, res) => {
  try {
    const travelers = await prisma.traveler.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        bookings: true,
      },
    });

    res.json({
      success: true,
      count: travelers.length,
      data: travelers.map(serializeTraveler),
    });
  } catch (error) {
    console.error("GET /api/travelers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch travelers",
    });
  }
});

// Create traveler
app.post("/api/travelers", async (req, res) => {
  try {
    const body: unknown = req.body;
    const allowedVerificationStatuses = ["PENDING", "VERIFIED", "REJECTED"] as const;
    const allowedTravelStatuses = ["UPCOMING", "IN_TRANSIT", "COMPLETED", "CANCELLED"] as const;
    if (
      !isRecord(body)
      || !isBoundedText(body.travelerId, 100)
      || !isBoundedText(body.name, 120)
      || !isBoundedText(body.email, 254)
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
      || !isBoundedText(body.phone, 40)
      || !isOptionalText(body.nationality, 80)
      || !isOptionalText(body.dateOfBirth, 32)
      || (body.verificationStatus !== undefined && !allowedVerificationStatuses.includes(body.verificationStatus as typeof allowedVerificationStatuses[number]))
      || (body.travelStatus !== undefined && !allowedTravelStatuses.includes(body.travelStatus as typeof allowedTravelStatuses[number]))
      || (body.trustScore !== undefined && (!Number.isInteger(body.trustScore) || (body.trustScore as number) < 0 || (body.trustScore as number) > 100))
    ) {
      res.status(400).json({
        success: false,
        message: "Traveler fields are invalid. Provide a public ID, name, valid email, phone, and supported optional values.",
      });
      return;
    }

    const created = await prisma.traveler.create({
      data: {
        travelerId: body.travelerId.trim(),
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        phone: body.phone.trim(),
        nationality: typeof body.nationality === "string" ? body.nationality.trim() : body.nationality,
        dateOfBirth: typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : body.dateOfBirth,
        verificationStatus: typeof body.verificationStatus === "string" ? body.verificationStatus as typeof allowedVerificationStatuses[number] : undefined,
        travelStatus: typeof body.travelStatus === "string" ? body.travelStatus as typeof allowedTravelStatuses[number] : undefined,
        trustScore: typeof body.trustScore === "number" ? body.trustScore : undefined,
      },
    });
    const traveler = await prisma.traveler.findUniqueOrThrow({
      where: { id: created.id },
      include: { bookings: true },
    });

    res.status(201).json({
      success: true,
      data: serializeTraveler(traveler),
    });
  } catch (error) {
    if (isRecord(error) && error.code === "P2002") {
      res.status(409).json({ success: false, message: "Traveler ID or email is already in use" });
      return;
    }
    console.error("POST /api/travelers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create traveler",
    });
  }
});

// Update traveler
app.patch("/api/travelers/:travelerId", async (req, res) => {
  try {
    const { travelerId } = req.params;
    const body: unknown = req.body;
    const allowedKeys = new Set(["name", "email", "phone", "nationality", "dateOfBirth"]);
    if (!isRecord(body) || Object.keys(body).length === 0 || Object.keys(body).some((key) => !allowedKeys.has(key))) {
      res.status(400).json({ success: false, message: "Provide one or more supported traveler fields to update" });
      return;
    }
    if (
      (body.name !== undefined && !isBoundedText(body.name, 120))
      || (body.email !== undefined && (!isBoundedText(body.email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)))
      || (body.phone !== undefined && !isBoundedText(body.phone, 40))
      || !isOptionalText(body.nationality, 80)
      || !isOptionalText(body.dateOfBirth, 32)
    ) {
      res.status(400).json({ success: false, message: "Traveler fields are invalid or exceed their supported length" });
      return;
    }
    const data: Prisma.TravelerUpdateInput = {};
    if (typeof body.name === "string") data.name = body.name.trim();
    if (typeof body.email === "string") data.email = body.email.trim().toLowerCase();
    if (typeof body.phone === "string") data.phone = body.phone.trim();
    if (body.nationality === null || typeof body.nationality === "string") data.nationality = typeof body.nationality === "string" ? body.nationality.trim() : null;
    if (body.dateOfBirth === null || typeof body.dateOfBirth === "string") data.dateOfBirth = typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : null;

    const updated = await prisma.traveler.update({
      where: { travelerId },
      data,
    });
    const traveler = await prisma.traveler.findUniqueOrThrow({
      where: { id: updated.id },
      include: { bookings: true },
    });

    res.json({
      success: true,
      message: "Traveler updated successfully",
      data: serializeTraveler(traveler),
    });
  } catch (error) {
    if (isRecord(error) && error.code === "P2025") {
      res.status(404).json({ success: false, message: "Traveler not found" });
      return;
    }
    if (isRecord(error) && error.code === "P2002") {
      res.status(409).json({ success: false, message: "Email is already in use" });
      return;
    }
    console.error("Update traveler error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update traveler",
    });
  }
});

// Get traveler by ID
app.get("/api/travelers/:travelerId", async (req, res) => {
  try {
    const traveler = await prisma.traveler.findUnique({
      where: {
        travelerId: req.params.travelerId,
      },
      include: {
        bookings: true,
      },
    });

    if (!traveler) {
      res.status(404).json({
        success: false,
        message: "Traveler not found",
      });
      return;
    }

    res.json({
      success: true,
      data: serializeTraveler(traveler),
    });
  } catch (error) {
    console.error("GET /api/travelers/:travelerId error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch traveler",
    });
  }
});

// Get all bookings
app.get("/api/bookings", async (_req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        traveler: true,
      },
    });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings.map(serializeBooking),
    });
  } catch (error) {
    console.error("GET /api/bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
    });
  }
});

// Get booking by booking ID
app.get("/api/bookings/:bookingId", async (req, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: {
        bookingId: req.params.bookingId,
      },
      include: {
        traveler: true,
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        message: "Booking not found",
      });
      return;
    }

    res.json({
      success: true,
      data: serializeBooking(booking),
    });
  } catch (error) {
    console.error("GET /api/bookings/:bookingId error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch booking",
    });
  }
});

// Create booking + blockchain trust record
app.post("/api/bookings", async (req, res) => {
  try {
    const {
      bookingId,
      pnr,
      travelerId,
      type,
      provider,
      origin,
      destination,
      travelDate,
      amount,
      currency,
      details,
    } = req.body;

    if (
      typeof bookingId !== "string" ||
      typeof pnr !== "string" ||
      typeof travelerId !== "string" ||
      (type !== "FLIGHT" && type !== "HOTEL") ||
      typeof provider !== "string" ||
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      res.status(400).json({
        success: false,
        message:
          "bookingId, pnr, travelerId, type, provider and amount are required",
      });
      return;
    }

    const traveler = await prisma.traveler.findUnique({
      where: {
        travelerId,
      },
    });

    if (!traveler) {
      res.status(404).json({
        success: false,
        message: "Traveler not found",
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          bookingId,
          pnr,
          travelerId: traveler.id,
          type,
          status: "CONFIRMED",
          provider,
          origin,
          destination,
          travelDate,
          amount,
          currency: currency ?? "INR",
          details,
        },
        include: { traveler: true },
      });

      const ledger = await createBlockchainTransaction({
        type: "BOOKING_CONFIRMED",
        entityType: "BOOKING",
        entityId: booking.bookingId,
        payload: {
          bookingId: booking.bookingId,
          pnr: booking.pnr,
          travelerId: booking.traveler.travelerId,
          travelerName: booking.traveler.name,
          type: booking.type,
          provider: booking.provider,
          origin: booking.origin,
          destination: booking.destination,
          travelDate: booking.travelDate,
          amount: booking.amount,
          currency: booking.currency,
        },
      }, tx);

      const persistedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { blockchainHash: ledger.transaction.hash },
        include: { traveler: true },
      });
      await createNotification(tx, {
        idempotencyKey: `booking:${booking.bookingId}:BOOKING_CONFIRMED`,
        travelerId: booking.travelerId,
        bookingId: booking.bookingId,
        type: "BOOKING_CONFIRMED",
        title: `${booking.type === "FLIGHT" ? "Flight" : "Hotel"} booking confirmed`,
        message: `Booking ${booking.bookingId} for ${booking.traveler.name} was confirmed.`,
        severity: "SUCCESS",
        metadata: { transactionId: ledger.transaction.transactionId, blockchainHash: ledger.transaction.hash },
      });
      return { booking: persistedBooking, ledger };
    });

    res.status(201).json({
      success: true,
      data: serializeBooking(result.booking),
      blockchain: {
        transactionId: result.ledger.transaction.transactionId,
        transactionHash: result.ledger.transaction.hash,
        blockNumber: result.ledger.block.blockNumber,
        blockHash: result.ledger.block.blockHash,
      },
    });
  } catch (error) {
    console.error("POST /api/bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Booking and ledger could not be saved. No booking was created.",
    });
  }
});

// List baggage linked to persisted bookings and travelers.
app.get("/api/baggage", async (_req, res) => {
  try {
    const baggageItems = await prisma.baggage.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        booking: { include: { traveler: true } },
        traveler: true,
        events: { include: { transaction: true }, orderBy: { createdAt: "asc" } },
      },
    });
    res.json({ success: true, count: baggageItems.length, data: baggageItems.map(serializeBaggage) });
  } catch (error) {
    console.error("GET /api/baggage error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch baggage records" });
  }
});

app.get("/api/baggage/:tagId", async (req, res) => {
  try {
    const baggage = await prisma.baggage.findUnique({
      where: { tagId: req.params.tagId },
      include: {
        booking: { include: { traveler: true } },
        traveler: true,
        events: { include: { transaction: true }, orderBy: { createdAt: "asc" } },
      },
    });
    if (!baggage) {
      res.status(404).json({ success: false, message: "Baggage not found" });
      return;
    }
    res.json({ success: true, data: serializeBaggage(baggage) });
  } catch (error) {
    console.error("GET /api/baggage/:tagId error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch baggage record" });
  }
});

// Initialize one TrustTravel demo tracking record for a real persisted flight booking.
app.post("/api/baggage", async (req, res) => {
  const body: unknown = req.body;
  if (!isRecord(body) || typeof body.bookingId !== "string" || !body.bookingId.trim()) {
    res.status(400).json({ success: false, message: "A persisted flight bookingId is required" });
    return;
  }
  if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 500)) {
    res.status(400).json({ success: false, message: "Description must be 500 characters or fewer" });
    return;
  }

  try {
    const booking = await prisma.booking.findUnique({
      where: { bookingId: body.bookingId },
      include: { traveler: true },
    });
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found" });
      return;
    }
    if (booking.type !== "FLIGHT") {
      res.status(409).json({ success: false, message: "Baggage tracking requires a flight booking" });
      return;
    }
    const existing = await prisma.baggage.findUnique({ where: { bookingId: booking.bookingId } });
    if (existing) {
      res.status(409).json({ success: false, message: "This flight booking already has a baggage tracking record" });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const tagCount = await tx.baggage.count({ where: { travelerId: booking.traveler.travelerId } });
      const tagId = `TT-${booking.traveler.travelerId}-${String(tagCount + 1).padStart(3, "0")}`;
      const baggage = await tx.baggage.create({
        data: {
          tagId,
          bookingId: booking.bookingId,
          travelerId: booking.traveler.travelerId,
          status: "CHECKED_IN",
          description: typeof body.description === "string" ? body.description : null,
        },
      });
      const ledger = await persistBaggageEvent(tx, baggage, "BAGGAGE_CHECKED_IN", null, baggage.description ?? undefined);
      const complete = await tx.baggage.findUniqueOrThrow({
        where: { tagId },
        include: {
          booking: { include: { traveler: true } },
          traveler: true,
          events: { include: { transaction: true }, orderBy: { createdAt: "asc" } },
        },
      });
      return { baggage: complete, ledger };
    });
    res.status(201).json({
      success: true,
      data: serializeBaggage(result.baggage),
      blockchain: {
        transactionId: result.ledger.transaction.transactionId,
        transactionHash: result.ledger.transaction.hash,
        blockNumber: result.ledger.block.blockNumber,
        blockHash: result.ledger.block.blockHash,
      },
    });
  } catch (error) {
    console.error("POST /api/baggage error:", error);
    const uniqueViolation = isRecord(error) && error.code === "P2002";
    res.status(uniqueViolation ? 409 : 500).json({
      success: false,
      message: uniqueViolation
        ? "This flight booking already has a baggage tracking record"
        : "Baggage and its blockchain event could not be saved",
    });
  }
});

// Retrieve travel events, optionally scoped to one entity.
app.get("/api/travel-events", async (req, res) => {
  const entityType = typeof req.query.entityType === "string" ? req.query.entityType : undefined;
  const entityId = typeof req.query.entityId === "string" ? req.query.entityId : undefined;
  if ((entityType && !entityId) || (!entityType && entityId)) {
    res.status(400).json({ success: false, message: "entityType and entityId must be provided together" });
    return;
  }
  try {
    const events = await prisma.travelEvent.findMany({
      where: entityType && entityId ? { entityType, entityId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { transaction: true },
    });
    res.json({ success: true, count: events.length, data: events.map(serializeTravelEvent) });
  } catch (error) {
    console.error("GET /api/travel-events error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch travel events" });
  }
});

app.post("/api/travel-events", async (req, res) => {
  const body: unknown = req.body;
  if (
    isRecord(body)
    && (body.type === "FLIGHT_CANCELLED" || body.type === "FLIGHT_DELAYED")
  ) {
    const flightEventType = body.type;
    const idempotencyKey = body.idempotencyKey;
    if (
      body.entityType !== "BOOKING"
      || typeof body.entityId !== "string"
      || !body.entityId.trim()
      || body.entityId.length > 100
      || !isRecord(body.payload)
      || body.payload.source !== "TRUSTTRAVEL_PROTOTYPE_SIMULATION"
    ) {
      res.status(400).json({ success: false, message: "A booking ID and explicit TrustTravel prototype simulation payload are required" });
      return;
    }
    if (idempotencyKey !== undefined && (
      typeof idempotencyKey !== "string"
      || !/^[A-Za-z0-9._:-]{1,128}$/.test(idempotencyKey)
    )) {
      res.status(400).json({ success: false, message: "idempotencyKey must contain 1 to 128 safe characters" });
      return;
    }
    const allowedPayloadKeys = flightEventType === "FLIGHT_DELAYED"
      ? new Set(["source", "delayMinutes"])
      : new Set(["source"]);
    const unexpectedPayloadKey = Object.keys(body.payload).some((key) => !allowedPayloadKeys.has(key));
    const delayMinutes = body.payload.delayMinutes;
    if (
      unexpectedPayloadKey
      || (flightEventType === "FLIGHT_DELAYED" && (!Number.isInteger(delayMinutes) || (delayMinutes as number) < 1 || (delayMinutes as number) > 1440))
      || (flightEventType === "FLIGHT_CANCELLED" && delayMinutes !== undefined)
    ) {
      res.status(400).json({ success: false, message: "Simulation payload is invalid; delayMinutes must be an integer from 1 to 1440" });
      return;
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { bookingId: body.entityId as string },
          include: { traveler: true },
        });
        if (!booking) return { kind: "not-found" as const };
        if (booking.type !== "FLIGHT") return { kind: "not-flight" as const };
        const eventId = typeof idempotencyKey === "string"
          ? `TE-IDEM-${crypto.createHash("sha256").update(idempotencyKey).digest("hex").slice(0, 32)}`
          : `TE-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
        if (typeof idempotencyKey === "string") {
          const existing = await tx.travelEvent.findUnique({ where: { eventId }, include: { transaction: true } });
          if (existing) {
            const existingPayload = eventPayload(existing);
            const matches = existing.type === flightEventType
              && existing.entityId === booking.bookingId
              && existingPayload.bookingId === booking.bookingId
              && (flightEventType === "FLIGHT_CANCELLED" || existingPayload.delayMinutes === delayMinutes);
            return matches
              ? { kind: "duplicate" as const, event: existing }
              : { kind: "idempotency-conflict" as const };
          }
        }
        if (booking.status === "CANCELLED" || booking.status === "COMPLETED" || booking.status === "REFUNDED") {
          return { kind: "booking-closed" as const };
        }

        const payload = {
          eventId,
          bookingId: booking.bookingId,
          travelerId: booking.traveler.travelerId,
          source: "TRUSTTRAVEL_PROTOTYPE_SIMULATION" as const,
          ...(typeof idempotencyKey === "string" ? { idempotencyKey } : {}),
          ...(flightEventType === "FLIGHT_DELAYED" ? { delayMinutes: delayMinutes as number } : {}),
        };
        const ledger = await createBlockchainTransaction({
          type: flightEventType,
          entityType: "BOOKING",
          entityId: booking.bookingId,
          payload,
        }, tx);
        const event = await tx.travelEvent.create({
          data: {
            eventId,
            type: flightEventType,
            entityType: "BOOKING",
            entityId: booking.bookingId,
            bookingId: booking.bookingId,
            payload: JSON.stringify(payload),
            transactionId: ledger.transaction.transactionId,
          },
          include: { transaction: true },
        });
        await createNotification(tx, {
          idempotencyKey: `travel-event:${eventId}`,
          travelerId: booking.travelerId,
          bookingId: booking.bookingId,
          type: flightEventType,
          title: flightEventType === "FLIGHT_CANCELLED" ? "Flight cancelled" : "Flight delayed",
          message: flightEventType === "FLIGHT_CANCELLED"
            ? `A cancellation was recorded for flight booking ${booking.bookingId}.`
            : `A ${String(delayMinutes)} minute delay was recorded for flight booking ${booking.bookingId}.`,
          severity: flightEventType === "FLIGHT_CANCELLED" ? "WARNING" : "INFO",
          metadata: { eventId, ...(flightEventType === "FLIGHT_DELAYED" ? { delayMinutes: delayMinutes as number } : {}), transactionId: ledger.transaction.transactionId, blockchainHash: ledger.transaction.hash },
        });
        return { kind: "saved" as const, event, ledger };
      });

      if (result.kind === "not-found") {
        res.status(404).json({ success: false, message: "Booking not found" });
        return;
      }
      if (result.kind === "not-flight") {
        res.status(409).json({ success: false, message: "Flight disruption simulations require a flight booking" });
        return;
      }
      if (result.kind === "booking-closed") {
        res.status(409).json({ success: false, message: "A completed, cancelled or refunded booking cannot receive a disruption simulation" });
        return;
      }
      if (result.kind === "idempotency-conflict") {
        res.status(409).json({ success: false, message: "This idempotencyKey was already used for a different flight event" });
        return;
      }
      res.status(result.kind === "duplicate" ? 200 : 201).json({
        success: true,
        duplicate: result.kind === "duplicate",
        data: {
          event: serializeTravelEvent(result.event),
          ...(result.kind === "saved" ? { blockchain: {
            transactionId: result.ledger.transaction.transactionId,
            transactionHash: result.ledger.transaction.hash,
            blockNumber: result.ledger.block.blockNumber,
            blockHash: result.ledger.block.blockHash,
          } } : {}),
        },
      });
    } catch (error) {
      console.error("POST /api/travel-events flight simulation error:", error);
      res.status(500).json({ success: false, message: "Flight simulation event and blockchain record could not be saved" });
    }
    return;
  }

  if (
    !isRecord(body) ||
    !isBaggageEventType(body.type) ||
    body.entityType !== "BAGGAGE" ||
    typeof body.entityId !== "string" ||
    !body.entityId.trim() ||
    !isRecord(body.payload)
  ) {
    res.status(400).json({
      success: false,
      message: "A supported baggage event type, BAGGAGE entity, entityId and structured payload are required",
    });
    return;
  }
  const unexpectedPayloadKey = Object.keys(body.payload).some((key) => key !== "description");
  const description = body.payload.description;
  if (
    unexpectedPayloadKey ||
    (description !== undefined && (typeof description !== "string" || description.length > 500))
  ) {
    res.status(400).json({ success: false, message: "Payload may contain only a description of 500 characters or fewer" });
    return;
  }

  const type = body.type;
  const entityId = body.entityId as string;
  const targetStatus = BAGGAGE_EVENT_TARGET[type];
  try {
    const result = await prisma.$transaction(async (tx) => {
      const baggage = await tx.baggage.findUnique({ where: { tagId: entityId } });
      if (!baggage) return { kind: "not-found" as const };

      if (!isBaggageStatus(baggage.status)) throw new Error("Unsupported persisted baggage status");
      const currentStatus = baggage.status;
      if (targetStatus === currentStatus) return { kind: "duplicate" as const, currentStatus };

      let previousStatus: BaggageStatusValue = currentStatus;
      let nextResumeStatus: BaggageStatusValue | null = null;
      if (targetStatus === "DELAYED") {
        if (!["CHECKED_IN", "SECURITY_SCREENING", "LOADED", "IN_TRANSIT"].includes(currentStatus)) {
          return { kind: "invalid-transition" as const, currentStatus, targetStatus };
        }
        nextResumeStatus = currentStatus;
      } else if (currentStatus === "DELAYED") {
        if (baggage.resumeStatus !== targetStatus) {
          return {
            kind: "invalid-transition" as const,
            currentStatus,
            targetStatus,
            allowedStatus: baggage.resumeStatus,
          };
        }
        previousStatus = "DELAYED";
      } else if (NEXT_BAGGAGE_STATUS[currentStatus] !== targetStatus) {
        return {
          kind: "invalid-transition" as const,
          currentStatus,
          targetStatus,
          allowedStatus: NEXT_BAGGAGE_STATUS[currentStatus] ?? null,
        };
      }

      const updated = await tx.baggage.update({
        where: { tagId: baggage.tagId },
        data: {
          status: targetStatus,
          resumeStatus: nextResumeStatus,
          ...(typeof description === "string" ? { description } : {}),
        },
      });
      const ledger = await persistBaggageEvent(
        tx,
        updated,
        type,
        previousStatus,
        typeof description === "string" ? description : undefined,
      );
      const event = await tx.travelEvent.findUniqueOrThrow({
        where: { transactionId: ledger.transaction.transactionId },
        include: { transaction: true },
      });
      const complete = await tx.baggage.findUniqueOrThrow({
        where: { tagId: baggage.tagId },
        include: {
          booking: { include: { traveler: true } },
          traveler: true,
          events: { include: { transaction: true }, orderBy: { createdAt: "asc" } },
        },
      });
      return { kind: "saved" as const, baggage: complete, event, ledger };
    });

    if (result.kind === "not-found") {
      res.status(404).json({ success: false, message: "Baggage not found" });
      return;
    }
    if (result.kind === "duplicate") {
      res.status(409).json({ success: false, message: `Baggage is already ${result.currentStatus}; duplicate event was not recorded` });
      return;
    }
    if (result.kind === "invalid-transition") {
      const allowed = result.allowedStatus ? ` Next allowed status: ${result.allowedStatus}.` : " No further status is allowed.";
      res.status(409).json({
        success: false,
        message: `Invalid baggage transition from ${result.currentStatus} to ${result.targetStatus}.${allowed}`,
      });
      return;
    }
    res.status(201).json({
      success: true,
      data: {
        event: serializeTravelEvent(result.event),
        baggage: serializeBaggage(result.baggage),
        blockchain: {
          transactionId: result.ledger.transaction.transactionId,
          transactionHash: result.ledger.transaction.hash,
          blockNumber: result.ledger.block.blockNumber,
          blockHash: result.ledger.block.blockHash,
        },
      },
    });
  } catch (error) {
    console.error("POST /api/travel-events error:", error);
    const uniqueViolation = isRecord(error) && error.code === "P2002";
    res.status(uniqueViolation ? 409 : 500).json({
      success: false,
      message: uniqueViolation
        ? "Duplicate travel event was rejected"
        : "Baggage status, travel event and blockchain record could not be saved",
    });
  }
});

app.get("/api/insurance/claims", async (req, res) => {
  const bookingId = typeof req.query.bookingId === "string" ? req.query.bookingId.trim() : "";
  if (bookingId.length > 100) {
    res.status(400).json({ success: false, message: "bookingId must be 100 characters or fewer" });
    return;
  }
  try {
    if (bookingId && !(await prisma.booking.findUnique({ where: { bookingId }, select: { bookingId: true } }))) {
      res.status(404).json({ success: false, message: "Booking not found" });
      return;
    }
    const claims = await prisma.insuranceClaim.findMany({
      where: bookingId ? { bookingId } : undefined,
      orderBy: { createdAt: "desc" },
      include: insuranceClaimInclude(),
    });
    res.json({ success: true, count: claims.length, data: claims.map(serializeInsuranceClaim) });
  } catch (error) {
    console.error("GET /api/insurance/claims error:", error);
    res.status(500).json({ success: false, message: "Failed to load prototype claims" });
  }
});

app.get("/api/insurance/rules", (_req, res) => {
  res.json({ success: true, data: PROTOTYPE_COMPENSATION_RULES });
});

app.post("/api/insurance/evaluate", async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || typeof body.bookingId !== "string"
    || !body.bookingId.trim()
    || body.bookingId.length > 100
    || typeof body.triggerEventId !== "string"
    || !body.triggerEventId.trim()
    || body.triggerEventId.length > 100
  ) {
    res.status(400).json({ success: false, message: "A valid bookingId and triggerEventId are required" });
    return;
  }
  try {
    const booking = await prisma.booking.findUnique({ where: { bookingId: body.bookingId.trim() } });
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found" });
      return;
    }
    const event = await prisma.travelEvent.findUnique({
      where: { eventId: body.triggerEventId.trim() },
      include: insuranceEventInclude(),
    });
    if (!event) {
      res.status(404).json({ success: false, message: "Travel event not found" });
      return;
    }
    if (!isSupportedInsuranceEvent(event.type)) {
      res.status(422).json({ success: false, message: "This travel event is not supported by prototype compensation rules" });
      return;
    }
    if (!isInsuranceEventForBooking(event, booking.bookingId)) {
      res.status(409).json({ success: false, message: "The selected event is not associated with this booking" });
      return;
    }
    const evaluation = evaluateInsuranceEvent(booking, event);
    const existingClaim = await prisma.insuranceClaim.findUnique({
      where: { triggerEventId: event.eventId },
      include: insuranceClaimInclude(),
    });
    res.json({
      success: true,
      data: {
        eligible: evaluation.eligible,
        status: evaluation.eligible ? "ELIGIBLE" : "REJECTED",
        reason: evaluation.reason,
        triggerType: event.type,
        compensationAmount: evaluation.compensationAmount,
        currency: booking.currency,
        existingClaim: existingClaim ? serializeInsuranceClaim(existingClaim) : null,
      },
    });
  } catch (error) {
    console.error("POST /api/insurance/evaluate error:", error);
    res.status(500).json({ success: false, message: "Prototype eligibility could not be evaluated" });
  }
});

app.post("/api/insurance/claims", async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || typeof body.bookingId !== "string"
    || !body.bookingId.trim()
    || body.bookingId.length > 100
    || typeof body.triggerEventId !== "string"
    || !body.triggerEventId.trim()
    || body.triggerEventId.length > 100
  ) {
    res.status(400).json({ success: false, message: "A valid bookingId and triggerEventId are required" });
    return;
  }

  const bookingId = body.bookingId.trim();
  const triggerEventId = body.triggerEventId.trim();
  try {
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { bookingId } });
      if (!booking) return { kind: "booking-not-found" as const };

      const event = await tx.travelEvent.findUnique({
        where: { eventId: triggerEventId },
        include: insuranceEventInclude(),
      });
      if (!event) return { kind: "event-not-found" as const };
      if (!isSupportedInsuranceEvent(event.type)) return { kind: "unsupported" as const };
      if (!isInsuranceEventForBooking(event, booking.bookingId)) return { kind: "event-mismatch" as const };

      const existingClaim = await tx.insuranceClaim.findUnique({
        where: { triggerEventId },
        include: insuranceClaimInclude(),
      });
      if (existingClaim) return { kind: "duplicate" as const, claim: existingClaim };

      const evaluation = evaluateInsuranceEvent(booking, event);
      if (!evaluation.eligible || evaluation.compensationAmount === null) {
        return { kind: "ineligible" as const, reason: evaluation.reason };
      }
      if (
        !Number.isFinite(evaluation.compensationAmount)
        || evaluation.compensationAmount <= 0
        || evaluation.compensationAmount > Math.max(booking.amount, 0)
        || !/^[A-Z]{3}$/.test(booking.currency)
      ) {
        return { kind: "invalid-compensation" as const };
      }

      const claimId = `IC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const recordPayload = {
        claimId,
        bookingId: booking.bookingId,
        triggerEventId: event.eventId,
        triggerType: event.type,
        eligibilityStatus: "ELIGIBLE",
        compensationAmount: evaluation.compensationAmount,
        currency: booking.currency,
        prototype: true,
        realPayment: false,
      };
      const claimCreated = await createBlockchainTransaction({
        type: "INSURANCE_CLAIM_CREATED",
        entityType: "INSURANCE_CLAIM",
        entityId: claimId,
        payload: recordPayload,
      }, tx);
      const refundInitiated = await createBlockchainTransaction({
        type: "REFUND_INITIATED",
        entityType: "INSURANCE_CLAIM",
        entityId: claimId,
        payload: { ...recordPayload, status: "PROCESSING", note: "Prototype refund simulation; no real money is transferred." },
      }, tx);
      const refundCompleted = await createBlockchainTransaction({
        type: "REFUND_COMPLETED",
        entityType: "INSURANCE_CLAIM",
        entityId: claimId,
        payload: { ...recordPayload, status: "COMPLETED", note: "Prototype processing completed; no real money was transferred." },
      }, tx);

      const claim = await tx.insuranceClaim.create({
        data: {
          claimId,
          bookingId: booking.bookingId,
          travelerId: booking.travelerId,
          triggerEventId: event.eventId,
          triggerType: event.type,
          eligibilityStatus: "ELIGIBLE",
          compensationAmount: evaluation.compensationAmount,
          currency: booking.currency,
          status: "COMPLETED",
          claimCreatedTransactionId: claimCreated.transaction.transactionId,
          claimCreatedHash: claimCreated.transaction.hash,
          refundInitiatedTransactionId: refundInitiated.transaction.transactionId,
          refundInitiatedHash: refundInitiated.transaction.hash,
          refundCompletedTransactionId: refundCompleted.transaction.transactionId,
          refundCompletedHash: refundCompleted.transaction.hash,
        },
        include: insuranceClaimInclude(),
      });
      const refundNotifications: Array<{
        type: NotificationType;
        key: string;
        title: string;
        message: string;
        transactionId: string;
        blockchainHash: string;
        severity: "INFO" | "SUCCESS";
      }> = [
        {
          type: "INSURANCE_CLAIM_CREATED",
          key: claimCreated.transaction.transactionId,
          title: "Prototype claim created",
          message: `A prototype claim was created for booking ${booking.bookingId}.`,
          transactionId: claimCreated.transaction.transactionId,
          blockchainHash: claimCreated.transaction.hash,
          severity: "INFO",
        },
        {
          type: "REFUND_INITIATED",
          key: refundInitiated.transaction.transactionId,
          title: "Prototype refund processing started",
          message: `Prototype refund processing started for booking ${booking.bookingId}. No payment was made.`,
          transactionId: refundInitiated.transaction.transactionId,
          blockchainHash: refundInitiated.transaction.hash,
          severity: "INFO",
        },
        {
          type: "REFUND_COMPLETED",
          key: refundCompleted.transaction.transactionId,
          title: "Prototype refund completed",
          message: `Prototype refund processing completed for booking ${booking.bookingId}. No payment was made.`,
          transactionId: refundCompleted.transaction.transactionId,
          blockchainHash: refundCompleted.transaction.hash,
          severity: "SUCCESS",
        },
      ];
      for (const item of refundNotifications) {
        await createNotification(tx, {
          idempotencyKey: `insurance:${claim.claimId}:${item.type}`,
          travelerId: booking.travelerId,
          bookingId: booking.bookingId,
          type: item.type,
          title: item.title,
          message: item.message,
          severity: item.severity,
          metadata: {
            claimId: claim.claimId,
            triggerEventId: event.eventId,
            transactionId: item.transactionId,
            blockchainHash: item.blockchainHash,
          },
        });
      }
      return { kind: "created" as const, claim };
    });

    if (result.kind === "booking-not-found") {
      res.status(404).json({ success: false, message: "Booking not found" });
      return;
    }
    if (result.kind === "event-not-found") {
      res.status(404).json({ success: false, message: "Travel event not found" });
      return;
    }
    if (result.kind === "unsupported") {
      res.status(422).json({ success: false, message: "This travel event is not supported by prototype compensation rules" });
      return;
    }
    if (result.kind === "event-mismatch") {
      res.status(409).json({ success: false, message: "The selected event is not associated with this booking" });
      return;
    }
    if (result.kind === "ineligible") {
      res.status(422).json({ success: false, message: result.reason });
      return;
    }
    if (result.kind === "invalid-compensation") {
      res.status(422).json({ success: false, message: "The calculated prototype compensation is invalid" });
      return;
    }
    if (result.kind === "duplicate") {
      res.status(200).json({ success: true, duplicate: true, message: "A claim already exists for this event", data: serializeInsuranceClaim(result.claim) });
      return;
    }
    res.status(201).json({ success: true, duplicate: false, data: serializeInsuranceClaim(result.claim) });
  } catch (error) {
    console.error("POST /api/insurance/claims error:", error);
    if (isRecord(error) && error.code === "P2002") {
      try {
        const existingClaim = await prisma.insuranceClaim.findUnique({
          where: { triggerEventId },
          include: insuranceClaimInclude(),
        });
        if (existingClaim) {
          res.status(200).json({ success: true, duplicate: true, message: "A claim already exists for this event", data: serializeInsuranceClaim(existingClaim) });
          return;
        }
      } catch (lookupError) {
        console.error("POST /api/insurance/claims idempotency lookup error:", lookupError);
      }
    }
    res.status(500).json({ success: false, message: "Prototype claim and ledger workflow could not be completed" });
  }
});

// Get blockchain blocks
app.get("/api/blockchain/blocks", async (req, res) => {
  try {
    const limit = explorerLimit(req.query.limit);
    const [blocks, totalCount] = await Promise.all([
      prisma.blockchainBlock.findMany({
        take: limit,
        orderBy: { blockNumber: "desc" },
        include: { transactions: true },
      }),
      prisma.blockchainBlock.count(),
    ]);

    res.json({
      success: true,
      count: blocks.length,
      totalCount,
      limit,
      data: blocks.map((block) => ({
        blockNumber: block.blockNumber,
        blockHash: block.blockHash,
        previousHash: block.previousHash,
        timestamp: block.timestamp,
        nonce: block.nonce,
        createdAt: block.createdAt,
        transactions: block.transactions.map((transaction) => serializeBlockchainTransaction(transaction, block)),
      })),
    });
  } catch (error) {
    console.error("GET /api/blockchain/blocks error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch blockchain blocks",
    });
  }
});

// Get blockchain transactions
app.get("/api/blockchain/transactions", async (req, res) => {
  try {
    const limit = explorerLimit(req.query.limit);
    const [transactions, totalCount] = await Promise.all([
      prisma.blockchainTransaction.findMany({
        take: limit,
        orderBy: { createdAt: "desc" },
        include: { block: true },
      }),
      prisma.blockchainTransaction.count(),
    ]);

    res.json({
      success: true,
      count: transactions.length,
      totalCount,
      limit,
      data: transactions.map((transaction) => serializeBlockchainTransaction(transaction, transaction.block)),
    });
  } catch (error) {
    console.error("GET /api/blockchain/transactions error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch blockchain transactions",
    });
  }
});

// Get blockchain transaction by ID
app.get("/api/blockchain/transactions/:transactionId", async (req, res) => {
  try {
    const transaction = await prisma.blockchainTransaction.findUnique({
      where: {
        transactionId: req.params.transactionId,
      },
      include: {
        block: true,
      },
    });

    if (!transaction) {
      res.status(404).json({
        success: false,
        message: "Blockchain transaction not found",
      });
      return;
    }

    res.json({
      success: true,
      data: serializeBlockchainTransaction(transaction, transaction.block),
    });
  } catch (error) {
    console.error(
      "GET /api/blockchain/transactions/:transactionId error:",
      error,
    );

    res.status(500).json({
      success: false,
      message: "Failed to fetch blockchain transaction",
    });
  }
});

// Update booking status
app.patch("/api/bookings/:bookingId/status", async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses: readonly PrismaBookingStatus[] = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REFUND_PENDING", "REFUNDED"];
    if (typeof status !== "string" || !allowedStatuses.includes(status as PrismaBookingStatus)) {
      res.status(400).json({
        success: false,
        message: "A valid booking status is required",
      });
      return;
    }
    const bookingStatus = status as PrismaBookingStatus;

    const result = await prisma.$transaction(async (tx) => {
      const previous = await tx.booking.findUniqueOrThrow({
        where: { bookingId: req.params.bookingId },
      });
      if (previous.status === bookingStatus) {
        const unchanged = await tx.booking.findUniqueOrThrow({
          where: { bookingId: req.params.bookingId },
          include: { traveler: true },
        });
        return { booking: unchanged, ledger: null };
      }
      const booking = await tx.booking.update({
        where: { bookingId: req.params.bookingId },
        data: { status: bookingStatus },
        include: { traveler: true },
      });

      const ledger = await createBlockchainTransaction({
        type: `BOOKING_${bookingStatus}`,
        entityType: "BOOKING",
        entityId: booking.bookingId,
        payload: { bookingId: booking.bookingId, status: booking.status },
      }, tx);

      const persistedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { blockchainHash: ledger.transaction.hash },
        include: { traveler: true },
      });
      await createNotification(tx, {
        idempotencyKey: `booking:${booking.bookingId}:status:${previous.status}:${booking.status}:${previous.updatedAt.toISOString()}`,
        travelerId: booking.travelerId,
        bookingId: booking.bookingId,
        type: "BOOKING_STATUS_UPDATED",
        title: "Booking status updated",
        message: `Booking ${booking.bookingId} changed from ${previous.status} to ${booking.status}.`,
        severity: booking.status === "CANCELLED" ? "WARNING" : "INFO",
        metadata: {
          previousStatus: previous.status,
          currentStatus: booking.status,
          transactionId: ledger.transaction.transactionId,
          blockchainHash: ledger.transaction.hash,
        },
      });
      return { booking: persistedBooking, ledger };
    });

    res.json({
      success: true,
      data: serializeBooking(result.booking),
      ...(result.ledger ? { blockchain: {
        transactionId: result.ledger.transaction.transactionId,
        transactionHash: result.ledger.transaction.hash,
        blockNumber: result.ledger.block.blockNumber,
      } } : {}),
    });
  } catch (error) {
    console.error("PATCH booking status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update booking status",
    });
  }
});

// Delete booking
app.delete("/api/bookings/:bookingId", async (req, res) => {
  try {
    await prisma.booking.delete({
      where: {
        bookingId: req.params.bookingId,
      },
    });

    res.json({
      success: true,
      message: "Booking deleted successfully",
    });
  } catch (error) {
    console.error("DELETE booking error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete booking",
    });
  }
});

// Unknown API route
app.use("/api", (_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`TrustTravel API running at http://localhost:${PORT}`);
});
