const mongoose = require("mongoose");
require("dotenv").config({ path: "../.env" });
mongoose.set("strictQuery", false); ``

const MONGO_URL = process.env.MONGO_URL;

mongoose
    .connect(MONGO_URL, {
        // useNewUrlParser: true,
        // useUnifiedTopology: true,
    })
    .then((res) => {
        console.log("Connect DB...");
    })
    .catch((err) => {
        console.log(err);
        process.exit(1);
    });
exports.mongoose;
