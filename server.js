const dotenv = require("dotenv");
dotenv.config();

const app = require("./app");

const connectDb = require("./config/db");

connectDb;
