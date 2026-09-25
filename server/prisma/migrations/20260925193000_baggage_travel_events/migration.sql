-- CreateTable
CREATE TABLE "Baggage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tagId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "travelerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CHECKED_IN',
    "resumeStatus" TEXT,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Baggage_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("bookingId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Baggage_travelerId_fkey" FOREIGN KEY ("travelerId") REFERENCES "Traveler" ("travelerId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TravelEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "baggageTagId" TEXT,
    "payload" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TravelEvent_baggageTagId_fkey" FOREIGN KEY ("baggageTagId") REFERENCES "Baggage" ("tagId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TravelEvent_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "BlockchainTransaction" ("transactionId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Baggage_tagId_key" ON "Baggage"("tagId");

-- CreateIndex
CREATE UNIQUE INDEX "Baggage_bookingId_key" ON "Baggage"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "TravelEvent_eventId_key" ON "TravelEvent"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "TravelEvent_transactionId_key" ON "TravelEvent"("transactionId");
