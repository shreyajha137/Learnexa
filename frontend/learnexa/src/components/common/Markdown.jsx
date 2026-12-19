import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Renders AI output (summaries, chat answers, explanations)
const Markdown = ({ children }) => (
  <div
    className="text-gray-700 leading-relaxed
      [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2
      [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2
      [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1
      [&_p]:my-2
      [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2
      [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2
      [&_li]:my-1
      [&_strong]:font-semibold [&_strong]:text-gray-900
      [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded [&_code]:text-sm
      [&_pre]:bg-gray-900 [&_pre]:text-gray-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre_code]:bg-transparent
      [&_table]:border-collapse [&_th]:border [&_td]:border [&_th]:px-2 [&_td]:px-2"
  >
    <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
  </div>
);

export default Markdown;
