const AdminModel = require("../models/adminModel");
const jwt = require("jsonwebtoken");

module.exports = async (req, res, next) => {
    try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded = await jwt.verify(token, process.env.JWT_KEY);


        const { id } = decoded;
        const userData = await AdminModel.findOne({ _id: id });
        if (!userData || decoded.version !== userData.version) {
            return res.status(401).json({
                message: "Authentication failed. Please try again.",
            });
        }
        req.userData = userData;
        next();
    } catch (err) {
        return res.status(401).json({
            message: "Authentication failed. Please try again.",
        });
    }
};
