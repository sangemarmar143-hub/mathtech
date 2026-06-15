const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const User = require("../models/User");
const Payment = require("../models/Payment");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const PRO_PLAN_PRICE_INR = parseInt(process.env.PRO_PLAN_PRICE_INR || "99", 10);

let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} else {
  console.warn("⚠️  Razorpay keys not set. Payment routes will return errors until configured.");
}

/**
 * GET /api/payments/plans
 * Returns available plans (for pricing page)
 */
router.get("/plans", (req, res) => {
  res.json({
    plans: [
      {
        id: "free",
        name: "Free",
        price: 0,
        period: "forever",
        features: [
          `${process.env.FREE_PLAN_DAILY_LIMIT || 10} sawaal/din`,
          "Class 6-12 NCERT syllabus",
          "Hindi + English support",
          "Step-by-step solutions",
        ],
      },
      {
        id: "pro",
        name: "Pro",
        price: PRO_PLAN_PRICE_INR,
        period: "month",
        features: [
          "Unlimited sawaal",
          "Class 6-12 NCERT syllabus",
          "Hindi + English support",
          "Step-by-step solutions",
          "Priority response speed",
        ],
      },
    ],
  });
});

/**
 * POST /api/payments/create-order
 * Creates a Razorpay order for the Pro plan (one-time payment representing
 * 1 month of access). Simpler than Razorpay Subscriptions API and works
 * well for a manual "renew monthly" flow.
 */
router.post("/create-order", requireAuth, async (req, res) => {
  if (!razorpay) {
    return res.status(500).json({ error: "Payment gateway configured nahi hai. Admin se contact karein." });
  }

  try {
    const amountInPaise = PRO_PLAN_PRICE_INR * 100;

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `mathsetu_${req.user._id}_${Date.now()}`,
      notes: {
        userId: req.user._id.toString(),
        plan: "pro",
      },
    });

    await Payment.create({
      user: req.user._id,
      razorpayOrderId: order.id,
      amount: amountInPaise,
      currency: "INR",
      status: "created",
      plan: "pro",
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    res.status(500).json({ error: "Order create nahi ho paya. Dobara try karein." });
  }
});

/**
 * POST /api/payments/verify
 * Verifies the Razorpay payment signature sent from the frontend after
 * checkout completes, then upgrades the user to Pro for 30 days.
 *
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 */
router.post("/verify", requireAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Payment details incomplete hain." });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: "Payment verify nahi hua. Signature match nahi hua." });
    }

    // Mark payment as paid
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id, user: req.user._id },
      { razorpayPaymentId: razorpay_payment_id, status: "paid" },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({ error: "Order record nahi mila." });
    }

    // Upgrade user to Pro for 30 days from now (or extend if already pro)
    const user = await User.findById(req.user._id);
    const now = new Date();
    const currentExpiry = user.planExpiresAt && user.planExpiresAt > now ? user.planExpiresAt : now;
    const newExpiry = new Date(currentExpiry);
    newExpiry.setDate(newExpiry.getDate() + 30);

    user.plan = "pro";
    user.planExpiresAt = newExpiry;
    await user.save();

    res.json({
      success: true,
      message: "Payment successful! Aap ab Pro member hain. 🎉",
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error("Payment verify error:", err);
    res.status(500).json({ error: "Payment verify karte waqt error hua." });
  }
});

/**
 * GET /api/payments/history
 * Returns the logged-in user's payment history.
 */
router.get("/history", requireAuth, async (req, res) => {
  const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ payments });
});

module.exports = router;
