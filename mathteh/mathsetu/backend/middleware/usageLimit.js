/**
 * Checks whether the logged-in user (req.user) is allowed to send another
 * message. Pro users (active subscription) have unlimited access.
 * Free users are limited to FREE_PLAN_DAILY_LIMIT messages per day
 * (reset automatically when the date changes).
 *
 * On success, increments the user's usage counter and calls next().
 * On failure, responds with 429 and details about the limit.
 */

const FREE_DAILY_LIMIT = parseInt(process.env.FREE_PLAN_DAILY_LIMIT || "10", 10);

function todayStr() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

async function checkUsageLimit(req, res, next) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: "Login required." });
  }

  // Pro users with active subscription => unlimited
  if (user.isPro()) {
    return next();
  }

  const today = todayStr();

  // Reset counter if it's a new day
  if (user.usage?.date !== today) {
    user.usage = { date: today, count: 0 };
  }

  if (user.usage.count >= FREE_DAILY_LIMIT) {
    return res.status(429).json({
      error: "DAILY_LIMIT_REACHED",
      message: `Aapne aaj ke ${FREE_DAILY_LIMIT} free sawaal pooch liye hain. Kal phir try karein ya Pro plan le kar unlimited sawaal poochein.`,
      limit: FREE_DAILY_LIMIT,
      used: user.usage.count,
      plan: "free",
    });
  }

  // Increment usage and persist
  user.usage.count += 1;
  await user.save();

  // Let the client know how many are left
  res.setHeader("X-Usage-Limit", FREE_DAILY_LIMIT);
  res.setHeader("X-Usage-Remaining", Math.max(0, FREE_DAILY_LIMIT - user.usage.count));

  next();
}

module.exports = { checkUsageLimit, FREE_DAILY_LIMIT };
