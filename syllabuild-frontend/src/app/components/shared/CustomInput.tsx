"use client";

import { TextField, type TextFieldProps } from "@mui/material";
import { InputProps as MuiInputProps } from "@mui/material/Input";
import React from "react";

interface CustomFormikProps {
  setFieldValue: (field: string, value: unknown) => void;
  values: { [key: string]: unknown };
  errors: { [key: string]: unknown };
  touched: { [key: string]: unknown };
  handleBlur: {
    (e: React.FocusEvent<HTMLInputElement, Element>): void;
    <T = string>(fieldOrEvent: T): T extends string
      ? (e: React.FocusEvent<HTMLInputElement, Element>) => void
      : void;
  };
  handleChange: {
    (e: React.ChangeEvent<HTMLInputElement>): void;
    <T = string | React.ChangeEvent<HTMLInputElement>>(
      field: T
    ): T extends React.ChangeEvent<HTMLInputElement>
      ? void
      : (e: string | React.ChangeEvent<HTMLInputElement>) => void;
  };
}

interface CustomInputProps extends Omit<TextFieldProps, "InputProps"> {
  name: string;
  formik?: CustomFormikProps;
  size?: "small" | "medium";
  InputProps?: Partial<MuiInputProps>;
  setValue?: (value: unknown) => void;
}

const CustomInput: React.FC<CustomInputProps> = ({
  value,
  onChange,
  setValue,
  name,
  formik,
  size = "small",
  InputProps = {},
  onBlur,
  ...rest
}: CustomInputProps) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = event.target.value;

    if (name === "topic") {
      // Allow normal typing, clean later on blur
      newValue = newValue.replace(/[^a-zA-Z0-9 ]/g, "");
    } else {
      newValue = newValue.replace(/  +/g, " "); // collapse multiple spaces
    }

    if (formik) {
      formik.setFieldValue(name, newValue);
    } else if (setValue) {
      setValue(newValue);
    } else if (onChange) {
      onChange(event);
    }
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (formik && name === "topic") {
      const originalValue = String(formik.values[name] || "");

      const cleaned = originalValue
        .replace(/[^a-zA-Z0-9 ]+/g, "") // remove special characters
        .replace(/\s+/g, " ") // collapse multiple spaces
        .trim(); // remove leading/trailing spaces

      formik.setFieldValue(name, cleaned);
    }

    formik?.handleBlur?.(e);
    onBlur?.(e);
  };
  const error = formik?.touched?.[name] && formik?.errors?.[name];

  return (
    <TextField
      fullWidth
      size={size}
      name={name}
      InputProps={InputProps}
      helperText={error as React.ReactNode}
      error={!!error}
      onBlur={handleInputBlur}
      value={value !== undefined ? value : formik?.values[name]}
      onChange={handleChange}
      {...rest}
    />
  );
};

export default CustomInput;
