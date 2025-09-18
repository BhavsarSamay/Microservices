const mongoose = require("mongoose");
let aggregatePaginate = require("mongoose-aggregate-paginate-v2");
let mongoosePaginate = require("mongoose-paginate-v2");

const MenuSchema = new mongoose.Schema(
    {
        food_item: {
            type: String,
            required: true,
        },
        drinks_item: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

MenuSchema.plugin(aggregatePaginate);
MenuSchema.plugin(mongoosePaginate);
module.exports = mongoose.model("menu", MenuSchema);