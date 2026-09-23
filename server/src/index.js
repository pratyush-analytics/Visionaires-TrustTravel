import express from "express";
import cors from "cors";
import prisma from "./prisma";
const app = express();
const PORT = 4000;
app.use(cors());
app.use(express.json());
// Health check
app.get("/api/health", async (_req, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;
        res.json({
            success: true,
            service: "TrustTravel API",
            status: "online",
            database: "connected",
            timestamp: new Date().toISOString(),
        });
    }
    catch {
        res.status(500).json({
            success: false,
            service: "TrustTravel API",
            status: "online",
            database: "disconnected",
        });
    }
});
// Trust network status
app.get("/api/trust/status", (_req, res) => {
    res.json({
        success: true,
        network: "TrustTravel Prototype Network",
        status: "operational",
        blockchain: "prototype",
        database: "SQLite",
    });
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
    }
    catch (error) {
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
        const { travelerId, name, email, phone, nationality, dateOfBirth, verificationStatus, travelStatus, trustScore, } = req.body;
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
    }
    catch (error) {
        console.error("POST /api/travelers error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create traveler",
        });
    }
});
app.patch("/api/travelers/:travelerId", async (req, res) => {
    try {
        const { travelerId } = req.params;
        const traveler = await prisma.traveler.update({
            where: { travelerId },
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
    }
    catch (error) {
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
    }
    catch (error) {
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
    }
    catch (error) {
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
    }
    catch (error) {
        console.error("GET /api/bookings/:bookingId error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch booking",
        });
    }
});
// Create booking
app.post("/api/bookings", async (req, res) => {
    try {
        const { bookingId, pnr, travelerId, type, provider, origin, destination, travelDate, amount, currency, details, blockchainHash, } = req.body;
        if (!bookingId ||
            !pnr ||
            !travelerId ||
            !type ||
            !provider ||
            amount === undefined) {
            res.status(400).json({
                success: false,
                message: "bookingId, pnr, travelerId, type, provider and amount are required",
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
                provider,
                origin,
                destination,
                travelDate,
                amount: Number(amount),
                currency: currency ?? "INR",
                details,
                blockchainHash,
            },
            include: {
                traveler: true,
            },
        });
        res.status(201).json({
            success: true,
            data: booking,
        });
    }
    catch (error) {
        console.error("POST /api/bookings error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create booking",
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
        res.json({
            success: true,
            data: booking,
        });
    }
    catch (error) {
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
    }
    catch (error) {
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
