import axiosInstance from "../utils/axiosinstance";
import { API_PATHS } from "../utils/apiPaths";

const getDashboardData = async () => {
  try {
    // tzOffset lets the server count the study streak in the user's own day
    const response = await axiosInstance.get(API_PATHS.PROGRESS.GET_DASHBOARD, {
      params: { tzOffset: new Date().getTimezoneOffset() },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: "Failed to fetch dashboard data" };
  }
};

const progressService = {
  getDashboardData,
};

export default progressService;
