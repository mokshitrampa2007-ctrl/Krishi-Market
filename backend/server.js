const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const os = require("os");
require("dotenv").config();

// Supabase client & connection helper
const supabase = require("./config/supabase");
const { connectSupabase } = require("./config/supabase");

// Helper to get local network IP addresses
function getNetworkIPs() {
    const interfaces = os.networkInterfaces();
    const ips = [];
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === "IPv4" && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }
    return ips;
}

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Import all routes
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const userRoutes = require("./routes/userRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";

// Enable trust proxy for cloud deployment
app.set("trust proxy", 1);

// Configure CORS
const rawCorsOrigin = process.env.CORS_ORIGIN || "*";
let corsOriginSetting = true;
if (rawCorsOrigin === "*") {
    corsOriginSetting = true;
} else if (rawCorsOrigin.includes(",")) {
    const allowedList = rawCorsOrigin.split(",").map(item => item.trim());
    corsOriginSetting = (origin, callback) => {
        if (!origin || allowedList.includes(origin)) {
            callback(null, true);
        } else {
            callback(null, true);
        }
    };
} else {
    corsOriginSetting = rawCorsOrigin;
}

app.use(cors({
    origin: corsOriginSetting,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for uploaded product images
app.use("/uploads", express.static(uploadsDir));

// Serve frontend static files
const frontendDir = path.join(__dirname, "../frontend");
if (fs.existsSync(frontendDir)) {
    app.use(express.static(frontendDir));
}

// Mount API Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);

// Health check endpoint
app.get("/api/health", async (req, res) => {
    try {
        const { error } = await supabase
            .from("products")
            .select("id")
            .limit(1);

        if (error && !error.message.includes("does not exist")) {
            throw error;
        }

        res.status(200).json({
            success: true,
            database: "Supabase PostgreSQL",
            connected: true,
            message: "Krishi Market API is running smoothly with Supabase!",
            environment: process.env.NODE_ENV || "development",
            timestamp: new Date().toISOString(),
            ips: getNetworkIPs()
        });
    } catch (error) {
        console.error("Supabase health check error:", error);
        res.status(500).json({
            success: false,
            database: "Supabase PostgreSQL",
            connected: false,
            message: error.message
        });
    }
});

// Dynamic config endpoint for frontends
app.get("/api/config", (req, res) => {
    const networkIPs = getNetworkIPs();
    const protocol = req.protocol || "http";
    const host = req.get("host") || `localhost:${PORT}`;
    res.json({
        success: true,
        port: PORT,
        environment: process.env.NODE_ENV || "development",
        database: "Supabase PostgreSQL",
        networkIPs: networkIPs,
        currentOrigin: `${protocol}://${host}`,
        localUrl: `http://localhost:${PORT}`,
        networkUrls: networkIPs.map(ip => `http://${ip}:${PORT}`)
    });
});

// Root API test
app.get("/api", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to Krishi Market API (Powered by Supabase)!",
        docs: {
            auth: "/api/auth",
            products: "/api/products",
            cart: "/api/cart",
            orders: "/api/orders"
        }
    });
});

// Friendly fallback for direct page routes when served by Express
if (fs.existsSync(frontendDir)) {
    app.get("/products", (req, res) => {
        const prodPath = path.join(frontendDir, "products", "products.html");
        if (fs.existsSync(prodPath)) return res.sendFile(prodPath);
        res.sendFile(path.join(frontendDir, "index.html"));
    });

    app.get("/cart", (req, res) => {
        const cartPath = path.join(frontendDir, "customer", "cart.html");
        if (fs.existsSync(cartPath)) return res.sendFile(cartPath);
        res.sendFile(path.join(frontendDir, "index.html"));
    });

    app.get("/login", (req, res) => {
        const loginPath = path.join(frontendDir, "login.html");
        if (fs.existsSync(loginPath)) return res.sendFile(loginPath);
        res.sendFile(path.join(frontendDir, "index.html"));
    });

    app.get("/register", (req, res) => {
        const regPath = path.join(frontendDir, "register.html");
        if (fs.existsSync(regPath)) return res.sendFile(regPath);
        res.sendFile(path.join(frontendDir, "index.html"));
    });

    app.get("/sql-editor", (req, res) => {
        const sqlPath = path.join(frontendDir, "sql-editor.html");
        if (fs.existsSync(sqlPath)) return res.sendFile(sqlPath);
        res.sendFile(path.join(frontendDir, "index.html"));
    });
}

// Error handling middleware
app.use(errorMiddleware);

function printServerBanner() {
    const networkIPs = getNetworkIPs();
    console.log("=================================================");
    console.log(`🌾 Krishi Market Server running (Supabase DB)`);
    console.log(`🏠 Local:   http://localhost:${PORT}`);
    console.log(`🗄️ SQL UI:  http://localhost:${PORT}/sql-editor.html`);
    if (networkIPs.length > 0) {
        networkIPs.forEach(ip => {
            console.log(`📱 Network: http://${ip}:${PORT}  <-- Use this on phone/tablet/other PCs`);
        });
    } else {
        console.log(`📱 Network: http://0.0.0.0:${PORT}`);
    }
    console.log("=================================================");
}

if (require.main === module) {
    function startListening() {
        const server = app.listen(PORT, HOST, () => {
            printServerBanner();
        });

        server.on("error", (err) => {
            if (err.code === "EADDRINUSE") {
                console.error(`\n❌ ERROR: Port ${PORT} is already in use by another application or server instance.`);
                console.log(`💡 Tip: Close the existing terminal running the server, or change PORT in backend/.env\n`);
            } else {
                console.error("❌ Server listen error:", err.message);
            }
            process.exit(1);
        });
    }

    connectSupabase()
        .then(() => startListening())
        .catch((err) => {
            console.warn("⚠️ Supabase initialization warning:", err.message);
            startListening();
        });
}

module.exports = app;