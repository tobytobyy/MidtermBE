const jwt = require("jsonwebtoken");

exports.auth = (req, res, next) => {
  const header = req.headers["authorization"] || "";
  const token = header.startsWith("Bearer ")
    ? header.slice(7, header.length)
    : null;

  if (!token) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not defined in environment variables.");
    return res.status(500).json({ error: "Internal server error." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      console.log("Token expired:", error);
      return res.status(401).json({ error: "Token expired." });
    }
    console.log("Invalid token:", error);
    return res.status(401).json({ error: "Invalid token." });
  }
};
