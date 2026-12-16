
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const PI_API = "https://api.minepi.com/v2";

// أسعار المنتجات المعتمدة على السيرفر
const PRODUCTS = {
  "1": { name: "سماعة لاسلكية", price: 0.5 },
  "2": { name: "ساعة أنيقة", price: 1 },
  "3": { name: "حقيبة عصرية", price: 0.7 },
  "4": { name: "جراب هاتف", price: 0.2 },
  "5": { name: "كابل شحن", price: 0.1 },
  "6": { name: "هدية مميزة", price: 0.4 },
  "7": { name: "ديكور منزلي", price: 0.8 }
};

function serverKey() {
  if (!process.env.PI_SECRET_KEY) {
    throw new Error("PI_SECRET_KEY is missing");
  }
  return process.env.PI_SECRET_KEY;
}

async function piFetch(endpoint, options = {}) {
  const response = await fetch(`${PI_API}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Key ${serverKey()}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Pi API error:", response.status, data);
    throw new Error("Pi API request failed");
  }

  return data;
}

// Verify the Pi access token and retrieve the real user
async function verifyUser(token) {
  if (typeof token !== "string" || token.length < 10) {
    throw new Error("Missing access token");
  }

  const response = await fetch(`${PI_API}/me`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error("Pi user verification failed");
  }

  return response.json();
}

function getToken(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new Error("Login required");
  }
  return header.slice(7);
}

function validPaymentId(id) {
  return typeof id === "string" &&
    /^[a-zA-Z0-9-]{5,150}$/.test(id);
}

// Server health
app.get("/api/pi/health", (req, res) => {
  res.json({ success: true, network: "mainnet" });
});

// Create a payment order using the server-side product price
app.post("/api/pi/order", async (req, res) => {
  try {
    const user = await verifyUser(getToken(req));
    const { productId } = req.body || {};
    const product = PRODUCTS[String(productId)];

    if (!product) {
      return res.status(400).json({
        success: false,
        error: "Invalid product"
      });
    }

    res.json({
      success: true,
      productId: String(productId),
      product: product.name,
      amount: product.price,
      username: user.username
    });
  } catch (error) {
    console.error("Order validation:", error.message);
    res.status(401).json({
      success: false,
      error: "Unable to verify buyer or order"
    });
  }
});

// Approve payment only after checking the buyer and payment details
app.post("/api/pi/approve", async (req, res) => {
  try {
    const user = await verifyUser(getToken(req));
    const { paymentId } = req.body || {};

    if (!validPaymentId(paymentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment ID"
      });
    }

    const payment = await piFetch(
      `/payments/${encodeURIComponent(paymentId)}`
    );

    if (payment.user_uid !== user.uid) {
      return res.status(403).json({
        success: false,
        error: "Payment does not belong to this user"
      });
    }

    if (payment.status && payment.status.developer_approved) {
      return res.json({ success: true, payment });
    }

    const product = Object.values(PRODUCTS).find(
      item =>
        item.price === payment.amount &&
        item.name === payment.metadata?.product
    );

    if (!product || payment.amount <= 0) {
      return res.status(400).json({
        success: false,
        error: "Payment details do not match an approved product"
      });
    }

    const approved = await piFetch(
      `/payments/${encodeURIComponent(paymentId)}/approve`,
      { method: "POST" }
    );

    res.json({ success: true, payment: approved });
  } catch (error) {
    console.error("Approval failed:", error.message);
    res.status(400).json({
      success: false,
      error: "Payment approval failed"
    });
  }
});

// Complete payment and verify the transaction with Pi
app.post("/api/pi/complete", async (req, res) => {
  try {
    const user = await verifyUser(getToken(req));
    const { paymentId, txid } = req.body || {};

    if (!validPaymentId(paymentId) ||
        typeof txid !== "string" ||
        txid.length < 10 ||
        txid.length > 200) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment information"
      });
    }

    const payment = await piFetch(
      `/payments/${encodeURIComponent(paymentId)}`
    );

    if (payment.user_uid !== user.uid) {
      return res.status(403).json({
        success: false,
        error: "Payment does not belong to this user"
      });
    }

    if (payment.transaction?.txid &&
        payment.transaction.txid !== txid) {
      return res.status(400).json({
        success: false,
        error: "Transaction ID mismatch"
      });
    }

    const result = await piFetch(
      `/payments/${encodeURIComponent(paymentId)}/complete`,
      {
        method: "POST",
        body: JSON.stringify({ txid })
      }
    );

    res.json({
      success: true,
      completed: true,
      payment: result
    });
  } catch (error) {
    console.error("Completion failed:", error.message);
    res.status(400).json({
      success: false,
      error: "Payment completion failed"
    });
  }
});

app.listen(PORT, () => {
  console.log(`LOKA Mainnet server running on ${PORT}`);
});
