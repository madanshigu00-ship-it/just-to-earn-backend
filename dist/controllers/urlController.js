"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOriginalUrl = exports.claimRedirect = exports.shortenViaApi = exports.deleteUrl = exports.updateUrl = exports.getQrCode = exports.createUrl = exports.getUserLinks = exports.redirectToOriginal = void 0;
const crypto_1 = __importDefault(require("crypto"));
const Url_1 = __importDefault(require("../models/Url"));
const Analytics_1 = __importDefault(require("../models/Analytics"));
const qrcode_1 = __importDefault(require("qrcode"));
const Wallet_1 = __importDefault(require("../models/Wallet"));
const CountryRate_1 = __importDefault(require("../models/CountryRate"));
const UAParser = require("ua-parser-js");
const geoip_lite_1 = __importDefault(require("geoip-lite"));
const catchAsync_1 = require("../utils/catchAsync");
console.log("SHORT_BASE_URL =", process.env.SHORT_BASE_URL);
const buildShortUrl = (code) => {
    const baseUrl = process.env.SHORT_BASE_URL ||
        "http://localhost:5000";
    return `${baseUrl}/${code}`;
};
const calculateEarning = (cpm) => Number((cpm / 1000).toFixed(8));
const MIN_VIEW_DURATION_MS = 5000;
const VIEW_COOLDOWN_MS = 5000;
const DEFAULT_COUNTDOWN_SECONDS = 5;
const getClientIp = (req) => req.headers["x-forwarded-for"]?.split(",")[0] || req.ip || "127.0.0.1";
const isLikelyBot = (req) => {
    const userAgent = String(req.headers["user-agent"] || "");
    return !userAgent || /bot|crawl|spider|slurp|curl|wget|headless|phantom/i.test(userAgent);
};
const buildVisitorContext = (req, code, country) => {
    const ip = req.headers["x-forwarded-for"]?.split(",")[0] ||
        req.ip ||
        "127.0.0.1";
    const parser = new UAParser(req.headers["user-agent"]);
    const ua = parser.getResult();
    const device = ua.device.type || "desktop";
    const browser = ua.browser.name || "Unknown";
    const os = ua.os.name || "Unknown";
    const referrer = req.headers.referer || "Direct";
    const geo = geoip_lite_1.default.lookup(ip);
    const city = ip === "::1" || ip === "127.0.0.1"
        ? "Kathmandu"
        : geo?.city || "Unknown";
    const fingerprint = `${code}:${country}:${ip}:${browser}:${device}:${os}`;
    return {
        ip,
        country,
        city,
        device,
        browser,
        os,
        referrer,
        fingerprint,
    };
};
const createSessionId = (urlId, code, fingerprint) => crypto_1.default.createHash("sha256").update(`${urlId}:${code}:${fingerprint}`).digest("hex");
const ensurePendingAnalytics = async ({ url, req, code, country, cpm, sessionId, }) => {
    const visitor = buildVisitorContext(req, code, country);
    const resolvedSessionId = sessionId || createSessionId(url._id.toString(), code, visitor.fingerprint);
    const visitorKey = crypto_1.default
        .createHash("sha256")
        .update(`${url._id.toString()}:${resolvedSessionId}:${visitor.ip}`)
        .digest("hex");
    let analytics = await Analytics_1.default.findOne({
        urlId: url._id,
        $or: [{ sessionId: resolvedSessionId }, { visitorKey }],
    });
    const now = new Date();
    const canReuseExisting = !!analytics && analytics.completionStatus === "pending";
    if (analytics && canReuseExisting) {
        analytics.lastSeenAt = now;
        analytics.cooldownUntil = new Date(now.getTime() + VIEW_COOLDOWN_MS);
        analytics.viewCount = (analytics.viewCount || 1) + 1;
        analytics.botDetected = analytics.botDetected || isLikelyBot(req);
        analytics.sessionId = resolvedSessionId;
        await analytics.save();
    }
    else if (!analytics) {
        analytics = await Analytics_1.default.create({
            urlId: url._id,
            sessionId: resolvedSessionId,
            visitorKey,
            ip: crypto_1.default.createHash("sha256").update(visitor.ip).digest("hex"),
            device: visitor.device,
            browser: visitor.browser,
            os: visitor.os,
            country,
            city: visitor.city,
            referrer: visitor.referrer,
            views: 1,
            earnings: 0,
            cpm,
            referralEarnings: 0,
            rewardClaimed: false,
            completionStatus: "pending",
            firstSeenAt: now,
            lastSeenAt: now,
            cooldownUntil: new Date(now.getTime() + VIEW_COOLDOWN_MS),
            viewCount: 1,
            botDetected: isLikelyBot(req),
        });
    }
    return {
        analytics,
        sessionId: analytics.sessionId,
        visitor,
    };
};
// ==========================
// REDIRECT SHORT URL
// ==========================
exports.redirectToOriginal = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { code } = req.params;
    const url = await Url_1.default.findOne({
        shortCode: code
    });
    if (!url) {
        return next(new catchAsync_1.AppError("Short link not found", 404));
    }
    if (!url.isActive) {
        return next(new catchAsync_1.AppError("Link disabled", 403));
    }
    url.clicks += 1;
    await url.save();
    const ip = getClientIp(req);
    const geo = geoip_lite_1.default.lookup(ip);
    const country = ip === "::1" || ip === "127.0.0.1"
        ? "NP"
        : geo?.country || "OTHER";
    const countryRate = await CountryRate_1.default.findOne({
        country
    });
    const cpm = countryRate?.cpm || 0;
    const requestedSessionId = req.query.sessionId;
    const { sessionId } = await ensurePendingAnalytics({
        url,
        req,
        code,
        country,
        cpm,
        sessionId: requestedSessionId,
    });
    const frontend = process.env.FRONTEND_URL ||
        "http://localhost:5173";
    res.redirect(`${frontend}/go/${url.shortCode}?sessionId=${sessionId}`);
});
exports.getUserLinks = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const owner = req.user._id;
    const links = await Url_1.default.find({
        owner
    })
        .sort({
        createdAt: -1
    });
    const linkIds = links.map((link) => link._id);
    const analyticsSummary = await Analytics_1.default.aggregate([
        {
            $match: {
                urlId: { $in: linkIds },
            },
        },
        {
            $group: {
                _id: "$urlId",
                totalClicks: { $sum: 1 },
                uniqueVisitors: { $addToSet: "$ip" },
                earnings: { $sum: "$earnings" },
                avgCpm: { $avg: "$cpm" },
            },
        },
        {
            $project: {
                _id: 1,
                totalClicks: 1,
                uniqueVisitors: { $size: "$uniqueVisitors" },
                earnings: 1,
                avgCpm: 1,
            },
        },
    ]);
    const analyticsMap = analyticsSummary.reduce((acc, item) => ({
        ...acc,
        [item._id.toString()]: item,
    }), {});
    const formatted = links.map(link => ({
        id: link._id,
        originalUrl: link.originalUrl,
        shortCode: link.shortCode,
        shortUrl: buildShortUrl(link.shortCode),
        qrUrl: `/api/url/${link._id}/qrcode`,
        clicks: link.clicks,
        earnings: analyticsMap[link._id.toString()]?.earnings || 0,
        uniqueVisitors: analyticsMap[link._id.toString()]?.uniqueVisitors || 0,
        createdAt: link.createdAt,
        linkType: link.linkType,
    }));
    res.json({
        success: true,
        links: formatted
    });
});
// ==========================
// CREATE URL
// ==========================
exports.createUrl = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { originalUrl, customAlias, title, linkType } = req.body;
    const owner = req.user._id;
    if (!originalUrl) {
        return next(new catchAsync_1.AppError("URL required", 400));
    }
    let shortCode = "";
    console.log("CREATE BODY:", req.body);
    if (customAlias) {
        const exists = await Url_1.default.findOne({
            shortCode: customAlias
        });
        if (exists) {
            return next(new catchAsync_1.AppError("Short code already exists", 409));
        }
        shortCode = customAlias;
    }
    else {
        do {
            shortCode = Math.random()
                .toString(36)
                .substring(2, 8);
        } while (await Url_1.default.findOne({
            shortCode
        }));
    }
    const url = await Url_1.default.create({
        originalUrl,
        shortCode,
        customAlias,
        title,
        linkType,
        owner
    });
    res.status(201).json({
        success: true,
        url: {
            id: url._id,
            shortCode: url.shortCode,
            shortUrl: buildShortUrl(url.shortCode),
            originalUrl: url.originalUrl
        }
    });
});
// ==========================
// QR CODE
// ==========================
exports.getQrCode = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const url = await Url_1.default.findOne({
        _id: req.params.id,
        owner: req.user._id
    });
    if (!url) {
        return next(new catchAsync_1.AppError("Link not found", 404));
    }
    const qr = await qrcode_1.default.toDataURL(buildShortUrl(url.shortCode));
    res.json({
        success: true,
        qrCode: qr
    });
});
// ==========================
// UPDATE
// ==========================
exports.updateUrl = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const url = await Url_1.default.findOne({
        _id: req.params.id,
        owner: req.user._id
    });
    if (!url) {
        return next(new catchAsync_1.AppError("Link not found", 404));
    }
    Object.assign(url, req.body);
    await url.save();
    res.json({
        success: true,
        url
    });
});
// ==========================
// DELETE
// ==========================
exports.deleteUrl = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const url = await Url_1.default.findOneAndDelete({
        _id: req.params.id,
        owner: req.user._id
    });
    if (!url) {
        return next(new catchAsync_1.AppError("Link not found", 404));
    }
    await Analytics_1.default.deleteMany({
        urlId: url._id
    });
    res.json({
        success: true,
        message: "Link deleted"
    });
});
// API SHORTENER
exports.shortenViaApi = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { url: originalUrl } = req.body;
    if (!originalUrl) {
        return next(new catchAsync_1.AppError("URL required", 400));
    }
    let shortCode = Math.random()
        .toString(36)
        .substring(2, 8);
    while (await Url_1.default.findOne({
        shortCode
    })) {
        shortCode =
            Math.random()
                .toString(36)
                .substring(2, 8);
    }
    const newUrl = await Url_1.default.create({
        originalUrl,
        shortCode,
        owner: req.user._id
    });
    res.status(201).json({
        success: true,
        shortUrl: buildShortUrl(newUrl.shortCode)
    });
});
exports.claimRedirect = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { code } = req.params;
    const sessionId = req.body?.sessionId || req.query.sessionId;
    if (!sessionId) {
        return next(new catchAsync_1.AppError("Session required", 400));
    }
    const url = await Url_1.default.findOne({ shortCode: code });
    if (!url) {
        return next(new catchAsync_1.AppError("Link not found", 404));
    }
    const analytics = await Analytics_1.default.findOne({
        urlId: url._id,
        sessionId,
    });
    if (!analytics) {
        return next(new catchAsync_1.AppError("Session not found", 404));
    }
    if (analytics.botDetected) {
        analytics.completionStatus = "expired";
        analytics.blocked = true;
        await analytics.save();
        return next(new catchAsync_1.AppError("Bot or suspicious activity detected", 403));
    }
    if (analytics.rewardClaimed || analytics.completionStatus === "completed") {
        return res.json({
            success: true,
            alreadyClaimed: true,
            redirectUrl: url.originalUrl,
            earnings: analytics.earnings || 0,
            sessionId,
        });
    }
    if (analytics.completionStatus === "expired") {
        return next(new catchAsync_1.AppError("This session has expired", 409));
    }
    const now = Date.now();
    const minimumViewDurationReached = analytics.firstSeenAt
        ? now - analytics.firstSeenAt.getTime() >= MIN_VIEW_DURATION_MS
        : false;
    if (!minimumViewDurationReached) {
        const remainingMs = Math.max(0, MIN_VIEW_DURATION_MS - (analytics.firstSeenAt ? now - analytics.firstSeenAt.getTime() : 0));
        return res.status(429).json({
            success: false,
            needsMoreTime: true,
            cooldownRemainingSeconds: Math.ceil(remainingMs / 1000),
            message: "Please wait for the full ad view window to finish.",
        });
    }
    const cooldownUntil = analytics.cooldownUntil ? analytics.cooldownUntil.getTime() : now;
    const cooldownRemainingMs = Math.max(0, cooldownUntil - now);
    if (cooldownRemainingMs > 0) {
        return res.status(429).json({
            success: false,
            needsMoreTime: true,
            cooldownRemainingSeconds: Math.ceil(cooldownRemainingMs / 1000),
            message: "Please wait a few seconds before claiming the offer.",
        });
    }
    const countryRate = await CountryRate_1.default.findOne({
        country: analytics.country || "OTHER",
    });
    const cpm = countryRate?.cpm || 0;
    const earning = calculateEarning(cpm);
    await Analytics_1.default.updateOne({ _id: analytics._id }, {
        $set: {
            completionStatus: "completed",
            rewardClaimed: true,
            claimedAt: new Date(),
            completedAt: new Date(),
            earnings: earning,
            cpm,
        },
    });
    const wallet = await Wallet_1.default.findOneAndUpdate({ user: url.owner }, {
        $inc: {
            balance: earning,
            totalEarned: earning,
            pending: earning,
        },
    }, {
        upsert: true,
        new: true,
    });
    await Wallet_1.default.updateOne({ _id: wallet._id }, {
        $push: {
            transactions: {
                type: "earning",
                amount: earning,
                linkId: url._id,
                country: analytics.country || "Unknown",
                timestamp: new Date(),
                status: "completed",
                description: `${url.shortCode} ad view`,
            },
        },
    });
    res.json({
        success: true,
        alreadyClaimed: false,
        redirectUrl: url.originalUrl,
        earnings: earning,
        sessionId,
    });
});
exports.getOriginalUrl = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const url = await Url_1.default.findOne({
        shortCode: req.params.code
    });
    if (!url) {
        return next(new catchAsync_1.AppError("Link not found", 404));
    }
    const ip = req.headers["x-forwarded-for"]?.split(",")[0] ||
        req.ip ||
        "127.0.0.1";
    const geo = geoip_lite_1.default.lookup(ip);
    const country = ip === "::1" || ip === "127.0.0.1"
        ? "NP"
        : geo?.country || "OTHER";
    const countryRate = await CountryRate_1.default.findOne({ country });
    const cpm = countryRate?.cpm || 0;
    const requestedSessionId = req.query.sessionId;
    const { sessionId, analytics } = await ensurePendingAnalytics({
        url,
        req,
        code: req.params.code,
        country,
        cpm,
        sessionId: requestedSessionId,
    });
    const now = Date.now();
    const cooldownRemainingMs = Math.max(0, (analytics.cooldownUntil?.getTime() || now) - now);
    res.json({
        success: true,
        originalUrl: url.originalUrl,
        linkType: url.linkType,
        sessionId,
        completionStatus: analytics.completionStatus,
        needsMoreTime: cooldownRemainingMs > 0,
        cooldownRemainingSeconds: Math.ceil(cooldownRemainingMs / 1000),
        countdownSeconds: DEFAULT_COUNTDOWN_SECONDS,
        minViewDurationSeconds: Math.ceil(MIN_VIEW_DURATION_MS / 1000),
    });
});
//# sourceMappingURL=urlController.js.map