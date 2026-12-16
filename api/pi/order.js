
const PI_API = "https://api.minepi.com/v2";

const PRODUCTS = {
  "1": { name: "سماعة لاسلكية", price: 0.5 },
  "2": { name: "ساعة أنيقة", price: 1 },
  "3": { name: "حقيبة عصرية", price: 0.7 },
  "4": { name: "جراب هاتف", price: 0.2 },
  "5": { name: "كابل شحن", price: 0.1 },
  "6": { name: "هدية مميزة", price: 0.4 },
  "7": { name: "ديكور منزلي", price: 0.8 }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");

    if (!token) {
      return res.status(401).json({ success: false, error: "Login required" });
    }

    const userResponse = await fetch(`${PI_API}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!userResponse.ok) {
      return res.status(401).json({ success: false, error: "Pi login verification failed" });
    }

    const user = await userResponse.json();
    const { productId } = req.body || {};
    const product = PRODUCTS[String(productId)];

    if (!product) {
      return res.status(400).json({ success: false, error: "Invalid product" });
    }

    return res.status(200).json({
      success: true,
      productId: String(productId),
      product: product.name,
      amount: product.price,
      username: user.username
    });

  } catch (error) {
    console.error("Order error:", error);
    return res.status(500).json({ success: false, error: "Order creation failed" });
  }
}
