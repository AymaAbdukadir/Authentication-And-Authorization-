const mongoose = require("mongoose");

const mongoUri = process.env.MONGOURI;
const connectDb = async () => {
  try {
    await mongoose.connect(mongoUri);
    console.log("Database Connected!");
  } catch (err) {
    console.log("error", err);
  }
};


module.exports = connectDb()