const express = require("express");
const userController = require("../Controllers/userController");
const authController = require("../Controllers/authController");
const router = express.Router();

router.get(
  "/",
  authController.protect,
  // authController.restrictTo("admin"),
  userController.getAllUsers,
);
router.patch(
  "/updateMyPassword",
  authController.protect,
  authController.updateUser,

);

router.patch('/updateMe' ,  authController.protect , userController.updateMe)
router.delete('/deleteMe' ,  authController.protect , userController.deleteMe)



module.exports = router;
