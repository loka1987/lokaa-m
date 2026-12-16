
const PI_API = "https://api.minepi.com/v2";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const { paymentId } = req.body || {};
    const key = (process.env.PI_SECRET_KEY || "").replace(/[^\x20-\x7E]/g, "").trim();

    if (!token || !paymentId || !key) {
      return res.status(400).json({ success: false, error: "Missing required information" });
    }

    const userResponse = await fetch(`${PI_API}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!userResponse.ok) {
      return res.status(401).json({ success: false, error: "User verification failed" });
    }

    const user = await userResponse.json();

    const paymentResponse = await fetch(`${PI_API}/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Key ${key}` }
    });

    if (!paymentResponse.ok) {
      return res.status(400).json({ success: false, error: "Payment lookup failed" });
    }

    const payment = await paymentResponse.json();

    if (payment.user_uid !== user.uid) {
      return res.status(403).json({ success: false, error: "Payment user mismatch" });
    }

    if (!payment.amount || !payment.metadata?.productId) {
      return res.status(400).json({ success: false, error: "Invalid payment details" });
    }

    const approvedResponse = await fetch(
      `${PI_API}/payments/${encodeURIComponent(paymentId)}/approve`,
      {
        method: "POST",
        headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" }
      }
    );

    const data = await approvedResponse.json().catch(() => ({}));

    if (!approvedResponse.ok) {
      return res.status(400).json({ success: false, error: "Pi approval failed", details: data });
    }

    return res.status(200).json({ success: true, payment: data });

  } catch (error) {
    console.error("Pi approval error:", error);
    return res.status(500).json({ success: false, error: "Approval failed" });
  }
}
