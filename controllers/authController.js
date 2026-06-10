const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const logActivity = require("../utils/activeLogger");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
};

const register = async (req, res) => {
  try {
    console.log("Register request body:", req.body);
    // console.log("Request headers:", req.headers);
    // console.log("Request method:", req.method);

    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || "cashier"
    });


    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error("Error in register function:", error);
    res.status(500).json({
      success: false,
      message: "Register failed",
      error: error.message
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is disabled"
      });
    }

    res.json({
      success: true,
      message: "Login successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message
    });
  }
};

const getProfile = async (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Users fetch failed",
      error: error.message
    });
  }
};

const createUserByAdmin = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and role are required"
      });
    }

    if (!["admin", "manager", "cashier"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role"
      });
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email"
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role
    });

    // Activity log for user creation
    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "USER",
      description: `Created user ${user.name} with email ${user.email} and role ${user.role}`,
      metadata: {
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role
      }
    });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "User create failed",
      error: error.message
    });
  }
};

const updateUserByAdmin = async (req, res) => {
  try {
    const { name, role, isActive } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (role && !["admin", "manager", "cashier"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role"
      });
    }

    user.name = name || user.name;
    user.role = role || user.role;

    if (typeof isActive === "boolean") {
      user.isActive = isActive;
    }

    await user.save();

    // Activity log for user update
    await logActivity({
      user: req.user,
      action: "UPDATE",
      module: "USER",
      description: `Updated user ${user.name} (ID: ${user._id})`,
      metadata: {
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        isActive: user.isActive
      }
    });

    res.json({
      success: true,
      message: "User updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "User update failed",
      error: error.message
    });
  }
};

const deleteUserByAdmin = async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account"
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Activity log for user deletion
    await logActivity({
      user: req.user,
      action: "DELETE",
      module: "USER",
      description: `Deleted user ${user.name} (Email: ${user.email})`,
      metadata: {
        deletedUserId: user._id,
        deletedUserName: user.name,
        deletedUserEmail: user.email,
        deletedUserRole: user.role
      }
    });

    res.json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "User delete failed",
      error: error.message
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  getUsers,
  createUserByAdmin,
  updateUserByAdmin,
  deleteUserByAdmin
};
