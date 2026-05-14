"use client";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  IconButton,
} from "@mui/material";
import { Close } from "@mui/icons-material";
import { HiOutlineUpload } from "react-icons/hi";
import { useState, useEffect } from "react";
import Button from "@/app/components/ui/button/Button";
import { MenuItem } from "@mui/material";
import { getCountries } from "@/services/api/university";


type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit?: (data: any) => void;
};

export default function InstitutionRegistrationDialog({
  open,
  onClose,
  onSubmit,
}: Props) {
  const [form, setForm] = useState({
    name: "",
    address: "",
    website: "",
    logo: null as File | null,
    bannerColor: "#1e40af",
    sidebarColor: "#0f172a",
    country_id: "",
  });

  const [countries, setCountries] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      getCountries().then((res) => {
        setCountries(res);
      });
    }
  }, [open]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleLogoUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (e.target.files?.[0]) {
      setForm({ ...form, logo: e.target.files[0] });
    }
  };

  const handleSubmit = () => {
    onSubmit?.(form);
    onClose();
  };


  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
    >
      <div className="flex justify-between items-center px-6 py-4 border-b">
        <DialogTitle className="p-0 font-bold">Add Institution</DialogTitle>
        <IconButton onClick={onClose} size="small">

          <Close />
        </IconButton>
      </div>

      <DialogContent className="space-y-6 p-6">

        {/* Institution Name */}
        <TextField
          label="Institution Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          fullWidth
          required
        />

        {/* Address */}
        <TextField
          label="Address"
          name="address"
          value={form.address}
          onChange={handleChange}
          fullWidth
          multiline
          rows={3}
          required
        />

        {/* Website */}
        <TextField
          label="Website"
          name="website"
          value={form.website}
          onChange={handleChange}
          fullWidth
          placeholder="https://example.edu.ph"
        />

        {/* Country */}
        <TextField
          select
          label="Country"
          name="country_id"
          value={form.country_id}
          onChange={handleChange}
          fullWidth
          required
        >
          {countries.map((c) => (
            <MenuItem key={c.id} value={c.id.toString()}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>

        {/* Logo Upload */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-6 flex items-center justify-between bg-gray-50/50 dark:bg-gray-900/50">
          <div>
            <p className="font-bold text-gray-900 dark:text-white">Institution Logo</p>
            <p className="text-sm text-gray-500">
              PNG / JPG, max 2MB
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            startIcon={<HiOutlineUpload className="size-4" />}
            className="bg-white dark:bg-gray-800"
            onClick={() => {
              const input = document.getElementById("logo-upload");
              input?.click();
            }}
          >
            Upload
            <input
              id="logo-upload"
              hidden
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
            />
          </Button>
        </div>


        {/* Color Scheme */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">
              Banner Color
            </label>
            <input
              type="color"
              name="bannerColor"
              value={form.bannerColor}
              onChange={handleChange}
              className="w-full h-10 rounded cursor-pointer"
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Sidebar Color
            </label>
            <input
              type="color"
              name="sidebarColor"
              value={form.sidebarColor}
              onChange={handleChange}
              className="w-full h-10 rounded cursor-pointer"
            />
          </div>
        </div>
      </DialogContent>

      <DialogActions className="p-6 border-t gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          className="min-w-[150px]"
        >
          Add Institution
        </Button>
      </DialogActions>

    </Dialog>
  );
}
