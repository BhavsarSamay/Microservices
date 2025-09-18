const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const swaggerUi = require("swagger-ui-express");
const cors = require("cors");

require("dotenv").config({ path: "./.env" });
const app = express();
app.use(cors());

app.use(
    "/restaurant-docs",
    createProxyMiddleware({
        target: process.env.RESTAURANTBASEURL + "api-docs",
        changeOrigin: true,
        logLevel: "debug",
    })
);

app.use(
    "/admin-docs",
    createProxyMiddleware({
        target: process.env.ADMINBASEURL + "api-docs",
        changeOrigin: true,
        logLevel: "debug",
    })
);

app.use(
    "/api/restaurant",
    createProxyMiddleware({
        target: process.env.RESTAURANTBASEURL + "api/restaurant",
        changeOrigin: true,
        logLevel: "debug",
    })
);

app.use(
    "/api/admin",
    createProxyMiddleware({
        target: process.env.ADMINBASEURL + "api/admin",
        changeOrigin: true,
        logLevel: "debug",
    })
);

// CORS headers
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "*");

    if (req.method === "OPTIONS") {
        res.header("Access-Control-Allow-Methods", "PUT, POST, PATCH, DELETE");
        return res.status(200).json({});
    }
    next();
});

module.exports = { app };
