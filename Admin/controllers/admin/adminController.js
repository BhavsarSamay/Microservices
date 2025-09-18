const niv = require("node-input-validator");
const AdminModel = require("../../models/adminModel.js");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const fs = require("fs");
const path = require("path");
const emailHelper = require("../../helper/email.js");
const helper = require("../../helper/helper");
const TwoFactorAuthenticationSchema = require("../../models/twoFactorAuthentication.js");
const RestaurantModel = require("../../models/restaurantModel.js");


exports.addAdmin = async (req, res, next) => {
    try {
        const objValidation = new niv.Validator(req.body, {
            name: "required",
            email: "required|email",
            password: "required",
        });

        const matched = await objValidation.check();
        if (!matched) {
            return res
                .status(422)
                .send({ message: "Validation error", errors: objValidation.errors });
        }

        let { name, email, password } = req.body;

        const checkEmail = await AdminModel.findOne({ email });
        if (checkEmail) {
            return res.status(409).send({ message: "Email already exists" });
        }

        let adminObject = {
            name,
            email,
            password: await bcrypt.hash(password, 10),
        };

        if (req.file) {
            const rootDir = path.resolve(__dirname, "../../..");
            const uploadDir = path.join(rootDir, process.env.ADMIN_PROFILE);

            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }

            const webpFileName = await helper.convertToWebP(req.file.path, uploadDir);

            adminObject.profile_pic = webpFileName;
        }

        const newAdmin = await AdminModel.create(adminObject);

        return res.status(201).send({
            message: "Admin created successfully",
        });
    } catch (error) {
        next(error);
    }
};

// Admin login
exports.adminLogin = async (req, res, next) => {
    const objValidation = new niv.Validator(req.body, {
        email: "required|email",
        password: "required",
    });
    const matched = await objValidation.check();

    if (!matched) {
        return res
            .status(422)
            .send({ message: "Validation error", errors: objValidation.errors });
    }

    try {
        let { email, password } = req.body;

        let admin_data = await AdminModel.aggregate([
            {
                $match: {
                    $expr: {
                        $eq: [{ $toLower: "$email" }, email.trim().toLowerCase()],
                    },
                },
            },
        ]);

        let admin = admin_data[0];

        if (admin === null || admin === undefined) {
            return res.status(409).json({
                message: "No record Found with this email address",
            });
        }

        const passwordResult = await bcrypt.compare(
            password?.trim(),
            admin.password
        );
        if (passwordResult === false) {
            return res.status(409).json({
                message: "Invalid email or password",
            });
        }

        if (admin.two_factor_authentication) {
            return res.status(307).json({
                Two_FA: admin.two_factor_authentication,
            });
        }

        const jwt_token = await jwt.sign(
            {
                email: admin?.email,
                id: admin?._id,
                version: admin?.version,
            },
            process.env.JWT_KEY,
            {
                expiresIn: "2d",
            }
        );
        if (
            admin.profile_pic == "" ||
            admin.profile_pic == null ||
            admin.profile_pic == undefined
        ) {
            admin.profile_pic = "";
        } else {
            admin.profile_pic =
                process.env.ADMINBASEURL + process.env.ADMIN_PROFILE + admin.profile_pic;
        }

        delete admin.version;
        delete admin.password;
        delete admin.createdAt;
        delete admin.updatedAt;
        delete admin.__v;
        return res.status(200).json({
            message: "Admin Logged in successfully.",
            token: jwt_token,
            result: admin,
        });
    } catch (error) {
        next(error);
    }
};

// Update the two factor authentication status
exports.updateStatus = async (req, res, next) => {
    try {
        const id = req.userData.id;
        const two_factor_authentication = req.body.status;
        const result = await AdminModel.findByIdAndUpdate(
            id,
            { $set: { two_factor_authentication: two_factor_authentication } },
            {
                new: true,
            }
        );

        return res.status(200).json({
            message: "Status has been successfully updated",
        });
    } catch (error) {
        next(error);
    }
};

