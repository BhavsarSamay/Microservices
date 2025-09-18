const RestaurantModel = require("../../models/restaurantModel");
const MenuModel = require("../../models/menuModel");
const niv = require("node-input-validator");
const Helper = require("../../helper/helper");
const mongoose = require("mongoose");

exports.add = async (req, res, next) => {
  try {
    const validator = new niv.Validator(req.body, {
      title: "required|maxLength:155",
      address: "maxLength:256",
      email: "email|maxLength:256",
      mobile: "maxLength:20",
      vat_percent: "numeric|min:0|max:100",
      service_tax_percent: "numeric|min:0|max:100",
    });

    const matched = await validator.check();
    if (!matched) {
      return res.status(422).send({
        message: "Validation error",
        errors: validator.errors,
      });
    }

    let { title, address, email, mobile, vat_percent, service_tax_percent } =
      req.body;
    let logo;

    if (req.file) {
      const updatedLogo = await Helper.convertToWebp(
        req.file.path,
        process.env.LOGO
      );
      logo = updatedLogo?.fileName;
    }

    const existing = await RestaurantModel.findOne({
      $expr: {
        $eq: [{ $toLower: "$title" }, title.trim().toLowerCase()],
      },
    });

    if (existing) {
      return res.status(409).send({
        message: "Restaurant already exists.",
      });
    }

    await RestaurantModel.create({
      title: title.trim(),
      logo,
      address: address?.trim() || "",
      email: email?.trim() || "",
      mobile: mobile?.trim() || "",
      vat_percent: vat_percent || 0,
      service_tax_percent: service_tax_percent || 0,
    });

    return res.status(201).send({
      message: "Restaurant added successfully",
    });
  } catch (error) {
    next(error);
  }
};

exports.edit = async (req, res, next) => {
  try {
    const id = new mongoose.Types.ObjectId(req.params.id);
    const existing = await RestaurantModel.findById(id);

    if (!existing) {
      return res.status(404).json({ message: "Data not found!" });
    }

    const validator = new niv.Validator(req.body, {
      title: "maxLength:155",
      address: "maxLength:256",
      email: "email|maxLength:256",
      mobile: "maxLength:20",
      vat_percent: "numeric|min:0|max:100",
      service_tax_percent: "numeric|min:0|max:100",
    });

    const matched = await validator.check();
    if (!matched) {
      return res.status(422).send({
        message: "Validation error",
        errors: validator.errors,
      });
    }

    const { title, address, email, mobile, vat_percent, service_tax_percent } =
      req.body;
    let logo;
    const updateObj = {};

    if (title) {
      const duplicate = await RestaurantModel.findOne({
        $expr: {
          $and: [
            { $eq: [{ $toLower: "$title" }, title.trim().toLowerCase()] },
            { $ne: ["$_id", id] },
          ],
        },
      });

      if (duplicate) {
        return res.status(409).send({
          message: "Restaurant already exists with same title.",
        });
      }

      updateObj.title = title.trim();
    }

    if (req.file) {
      const updatedLogo = await Helper.convertToWebp(
        req.file.path,
        process.env.LOGO
      );
      logo = updatedLogo?.fileName;
      updateObj.logo = logo;
    }

    if (address !== undefined) updateObj.address = address?.trim() || "";
    if (email !== undefined) updateObj.email = email?.trim() || "";
    if (mobile !== undefined) updateObj.mobile = mobile?.trim() || "";
    if (vat_percent !== undefined) updateObj.vat_percent = vat_percent;
    if (service_tax_percent !== undefined)
      updateObj.service_tax_percent = service_tax_percent;

    await RestaurantModel.findByIdAndUpdate(id, { $set: updateObj });

    return res.status(200).json({
      message: "Restaurant details updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

exports.delete = async (req, res, next) => {
  try {
    let id = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(422).json({
        message: "Validation error",
        errors: {
          id: {
            message: "Invalid restaurant ID",
          },
        },
      });
    }

    id = new mongoose.Types.ObjectId(id);

    const existing = await RestaurantModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        message: "Restaurant not found",
      });
    }

    await RestaurantModel.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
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

exports.detail = async (req, res, next) => {
  try {
    const id = req.params.id; // Unit id

    const result = await RestaurantModel.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id),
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
          address: 1,
          email: 1,
          mobile: 1,
          vat_percent: 1, 
          service_tax_percent: 1,
        },
      },
    ]);

    if (!result.length) {
      return res.status(404).json({
        message: "Details not found",
      });
    }

    return res.status(200).json({
      message: "ok",
      result: result[0],
    });
  } catch (error) {
    next(error);
  }
};

exports.add_edit_menu = async (req, res, next) => {
  try {
    let { food_item, drinks_item } = req.body;

    // Validation rules: must be strings (not arrays)
    const validationRules = {
      food_item: "required|string",
      drinks_item: "required|string",
    };

    const objValidation = new niv.Validator(req.body, validationRules);
    const matched = await objValidation.check();

    if (!matched) {
      return res.status(422).send({
        message: "Validation error",
        errors: objValidation.errors,
      });
    }

    // Clean up comma-separated string (remove extra spaces and empty items)
    const cleanItems = (str) =>
      str
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .join(",");

    const cleanedFood = cleanItems(food_item);
    const cleanedDrinks = cleanItems(drinks_item);

    let result;
    let menu = await MenuModel.findOne();

    if (!menu) {
      result = new MenuModel({
        food_item: cleanedFood,
        drinks_item: cleanedDrinks,
      });
      await result.save();
    } else {
      result = await MenuModel.findByIdAndUpdate(
        menu._id,
        {
          $set: {
            food_item: cleanedFood,
            drinks_item: cleanedDrinks,
          },
        },
        { new: true }
      );
    }

    res.status(201).json({
      message: "Menu updated successfully",
      result: result,
    });
  } catch (error) {
    next(error);
  }
};

exports.menu_detail = async (req, res, next) => {
  try {
    const result = await MenuModel.aggregate([
      {
        $project: {
          above_name: 1,
          below_name: 1,
          amount: 1,
          food_item: 1,
          drinks_item: 1,
        },
      },
    ]);

    if (!result.length) {
      return res.status(404).json({
        message: "Details not found",
      });
    }

    return res.status(200).json({
      message: "ok",
      result: result[0],
    });
  } catch (error) {
    next(error);
  }
};