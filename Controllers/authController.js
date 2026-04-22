const { promisify } = require("util");
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const User = require("../Models/userModel");
const jwt = require("jsonwebtoken");
const sendEmail = require("../utils/email");

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

console.log(process.env.JWT_COOKIE_EXPIRES_IN);
const cookiesOptions = {
  expires: new Date(
    Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000,
  ),

  httpOnly: true,
};

// if (process.env.NODE_ENV === "production") cookiesOptions.secure = true;

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);

  res.cookie("jwt", token, cookiesOptions);
  res.status(statusCode).json({
    status: "success",
    token,
    data: {
      user,
    },
  });
};
exports.signUp = async (req, res) => {
  try {
    const newUser = await User.create(req.body);
    createSendToken(newUser, 201, res);
  } catch (err) {
    res.status(404).json({
      status: "fail",
      message: err.message,
    });
  }
};

exports.login = async (req, res, next) => {
  const { email, password } = req.body;
  // 1) check if email and password exists
  if (!email || !password) {
    return res.status(400).json({
      status: "fail",
      message: "please provide email and password",
    });
  }
  // 2) check if the user exist and password if correct
  const user = await User.findOne({ email: email }).select("+password");

  if (!user || !(await user.correctPassword(password, user.password))) {
    return res.status(401).json({
      status: "fail",
      message: "incorrect email or password",
    });
  }
  // 3) if everything is ok, send token to client
  createSendToken(user, 200, res);
  next();
};

exports.protect = async (req, res, next) => {
  try {
    let token;
    //  1) getting token and check if it's there
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "you are not logged in please login in to access this!",
      });
    }

    // 2) verification token
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);

    const currentUser = await User.findById(decoded.id);
    // 3) check if user still exist
    if (!currentUser) {
      return res.status(401).json({
        status: "fail",
        message: "the user belonging to this token does no longer exist",
      });
    }
    // 4 ) check if user changed password after the token was issued
    if (currentUser.passwordChangedAfter(decoded.iat)) {
      return res.status(401).json({
        status: "fail",
        message: "user recently changed password! please login again",
      });
    }
    req.user = currentUser;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError") {
      res.status(401).json({
        status: "fail",
        message: "invalid token please login again",
      });
    } else if (err.name === "TokenExpiredError") {
      res.status(401).json({
        status: "fail",
        message: "your token has expired please login again" + err.message,
      });
    } else {
      res.status(401).json({
        status: "fail",
        message: err.message,
      });
    }
  }
};

exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    console.log(req.user);
    console.log(roles);
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: "fail",
        message: "you do not have permission to perform this action",
      });
    }
    next();
  };
};

exports.forgetPassword = async (req, res, next) => {
  // 1)  get user based on posted email
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return res.status(404).json({
      status: "fail",
      message: "there is no user with that email  address.",
    });
  }

  // 2)generate rest token

  const resetToken = await user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // 3) send it to user's email
  // (Implementation for sending email would go here)

  const resetURL = `${req.protocol}://${req.get("host")}/api/auth/resetPassword/${resetToken}`;

  try {
    const message = `Forgot your password? Click on the link to reset it:\n\n${resetURL}\n\nIf you didn't forget your password, please ignore this email.`;
    await sendEmail({
      email: user.email,
      subject: "Your password reset token (valid for 10 min)",
      message,
    });
    console.log("Email sent successfully");
    res.status(200).json({
      status: "success",
      message: "Token sent to email!",
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(500).json({
      status: "error",
      message: "There was an error sending the email. Try again later!",
    });
  }
};

exports.resetPassword = async (req, res, next) => {
  console.log(req.params.token);
  // 1) get user based on the token
  const hashedToken = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  console.log(user);
  if (!user) {
    return res.status(400).json({
      status: "fail",
      message: "token is invalid or has expired",
    });
  }
  // 2) if token has not expired, and there is user, set the new password
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // 3) update changedPasswordAt property for the user
  // // (This is handled in the user model pre-save middleware)

  // 4) log the user in, send JWT
  createSendToken(user, 200, res);
};

exports.updateUser = async (req, res, next) => {
  // 1)  get user from collection
  const user = await User.findById(req.user._id).select("+password");
  console.log(user);

  // 2 check if the curent posted password is correct

  if (!(await user.correctPassword(req.body.currentPassword, user.password))) {
    return res.status(401).json({
      status: "fail",
      message: "your current password is wrong",
    });
  }
  // 3) if so, update password
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  await user.save();
  // 4 )
  createSendToken(user, 200, res);
  next();
};
