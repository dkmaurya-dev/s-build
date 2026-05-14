"use client";

import { addCourseLog, courseLogList } from "@/services/api/courseLog";
import React, { useEffect, useRef, useState } from "react";

interface ModalWithInputProps {
  isOpen: boolean;
  title?: string;
  label?: string;
  placeholder?: string;
  initialValue?: string;
  submitLabel?: string;
  userId?: number;
  platform_id: number;
  onClose: () => void;
  onSubmit?: (value: string) => void;
}

export interface CourseLog {
  id: number;
  user_id?: number;
  number_of_course: string;
  type: string;
  created_at: string;
}

export interface CourseLogForm {
  user_id: number;
  number_of_course: number;
  university_id: number;
}

export function ModalWithInput({
  isOpen,
  title = "Enter value",
  label = "Value",
  placeholder = "Type here...",
  initialValue = "",
  submitLabel = "Save",
  userId = 1,
  platform_id = 0,
  onClose,
  onSubmit,
}: ModalWithInputProps) {
  const [value, setValue] = useState<string>(initialValue);
  const [history, setHistory] = useState<CourseLog[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  // Fetch history
  const fetchCourseLog = async (id: number) => {
    try {
      const res = await courseLogList(id);
      setHistory(res);
      // Scroll to bottom
      setTimeout(() => historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight, behavior: "smooth" }), 50);
    } catch (error) {
      console.error("Failed to fetch course log:", error);
    }
  };

  // Reset value & fetch history when modal opens
  useEffect(() => {
    if (isOpen) {
      setValue(initialValue ?? "");
      fetchCourseLog(userId);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, initialValue, userId]);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    try {
      await addCourseLog({ user_id: userId, number_of_course: Number(trimmed), university_id: platform_id });
      fetchCourseLog(userId);
      onSubmit?.(trimmed);
      setValue(""); // Reset input
    } catch (error) {
      console.error("Failed to add course log:", error);
    }
  };
  function capitalizeFirstLetter(str: string): string {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      aria-modal="true"
      role="dialog"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
        aria-hidden
      />

      {/* Modal panel */}
      <div className="relative z-10 max-w-md w-full mx-4">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <h2 id="modal-title" className="text-lg font-semibold text-gray-900">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 rounded-md p-1"
              aria-label="Close"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 011.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>

          {/* Input field */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input
              ref={inputRef}
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder}
              min={1}
              max={100}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Buttons */}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {submitLabel}
            </button>
          </div>

          {/* History list */}
          <div className="mt-6">
            <h3 className="text-sm font-medium text-gray-800 mb-2">History</h3>
            <div
              ref={historyRef}
              className="overflow-x-auto max-h-40 overflow-y-auto border rounded-lg"
            >
              <table className="min-w-full text-sm text-left text-gray-700">
                <thead className="bg-gray-100 text-gray-900 sticky top-0">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-semibold">No. of Courses</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Date</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center text-gray-500 p-6 italic">
                        No records found
                      </td>
                    </tr>
                  )}
                  {history.map((item, index) => (
                    <tr
                      key={item.id || index}
                      className={
                        ` border-b-2 border-gray-200 
                        ${item.type === "Credit"
                          ? "bg-green-100"
                          : item.type === "Debit"
                            ? "bg-red-100"
                            : "bg-white"}`
                      }
                    >
                      <td className="px-4 py-2">{item.number_of_course}</td>
                      <td className="px-4 py-2">{new Date(item.created_at).toLocaleDateString("en-GB")}</td>
                      <td className="px-4 py-2 font-semibold">{capitalizeFirstLetter(item?.type)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
