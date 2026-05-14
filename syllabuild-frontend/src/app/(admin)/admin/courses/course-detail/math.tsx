"use client";

import { MathJaxContext } from "better-react-mathjax";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeMathjax from "rehype-mathjax";


const config = {
  loader: { load: ["input/tex", "output/chtml"] },
};

export default function Content({ content }: { content: string }) {
    function wrapMath(content: string) {
        if (
          content.includes("\\") 
        ) {
          return `$$${content}$$`;
        }
        return content;
      }
  return (
    <MathJaxContext config={config}>
      <div className="prose markdown-body">
        <ReactMarkdown
          remarkPlugins={[ remarkMath]}
          rehypePlugins={ [rehypeMathjax]}
        >
          {wrapMath(content.trim())}
        </ReactMarkdown>
      </div>
    </MathJaxContext>
  );
}
