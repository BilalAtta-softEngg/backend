const express = require("express");
const router = express.Router();
const {register, login, getProfile,getUsers,createUserByAdmin,updateUserByAdmin,deleteUserByAdmin} = require("../controllers/authController");
const {authMiddleWare} = require("../middleware/authMiddleware");
const {adminOnly} = require("../middleware/roleMiddleware");

router.post("/register",  authMiddleWare, adminOnly, register);
router.post("/login", login);
router.get("/profile", authMiddleWare, getProfile);
router.get("/users", authMiddleWare, adminOnly, getUsers);
router.post("/users", authMiddleWare, adminOnly, createUserByAdmin);
router.put("/users/:id", authMiddleWare, adminOnly, updateUserByAdmin);
router.delete("/users/:id", authMiddleWare, adminOnly, deleteUserByAdmin);


module.exports = router;