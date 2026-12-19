const Spinner = ({ label = "Loading...", className = "" }) => (
  <div
    className={`flex flex-col items-center justify-center py-16 text-gray-500 ${className}`}
  >
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
    {label && <p className="mt-3 text-sm">{label}</p>}
  </div>
);

export default Spinner;
