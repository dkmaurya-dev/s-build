"use client";
import { useEffect, useState } from "react";
import MDEditor, { commands } from "@uiw/react-md-editor";
import katex from "katex";
import "katex/dist/katex.css";
import { courseDetails } from "@/redux/courseSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { useSearchParams } from "next/navigation";
import { HiOutlineArrowDownTray, HiOutlineCloudArrowUp, HiOutlineCheck } from "react-icons/hi2";

const katexCommand = {
  name: "katex",
  keyCommand: "katex",
  buttonProps: { "aria-label": "Insert KaTeX" },
  icon: (
    <span style={{ fontWeight: 700, fontSize: "14px", padding: "0 4px" }}>∑</span>
  ),
  execute: (state: any, api: any) => {
    const text = state.selectedText;
    if (!text) {
      api.replaceSelection("`$$$$`");
      if (state.selection && typeof state.selection.start === "number") {
        api.setSelectionRange({
          start: state.selection.start + 3,
          end: state.selection.start + 3
        });
      }
    } else {
      api.replaceSelection(`\`$$${text}$$\``);
    }
  },
};

export default function MarkdownEditor() {
   const dispatch = useAppDispatch();
const coursesDetail = useAppSelector((state) => state.course.courseDetail);
console.log(coursesDetail,"coursesDetail=========1");
const [value, setValue] = useState<string>("");
const params = useSearchParams();
const courseId = params.get("courseId");

  useEffect(() => {
    if (courseId) {
      dispatch(courseDetails(courseId));
      setValue(coursesDetail?.markdown_content??"");
    }
  }, [dispatch, courseId]);
  console.log(value,"value");
  
  useEffect(()=>{
    if(coursesDetail){
      setValue(coursesDetail?.markdown_content??"");
    }
  },[coursesDetail]);
  console.log(coursesDetail?.markdown_content,"coursesDetail======2");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const saveMarkdown = async () => {
    if (!courseId) return;
    setSaving(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/update-markdown/${courseId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            markdown_content: value,
          }),
        }
      );
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
      }
    } catch (e) {
      console.error("Failed to save markdown", e);
    } finally {
      setSaving(false);
    }
  };

  const downloadMarkdown = () => {
    const element = document.createElement("a");
    const file = new Blob([value], { type: "text/markdown" });
    element.href = URL.createObjectURL(file);
    element.download = `${coursesDetail?.topic || "course"}_markdown.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="flex flex-col gap-4 p-4 min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Markdown Editor
          </h1>
          <p className="text-sm text-gray-500">
            {coursesDetail?.topic ? courseId : "Loading..."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={downloadMarkdown}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700 transition-colors"
          >
            <HiOutlineArrowDownTray className="w-4 h-4" />
            Download
          </button>
          <button
            onClick={saveMarkdown}
            disabled={saving}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg shadow-sm transition-all duration-200 active:scale-[.98] ${
              success
                ? "bg-emerald-500 hover:bg-emerald-600"
                : "bg-brand-600 hover:bg-brand-700"
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : success ? (
              <>
                <HiOutlineCheck className="w-4 h-4" />
                Saved!
              </>
            ) : (
              <>
                <HiOutlineCloudArrowUp className="w-4 h-4" />
                Update
              </>
            )}
          </button>
        </div>
      </div>

      <div data-color-mode="light" className="flex-1">
      <MDEditor
        value={value}
        onChange={(val) => setValue(val ?? "")}
        commands={[...commands.getCommands(), katexCommand]}
        height={600}
        previewOptions={{
          components: {
            code: ({ children = [], className, ...props }) => {
              const getCodeString = (data: any): string => {
                if (!data) return "";
                if (typeof data === "string") return data;
                if (typeof data === "number") return String(data);
                if (Array.isArray(data)) return data.map(getCodeString).join("");
                if (data.props && data.props.children) return getCodeString(data.props.children);
                if (data.props && data.props.value) return String(data.props.value);
                return "";
              };

              const codeString = getCodeString(children);

              if (
                typeof codeString === "string" &&
                /^\$\$(.*)\$\$/.test(codeString)
              ) {
                const html = katex.renderToString(
                  codeString.replace(/^\$\$(.*)\$\$/, "$1"),
                  {
                    throwOnError: false,
                  }
                );
                return (
                  <code
                    dangerouslySetInnerHTML={{ __html: html }}
                    style={{ background: "transparent" }}
                  />
                );
              }

              if (
                typeof codeString === "string" &&
                typeof className === "string" &&
                /^language-katex/i.test(className)
              ) {
                const html = katex.renderToString(codeString, {
                  throwOnError: false,
                });
                return (
                  <code
                    dangerouslySetInnerHTML={{ __html: html }}
                    style={{ background: "transparent" }}
                  />
                );
              }
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            },
          },
        }}
      />

      </div>
    </div>
  );
}
