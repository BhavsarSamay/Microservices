const moment = require("moment");
const fs = require("fs");
const pathLib = require("path");
const Jimp = require("jimp");
const sharp = require("sharp");
const path = require("path");
const ffmpeg = require("fluent-ffmpeg");

exports.generateRandomString = (length, isNumber = false) => {
	var result = "";
	if (isNumber) {
		var characters = "123456789";
	} else {
		var characters =
			"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
	}
	var charactersLength = characters.length;
	for (var i = 0; i < length; i++) {
		result += characters.charAt(Math.floor(Math.random() * charactersLength));
	}
	return result;
	z;
};

exports.writeErrorLog = async (req, error) => {
	const requestURL = req.protocol + "://" + req.get("host") + req.originalUrl;
	const requestBody = JSON.stringify(req.body);
	const date = moment().format("MMMM Do YYYY, h:mm:ss a");
	fs.appendFileSync(
		"errorLog.log",
		"REQUEST DATE : " +
			date +
			"\n" +
			"API URL : " +
			requestURL +
			"\n" +
			"API PARAMETER : " +
			requestBody +
			"\n" +
			"Error : " +
			error +
			"\n\n"
	);
};

exports.resizeImage = async (params) => {
	try {
		if (!params || !params.filename) return;
		const fileName = params.filename;
		let newPath = params.path;
		if (!fileName.match(/\.(jpe?g|png|gif|svg)$/gi)) return;

		const newFileName = `${fileName}`;
		const newFilePath = pathLib.join(params.thumbnailDir, newFileName);
		await sharp(newPath)
			.resize({ width: 800 })
			.jpeg({ quality: 60 })
			.toFile(newFilePath);

		return newFileName;
	} catch (err) {
		console.log("Error while resize image:", err);
	}
};

exports.convertImages = async (inputPath) => {
	try {
		const parsedPath = path.parse(inputPath);

		if (!parsedPath.ext.match(/\.(jpe?g|png|gif|svg)$/i)) {
			console.log(
				`Skipping conversion: unsupported file format (${parsedPath.ext})`
			);
			return parsedPath.base;
		}

		const outputPath = path.join(parsedPath.dir, `${parsedPath.name}.webp`);
		const newFileName = `${parsedPath.name}.webp`;

		await sharp(inputPath).webp({ quality: 80 }).toFile(outputPath);

		// Delete the original file
		fs.unlinkSync(inputPath);

		return newFileName;
	} catch (error) {
		console.error("Error converting image:", error);
		throw error;
	}
};

exports.getSlugName = (title) => {
	const titleLOwerCase = title.toLowerCase();
	const slug = titleLOwerCase.replace(/ /g, "-");
	return slug;
};

// remove image
exports.unlink_image = async (path) => {
	try {
		return await fs.promises.unlink(path);
	} catch (err) {
		console.error("Error deleting uploaded file:", err);
	}
};

exports.calculateTimeAgo = (date) => {
	try {
		const now = new Date();
		const diffInSeconds = Math.floor((now - new Date(date)) / 1000);

		if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
		const diffInMinutes = Math.floor(diffInSeconds / 60);
		if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
		const diffInHours = Math.floor(diffInMinutes / 60);
		if (diffInHours < 24) return `${diffInHours} hours ago`;
		const diffInDays = Math.floor(diffInHours / 24);
		if (diffInDays < 30) return `${diffInDays} days ago`;
		const diffInMonths = Math.floor(diffInDays / 30);
		if (diffInMonths < 12) return `${diffInMonths} months ago`;
		const diffInYears = Math.floor(diffInMonths / 12);
		return `${diffInYears} years ago`;
	} catch (err) {
		console.error("Error while calculate time:", err);
	}
};

exports.calculateTimeLeft = (date) => {
	try {
		const now = new Date();
		const targetDate = new Date(date);
		const diffInSeconds = Math.floor((targetDate - now) / 1000);

		if (diffInSeconds <= 0) return "Expired";
		if (diffInSeconds < 60) return `${diffInSeconds} seconds left`;
		const diffInMinutes = Math.floor(diffInSeconds / 60);
		if (diffInMinutes < 60) return `${diffInMinutes} minutes left`;
		const diffInHours = Math.floor(diffInMinutes / 60);
		if (diffInHours < 24) return `${diffInHours} hours left`;
		const diffInDays = Math.floor(diffInHours / 24);
		if (diffInDays < 30) return `${diffInDays} days left`;
		const diffInMonths = Math.floor(diffInDays / 30);
		if (diffInMonths < 12) return `${diffInMonths} months left`;
		const diffInYears = Math.floor(diffInMonths / 12);
		return `${diffInYears} years left`;
	} catch (err) {
		console.error("Error while calculating time left:", err);
		return "invalid date";
	}
};

