'use client';

import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
    content: string;
}

const markdownComponents: Components = {
    h1: ({ children }) => (
        <h1 className="text-lg font-bold mt-3 mb-1.5 first:mt-0">{children}</h1>
    ),
    h2: ({ children }) => (
        <h2 className="text-base font-bold mt-3 mb-1.5 first:mt-0">{children}</h2>
    ),
    h3: ({ children }) => (
        <h3 className="text-sm font-bold mt-2.5 mb-1 first:mt-0">{children}</h3>
    ),
    h4: ({ children }) => (
        <h4 className="text-sm font-semibold mt-2 mb-1 first:mt-0">{children}</h4>
    ),
    p: ({ children }) => (
        <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
    ),
    ul: ({ children }) => (
        <ul className="list-disc pl-5 mb-2 last:mb-0 space-y-1">{children}</ul>
    ),
    ol: ({ children }) => (
        <ol className="list-decimal pl-5 mb-2 last:mb-0 space-y-1">{children}</ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    a: ({ href, children }) => (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline hover:text-blue-800 break-all"
        >
            {children}
        </a>
    ),
    blockquote: ({ children }) => (
        <blockquote className="border-l-4 border-slate-300 pl-3 italic text-gray-600 my-2">
            {children}
        </blockquote>
    ),
    code: ({ children, className }) => (
        <code
            className={`bg-gray-100 text-slate-800 px-1.5 py-0.5 rounded text-sm font-mono ${
                className ?? ''
            }`}
        >
            {children}
        </code>
    ),
    pre: ({ children }) => (
        <pre className="bg-slate-900 text-slate-100 p-3 rounded-md overflow-x-auto my-2 text-sm font-mono [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
            {children}
        </pre>
    ),
    table: ({ children }) => (
        <div className="overflow-x-auto my-2">
            <table className="min-w-full border-collapse border border-gray-300 text-sm">
                {children}
            </table>
        </div>
    ),
    thead: ({ children }) => <thead className="bg-gray-100">{children}</thead>,
    th: ({ children }) => (
        <th className="border border-gray-300 px-2.5 py-1.5 text-left font-semibold">
            {children}
        </th>
    ),
    td: ({ children }) => (
        <td className="border border-gray-300 px-2.5 py-1.5">{children}</td>
    ),
    hr: () => <hr className="my-3 border-gray-200" />,
};

/**
 * Renders assistant chat messages formatted with GitHub Flavored Markdown.
 */
export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
    return (
        <div className="text-sm sm:text-base">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
