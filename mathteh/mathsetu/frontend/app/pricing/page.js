"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "../../components/Header";
import { useAuth } from "../../context/AuthContext";
import { fetchPlans, createOrder, verifyPayment } from "../../lib/api";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PricingPage() {
  const router = useRouter();
  const { user, token, refreshUser, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [paying, setPaying] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const saved = localStorage.getItem("mathsetu-theme");
    setTheme(saved === "dark" ? "dark" : "light");
  }, []);

  useEffect(() => {
    fetchPlans()
      .then((data) => setPlans(data.plans || []))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  const handleUpgrade = async () => {
    setError("");
    setSuccess("");
    setPaying(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error("Razorpay load nahi ho paya. Internet check karein.");
      }

      const order = await createOrder(token);

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "MathSetu Pro",
        description: "Monthly Subscription - Unlimited AI Maths Help",
        order_id: order.orderId,
        theme: { color: "#2563eb" },
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        handler: async function (response) {
          try {
            await verifyPayment(token, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshUser();
            setSuccess("Payment successful! Aap ab Pro member hain. 🎉");
          } catch (err) {
            setError(err.message || "Payment verify nahi hua.");
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: function () {
            setPaying(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.message || "Kuch error hua.");
      setPaying(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <Header
        classLevel="10"
        onClassChange={() => {}}
        theme={theme}
        onToggleTheme={() => {
          const next = theme === "dark" ? "light" : "dark";
          setTheme(next);
          localStorage.setItem("mathsetu-theme", next);
          document.documentElement.classList.toggle("dark", next === "dark");
        }}
        onToggleSidebar={() => {}}
        hideClassSelector
        hideSidebarToggle
      />

      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-700 dark:text-primary-300">
            MathSetu Pro
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Unlimited Maths sawaal poochein, bina kisi limit ke!
          </p>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 dark:bg-red-900/30 dark:text-red-300 rounded-lg px-4 py-2 text-center">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 text-sm text-green-700 bg-green-50 dark:bg-green-900/30 dark:text-green-300 rounded-lg px-4 py-2 text-center">
            {success}
          </div>
        )}

        {user?.isPro && (
          <div className="mb-6 text-sm text-primary-700 bg-primary-50 dark:bg-primary-900/30 dark:text-primary-300 rounded-lg px-4 py-3 text-center">
            ✅ Aap currently <strong>Pro</strong> member hain
            {user.planExpiresAt && (
              <> — valid tak: {new Date(user.planExpiresAt).toLocaleDateString("en-IN")}</>
            )}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-5">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-6 flex flex-col ${
                plan.id === "pro"
                  ? "border-primary-500 shadow-lg shadow-primary-500/10 bg-primary-50/40 dark:bg-primary-900/10"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{plan.name}</h2>
              <p className="mt-2 mb-4">
                <span className="text-3xl font-extrabold text-primary-700 dark:text-primary-300">
                  ₹{plan.price}
                </span>
                <span className="text-slate-400 text-sm">
                  {plan.price === 0 ? " / forever" : ` / ${plan.period}`}
                </span>
              </p>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 flex-1">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary-600 dark:text-primary-400">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {plan.id === "pro" ? (
                <button
                  onClick={handleUpgrade}
                  disabled={paying || user?.isPro}
                  className="mt-5 w-full bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-medium rounded-lg py-2.5 transition-colors"
                >
                  {user?.isPro ? "Already Pro ✓" : paying ? "Processing..." : "Upgrade Karein"}
                </button>
              ) : (
                <button
                  disabled
                  className="mt-5 w-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-medium rounded-lg py-2.5 cursor-not-allowed"
                >
                  Current Plan
                </button>
              )}
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          Payments Razorpay ke through secure hain. Subscription har 30 din me renew karna hoga.
        </p>
      </main>
    </div>
  );
}