// Admin change password
exports.changePassword = async (req, res, next) => {
    try {
        const objValidation = new niv.Validator(req.body, {
            new_password: "required|minLength:6",
            old_password: "required|minLength:4",
        });
        const matched = await objValidation.check();

        if (!matched) {
            return res.status(422).send({
                message: "Validation error",
                errors: objValidation.errors,
            });
        }

        let { new_password, old_password } = req.body;
        const id = req.userData.id;

        const admin = await AdminModel.findById(id);

        // const compare = await bcrypt.compare(old_password, admin.password)
        const compare = await bcrypt.compare(old_password, admin.password);

        if (!compare) {
            return res.status(409).send({ message: "Invalid current password" });
        }

        // if (await bcrypt.compare(new_password, admin.password)) {
        if (await bcrypt.compare(admin.password, new_password)) {
            return res
                .status(409)
                .send({ message: "New password cannot be same as current password" });
        }

        if (req.userData.status == 1) {
            // const hash = await bcrypt.hash(new_password, 10);
            const hash = await bcrypt.hash(new_password, 10);

            let result = await AdminModel.findByIdAndUpdate(
                id,
                {
                    $set: {
                        password: hash,
                        version: Date.now(),
                    },
                },
                { new: true }
            );

            const token = jwt.sign(
                {
                    email: result?.email,
                    id: result?._id,
                    version: result?.version,
                },
                process.env.JWT_KEY,
                {
                    expiresIn: "2d",
                }
            );

            return res.status(200).json({
                token: token,
                message: "Password updated successfully.",
            });
        } else if (req.userData.status == 0) {
            return res.status(409).json({
                message:
                    "Your account is currently deactivated. Please contact the administrator for assistance.",
            });
        } else {
            return res.status(409).json({
                message: "No Record Found.",
            });
        }
    } catch (error) {
        next(error);
    }
};

