"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState, useEffect } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { logout } from "@/services/api/auth";
import { useRouter } from "next/navigation";
import { Modal } from "../ui/modal";

export default function UserDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [user, setUser] = useState<{ name?: string; email?: string; profile_picture?: string; role_id?: number } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser && storedUser !== 'undefined') {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user from localstorage", e);
      }
    }
  }, []);

  function toggleDropdown(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  const openLogoutModal = (e: React.MouseEvent) => {
    e.preventDefault();
    closeDropdown();
    setIsLogoutModalOpen(true);
  };

  const closeLogoutModal = () => {
    setIsLogoutModalOpen(false);
  };

  const signOut = async () => {
    const currentRoleId = user?.role_id;
    try {
      await logout();
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('permissions');
      document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
      document.cookie = "role_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";

      if (currentRoleId === 3) {
        router.push('/educator/login');
      } else {
        router.push('/admin/login');
      }
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400 dropdown-toggle"
      >
        <span className="mr-3 overflow-hidden rounded-full h-11 w-11 border border-gray-200 dark:border-gray-800">
          <Image
            width={44}
            height={44}
            src={(user?.profile_picture && process.env.NEXT_PUBLIC_IMAGE_URL && process.env.NEXT_PUBLIC_IMAGE_URL !== "undefined") ? `${process.env.NEXT_PUBLIC_IMAGE_URL}/${user?.profile_picture}` : "/images/user-logo.avif"}
            alt="User"
            className="object-cover w-full h-full"
          />
        </span>

        <span className="hidden mr-1 font-medium text-theme-sm lg:block">{user?.name || "User"}</span>

        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 7.3125L9 12L13.6875 7.3125"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark"
      >
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
          <span className="block font-medium text-gray-700 text-theme-sm dark:text-gray-400 line-clamp-1">
            {user?.name || "Admin"}
          </span>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400 line-clamp-1">
            {user?.email || ""}
          </span>
        </div>

        <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href="/admin/profile"
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <svg
                className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M10 2.5C6.13401 2.5 3 5.63401 3 9.5C3 11.21 3.6125 12.77 4.63 14.01C4.94 12.28 6.4 11 8.16 11H11.84C13.6 11 15.06 12.28 15.37 14.01C16.3875 12.77 17 11.21 17 9.5C17 5.63401 13.866 2.5 10 2.5ZM14.42 14.88C14.42 13.34 13.16 12.09 11.61 12.09H8.39C6.84 12.09 5.58 13.34 5.58 14.88V14.89C6.73 15.63 8.1 16.09 9.5 16.09C10.9 16.09 12.27 15.63 13.42 14.89V14.88H14.42ZM2 9.5C2 5.08172 5.58172 1.5 10 1.5C14.4183 1.5 18 5.08172 18 9.5C18 13.9183 14.4183 17.5 10 17.5C5.58172 17.5 2 13.9183 2 9.5ZM10 5.5C9.17157 5.5 8.5 6.17157 8.5 7C8.5 7.82843 9.17157 8.5 10 8.5C10.8284 8.5 11.5 7.82843 11.5 7C11.5 6.17157 10.8284 5.5 10 5.5Z"
                  fill="currentColor"
                />
              </svg>
              View Profile
            </DropdownItem>
          </li>
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href="/admin/permission-matrix"
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <svg
                className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M10 1.5L3 4.5V9.5C3 13.36 6.08 16.98 10 18C13.92 16.98 17 13.36 17 9.5V4.5L10 1.5ZM10 9.99H15C14.57 12.97 12.56 15.57 10 16.93V10H5V6.2L10 3.87V9.99Z"
                  fill="currentColor"
                />
              </svg>
              User Access Overview
            </DropdownItem>
          </li>
        </ul>

        <button
          className="flex items-center gap-3 px-3 py-2 mt-3 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300 text-left w-full"
          onClick={openLogoutModal}
        >
          <svg
            className="fill-gray-500 group-hover:fill-gray-700 dark:group-hover:fill-gray-300"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12.5833 16.25C12.2381 16.25 11.9583 15.9702 11.9583 15.625L11.9583 12L10.7083 12V15.625C10.7083 16.6605 11.5478 17.5 12.5833 17.5H15.4167C16.4522 17.5 17.2917 16.6605 17.2917 15.625L17.2917 4.375C17.2917 3.33947 16.4522 2.5 15.4167 2.5H12.5833C11.5478 2.5 10.7083 3.33947 10.7083 4.375V7.91667L11.9583 7.91667V4.375C11.9583 4.02982 12.2381 3.75 12.5833 3.75L15.4167 3.75C15.7619 3.75 16.0417 4.02982 16.0417 4.375L16.0417 15.625C16.0417 15.9702 15.7619 16.25 15.4167 16.25H12.5833ZM2.70833 10C2.70833 10.181 2.78443 10.3443 2.9062 10.4571L6.74509 14.2961C6.98909 14.5402 7.38481 14.5403 7.62896 14.2963C7.87311 14.0523 7.87324 13.6566 7.62924 13.4124L4.84201 10.6234L13.3333 10.6234C13.6785 10.6234 13.9583 10.3436 13.9583 9.99841C13.9583 9.65319 13.6785 9.37341 13.3333 9.37341L4.84547 9.37341L7.62925 6.5877C7.87325 6.34354 7.87311 5.94781 7.62895 5.70381C7.38479 5.45981 6.98906 5.45995 6.74507 5.7041L2.93539 9.51656C2.79675 9.63118 2.70833 9.80451 2.70833 10Z"
              fill="currentColor"
            />
          </svg>
          Sign Out
        </button>
      </Dropdown>

      <Modal
        isOpen={isLogoutModalOpen}
        onClose={closeLogoutModal}
        className="max-w-[400px] p-6 text-center"
      >
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center w-12 h-12 mb-4 bg-red-100 rounded-full dark:bg-red-500/10">
            <svg
              className="text-red-500"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 8V12M12 16H12.01M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-semibold text-gray-800 dark:text-white/90">
            Confirm Logout
          </h3>
          <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
            Are you sure you want to log out of the system?
          </p>
          <div className="flex justify-center w-full gap-3">
            <button
              onClick={closeLogoutModal}
              className="flex justify-center flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={signOut}
              className="flex justify-center flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
