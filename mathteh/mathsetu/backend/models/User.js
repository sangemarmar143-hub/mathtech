const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },

    // ---- Subscription fields ----
    plan: {
      type: String,
      enum: ["free", "pro"],
      default: "free",
    },
    planExpiresAt: {
      type: Date,
      default: null, // null = no active pro subscription
    },
    razorpaySubscriptionId: {
      type: String,
      default: null,
    },
    razorpayCustomerId: {
      type: String,
      default: null,
    },

    // ---- Usage tracking (for free plan daily limit) ----
    usage: {
      date: { type: String, default: "" }, // YYYY-MM-DD
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.methods.isPro = function () {
  if (this.plan !== "pro") return false;
  if (!this.planExpiresAt) return false;
  return new Date(this.planExpiresAt) > new Date();
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    plan: this.plan,
    isPro: this.isPro(),
    planExpiresAt: this.planExpiresAt,
    usage: this.usage,
  };
};

module.exports = mongoose.model("User", userSchema);
