
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const PI_API = "https://api.minepi.com/v2";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function getPiHeaders() {
  const key = process.env.PI_SECRET_KEY;

  if (!key) {
    throw new Error("PI_SECRET_KEY is not configured");
  }

  return {
    Authorization: `Key ${key}`,
    "Content-Type": "application/json"
  };
}

async function piRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getPiHeaders(),
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error("Pi API request failed");
    error.status = response.status;
    error.details = data;
    throw error;
  }

  return data;
}

// Check server status
app.get("/api/pi/health", (req, res) => {
  res.json({
    success: true,
    app: "LOKA",
    network: "mainnet"
  });
});

// Approve Pi payment
app.post("/api/pi/approve", async (req, res) => {
  try {
    const { paymentId } = req.body || {};

    if (
      typeof paymentId !== "string" ||
      !/^[a-zA-Z0-9-]+$/.test(paymentId)
    ) {
      return res.status(400).json({
        error: "Invalid paymentId"
      });
    }

    const result = await piRequest(
      `${PI_API}/payments/${encodeURIComponent(paymentId)}/approve`,
      { method: "POST" }
    );

    res.json({
      success: true,
      payment: result
    });
  } catch (error) {
    console.error("Pi approval error:", error.details || error.message);

    res.status(error.status || 500).json({
      success: false,
      error: "Payment approval failed"
    });
  }
});

// Complete Pi payment
app.post("/api/pi/complete", async (req, res) => {
  try {
    const { paymentId, txid } = req.body || {};

    if (
      typeof paymentId !== "string" ||
      !/^[a-zA-Z0-9-]+$/.test(paymentId) ||
      typeof txid !== "string" ||
      txid.length < 10 ||
      txid.length > 200
    ) {
      return res.status(400).json({
        error: "Invalid payment information"
      });
    }

    const result = await piRequest(
      `${PI_API}/payments/${encodeURIComponent(paymentId)}/complete`,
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
    console.error("Pi completion error:", error.details || error.message);

    res.status(error.status || 500).json({
      success: false,
      error: "Payment completion failed"
    });
  }
});

app.listen(PORT, () => {
  console.log(`LOKA Mainnet server running on port ${PORT}`);
});
