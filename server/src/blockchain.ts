import crypto from "crypto";
import type { Prisma } from "../generated/prisma/client";

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function createBlockchainTransaction(input: {
  type: string;
  entityType: string;
  entityId: string;
  payload: Record<string, unknown>;
}, db: Prisma.TransactionClient) {
  const transactionId = `TX-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  const latestBlock = await db.blockchainBlock.findFirst({
    orderBy: {
      blockNumber: "desc",
    },
  });

  const blockNumber = latestBlock ? latestBlock.blockNumber + 1 : 1;
  const previousHash = latestBlock?.blockHash ?? "GENESIS";

  const timestamp = new Date().toISOString();

  const transactionPayload = JSON.stringify({
    transactionId,
    type: input.type,
    entityType: input.entityType,
    entityId: input.entityId,
    payload: input.payload,
    timestamp,
  });

  const transactionHash = sha256(
    `${previousHash}:${transactionPayload}`,
  );

  const blockHash = sha256(
    `${blockNumber}:${previousHash}:${transactionHash}:${timestamp}`,
  );

  const block = await db.blockchainBlock.create({
    data: {
      blockNumber,
      blockHash,
      previousHash,
      timestamp: new Date(timestamp),
      nonce: 0,
    },
  });

  const transaction = await db.blockchainTransaction.create({
    data: {
      transactionId,
      blockId: block.id,
      type: input.type,
      entityType: input.entityType,
      entityId: input.entityId,
      payload: JSON.stringify(input.payload),
      hash: transactionHash,
      status: "CONFIRMED",
    },
  });

  return {
    transaction,
    block,
  };
}
