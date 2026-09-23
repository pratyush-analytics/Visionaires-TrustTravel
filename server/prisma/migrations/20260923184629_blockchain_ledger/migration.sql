-- CreateTable
CREATE TABLE "BlockchainBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "blockNumber" INTEGER NOT NULL,
    "blockHash" TEXT NOT NULL,
    "previousHash" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nonce" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "BlockchainTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transactionId" TEXT NOT NULL,
    "blockId" TEXT,
    "type" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BlockchainTransaction_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "BlockchainBlock" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "BlockchainBlock_blockNumber_key" ON "BlockchainBlock"("blockNumber");

-- CreateIndex
CREATE UNIQUE INDEX "BlockchainBlock_blockHash_key" ON "BlockchainBlock"("blockHash");

-- CreateIndex
CREATE UNIQUE INDEX "BlockchainTransaction_transactionId_key" ON "BlockchainTransaction"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "BlockchainTransaction_hash_key" ON "BlockchainTransaction"("hash");
