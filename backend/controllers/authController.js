import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { validationResult } from "express-validator";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

const publicUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  profileImage: user.profileImage,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// Returns true (and sends a 400) when express-validator found problems
const hasValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;

  res.status(400).json({
    success: false,
    error: errors.array().map((e) => e.msg).join(", "),
    statusCode: 400,
  });
  return true;
};

// @route POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    if (hasValidationErrors(req, res)) return;

    const { username, email, password } = req.body;

    const userExists = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        error:
          userExists.email === email
            ? "Email already registered"
            : "Username already taken",
        statusCode: 400,
      });
    }

    const user = await User.create({ username, email, password });

    res.status(201).json({
      success: true,
      user: publicUser(user),
      token: generateToken(user._id),
      message: "User registered successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @route POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    if (hasValidationErrors(req, res)) return;

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    // Same message for "no user" and "wrong password" (no account enumeration)
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password",
        statusCode: 401,
      });
    }

    res.status(200).json({
      success: true,
      user: publicUser(user),
      token: generateToken(user._id),
      message: "Login successful",
    });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/auth/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @route PUT /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { username, email, profileImage } = req.body;
    const user = await User.findById(req.user._id);

    if (username && username !== user.username) {
      const taken = await User.findOne({ username, _id: { $ne: user._id } });
      if (taken) {
        return res.status(400).json({
          success: false,
          error: "Username already taken",
          statusCode: 400,
        });
      }
      user.username = username;
    }

    if (email && email.toLowerCase() !== user.email) {
      const taken = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: user._id },
      });
      if (taken) {
        return res.status(400).json({
          success: false,
          error: "Email already registered",
          statusCode: 400,
        });
      }
      user.email = email;
    }

    if (profileImage !== undefined) user.profileImage = profileImage || null;

    await user.save();

    res.status(200).json({
      success: true,
      user: publicUser(user),
      message: "Profile updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @route POST /api/auth/change-password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: "Please provide current and new password",
        statusCode: 400,
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: "New password must be at least 6 characters",
        statusCode: 400,
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        error: "Current password is incorrect",
        statusCode: 401,
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};
