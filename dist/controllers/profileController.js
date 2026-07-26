"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProfile = exports.getProfile = void 0;
const User_1 = __importDefault(require("../models/User"));
const allowedImageTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const maxImageBytes = 2 * 1024 * 1024;
const validateProfileImage = (value) => {
    if (!value)
        return { valid: true, value: "" };
    if (typeof value !== "string") {
        return { valid: false, message: "Profile image must be a valid image string." };
    }
    if (value.startsWith("http://") || value.startsWith("https://")) {
        return { valid: true, value };
    }
    if (!value.startsWith("data:image/")) {
        return { valid: false, message: "Profile image must be a valid uploaded image or URL." };
    }
    const match = value.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!match) {
        return { valid: false, message: "Profile image is not a supported data URL." };
    }
    const mimeType = match[1];
    if (!allowedImageTypes.includes(mimeType)) {
        return { valid: false, message: "Only PNG, JPG, JPEG, and WEBP images are allowed." };
    }
    const base64 = match[2];
    const padding = (base64.match(/=+$/)?.[0] || "").length;
    const bytes = Math.floor((base64.length * 3) / 4) - padding;
    if (bytes > maxImageBytes) {
        return { valid: false, message: "Profile image must be smaller than 2MB." };
    }
    return { valid: true, value };
};
const validatePhone = (value) => {
    if (!value)
        return { valid: true };
    const phoneRegex = /^\+?[1-9][0-9]{7,14}$/;
    return phoneRegex.test(value) ? { valid: true } : { valid: false, message: "Phone number must be a valid international format." };
};
const validateDate = (value) => {
    if (!value)
        return { valid: true };
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) {
        return { valid: false, message: "Date of birth must use YYYY-MM-DD format." };
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return { valid: false, message: "Date of birth is not valid." };
    }
    return { valid: true };
};
const toObjectRecord = (value) => {
    if (!value || typeof value !== "object")
        return {};
    if (typeof value.toObject === "function") {
        return value.toObject();
    }
    return value;
};
const getProfile = async (req, res) => {
    try {
        const user = await User_1.default.findById(req.user?._id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json({ profile: user });
    }
    catch (error) {
        return res.status(500).json({ message: "Failed to load profile", error: error.message });
    }
};
exports.getProfile = getProfile;
const updateProfile = async (req, res) => {
    try {
        const userId = req.user?.id?.toString() || req.user?._id?.toString();
        console.log("PROFILE BODY:", JSON.stringify(req.body));
        console.log("USER ID:", userId);
        if (!userId) {
            return res.status(401).json({ message: "Authentication required" });
        }
        const currentUser = await User_1.default.findById(userId);
        if (!currentUser) {
            return res.status(404).json({ message: "User not found" });
        }
        const payload = req.body || {};
        const incomingPersonalInfo = payload.personalInfo || payload;
        const incomingBillingAddress = payload.billingAddress || {};
        const incomingWithdrawalInfo = payload.withdrawalInfo || {};
        const nextPersonalInfo = {
            ...toObjectRecord(currentUser.personalInfo),
        };
        const nextBillingAddress = {
            ...toObjectRecord(currentUser.billingAddress),
        };
        const nextWithdrawalInfo = {
            ...toObjectRecord(currentUser.withdrawalInfo),
        };
        if (incomingPersonalInfo.profileImage !== undefined) {
            const imageValidation = validateProfileImage(incomingPersonalInfo.profileImage);
            if (!imageValidation.valid) {
                return res.status(400).json({ message: imageValidation.message });
            }
            nextPersonalInfo.profileImage = imageValidation.value;
        }
        if (incomingPersonalInfo.firstName !== undefined) {
            nextPersonalInfo.firstName = String(incomingPersonalInfo.firstName).trim();
        }
        if (incomingPersonalInfo.lastName !== undefined) {
            nextPersonalInfo.lastName = String(incomingPersonalInfo.lastName).trim();
        }
        if (incomingPersonalInfo.username !== undefined) {
            const username = String(incomingPersonalInfo.username).trim().toLowerCase();
            if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
                return res.status(400).json({ message: "Username must be 3-24 characters using letters, numbers, periods, underscores, or hyphens." });
            }
            const existingUser = await User_1.default.findOne({ "personalInfo.username": username, _id: { $ne: userId } });
            if (existingUser) {
                return res.status(409).json({ message: "Username is already taken." });
            }
            nextPersonalInfo.username = username;
        }
        if (incomingPersonalInfo.email !== undefined) {
            const providedEmail = String(incomingPersonalInfo.email).trim().toLowerCase();
            if (providedEmail && providedEmail !== currentUser.email.toLowerCase()) {
                return res.status(400).json({ message: "Email changes require verification before they can be applied." });
            }
            nextPersonalInfo.email = currentUser.email;
        }
        if (incomingPersonalInfo.phone !== undefined) {
            const phoneValidation = validatePhone(String(incomingPersonalInfo.phone).trim());
            if (!phoneValidation.valid) {
                return res.status(400).json({ message: phoneValidation.message });
            }
            nextPersonalInfo.phone = String(incomingPersonalInfo.phone).trim();
        }
        if (incomingPersonalInfo.dateOfBirth !== undefined) {
            const dateValidation = validateDate(String(incomingPersonalInfo.dateOfBirth).trim());
            if (!dateValidation.valid) {
                return res.status(400).json({ message: dateValidation.message });
            }
            nextPersonalInfo.dateOfBirth = String(incomingPersonalInfo.dateOfBirth).trim();
        }
        if (incomingPersonalInfo.gender !== undefined) {
            const genderValue = String(incomingPersonalInfo.gender).trim();
            const allowedGenders = ["Male", "Female", "Other / Third Gender", "Prefer not to say"];
            if (!allowedGenders.includes(genderValue)) {
                return res.status(400).json({ message: "Gender is invalid." });
            }
            nextPersonalInfo.gender = genderValue;
        }
        if (incomingPersonalInfo.country !== undefined) {
            nextPersonalInfo.country = String(incomingPersonalInfo.country).trim();
        }
        if (incomingPersonalInfo.countryCode !== undefined) {
            const countryCode = String(incomingPersonalInfo.countryCode).trim().toUpperCase();
            if (!/^[A-Z]{2}$/.test(countryCode)) {
                return res.status(400).json({ message: "Country code must be a two-letter ISO code." });
            }
            nextPersonalInfo.countryCode = countryCode;
        }
        if (incomingPersonalInfo.language !== undefined) {
            nextPersonalInfo.language = String(incomingPersonalInfo.language).trim();
        }
        if (incomingPersonalInfo.timezone !== undefined) {
            nextPersonalInfo.timezone = String(incomingPersonalInfo.timezone).trim();
        }
        if (incomingBillingAddress.address !== undefined) {
            nextBillingAddress.address = String(incomingBillingAddress.address).trim();
        }
        if (incomingBillingAddress.city !== undefined) {
            nextBillingAddress.city = String(incomingBillingAddress.city).trim();
        }
        if (incomingBillingAddress.state !== undefined) {
            nextBillingAddress.state = String(incomingBillingAddress.state).trim();
        }
        if (incomingBillingAddress.zip !== undefined) {
            nextBillingAddress.zip = String(incomingBillingAddress.zip).trim();
        }
        if (incomingBillingAddress.country !== undefined) {
            nextBillingAddress.country = String(incomingBillingAddress.country).trim();
        }
        if (incomingWithdrawalInfo.paymentMethod !== undefined) {
            nextWithdrawalInfo.paymentMethod = String(incomingWithdrawalInfo.paymentMethod).trim();
        }
        if (incomingWithdrawalInfo.bankDetails !== undefined) {
            nextWithdrawalInfo.bankDetails = String(incomingWithdrawalInfo.bankDetails).trim();
        }
        if (incomingWithdrawalInfo.usdtWallet !== undefined) {
            nextWithdrawalInfo.usdtWallet = String(incomingWithdrawalInfo.usdtWallet).trim();
        }
        if (incomingWithdrawalInfo.binanceDetails !== undefined) {
            nextWithdrawalInfo.binanceDetails = String(incomingWithdrawalInfo.binanceDetails).trim();
        }
        if (incomingWithdrawalInfo.paypalWiseDetails !== undefined) {
            nextWithdrawalInfo.paypalWiseDetails = String(incomingWithdrawalInfo.paypalWiseDetails).trim();
        }
        currentUser.set({
            personalInfo: nextPersonalInfo,
            billingAddress: nextBillingAddress,
            withdrawalInfo: nextWithdrawalInfo,
        });
        await currentUser.save();
        console.log("PROFILE SAVED FOR USER:", userId, currentUser.personalInfo);
        const updatedUser = await User_1.default.findById(userId).select("-password");
        return res.json({ message: "Profile updated successfully", profile: updatedUser });
    }
    catch (error) {
        return res.status(500).json({ message: "Failed to update profile", error: error.message });
    }
};
exports.updateProfile = updateProfile;
//# sourceMappingURL=profileController.js.map