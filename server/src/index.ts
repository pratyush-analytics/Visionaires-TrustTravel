import express from "express";
import cors from "cors";
import prisma from "./prisma";
import { createBlockchainTransaction } from "./blockchain";

const app = express();
const PORT = 4000;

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
    const blockCount = await prisma.blockchainBlock.count();
    const transactionCount = await prisma.blockchainTransaction.count();

    res.json({
      success: true,
      network: "TrustTravel Prototype Network",
      status: "operational",
      blockchain: "prototype",
      database: "SQLite",
      blocks: blockCount,
      transactions: transactionCount,
    });
  } catch (error) {
    console.error("GET /api/trust/status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch trust network status",
    });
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
      data: travelers,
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
    const {
      travelerId,
      name,
      email,
      phone,
      nationality,
      dateOfBirth,
      verificationStatus,
      travelStatus,
      trustScore,
    } = req.body;

    if (!travelerId || !name || !email || !phone) {
      res.status(400).json({
        success: false,
        message: "travelerId, name, email and phone are required",
      });
      return;
    }

    const traveler = await prisma.traveler.create({
      data: {
        travelerId,
        name,
        email,
        phone,
        nationality,
        dateOfBirth,
        verificationStatus,
        travelStatus,
        trustScore,
      },
    });

    res.status(201).json({
      success: true,
      data: traveler,
    });
  } catch (error) {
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

    const traveler = await prisma.traveler.update({
      where: {
        travelerId,
      },
      data: {
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        nationality: req.body.nationality,
        dateOfBirth: req.body.dateOfBirth,
      },
    });

    res.json({
      success: true,
      message: "Traveler updated successfully",
      data: traveler,
    });
  } catch (error) {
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
      data: traveler,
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
      data: bookings,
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
      data: booking,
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
      !bookingId ||
      !pnr ||
      !travelerId ||
      !type ||
      !provider ||
      amount === undefined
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

    const booking = await prisma.booking.create({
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
        amount: Number(amount),
        currency: currency ?? "INR",
        details,
      },
      include: {
        traveler: true,
      },
    });

    // Create blockchain trust record
    const ledger = await createBlockchainTransaction({
      type: "BOOKING_CONFIRMED",
      entityType: "BOOKING",
      entityId: booking.bookingId,
      payload: {
        bookingId: booking.bookingId,
        pnr: booking.pnr,
        travelerId,
        travelerName: traveler.name,
        type: booking.type,
        provider: booking.provider,
        origin: booking.origin,
        destination: booking.destination,
        travelDate: booking.travelDate,
        amount: booking.amount,
        currency: booking.currency,
      },
    });

    // Attach blockchain transaction hash to booking
    const updatedBooking = await prisma.booking.update({
      where: {
        id: booking.id,
      },
      data: {
        blockchainHash: ledger.transaction.hash,
      },
      include: {
        traveler: true,
      },
    });

    res.status(201).json({
      success: true,
      data: updatedBooking,
      blockchain: {
        transactionId: ledger.transaction.transactionId,
        transactionHash: ledger.transaction.hash,
        blockNumber: ledger.block.blockNumber,
        blockHash: ledger.block.blockHash,
      },
    });
  } catch (error) {
    console.error("POST /api/bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create booking",
    });
  }
});

// Get blockchain blocks
app.get("/api/blockchain/blocks", async (_req, res) => {
  try {
    const blocks = await prisma.blockchainBlock.findMany({
      orderBy: {
        blockNumber: "desc",
      },
      include: {
        transactions: true,
      },
    });

    res.json({
      success: true,
      count: blocks.length,
      data: blocks,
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
app.get("/api/blockchain/transactions", async (_req, res) => {
  try {
    const transactions = await prisma.blockchainTransaction.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        block: true,
      },
    });

    res.json({
      success: true,
      count: transactions.length,
      data: transactions,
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
      data: transaction,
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

    if (!status) {
      res.status(400).json({
        success: false,
        message: "status is required",
      });
      return;
    }

    const booking = await prisma.booking.update({
      where: {
        bookingId: req.params.bookingId,
      },
      data: {
        status,
      },
    });

    // Create a blockchain event for important booking status changes
    const ledger = await createBlockchainTransaction({
      type: `BOOKING_${String(status).toUpperCase()}`,
      entityType: "BOOKING",
      entityId: booking.bookingId,
      payload: {
        bookingId: booking.bookingId,
        status: booking.status,
      },
    });

    await prisma.booking.update({
      where: {
        id: booking.id,
      },
      data: {
        blockchainHash: ledger.transaction.hash,
      },
    });

    res.json({
      success: true,
      data: booking,
      blockchain: {
        transactionId: ledger.transaction.transactionId,
        transactionHash: ledger.transaction.hash,
        blockNumber: ledger.block.blockNumber,
      },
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