exports.getStartDateFromFilter = (filter) => {
	const today = new Date();
	let startDate;

	switch (filter) {
		case "daily":
			startDate = new Date();
			startDate.setHours(0, 0, 0, 0);
			break;
		case "7days":
			startDate = new Date();
			startDate.setDate(today.getDate() - 7);
			break;
		case "month":
			startDate = new Date(today.getFullYear(), today.getMonth(), 1);
			break;
		case "quarter":
			const currentMonth = today.getMonth();
			const currentQuarter = Math.floor(currentMonth / 3);
			startDate = new Date(today.getFullYear(), currentQuarter * 3, 1);
			break;
		case "year":
			startDate = new Date(today.getFullYear(), 0, 1);
			break;
		case "all":
			startDate = new Date("2024-01-01");
			break;
		default:
			throw new Error(
				"Invalid filter. Use daily, 7days, month, quarter, year, or all"
			);
	}
	return startDate;
};

exports.getFeedbackTag = (feedbackText = "") => {
	const text = feedbackText.toLowerCase().replace(/[^\w\s]/gi, ""); // normalize punctuation

	const normalize = (str) =>
		str
			.toLowerCase()
			.replace(/[^\w\s]/gi, "") // remove punctuation
			.replace(/ing\b|ed\b|s\b/g, ""); // rudimentary stemming

	const tags = {
		1: [
			"delivery delay",
			"late delivery",
			"shipment delay",
			"shipping issue",
			"not delivered",
			"delayed arrival",
			"waiting for package",
			"logistics problem",
			"package stuck",
			"no tracking update",
			"order delay",
			"shipping took too long",
			"courier problem",
			"arrived late",
			"delivery problem",
			"delayed shipment",
			"lost package",
			"package missing",
			"tracking issue",
			"shipping delay",
			"delivery slow",
			"no delivery",
			"no package",
			"where is my order",
			"still waiting for package",
			"did not receive order",
		],
		2: [
			"payment failed",
			"transaction declined",
			"card not working",
			"payment issue",
			"charged twice",
			"unable to pay",
			"refund not received",
			"billing error",
			"money deducted",
			"payment not going through",
			"payment gateway error",
			"checkout error",
			"wrong amount charged",
			"payment stuck",
			"cannot pay",
			"failed payment",
			"double charge",
			"problem with payment",
			"checkout failed",
			"transaction error",
			"not able to checkout",
			"credit card failed",
			"amount deducted but no order",
			"payment problem",
		],
		3: [
			"website crashed",
			"page not loading",
			"bug",
			"error message",
			"cannot login",
			"login not working",
			"button not working",
			"site issue",
			"broken link",
			"form not submitting",
			"site is slow",
			"unable to click",
			"blank screen",
			"lagging",
			"site unresponsive",
			"website crash",
			"unable to load site",
			"error on page",
			"technical issue",
			"site down",
			"login issue",
			"crash",
			"loading error",
			"page error",
			"server error",
			"nothing loads",
			"web page broken",
			"site failure",
			"slow website",
			"glitch",
		],
	};

	const matchedTags = [];

	const normalizedText = normalize(text);

	for (const [tagId, phrases] of Object.entries(tags)) {
		const matched = phrases.some((phrase) => {
			const normalizedPhrase = normalize(phrase);
			return normalizedText.includes(normalizedPhrase);
		});
		if (matched) matchedTags.push(parseInt(tagId));
	}

	return matchedTags.length > 0 ? matchedTags : [];
};

exports.formatDuration = (seconds) => {
	try {
		if (seconds < 60) {
			return `${seconds} seconds`;
		}

		const minutes = seconds / 60;
		if (minutes < 60) {
			return `${minutes.toFixed(1)} minutes`;
		}

		const hours = minutes / 60;
		if (hours < 24) {
			return `${hours.toFixed(1)} hours`;
		}

		const days = hours / 24;
		if (days < 30) {
			return `${days.toFixed(1)} days`;
		}

		const months = days / 30;
		if (months < 12) {
			return `${months.toFixed(1)} months`;
		}

		const years = months / 12;
		return `${years.toFixed(1)} years`;
	} catch (err) {
		console.error("Error while formatting duration:", err);
		return "";
	}
};

