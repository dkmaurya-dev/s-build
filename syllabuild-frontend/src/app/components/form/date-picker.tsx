"use client";
import { useEffect, useRef } from "react";
import Label from "./Label";
import { HiOutlineCalendar } from "react-icons/hi";
import flatpickr from "flatpickr";
import type { Options } from "flatpickr/dist/types/options";
type PropsType = {
  id: string;
  mode?: "single" | "multiple" | "range" | "time";
  onChange?: Options["onChange"];
  defaultDate?: Options["defaultDate"];
  label?: string;
  placeholder?: string;
  value?: string;
  className?: string;
  showIcon?: boolean;
};

export default function DatePicker({
  id,
  mode = "single",
  onChange,
  label,
  defaultDate,
  placeholder,
  value,
  className = "",
  showIcon = true,
}: PropsType) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const flatpickrRef = useRef<any>(null);

  // Keep a fresh reference to onChange without triggering re-renders of the effect
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!inputRef.current) return;

    flatpickrRef.current = flatpickr(inputRef.current, {
      mode,
      dateFormat: "Y-m-d",
      defaultDate: value || defaultDate,
      onChange: (selectedDates, dateStr, instance) => {
        if (onChangeRef.current) {
          // Cast as any because onChange type is from Flatpickr options and is weirdly nested sometimes
          (onChangeRef.current as any)(selectedDates, dateStr, instance);
        }
      },
    });

    return () => {
      // Cleanup to prevent duplicate instances
      if (flatpickrRef.current) {
        flatpickrRef.current.destroy();
        flatpickrRef.current = null;
      }
    };
  }, [mode, defaultDate]); // Intentionally omitting `value` (handled below) and `onChange` (handled via ref)

  // Handle external value changes
  useEffect(() => {
    if (flatpickrRef.current && value !== undefined) {
      const currentDates = flatpickrRef.current.selectedDates;
      const newDate = value ? new Date(value) : null;

      let shouldUpdate = false;
      if (!newDate && currentDates.length > 0) shouldUpdate = true;
      if (newDate && currentDates.length === 0) shouldUpdate = true;
      if (newDate && currentDates.length > 0 && newDate.getTime() !== currentDates[0].getTime()) shouldUpdate = true;

      if (shouldUpdate) {
        flatpickrRef.current.setDate(value || "", false); // false = don't trigger onChange
      }
    }
  }, [value]);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          defaultValue={value}
          placeholder={placeholder}
          className={`h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3  dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30  bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700  dark:focus:border-brand-800 ${className}`}
        />

        {showIcon && (
          <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
            <HiOutlineCalendar className="size-6" />
          </span>
        )}
      </div>
    </div>
  );
}
