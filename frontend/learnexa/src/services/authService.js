import axiosInstance from "../utils/axiosinstance";

import { API_PATHS } from "../utils/apiPaths";

// Login user
const login = async (email, password) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.LOGIN,
      {
        email,
        password,
      }
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "An unknown error occurred",
      }
    );
  }
};

// Register user
const register = async (username, email, password) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.REGISTER,
      {
        username,
        email,
        password,
      }
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "An unknown error occurred",
      }
    );
  }
};

// Get user profile
const getProfile = async () => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.AUTH.GET_PROFILE
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "An unknown error occurred",
      }
    );
  }
};

// Update user profile
const updateProfile = async (userData) => {
  try {
    const response = await axiosInstance.put(
      API_PATHS.AUTH.UPDATE_PROFILE,
      userData
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "An unknown error occurred",
      }
    );
  }
};

// Change password
const changePassword = async (passwords) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.CHANGE_PASSWORD,
      passwords
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "An unknown error occurred",
      }
    );
  }
};

// Export auth service
const authService = {
  login,
  register,
  getProfile,
  updateProfile,
  changePassword,
};

export default authService;