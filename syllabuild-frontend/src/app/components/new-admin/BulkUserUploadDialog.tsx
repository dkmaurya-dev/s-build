"use client";

import React, { useState } from "react";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  LinearProgress,
  Alert,
  IconButton,
} from "@mui/material";
import { Close } from "@mui/icons-material";
import Button from "@/app/components/ui/button/Button";
import { bulkUserUpload, downloadSampleCSV } from "@/services/api/user";
import { HiOutlineDownload } from "react-icons/hi";
import Swal from "sweetalert2";



type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

const BulkUserUploadDialog: React.FC<Props> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      setUploading(true);
      setError(null);

      const res = await bulkUserUpload(file);

      if (res.status === "success" || res.status === "partial_success") {
        if (res.status === "partial_success") {
          const errorMsgs = res.results
            .filter((r: any) => r.status === "error")
            .map((r: any) => `Row ${r.row}: ${r.errors.join(", ")}`)
            .join("\n");

          Swal.fire({
            title: "Partial Success",
            text: `Uploaded ${res.success_count} users, but failed some. Check errors below:\n\n${errorMsgs}`,
            icon: "warning",
            confirmButtonColor: "#3B82F6",
          });
        } else {
          Swal.fire({
            title: "Success",
            text: res.message,
            icon: "success",
            confirmButtonColor: "#10B981",
          });
        }

        onSuccess?.();
        onClose();
        setFile(null);
      } else {
        setError(res.message || "Bulk upload failed.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Failed to upload file. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <div className="flex justify-between items-center px-6 py-4 border-b">
        <DialogTitle className="p-0 font-bold">Bulk User Upload</DialogTitle>
        <IconButton onClick={onClose} size="small">

          <Close />
        </IconButton>
      </div>

      <DialogContent className="space-y-6 p-6">

        <div className="flex justify-between items-center">
          <Typography variant="body2" color="text.secondary">
            Upload users using <b>CSV</b> format.
          </Typography>
          <button
            onClick={() => downloadSampleCSV()}
            className="text-brand-600 hover:text-brand-700 text-sm font-semibold flex items-center gap-1 transition-colors"
          >
            <HiOutlineDownload className="size-4" />
            Download Sample Template
          </button>
        </div>

        <input
          type="file"
          accept=".csv,.xlsx"
          onChange={handleFileChange}
          className="block w-full text-sm file:border file:rounded-md file:px-3 file:py-1"
        />

        {file && (
          <Typography variant="caption" color="text.secondary">
            Selected file: {file.name}
          </Typography>
        )}

        {uploading && <LinearProgress />}

        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>

      <DialogActions className="p-6 border-t gap-3">
        <Button variant="outline" onClick={onClose} disabled={uploading}>
          Cancel
        </Button>
        <Button
          onClick={handleUpload}
          disabled={!file || uploading}
          className="min-w-[100px]"
        >
          {uploading ? "Uploading..." : "Upload"}
        </Button>
      </DialogActions>

    </Dialog>
  );
};

export default BulkUserUploadDialog;