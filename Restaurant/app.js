const express = require("express");
const app = express();
const morgan = require("morgan");
require("dotenv").config();
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const dbConfig = require("./config/db");
var cors = require("cors");
const multer = require("multer");
const { swaggerSpec } = require("./swagger");
const swaggerUi = require("swagger-ui-express");
const basicAuth = require("express-basic-auth");

// const categoryRoutes = require("./routes/admin/categoryRoutes");
// const ServiceCategoryRoutes = require("./routes/admin/serviceCategoryRoutes");
// const postCategoryRoutes = require("./routes/admin/postCategoryRoutes");

const swaggerAuth = basicAuth({
    users: {
        [process.env.SWAGGER_USER || "admin"]:
            process.env.SWAGGER_PASSWORD || "admin@123",
    },
    challenge: true,
    realm: "Microservices Restaurant API Documentation",
});

app.use(
    "/api-docs",
    swaggerAuth,
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customCss: ".swagger-ui .topbar { display: none }",
        customSiteTitle: "Microservices Restaurant API Documentation",
    })
);

const adminRestaurantRoutes = require("./routes/admin/restaurantRoutes");

mongoose.Promise = global.Promise;
app.use(cors());
app.use(morgan("dev"));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use("/Restaurant/uploads", express.static("uploads"));

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "*");

    if (req.method === "OPTIONS") {
        res.header("Access-Control-Allow-Methods", "PUT, POST, PATCH, DELETE");
        return res.status(200).json({});
    }
    next();
});
app.use(
    "/api/restaurant/admin/restaurant",
    adminRestaurantRoutes
);

app.use("/cancel", (req, res) => {
    console.log("cancel");
    console.log(req);
});
app.use("/success", (req, res) => {
    console.log("success");
    console.log(req);
});

app.use((req, res, next) => {
    const error = new Error("Not Found");
    error.status = 404;
    next(error);
});

app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        // Handle Multer-specific errors
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                message: "File too large. Max allowed size is 20MB.",
            });
        }

        return res.status(400).json({
            message: error.message,
        });
    }

    // General errors
    res.status(error.status || 500).json({
        message: error.message,
    });
});
module.exports = app;
