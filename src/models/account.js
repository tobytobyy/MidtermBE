const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    image: { type: String },
  }
  // { timestamps: true }
);

const Account = mongoose.model("Account", accountSchema);

module.exports = Account;