// Update Admin
exports.editAdmin = async (req, res, next) => {
    try {
        console.log("reached 6868686786786786767")

        const id = req.userData.id;
        const { name, email } = req.body;
        const updateObj = {};

        const existingAdmin = await AdminModel.findById(id);

        if (!existingAdmin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        const rootDir = path.resolve(__dirname, "../../..");
        const uploadDir = path.join(rootDir, process.env.ADMIN_PROFILE);
        console.log(rootDir, "ROOOOOT DIR")
        console.log(uploadDir, "UPLOAD DIR")

        if (req.file) {
            // Convert uploaded image to WebP

            const webpFileName = await helper.convertToWebP(req.file.path, uploadDir);
            console.log("reached aaaaaaaaaaaaaaaaaaaaaaaaaaaa")


            // delete file from upload folder
            if (
                existingAdmin.profile_pic &&
                fs.existsSync(
                    path.join(
                        rootDir,
                        process.env.ADMIN_PROFILE,
                        existingAdmin.profile_pic
                    )
                )
            ) {
                fs.unlinkSync(
                    path.join(
                        rootDir,
                        process.env.ADMIN_PROFILE,
                        existingAdmin.profile_pic
                    )
                );
            }

            updateObj.profile_pic = webpFileName; //req.file.filename;
        }

        // Update the name if provided
        if (name) updateObj.name = name;

        // Validate and update email if provided
        if (email) {
            const userResult = await AdminModel.findOne({
                _id: { $ne: new mongoose.Types.ObjectId(id) }, // Exclude the current admin
                email: email,
                status: { $in: [1, 2] },
            });

            if (userResult) {
                return res.status(409).json({
                    message: "Email already exists",
                });
            }

            updateObj.email = email;
        }

        await AdminModel.findByIdAndUpdate(
            id,
            { $set: updateObj },
            { new: true } // Return the updated document
        );

        return res.status(200).json({
            message: "Admin has been successfully updated",
        });
    } catch (error) {
        next(error);
    }
};

// Send Verification Mail
exports.sendMail = async (req, res, next) => {
    try {
        const objValidation = new niv.Validator(req.body, {
            email: "required|email",
            resend: "required|in:1,2", // 1 = send 2 = resend
        });

        const matched = await objValidation.check();
        if (!matched) {
            return res.status(422).json({
                message: "Validation error",
                error: objValidation.errors,
            });
        }
        const { resend, email } = req.body;

        let checkEmail = await AdminModel.findOne({
            $expr: {
                $eq: [{ $toLower: "$email" }, email.trim().toLowerCase()],
            },
        });

        if (checkEmail) {
            const otp = helper.generateRandomString(6, true);
            const token = await generateUniqueToken();
            await TwoFactorAuthenticationSchema({
                token: token,
                code: otp,
            }).save();
            let subject = "Microservices Admin - Email Verification";

            let data = {};
            data.OTP = otp;
            data.support_email = process.env.SUPPORT_EMAIL;
            data.LOGO = process.env.ADMINBASEURL + process.env.LOGO_PNG;

            const content = await emailHelper.emailTemplate(data, 1);

            await emailHelper.sendMail(email, subject, content);
            let message = "Verification code has been sent to your email address.";
            if (resend == 2) {
                message = "Verification code has been resent to your email address.";
            }
            return res.status(200).json({
                message: message,
                token: token,
            });
        } else {
            return res.status(404).json({
                message: "No admin with this email found",
            });
        }
    } catch (error) {
        next(error);
    }
};

// Generate a new unique token for otp verification
const generateUniqueToken = async () => {
    while (true) {
        const token = helper.generateRandomString(56);
        const existsToken = await TwoFactorAuthenticationSchema.findOne({
            token: token,
        });
        if (!existsToken) {
            return token;
        }
    }
};

// Check otp
exports.checkOTP = async (req, res, next) => {
    const ObjValidation = new niv.Validator(req.body, {
        otp: "required|length:6",
        token: "required",
        email: "required|email",
    });
    const matched = await ObjValidation.check();
    if (!matched) {
        return res.status(422).json({
            message: "validation error",
            error: ObjValidation.errors,
        });
    }
    const { otp, email } = req.body;
    try {
        const loginData = await TwoFactorAuthenticationSchema.findOne({
            code: Number(otp),
            token: req.body.token,
        });
        if (!loginData) {
            return res.status(402).json({
                message: "Invalid verification details, Please try again.",
            });
        }
        let admin_data = await AdminModel.aggregate([
            {
                $match: {
                    $expr: {
                        $eq: [{ $toLower: "$email" }, email.trim().toLowerCase()],
                    },
                },
            },
        ]);

        let admin = admin_data[0];

        if (admin === null || admin === undefined) {
            return res.status(409).json({
                message: "Invalid email",
            });
        }

        const token = await jwt.sign(
            {
                email: admin.email,
                id: admin._id,
                version: admin?.version,
            },
            process.env.JWT_KEY,
            {
                expiresIn: "2d",
            }
        );

        if (
            admin.profile_pic == "" ||
            admin.profile_pic == null ||
            admin.profile_pic == undefined
        ) {
            admin.profile_pic = "";
        } else {
            admin.profile_pic =
                process.env.ADMINBASEURL + process.env.ADMIN_PROFILE + admin.profile_pic;
        }

        delete admin.password;
        delete admin.createdAt;
        delete admin.updatedAt;
        delete admin.__v;

        // delete the token and otp after verified
        await TwoFactorAuthenticationSchema.deleteOne({ _id: loginData._id });

        return res.status(200).json({
            message: "Verification code verified successfully.",
            token: token,
            result: admin,
        });
    } catch (error) {
        next(error);
    }
};

// Retrieve admin data
exports.auth = async (req, res, next) => {
    try {
        let userData = await AdminModel.aggregate([
            { $match: { _id: new mongoose.Types.ObjectId(req.userData.id) } },
            {
                $project: {
                    name: 1,
                    email: 1,
                    profile_pic: 1,
                    status: 1,
                    two_factor_authentication: 1,
                },
            },
        ]);

        const user = userData[0];
        if (user.profile_pic == "") {
            user.profile_pic = await helper.getImageUrl(user.profile_pic, user.name);
        } else {
            user.profile_pic =
                process.env.ADMINBASEURL + process.env.ADMIN_PROFILE + user.profile_pic;
        }
        return res.status(200).send({
            message: "Admin auth Retrieved",
            result: user,
        });
    } catch (error) {
        next(error);
    }
};

// Admin Logout
exports.logout = async (req, res, next) => {
    try {
        return res.status(200).json({ message: "Logged Out Successfully" });
    } catch (error) {
        next(error);
    }
};


exports.listRestaurant = async (req, res, next) => {
    try {

        // console.log("reached restaurant list")
        let {
            limit,
            page,
            search, // search by title
        } = req.query;

        if ([null, undefined, "", 1, "null", "undefined"].includes(page)) {
            page = 1;
        }
        if ([null, undefined, "", 1, "null", "undefined"].includes(limit)) {
            limit = 10;
        }

        if ([1, "", 0, "undefined", "null", undefined, null].includes(search)) {
            search = "";
        }

        const option = {
            limit: limit,
            page: page,
        };

        let matchObj = {};

        if (search) {
            matchObj.$or = [{ title: { $regex: search, $options: "i" } }];
        }

        let restaurant_list = RestaurantModel.aggregate([
            {
                $match: matchObj,
            },
            {
                $addFields: {
                    lowerName: { $toLower: "$title" }, // convert name to lowercase
                },
            },
            {
                $sort: {
                    lowerName: 1,
                },
            },
            {
                $project: {
                    title: 1,
                    logo: {
                        $cond: {
                            if: { $eq: ["$logo", ""] },
                            then: "",
                            else: {
                                $concat: [process.env.RESTAURANTURL, process.env.LOGO, "$logo"],
                            },
                        },
                    },
                },
            },
        ]);

        let result = await RestaurantModel.aggregatePaginate(
            restaurant_list,
            option
        );

        return res.status(200).json({
            message: "ok",
            result,
        });
    } catch (error) {
        next(error);
    }
};