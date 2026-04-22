const User = require("../Models/userModel");

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find();
    res.status(200).json({
      results: users.length,
      status: "success",
      data: {
        users,
      },
    });
  } catch (error) {
    res.status(404).json({
      status: "fail",
      message: error.message,
    });
  }
  next();
};

exports.updateMe = async (req, res, next) => {
  // 1) check is user Posted password data
  if (req.body.password || req.body.passwordConfirm) {
    return res.status(400).json({
      status: "fail",
      message:
        "this route is not for password update, please use /updateMyPassword",
    });
  }

  // 2) filter out unwanted field names that are not allowed to be updated

  const filteredBody = {};
  Object.keys(req.body).forEach((el) => {
    if (el === "name" || el === "email") filteredBody[el] = req.body[el];
  });

  // 3) udpade user document
  const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
    returnDocument: "after",
  });

  res.status(200).json({
    status: "success",
    data: {
      user: updatedUser,
    },
  });
};

exports.deleteMe = async (req, res, next) => {
  try {
    const deletedUser = await User.findByIdAndUpdate(req.user.id, {
      active: false,
    });
    console.log(deletedUser);
    res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (err) {
    res.status(500).json({
      status: "fail",
      message: err,
    });
  }
};
