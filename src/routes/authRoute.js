const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const { auth } = require("../auth");
const Account = require("../models/account");
const authRouter = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || "12h" }
  );
}

// Post /api/auth/register
// body: { username, email, password }
authRouter.post(
  "/register",
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required")
    .isLength({ min: 4, max: 12 })
    .withMessage("Username must be 4-12 characters long")
    .matches(/^[A-Za-z][A-Za-z0-9_]*$/)
    .withMessage(
      "Username must begin with a letter and contain only letters, numbers, or underscores"
    ),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email address"),
  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const { username, email, password } = req.body;

    try {
      const existingEmail = await Account.findOne({ email });
      const existingUsername = await Account.findOne({ username });

      if (existingEmail) {
        return res.status(400).json({ message: "Email already in use" });
      }

      if (existingUsername) {
        return res.status(400).json({ message: "Username already in use" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new Account({
        username,
        email,
        password: hashedPassword,
      });
      await newUser.save();

      const { password: _, ...safe } = newUser.toObject();
      const token = signToken(newUser);

      return res.status(201).json({ token, user: safe });
    } catch (error) {
      console.error("Error during registration:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// Post /api/auth/login
// body: { email, password }
authRouter.post(
  "/login",
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email address"),
  body("password").notEmpty().withMessage("Password is required"),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const user = await Account.findOne({ email });
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const { password: _, ...safe } = user.toObject();
      const token = signToken(user);
      return res.status(200).json({ token, user: safe });
    } catch (error) {
      console.error("Error during login:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// Get /api/auth/me
// headers: Authorization: Bearer <token>
authRouter.get("/me", auth, async (req, res) => {
  try {
    const user = await Account.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    delete user.password;
    return res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = authRouter;
