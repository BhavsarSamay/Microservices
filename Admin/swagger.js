const swaggerJsdoc = require("swagger-jsdoc");
require("dotenv").config();

const baseUrl = process.env.SITE_URL;

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "MicroServices Admin API Documentation",
            version: "1.0.0",
            description: "API documentation for MicroServices Admin",
        },
        apis: [
            "./routes/*.js",
            "./routes/admin/*.js",
        ],
        components: {
            securitySchemes: {
                adminAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Admin JWT token in the format: Bearer <token>",
                },
                managerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description:
                        "Operation Manager JWT token in the format: Bearer <token>",
                },
                userAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "User JWT token in the format: Bearer <token>",
                },
            },
        },
    },
    apis: [
        "./routes/*.js",
        "./routes/admin/*.js",
    ],
};

// Generate Swagger specification
const swaggerSpec = swaggerJsdoc(options);

module.exports = {
    swaggerSpec,
};
