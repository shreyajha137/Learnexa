import React from "react";
import { Link } from "react-router-dom";

const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center max-w-md">

        {/* Error Code */}
        <h1 className="text-8xl font-bold text-indigo-600">
          404
        </h1>

        {/* Heading */}
        <h2 className="text-2xl font-bold text-gray-800 mt-4">
          Page Not Found
        </h2>

        <p className="text-gray-500 mt-3">
          Sorry, the page you're looking for doesn't exist or may
          have been moved.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row justify-center
                        gap-3 mt-8">

          <Link
            to="/dashboard"
            className="px-6 py-3 bg-indigo-600 text-white
                       rounded-lg font-semibold
                       hover:bg-indigo-700 transition"
          >
            Go to Dashboard
          </Link>

          <Link
            to="/documents"
            className="px-6 py-3 border border-gray-300
                       text-gray-700 rounded-lg font-semibold
                       hover:bg-white transition"
          >
            View Documents
          </Link>

        </div>

      </div>
    </div>
  );
};

export default NotFoundPage;