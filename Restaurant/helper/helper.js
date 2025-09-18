const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

exports.getSlugName = (title) => {
    const titleLOwerCase = title.toLowerCase();
    const slug = titleLOwerCase.replace(/ /g, "-");
    return slug;
};

exports.convertToWebp = async (imagePath, outputFolder) => {
    try {
        const ext = path.extname(imagePath).toLowerCase();
        let fileName = "";
        let outputPath = "";

        // Skip conversion if the image is already in WebP format
        if (ext === ".webp") {
            fileName = `${path.basename(imagePath, ext)}.webp`;
            outputPath = path.join(outputFolder, fileName);

            return { fileName, outputPath };
        }

        if (!fs.existsSync(imagePath)) {
            console.error("Image not found:", imagePath);
            return;
        }

        fileName = `${path.basename(imagePath, ext)}.webp`;
        outputPath = path.join(outputFolder, fileName);

        await sharp(imagePath)
            .withMetadata()
            .rotate()
            .toFormat("webp", { quality: 60 })
            .toFile(outputPath);

        // Delete the original file after conversion
        try {
            fs.unlinkSync(imagePath);
            console.log("Original image deleted:", imagePath);
        } catch (error) {
            console.error("Error deleting the original file:", error.message);
        }

        return { fileName, outputPath };
    } catch (error) {
        console.error("Error occurred in convertToWebp:", error);
    }
};

exports.resizeImageThumb = async (name, imagePath, outputFolder) => {
    try {
        // Ensure output folder exists
        if (!fs.existsSync(outputFolder)) {
            fs.mkdirSync(outputFolder, { recursive: true });
        }

        const newFilePath = path.join(outputFolder, name);

        // Use sharp to resize without rotating based on EXIF
        const image = sharp(imagePath);
        const targetWidth = parseInt(process.env.P_THUMBNAIL_WIDTH) || 350;
        const targetHeight = parseInt(process.env.P_THUMBNAIL_HEIGHT) || 350;

        // Resize the image without rotating based on EXIF orientation
        await image
            .withMetadata()
            .resize({ width: 1200 })
            .resize(targetWidth, targetHeight)
            .sharpen() // add sharpening
            .toFile(newFilePath); // Save the file

        return name;
    } catch (err) {
        console.error("Error resizing image:", err);
        return null;
    }
};
