"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDailyReports = exports.getStatistics = exports.getDashboardStats = exports.getDashboardOverview = exports.getLinkAnalytics = void 0;
const Url_1 = __importDefault(require("../models/Url"));
const Analytics_1 = __importDefault(require("../models/Analytics"));
const catchAsync_1 = require("../utils/catchAsync");
const kathmanduDateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});
const getKathmanduDateKey = (date) => {
    const parts = kathmanduDateFormatter.formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;
    return `${year}-${month}-${day}`;
};
/** GET /api/analytics/:id — detailed breakdown for one link the user owns. */
exports.getLinkAnalytics = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const url = await Url_1.default.findOne({ _id: req.params.id, owner: req.user._id });
    if (!url)
        return next(new catchAsync_1.AppError("Link not found.", 404));
    const events = await Analytics_1.default.find({ urlId: url._id }).sort({ timestamp: -1 });
    const completedEvents = events.filter((event) => event.completionStatus === "completed");
    const uniqueVisitors = new Set(events.map((e) => e.sessionId || e.visitorKey || e.ip)).size;
    const totalEarnings = completedEvents.reduce((sum, event) => sum + (event.earnings || 0), 0);
    const averageCpm = completedEvents.length ? totalEarnings / completedEvents.length * 1000 : 0;
    const groupBy = (key) => {
        const counts = {};
        for (const e of events) {
            const value = e[key] || "Unknown";
            counts[value] = (counts[value] || 0) + 1;
        }
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    };
    // Clicks per day for the last 14 days, for the line chart.
    const clicksByDay = {};
    for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        clicksByDay[getKathmanduDateKey(d)] = 0;
    }
    for (const e of events) {
        const key = getKathmanduDateKey(e.timestamp);
        if (key in clicksByDay)
            clicksByDay[key] += 1;
    }
    res.status(200).json({
        success: true,
        summary: {
            totalClicks: url.clicks,
            uniqueVisitors,
            completedVisits: completedEvents.length,
            earnings: totalEarnings,
            cpm: averageCpm,
            shortCode: url.shortCode,
            originalUrl: url.originalUrl,
        },
        clicksByDay: Object.entries(clicksByDay).map(([date, clicks]) => ({ date, clicks })),
        devices: groupBy("device"),
        browsers: groupBy("browser"),
        operatingSystems: groupBy("os"),
        countries: groupBy("country"),
        referrers: groupBy("referrer"),
        recentActivity: events.slice(0, 25),
    });
});
/** GET /api/analytics/overview — aggregate stats for the dashboard cards. */
exports.getDashboardOverview = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const owner = req.user._id;
    console.log("[ANALYTICS] Dashboard overview owner id:", owner?.toString());
    const links = await Url_1.default.find({ owner });
    const linkIds = links.map((l) => l._id);
    const urlIdFilter = {
        $in: [
            ...linkIds,
            ...linkIds.map((id) => id.toString()),
        ],
    };
    const totalClicks = links.reduce((sum, l) => sum + l.clicks, 0);
    const events = await Analytics_1.default.find({ urlId: urlIdFilter });
    const completedEvents = events.filter((event) => event.completionStatus === "completed");
    const totalEarnings = completedEvents.reduce((sum, event) => sum + (event.earnings || 0), 0);
    const countries = new Set(completedEvents.map((e) => e.country || "Unknown"));
    const deviceCounts = {};
    for (const e of completedEvents) {
        deviceCounts[e.device] = (deviceCounts[e.device] || 0) + 1;
    }
    const recentActivity = await Analytics_1.default.find({ urlId: urlIdFilter })
        .sort({ timestamp: -1 })
        .limit(10)
        .populate("urlId", "shortCode originalUrl");
    res.status(200).json({
        success: true,
        totalLinks: links.length,
        totalClicks,
        completedVisits: completedEvents.length,
        totalEarnings,
        countries: countries.size,
        devices: Object.entries(deviceCounts).map(([name, value]) => ({
            name,
            value,
        })),
        recentActivity,
    });
}); // <-- यो line ADD गर
/**
 * GET /api/analytics/dashboard
 * Full earning dashboard data
 */
