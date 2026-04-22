const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");

const authRoutes = require("./routes/authRoutes.js");
const userRoutes = require("./routes/userRoutes.js");

const app = express();

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // limit each IP to 3 requests per windowMs
  message: "Too many requests from this IP, please try again after an hour",
});
app.use("/api", limiter);
app.use(helmet());
const PORT = process.env.PORT || 5000;
app.use(express.json({ limit: "10kb" }));

// Data santization against NoSQL query injection

app.use(mongoSanitize());

// Data santization against XSS
// app.use(xss());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

app.listen(PORT, () => {
  console.log("Server is running on the port ", PORT);
});

module.exports = app;
