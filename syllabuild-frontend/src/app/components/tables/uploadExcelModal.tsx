"use client";

import { uploadExcelFile } from "@/services/api/user";
import { AxiosError } from "axios";
import React, { useState } from "react";
import Swal from "sweetalert2";

interface UploadExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ValidationError {
  row: number;
  errors: string[];
}

const UploadExcelModal: React.FC<UploadExcelModalProps> = ({ isOpen, onClose }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isExcelUpload, setIsExcelUpload] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrors([]);
    setSuccessMsg(null);
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Please select an Excel file first!",
      });
      return;
    }

    setIsExcelUpload(true);
    setErrors([]);
    setSuccessMsg(null);

    try {
      const res = await uploadExcelFile(selectedFile);
      console.log(res, "Upload response");

      // ✅ Backend response comes inside res.data
      const data = res.data || res;

      if (data.status === "success") {
        setErrors([]);
        setSuccessMsg(data.message);
         setSelectedFile(null);

        Swal.fire({
          icon: "success",
          title: "Success",
          text: data.message,
        });
      } else {
        setErrors(data.errors || []);
        Swal.fire({
          icon: "error",
          title: "Validation Failed",
          text: data.message || "Some rows failed validation.",
        });
      }
    } 

    catch (error: unknown) {
      if (error instanceof AxiosError) {
        // Now TypeScript knows the type is AxiosError
    
        if (error.response?.data?.errors) {
          setErrors(error.response.data.errors);
        } else {
          Swal.fire({
            title: "Error",
            text: error.response?.data?.message || "Upload failed",
            icon: "error",
          });
        }
      } else {
        // Handle unexpected errors (not from Axios)
        console.error("Unexpected error:", error);
        Swal.fire({
          title: "Error",
          text: "An unexpected error occurred",
          icon: "error",
        });
      }
    } finally {
      setIsExcelUpload(false);
    }
  };

  const handleDownloadSample = () => {
    const link = document.createElement("a");
    link.href = "/sample/user_sample_data.xlsx";
    link.download = "user_sample_data.xlsx";
    link.click();
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-fadeIn">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4 text-center">
          Upload Excel File
        </h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-600 mb-2">
            Choose Excel File
          </label>
          <input
            type="file"
            accept=".xls,.xlsx"
            onChange={handleFileChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 cursor-pointer file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        <div className="flex justify-between mt-6">
          <button
            onClick={handleDownloadSample}
            className="px-4 py-2 rounded-lg bg-gray-500 text-white font-medium hover:bg-green-600 transition"
          >
            Download Sample
          </button>

          <button
            onClick={handleUpload}
            disabled={isExcelUpload}
            className={`px-4 py-2 rounded-lg font-medium text-white transition ${
              isExcelUpload
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isExcelUpload ? "Uploading..." : "Upload"}
          </button>
        </div>

        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-xl"
        >
          ✕
        </button>

        {/* ✅ Success Message */}
        {successMsg && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg mt-4">
            {successMsg}
          </div>
        )}

        {/* ❌ Error Table */}
        {errors.length > 0 && (
          <div className="max-h-60 overflow-y-auto border-t mt-4 pt-3">
            <h3 className="text-lg font-semibold text-red-600 mb-2">
              Validation Errors ({errors.length})
            </h3>
            <table className="w-full text-sm border border-red-200">
              <thead className="bg-red-100">
                <tr>
                  <th className="border p-2 text-left">Row</th>
                  <th className="border p-2 text-left">Errors</th>
                </tr>
              </thead>
              <tbody>
                {errors.map((err, idx) => (
                  <tr key={idx} className="bg-red-50">
                    <td className="border p-2 font-semibold">{err.row}</td>
                    <td className="border p-2 text-red-700">
                      <ul className="list-disc list-inside">
                        {err.errors.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadExcelModal;
