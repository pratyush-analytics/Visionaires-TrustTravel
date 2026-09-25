-- CreateTable
CREATE TABLE "InsuranceClaim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "claimId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "triggerEventId" TEXT NOT NULL,
    "triggerType" TEXT NOT NULL,
    "eligibilityStatus" TEXT NOT NULL,
    "compensationAmount" REAL NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "claimCreatedTransactionId" TEXT NOT NULL,
    "claimCreatedHash" TEXT NOT NULL,
    "refundInitiatedTransactionId" TEXT NOT NULL,
    "refundInitiatedHash" TEXT NOT NULL,
    "refundCompletedTransactionId" TEXT NOT NULL,
    "refundCompletedHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "travelerId" TEXT,
    CONSTRAINT "InsuranceClaim_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("bookingId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InsuranceClaim_triggerEventId_fkey" FOREIGN KEY ("triggerEventId") REFERENCES "TravelEvent" ("eventId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InsuranceClaim_claimCreatedTransactionId_fkey" FOREIGN KEY ("claimCreatedTransactionId") REFERENCES "BlockchainTransaction" ("transactionId") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InsuranceClaim_refundInitiatedTransactionId_fkey" FOREIGN KEY ("refundInitiatedTransactionId") REFERENCES "BlockchainTransaction" ("transactionId") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InsuranceClaim_refundCompletedTransactionId_fkey" FOREIGN KEY ("refundCompletedTransactionId") REFERENCES "BlockchainTransaction" ("transactionId") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InsuranceClaim_travelerId_fkey" FOREIGN KEY ("travelerId") REFERENCES "Traveler" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TravelEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "baggageTagId" TEXT,
    "bookingId" TEXT,
    "payload" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TravelEvent_baggageTagId_fkey" FOREIGN KEY ("baggageTagId") REFERENCES "Baggage" ("tagId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TravelEvent_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("bookingId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TravelEvent_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "BlockchainTransaction" ("transactionId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TravelEvent" ("baggageTagId", "createdAt", "entityId", "entityType", "eventId", "id", "payload", "transactionId", "type") SELECT "baggageTagId", "createdAt", "entityId", "entityType", "eventId", "id", "payload", "transactionId", "type" FROM "TravelEvent";
DROP TABLE "TravelEvent";
ALTER TABLE "new_TravelEvent" RENAME TO "TravelEvent";
CREATE UNIQUE INDEX "TravelEvent_eventId_key" ON "TravelEvent"("eventId");
CREATE UNIQUE INDEX "TravelEvent_transactionId_key" ON "TravelEvent"("transactionId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "InsuranceClaim_claimId_key" ON "InsuranceClaim"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "InsuranceClaim_triggerEventId_key" ON "InsuranceClaim"("triggerEventId");

-- CreateIndex
CREATE UNIQUE INDEX "InsuranceClaim_claimCreatedTransactionId_key" ON "InsuranceClaim"("claimCreatedTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "InsuranceClaim_refundInitiatedTransactionId_key" ON "InsuranceClaim"("refundInitiatedTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "InsuranceClaim_refundCompletedTransactionId_key" ON "InsuranceClaim"("refundCompletedTransactionId");

-- CreateIndex
CREATE INDEX "InsuranceClaim_bookingId_createdAt_idx" ON "InsuranceClaim"("bookingId", "createdAt");