exports.getSupportCategory = (subject, message) => {
	const content = `${subject} ${message}`
		.toLowerCase()
		.replace(/[^\w\s]/gi, "");
	const keywords = {
		paymentFailure: [
			"payment failed",
			"payment issue",
			"card declined",
			"transaction error",
			"billing error",
			"payment not going through",
			"unable to pay",
			"credit card rejected",
			"payment gateway issue",
			"charged twice",
			"refund not received",
			"payment stuck",
			"checkout failed",
			"payment declined",
		],
		accountAccess: [
			"login failed",
			"cannot access",
			"forgot password",
			"account locked",
			"2fa issue",
			"login problem",
			"unable to sign in",
			"reset password",
			"authentication failed",
			"access denied",
			"security code not received",
			"email not recognized",
			"cannot reset password",
			"locked out of account",
		],
		orderIssue: [
			"order not received",
			"wrong product",
			"delayed order",
			"missing item",
			"shipment problem",
			"order issue",
			"package not delivered",
			"received damaged item",
			"wrong item shipped",
			"item broken",
			"late delivery",
			"order tracking issue",
			"incomplete order",
			"delivery failed",
		],
	};

	for (const [category, terms] of Object.entries(keywords)) {
		if (terms.some((term) => content.includes(term))) return category;
	}

	return "other";
};

exports.classifySentiment = (feedback) => {
	const positiveWords = [
		"good",
		"great",
		"excellent",
		"amazing",
		"awesome",
		"fantastic",
		"love",
		"liked",
		"satisfied",
		"happy",
		"perfect",
		"wonderful",
		"delightful",
		"pleasant",
		"enjoyed",
		"superb",
		"best",
		"recommend",
		"impressed",
		"positive",
		"smooth",
		"efficient",
		"helpful",
		"fast",
		"responsive",
		"clear",
		"easy",
		"user-friendly",
		"reliable",
	];

	const negativeWords = [
		"bad",
		"terrible",
		"awful",
		"horrible",
		"worst",
		"poor",
		"hate",
		"dislike",
		"unsatisfied",
		"slow",
		"problem",
		"issue",
		"confusing",
		"bug",
		"crash",
		"hard",
		"difficult",
		"frustrating",
		"negative",
		"laggy",
		"unreliable",
		"complicated",
		"unhelpful",
		"delayed",
		"disappointed",
		"disappointing",
		"inconvenient",
		"missing",
		"failed",
		"broken",
	];

	let score = 0;
	const words = feedback.toLowerCase().split(/\W+/);

	words.forEach((word) => {
		if (positiveWords.includes(word)) score++;
		if (negativeWords.includes(word)) score--;
	});

	if (score > 0) return 1;
	if (score < 0) return 2;
	return 3;
};

//generate unique id
exports.generateUniqueId = async (model, field, prefix = "") => {
	try {
		while (true) {
			const randomNumber = Math.floor(Math.random() * 1000000)
				.toString()
				.padStart(6, "0");
			const id = `${prefix}${randomNumber}`;
			const existsCode = await model.findOne({ [field]: id });
			if (!existsCode) {
				return id;
			}
		}
	} catch (err) {
		console.error("Error while generate unique id:", err);
	}
};

//get email template
exports.get_content = async (fileName, data) => {
	try {
		let htmlContent = "";
		htmlContent = fs.readFileSync("../templates/" + fileName, "utf-8");
		htmlContent = await replacePlaceholders(htmlContent, data);
		return htmlContent;
	} catch (error) {
		console.log(error);
	}
};

// Replace placeholders in the HTML with actual data
async function replacePlaceholders(htmlContent, data) {
	for (const key in data) {
		const regex = new RegExp(`{{${key}}}`, "g");
		htmlContent = htmlContent.replace(regex, data[key]);
	}
	return htmlContent;
}

exports.convertVideos = async (inputPath) => {
	try {
		const parsedPath = path.parse(inputPath);

		if (!parsedPath.ext.match(/\.(mp4|webm|ogg|mov|avi|mkv)$/i)) {
			console.log(
				`Skipping conversion: unsupported file format (${parsedPath.ext})`
			);
			return parsedPath.base;
		}

		const newFileName = `${parsedPath.name}-compressed.mp4`; 
		const outputPath = path.join(parsedPath.dir, newFileName);

		await new Promise((resolve, reject) => {
			ffmpeg(inputPath)
				.outputOptions([
					"-vcodec libx264",
					"-crf 28",
					"-preset veryfast", 
				])
				.on("end", () => {
					try {
						fs.unlinkSync(inputPath);
					} catch (err) {
						console.warn("Could not delete original file:", err);
					}

					resolve();
				})
				.on("error", (err) => {
					console.error("Error compressing video:", err);
					reject(err);
				})
				.save(outputPath);
		});

		return newFileName;
	} catch (error) {
		console.error("Error in convertVideos:", error);
		throw error;
	}
};
