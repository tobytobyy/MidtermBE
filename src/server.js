const express = require("express");
const cors = require("cors");
const helmet = require("helmet"); // bảo mật http headers
const path = require("path");
require("dotenv").config();

const connectDB = require("./models/db");
const authRoute = require("./routes/authRoute");
const userRoute = require("./routes/userRoute");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

// phục vụ file ảnh đã upload
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);

const startServer = async () => {
  try {
    await connectDB();

    const port = process.env.PORT || 4000;

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};
startServer();
