-- Backfill notifications only from TrustTravel booking, event, and claim records that already exist.
INSERT INTO "Notification" (
  "id", "notificationId", "idempotencyKey", "travelerId", "bookingId", "type",
  "title", "message", "severity", "read", "metadata", "createdAt", "updatedAt"
)
SELECT
  'notification-history-booking-' || tx."transactionId",
  'NT-HISTORY-' || tx."transactionId",
  'history:ledger:' || tx."transactionId",
  booking."travelerId",
  booking."bookingId",
  CASE WHEN tx."type" = 'BOOKING_CONFIRMED' THEN 'BOOKING_CONFIRMED' ELSE 'BOOKING_STATUS_UPDATED' END,
  CASE WHEN tx."type" = 'BOOKING_CONFIRMED' THEN 'Booking confirmed' ELSE 'Booking status updated' END,
  CASE WHEN tx."type" = 'BOOKING_CONFIRMED'
    THEN 'Booking ' || booking."bookingId" || ' was confirmed.'
    ELSE 'Booking ' || booking."bookingId" || ' status event ' || tx."type" || ' was recorded.'
  END,
  CASE WHEN tx."type" LIKE '%CANCELLED%' THEN 'WARNING' WHEN tx."type" = 'BOOKING_CONFIRMED' THEN 'SUCCESS' ELSE 'INFO' END,
  0,
  json_object('transactionId', tx."transactionId", 'blockchainHash', tx."hash"),
  tx."createdAt",
  tx."createdAt"
FROM "BlockchainTransaction" tx
JOIN "Booking" booking ON tx."entityType" = 'BOOKING' AND tx."entityId" = booking."bookingId"
WHERE tx."type" LIKE 'BOOKING_%'
  AND tx."type" <> 'BOOKING_CONFIRMED'
  AND NOT EXISTS (
    SELECT 1 FROM "Notification" n
    WHERE n."idempotencyKey" = 'history:ledger:' || tx."transactionId"
       OR json_extract(n."metadata", '$.transactionId') = tx."transactionId"
  );

INSERT INTO "Notification" (
  "id", "notificationId", "idempotencyKey", "travelerId", "bookingId", "type",
  "title", "message", "severity", "read", "metadata", "createdAt", "updatedAt"
)
SELECT
  'notification-history-confirmed-' || tx."transactionId",
  'NT-HISTORY-' || tx."transactionId",
  'history:ledger:' || tx."transactionId",
  booking."travelerId",
  booking."bookingId",
  'BOOKING_CONFIRMED',
  CASE WHEN booking."type" = 'FLIGHT' THEN 'Flight booking confirmed' ELSE 'Hotel booking confirmed' END,
  'Booking ' || booking."bookingId" || ' was confirmed.',
  'SUCCESS',
  0,
  json_object('transactionId', tx."transactionId", 'blockchainHash', tx."hash"),
  tx."createdAt",
  tx."createdAt"
FROM "BlockchainTransaction" tx
JOIN "Booking" booking ON tx."entityType" = 'BOOKING' AND tx."entityId" = booking."bookingId"
WHERE tx."type" = 'BOOKING_CONFIRMED'
  AND NOT EXISTS (
    SELECT 1 FROM "Notification" n
    WHERE n."idempotencyKey" = 'history:ledger:' || tx."transactionId"
       OR json_extract(n."metadata", '$.transactionId') = tx."transactionId"
  );

INSERT INTO "Notification" (
  "id", "notificationId", "idempotencyKey", "travelerId", "bookingId", "type",
  "title", "message", "severity", "read", "metadata", "createdAt", "updatedAt"
)
SELECT
  'notification-history-event-' || event."eventId",
  'NT-HISTORY-' || event."eventId",
  'history:event:' || event."eventId",
  COALESCE(booking."travelerId", baggageTraveler."id"),
  COALESCE(booking."bookingId", baggage."bookingId"),
  event."type",
  CASE event."type"
    WHEN 'BAGGAGE_CHECKED_IN' THEN 'Baggage checked in'
    WHEN 'BAGGAGE_SECURITY_SCREENING' THEN 'Baggage in security screening'
    WHEN 'BAGGAGE_LOADED' THEN 'Baggage loaded'
    WHEN 'BAGGAGE_IN_TRANSIT' THEN 'Baggage in transit'
    WHEN 'BAGGAGE_ARRIVED' THEN 'Baggage arrived'
    WHEN 'BAGGAGE_DELIVERED' THEN 'Baggage delivered'
    WHEN 'BAGGAGE_DELAYED' THEN 'Baggage delayed'
    WHEN 'FLIGHT_DELAYED' THEN 'Flight delayed'
    ELSE 'Flight cancelled'
  END,
  CASE
    WHEN event."type" LIKE 'BAGGAGE_%' THEN 'Travel event ' || event."type" || ' was recorded for baggage ' || event."entityId" || '.'
    ELSE 'Travel event ' || event."type" || ' was recorded for booking ' || COALESCE(booking."bookingId", event."entityId") || '.'
  END,
  CASE WHEN event."type" IN ('BAGGAGE_DELAYED', 'FLIGHT_CANCELLED') THEN 'WARNING' WHEN event."type" IN ('BAGGAGE_ARRIVED', 'BAGGAGE_DELIVERED') THEN 'SUCCESS' ELSE 'INFO' END,
  0,
  json_object(
    'eventId', event."eventId",
    'baggageTagId', event."baggageTagId",
    'transactionId', tx."transactionId",
    'blockchainHash', tx."hash"
  ),
  event."createdAt",
  event."createdAt"