exports.getDashboardStats = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const owner = req.user._id;
    console.log("[ANALYTICS] JWT user id:", req.user?._id?.toString());
    console.log("[ANALYTICS] Dashboard owner id:", owner?.toString());
    const links = await Url_1.default.find({ owner });
    const linkIds = links.map((l) => l._id);
    const urlIdFilter = {
        $in: [
            ...linkIds,
            ...linkIds.map((id) => id.toString()),
        ],
    };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const month = new Date(today.getFullYear(), today.getMonth(), 1);
    // Today data
    const todayData = await Analytics_1.default.aggregate([
        {
            $match: {
                urlId: urlIdFilter,
                completionStatus: "completed",
                timestamp: {
                    $gte: today
                }
            }
        },
        {
            $group: {
                _id: null,
                views: {
                    $sum: 1
                },
                earnings: {
                    $sum: "$earnings"
                },
                referralEarnings: {
                    $sum: "$referralEarnings"
                }
            }
        }
    ]);
    // Month data
    const monthData = await Analytics_1.default.aggregate([
        {
            $match: {
                urlId: urlIdFilter,
                completionStatus: "completed",
                timestamp: {
                    $gte: month
                }
            }
        },
        {
            $group: {
                _id: null,
                views: {
                    $sum: 1
                },
                earnings: {
                    $sum: "$earnings"
                },
                referralEarnings: {
                    $sum: "$referralEarnings"
                }
            }
        }
    ]);
    // Top 10 links
    const topLinks = await Url_1.default.find({ owner })
        .sort({
        clicks: -1
    })
        .limit(10)
        .select("shortCode originalUrl clicks");
    // Reports
    const reports = await Analytics_1.default.aggregate([
        {
            $match: {
                urlId: urlIdFilter,
                completionStatus: "completed"
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: "%Y-%m-%d",
                        date: "$timestamp",
                        timezone: "Asia/Kathmandu"
                    }
                },
                views: {
                    $sum: 1
                },
                earnings: {
                    $sum: "$earnings"
                },
                referralEarnings: {
                    $sum: "$referralEarnings"
                }
            }
        },
        {
            $sort: {
                _id: -1
            }
        },
        {
            $limit: 30
        }
    ]);
    res.status(200).json({
        success: true,
        today: {
            views: todayData[0]?.views || 0,
            earnings: todayData[0]?.earnings || 0,
            refEarn: todayData[0]?.referralEarnings || 0,
            cpm: todayData[0]?.views
                ?
                    (todayData[0].earnings / todayData[0].views) * 1000
                :
                    0
        },
        month: {
            views: monthData[0]?.views || 0,
            earnings: monthData[0]?.earnings || 0,
            refEarn: monthData[0]?.referralEarnings || 0,
            cpm: monthData[0]?.views
                ?
                    (monthData[0].earnings / monthData[0].views) * 1000
                :
                    0
        },
        reports,
        topLinks
    });
});
/**
 * GET /api/analytics/statistics
 * Dashboard statistics data
 */
exports.getStatistics = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const owner = req.user._id;
    const links = await Url_1.default.find({ owner });
    const linkIds = links.map((l) => l._id);
    const urlIdFilter = {
        $in: [
            ...linkIds,
            ...linkIds.map((id) => id.toString()),
        ],
    };
    const events = await Analytics_1.default.find({
        urlId: urlIdFilter,
        completionStatus: "completed",
    });
    // Total Views
    const totalViews = events.reduce((sum, e) => sum + (e.views || 1), 0);
    // Earnings
    const earnings = events.reduce((sum, e) => sum + (e.earnings || 0), 0);
    // Countries
    const countryMap = {};
    events.forEach((e) => {
        const country = e.country || "Unknown";
        countryMap[country] =
            (countryMap[country] || 0) + 1;
    });
    const countries = Object.entries(countryMap)
        .map(([name, value]) => ({
        name,
        value
    }));
    // Devices
    const deviceMap = {};
    events.forEach((e) => {
        const device = e.device || "Unknown";
        deviceMap[device] =
            (deviceMap[device] || 0) + 1;
    });
    const devices = Object.entries(deviceMap)
        .map(([name, value]) => ({
        name,
        value
    }));
    // Daily chart last 30 days
    const dailyMap = {};
    for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dailyMap[getKathmanduDateKey(d)] = 0;
    }
    events.forEach((e) => {
        const date = getKathmanduDateKey(e.timestamp);
        if (dailyMap[date] !== undefined) {
            dailyMap[date]++;
        }
    });
    const chart = Object.entries(dailyMap)
        .map(([date, views]) => ({
        date,
        views
    }));
    res.status(200).json({
        success: true,
        totalClicks: links.reduce((sum, link) => sum + link.clicks, 0),
        completedVisits: totalViews,
        earnings,
        cpm: totalViews
            ?
                (earnings / totalViews) * 1000
            :
                0,
        countries,
        devices,
        chart
    });
});
// ==========================
// DAILY REPORTS
// ==========================
exports.getDailyReports = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const owner = req.user._id;
    // user's links
    const links = await Url_1.default.find({
        owner
    }).select("_id");
    const linkIds = links.map(link => link._id);
    const reports = await Analytics_1.default.aggregate([
        {
            $match: {
                urlId: {
                    $in: linkIds
                },
                completionStatus: "completed"
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: "%Y-%m-%d",
                        date: "$timestamp",
                        timezone: "Asia/Kathmandu"
                    }
                },
                views: {
                    $sum: "$views"
                },
                earnings: {
                    $sum: "$earnings"
                },
                referral: {
                    $sum: "$referralEarnings"
                }
            }
        },
        {
            $sort: {
                _id: -1
            }
        }
    ]);
    const formatted = reports.map((item) => ({
        date: item._id,
        views: item.views,
        earnings: item.earnings,
        cpm: item.views
            ?
                (item.earnings / item.views) * 1000
            :
                0,
        referral: item.referral
    }));
    res.json({
        success: true,
        reports: formatted
    });
});
//# sourceMappingURL=analyticsController.js.map