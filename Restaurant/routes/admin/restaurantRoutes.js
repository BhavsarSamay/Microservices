const express = require("express");
const router = express.Router();
const RestaurantController = require("../../controllers/admin/restaurantController");
const makeRequest = require("../../middleware/make-request.js");
const adminMiddleware = require("../../middleware/adminMiddleware.js");
const helper = require("../../helper/index.js");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

try {
    if (!fs.existsSync(path.join("./", process.env.ROOMS))) {
        fs.mkdirSync(path.join("./", process.env.ROOMS), { recursive: true });
    }
} catch (error) {
    console.log(error);
}

// Function to sanitize file names
const sanitizeFileName = (filename) => {
    return filename.replace(/[^a-zA-Z0-9.]/g, "_"); // Replace unwanted characters
};

// Configure multer for file upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join("./", process.env.ROOMS));
    },
    filename: function (req, file, cb) {
        const sanitizedFileName =
            helper.generateRandomString(5) +
            "-" +
            sanitizeFileName(file.originalname);
        cb(null, sanitizedFileName);
    },
});

// File filter to restrict allowed file types
const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        "image/png",
        "image/jpg",
        "image/jpeg",
        "image/webp",
        "image/gif",
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only .png, .jpg, and .jpeg formats are allowed!"), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: fileFilter,
});

/**
 * @swagger
 * /api/restaurant/admin/restaurant/add:
 *   post:
 *     summary: Add a new restaurant
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     consumes:
 *       - multipart/form-data
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 maxLength: 155
 *               logo:
 *                 type: string
 *                 format: binary
 *               address:
 *                 type: string
 *                 maxLength: 256
 *               email:
 *                 type: string
 *                 format: email
 *                 maxLength: 256
 *               mobile:
 *                 type: string
 *                 maxLength: 20
 *               vat_percent:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               service_tax_percent:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       201:
 *         description: Restaurant added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant added successfully
 *       409:
 *         description: Restaurant already exists
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant already exists.
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Validation error
 *                 errors:
 *                   type: object
 *                   example:
 *                     title:
 *                       message: The title field is required.
 */
router.post(
    "/add",
    makeRequest,
    upload.single("logo"),
    adminMiddleware,
    RestaurantController.add
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/edit/{id}:
 *   put:
 *     summary: Edit a restaurant
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the restaurant to be updated
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 maxLength: 155
 *               logo:
 *                 type: string
 *                 format: binary
 *               address:
 *                 type: string
 *                 maxLength: 256
 *               email:
 *                 type: string
 *                 format: email
 *                 maxLength: 256
 *               mobile:
 *                 type: string
 *                 maxLength: 20
 *               vat_percent:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               service_tax_percent:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       200:
 *         description: Restaurant details updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant details updated successfully
 *       404:
 *         description: Data not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Data not found!
 *       409:
 *         description: Restaurant already exists with same title
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant already exists with same title.
 */
router.put(
    "/edit/:id",
    makeRequest,
    upload.single("logo"),
    adminMiddleware,
    RestaurantController.edit
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/delete/{id}:
 *   delete:
 *     summary: Delete a restaurant
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the restaurant to delete
 *     responses:
 *       200:
 *         description: Restaurant deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant deleted successfully
 *       404:
 *         description: Restaurant not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Restaurant not found
 *       422:
 *         description: Validation error for invalid ID
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Validation error
 *                 errors:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: object
 *                       properties:
 *                         message:
 *                           type: string
 *                           example: Invalid restaurant ID
 */
router.delete(
    "/delete/:id",
    makeRequest,
    adminMiddleware,
    RestaurantController.delete
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/list:
 *   get:
 *     summary: Get list of restaurants
 *     description: Retrieve a paginated list of restaurants. Supports optional search by title.
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     parameters:
 *       - in: query
 *         title: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         title: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         title: search
 *         schema:
 *           type: string
 *         description: Search keyword to filter restaurants by title
 *     responses:
 *       200:
 *         description: List of restaurants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: ok
 *                 result:
 *                   type: object
 *                   properties:
 *                     docs:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           title:
 *                             type: string
 *                             example: "Domino's Pizza"
 *                     totalDocs:
 *                       type: integer
 *                       example: 25
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *       500:
 *         description: Server error
 */
router.get(
    "/list",
    makeRequest,
    adminMiddleware,
    RestaurantController.list
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/detail/{id}:
 *   get:
 *     summary: Get details of a restaurant
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the restaurant to retrieve
 *     responses:
 *       200:
 *         description: Restaurant details fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: ok
 *                 result:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                       example: "The Great Indian Restaurant"
 *       404:
 *         description: Restaurant not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Details not found
 */
router.get(
    "/detail/:id",
    makeRequest,
    adminMiddleware,
    RestaurantController.detail
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/menu_detail:
 *   get:
 *     summary: Get menu configuration details
 *     description: Retrieves menu configuration details including above_name, below_name, and amount.
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     responses:
 *       200:
 *         description: Menu configuration details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: ok
 *                 result:
 *                   type: object
 *                   properties:
 *                     above_name:
 *                       type: string
 *                       example: "Lunch Combo"
 *                     below_name:
 *                       type: string
 *                       example: "Includes starter, main course, and dessert"
 *                     amount:
 *                       type: number
 *                       example: 299
 *       404:
 *         description: Menu configuration not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Details not found
 *       500:
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: An unexpected error occurred.
 */
router.get(
    "/menu_detail",
    makeRequest,
    adminMiddleware,
    RestaurantController.menu_detail
);

/**
 * @swagger
 * /api/restaurant/admin/restaurant/add_edit_menu:
 *   post:
 *     summary: Add or edit food and drinks items in the menu
 *     description: Creates or updates the menu with food and drinks items. The items must be sent as comma-separated strings.
 *     tags:
 *       - Restaurant
 *     security:
 *       - adminAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - food_item
 *               - drinks_item
 *             properties:
 *               food_item:
 *                 type: string
 *                 example: "Pizza, Burger, Pasta"
 *               drinks_item:
 *                 type: string
 *                 example: "Coke, Lemonade, Water"
 *     responses:
 *       201:
 *         description: Menu updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Menu updated successfully
 *                 result:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                       example: 64ef5b9a2f41d50e6ad3c123
 *                     food_item:
 *                       type: string
 *                       example: "Pizza,Burger,Pasta"
 *                     drinks_item:
 *                       type: string
 *                       example: "Coke,Lemonade,Water"
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Validation error
 *                 errors:
 *                   type: object
 *                   example:
 *                     food_item:
 *                       message: The food_item field is required and must be a string.
 *       500:
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: An unexpected error occurred.
 */
router.post(
    "/add_edit_menu",
    makeRequest,
    adminMiddleware,
    RestaurantController.add_edit_menu
);

module.exports = router;
