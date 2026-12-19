import React, { useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext";
import getErrorMessage from "../../utils/getErrorMessage";
import PageContainer from "../../components/common/PageContainer";

const inputClass =
  "mt-1 w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500";
const buttonClass =
  "px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50";

const ProfilePage = () => {
  const { user, updateProfile, changePassword } = useAuth();

  const [profile, setProfile] = useState({
    username: user?.username || "",
    email: user?.email || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfile = async (e) => {
    e.preventDefault();

    try {
      setSavingProfile(true);
      await updateProfile(profile);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();

    if (passwords.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    try {
      setSavingPassword(true);
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success("Password changed");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to change password"));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <PageContainer narrow>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Profile</h1>

      <form
        onSubmit={handleProfile}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6"
      >
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Account details
        </h2>

        <label className="block text-sm font-medium text-gray-700">
          Username
          <input
            className={inputClass}
            value={profile.username}
            minLength={3}
            required
            onChange={(e) => setProfile({ ...profile, username: e.target.value })}
          />
        </label>

        <label className="block text-sm font-medium text-gray-700 mt-4">
          Email
          <input
            type="email"
            className={inputClass}
            value={profile.email}
            required
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />
        </label>

        <button type="submit" disabled={savingProfile} className={`${buttonClass} mt-6`}>
          {savingProfile ? "Saving..." : "Save changes"}
        </button>
      </form>

      <form
        onSubmit={handlePassword}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
      >
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Change password
        </h2>

        {[
          ["currentPassword", "Current password"],
          ["newPassword", "New password"],
          ["confirmPassword", "Confirm new password"],
        ].map(([name, label]) => (
          <label key={name} className="block text-sm font-medium text-gray-700 mt-4 first:mt-0">
            {label}
            <input
              type="password"
              required
              className={inputClass}
              value={passwords[name]}
              onChange={(e) => setPasswords({ ...passwords, [name]: e.target.value })}
            />
          </label>
        ))}

        <button type="submit" disabled={savingPassword} className={`${buttonClass} mt-6`}>
          {savingPassword ? "Updating..." : "Update password"}
        </button>
      </form>
    </PageContainer>
  );
};

export default ProfilePage;
