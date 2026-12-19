// Shared page wrapper so every page has the same padding / max width
const PageContainer = ({ children, narrow = false }) => (
  <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
    <div className={narrow ? "max-w-3xl mx-auto" : "max-w-6xl mx-auto"}>
      {children}
    </div>
  </div>
);

export default PageContainer;
