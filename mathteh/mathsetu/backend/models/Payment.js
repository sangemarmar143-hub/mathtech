const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySubscriptionId: { type: String },
    amount: { type: Number }, // in paise
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["created", "paid", "failed", "active", "cancelled"],
      default: "created",
    },
    plan: { type: String, default: "pro" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
