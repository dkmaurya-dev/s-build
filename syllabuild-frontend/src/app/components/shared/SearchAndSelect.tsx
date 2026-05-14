"use client";

import React from "react";
import { Autocomplete } from "@mui/material";
import CustomInput from "./CustomInput";

interface Option {
  label: string;
  value: string | number;
}

interface SearchAndSelectProps {
  options: Option[];
  label?: string;
  formik?: {
    setFieldValue: (field: string, value: unknown) => void;
    values?: { [key: string]: unknown };
    errors?: { [key: string]: unknown };
    touched?: { [key: string]: boolean };
    handleBlur?: (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    handleChange?: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  };
  name: string;
  setValue?: React.Dispatch<React.SetStateAction<string | number | null | (string | number)[]>>;
  value?: string | number | null | (string | number)[];
  className?: string;
  loading?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  multiple?: boolean;
}

const SearchAndSelect: React.FC<SearchAndSelectProps> = ({
  options,
  formik,
  name,
  setValue,
  value,
  className = "",
  label,
  disabled = false,
  loading = false,
  placeholder = "Search and Select",
  required = false,
  multiple = false,
}) => {
  const handleChange = (
    _event: React.SyntheticEvent,
    newValue: Option | Option[] | null
  ) => {
    const selectedValue = multiple
      ? (newValue as Option[]).map((opt) => opt.value)
      : (newValue as Option | null)?.value ?? null;

    if (formik) {
      formik.setFieldValue(name, selectedValue);
    } else if (setValue) {
      setValue(selectedValue);
    } else {
      console.warn("Please provide setValue or formik prop.");
    }
  };

  const selectedOption = React.useMemo(() => {
    const currentValue = formik ? formik.values?.[name] : value;

    if (multiple && Array.isArray(currentValue)) {
      return options.filter((opt) => currentValue.includes(opt.value));
    }

    return options.find((opt) => opt.value === currentValue) || null;
  }, [formik, name, value, options, multiple]);

  return (
    <Autocomplete
      multiple={multiple}
      disableClearable={!multiple}
      loading={loading}
      disabled={disabled}
      options={options}
      value={selectedOption ?? (multiple ? [] : null)}
      onChange={handleChange}
      isOptionEqualToValue={(option, value) => option.value === value.value} // ✅ critical fix
      getOptionLabel={(option: Option) => option.label}
      renderInput={(params) => (
        <CustomInput
          {...params}
          required={required}
          error={Boolean(formik?.errors?.[name])}
          name={name}
          label={label}
          placeholder={placeholder}
          className={className}
        />
      )}
    />
  );
};

export default SearchAndSelect;