FROM "TravelEvent" event
JOIN "BlockchainTransaction" tx ON tx."transactionId" = event."transactionId"
LEFT JOIN "Booking" booking ON booking."bookingId" = COALESCE(event."bookingId", json_extract(event."payload", '$.bookingId'))
LEFT JOIN "Baggage" baggage ON baggage."tagId" = COALESCE(event."baggageTagId", CASE WHEN event."entityType" = 'BAGGAGE' THEN event."entityId" END)
LEFT JOIN "Traveler" baggageTraveler ON baggageTraveler."travelerId" = baggage."travelerId"
WHERE event."type" IN (
  'BAGGAGE_CHECKED_IN', 'BAGGAGE_SECURITY_SCREENING', 'BAGGAGE_LOADED', 'BAGGAGE_IN_TRANSIT',
  'BAGGAGE_ARRIVED', 'BAGGAGE_DELIVERED', 'BAGGAGE_DELAYED', 'FLIGHT_DELAYED', 'FLIGHT_CANCELLED'
)
  AND NOT EXISTS (
    SELECT 1 FROM "Notification" n
    WHERE n."idempotencyKey" = 'history:event:' || event."eventId"
       OR json_extract(n."metadata", '$.eventId') = event."eventId"
  );

INSERT INTO "Notification" (
  "id", "notificationId", "idempotencyKey", "travelerId", "bookingId", "type",
  "title", "message", "severity", "read", "metadata", "createdAt", "updatedAt"
)
SELECT
  'notification-history-claim-' || claim."claimId" || '-' || stages."type",
  'NT-HISTORY-' || claim."claimId" || '-' || stages."type",
  'history:claim:' || claim."claimId" || ':' || stages."type",
  booking."travelerId",
  booking."bookingId",
  stages."type",
  stages."title",
  stages."message" || booking."bookingId" || '.',
  stages."severity",
  0,
  json_object('claimId', claim."claimId", 'triggerEventId', claim."triggerEventId", 'transactionId', stages."transactionId", 'blockchainHash', stages."blockchainHash"),
  claim."createdAt",
  claim."createdAt"
FROM "InsuranceClaim" claim
JOIN "Booking" booking ON booking."bookingId" = claim."bookingId"
JOIN (
  SELECT "claimId", 'INSURANCE_CLAIM_CREATED' AS "type", 'Prototype claim created' AS "title", 'A prototype claim was created for booking ' AS "message", 'INFO' AS "severity", "claimCreatedTransactionId" AS "transactionId", "claimCreatedHash" AS "blockchainHash" FROM "InsuranceClaim"
  UNION ALL
  SELECT "claimId", 'REFUND_INITIATED', 'Prototype refund processing started', 'Prototype refund processing started for booking ', 'INFO', "refundInitiatedTransactionId", "refundInitiatedHash" FROM "InsuranceClaim"
  UNION ALL
  SELECT "claimId", 'REFUND_COMPLETED', 'Prototype refund completed', 'Prototype refund processing completed for booking ', 'SUCCESS', "refundCompletedTransactionId", "refundCompletedHash" FROM "InsuranceClaim"
) stages ON stages."claimId" = claim."claimId"
WHERE NOT EXISTS (
  SELECT 1 FROM "Notification" n
  WHERE n."idempotencyKey" = 'history:claim:' || claim."claimId" || ':' || stages."type"
     OR (n."type" = stages."type" AND json_extract(n."metadata", '$.claimId') = claim."claimId")
);
