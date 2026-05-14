"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/app/context/SidebarContext";
// import {
//   ChevronDownIcon,
//   Course,
//   GridIcon,
//   GroupIcon,
//   HorizontaLDots,

import {
  HiOutlineViewGrid,
  HiOutlineShieldCheck,
  HiOutlineUserGroup,
  HiOutlineBookOpen,
  HiOutlineDocumentReport,
  HiHome,
  HiOutlineLogout,
  HiOutlineClipboardList,
  HiOutlineAcademicCap,
  HiOutlineCreditCard,
  HiOutlineCollection,
  HiOutlineOfficeBuilding,
  HiOutlineRefresh,
} from "react-icons/hi";
import { authMeData } from "@/services/api/auth";
import apiClient from "@/services/api/apiClient";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

const navItems: NavItem[] = [
  {
    icon: <HiOutlineViewGrid className="size-5" />,
    name: "Dashboard",
    path: "/admin",
  },
  {
    name: "Institutions Management",
    icon: <HiOutlineOfficeBuilding className="size-5" />,
    path: "/admin/institution-list",
  },
  {
    name: "Courses Management",
    icon: <HiOutlineAcademicCap className="size-5" />,
    path: "/admin/courses",
  },
  {
    name: "User Management",
    icon: <HiOutlineUserGroup className="size-5" />,
    path: "/admin/enrolled-users",
  },
  {
    name: "Publisher Management",
    icon: <HiOutlineShieldCheck className="size-5" />,
    path: "/admin/staff-list",
  },
  {
    name: "Activity Logs",
    icon: <HiOutlineClipboardList className="size-5" />,
    path: "/admin/audit-logs",
  },
  {
    name: "Reports & Analytics",
    icon: <HiOutlineDocumentReport className="size-5" />,
    subItems: [
      { name: "User Activity Report", path: "/admin/reports/user-activity" },
      { name: "License Usage Report", path: "/admin/reports/user-activity" },
      {
        name: "Course Generation Report",
        path: "/admin/reports/course-generation",
      },
    ],
  },
  {
    name: "Reboot",
    icon: <HiOutlineRefresh className="size-5" />,
    path: "/admin/reboot",
  },
];
const navItemsForRole3: NavItem[] = [
  {
    icon: <HiOutlineViewGrid className="size-5" />,
    name: "Dashboard",
    path: "/admin",
  },
  {
    name: "Courses",
    icon: <HiOutlineAcademicCap className="size-5" />,
    path: "/admin/library",
  },
  {
    name: "Activity Log",
    icon: <HiOutlineClipboardList className="size-5" />,
    path: "/admin/audit-logs",
  },
  {
    name: "Credit",
    icon: <HiOutlineCreditCard className="size-5" />,
    path: "/admin/credit",
  },
];
export const getPermission = (section: string) => {
  if (typeof window === "undefined") return null;

  const userStr = localStorage.getItem("user");
  const permissionsStr = localStorage.getItem("permissions");

  let userData: any = null;
  let rolePermissions: any[] = [];

  try {
    if (userStr) userData = JSON.parse(userStr);
    if (permissionsStr) rolePermissions = JSON.parse(permissionsStr);
  } catch (err) {
    console.error("Error parsing permission data", err);
  }

  // 1. Define section key mapping
  const mapping: Record<string, string> = {
    Dashboard: "dashboard",
    "Institutions Management": "institution_mgmt",
    Customers: "institution_mgmt",
    University: "institution_mgmt",
    "Courses Management": "course_mgmt",
    Courses: "course_mgmt",
    "User Management": "user_mgmt",
    "Enrolled-Users": "user_mgmt",
    "Publisher Management": "staff_mgmt",
    "Activity Logs": "activity_logs",
    "Reports & Analytics": "reports_analytics",
    Reboot: "reboot",
  };

  const key = mapping[section] || section.toLowerCase().replaceAll(" ", "_");

  const applyImpersonationLimits = (perm: any) => {
    if (
      typeof window !== "undefined" &&
      localStorage.getItem("is_impersonated") === "true"
    ) {
      return { ...perm, can_create: false, can_edit: false, can_delete: false };
    }
    return perm;
  };

  // 2. Check for individual overrides in user object
  if (userData?.user_permissions) {
    const up = userData.user_permissions;
    // Keys in up are like "user_mgmt_view", "user_mgmt_create", etc.
    const hasOverride = Object.keys(up).some((k) => k.startsWith(key));

    if (hasOverride) {
      return applyImpersonationLimits({
        can_view: !!up[`${key}_view`],
        can_create: !!up[`${key}_create`],
        can_edit: !!up[`${key}_edit`],
        can_delete: !!up[`${key}_delete`],
      });
    }
  }

  // 3. Fallback to role-based permissions
  const rolePerm = rolePermissions?.find(
    (item: any) =>
      item.section?.key === key || mapping[item.section?.key] === key,
  );

  if (rolePerm) {
    return applyImpersonationLimits({
      can_view: !!rolePerm.can_view,
      can_create: !!rolePerm.can_create,
      can_edit: !!rolePerm.can_edit,
      can_delete: !!rolePerm.can_delete,
    });
  }

  // Default for high-level roles if no specific permission found
  if (userData?.role_id === 1 || userData?.role_id === 2) {
    return applyImpersonationLimits({
      can_view: true,
      can_create: true,
      can_edit: true,
      can_delete: true,
    });
  }

  return null;
};

const AppSidebar: React.FC = () => {
  const {
    isExpanded,
    isMobileOpen,
    isHovered,
    setIsHovered,
    toggleMobileSidebar,
  } = useSidebar();
  const pathname = usePathname();
  const [roleId, setRoleId] = useState<number | null>(null);
  const [isSchoolAdmin, setIsSchoolAdmin] = useState<number>(0);
  const [isImpersonated, setIsImpersonated] = useState<boolean>(false);

  useEffect(() => {
    // Only access localStorage on the client
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setRoleId(user.role_id);
        setIsSchoolAdmin(user.is_school_admin || 0);
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }
    setIsImpersonated(localStorage.getItem("is_impersonated") === "true");
  }, []);

  const handleRoleSwitch = async (newRoleId: number) => {
    try {
      const res = await apiClient.put(`/users/switch-role/${newRoleId}`);
      if (res.status === 200 && res.data.user) {
        // Update local storage
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
        const updatedUser = { ...currentUser, ...res.data.user };
        localStorage.setItem("user", JSON.stringify(updatedUser));

        // Refresh page to apply new role and permissions
        window.location.reload();
      }
    } catch (err) {
      console.error("Failed to switch role", err);
    }
  };

  authMeData();

  const renderMenuItems = (
    navItems: NavItem[],
    menuType: "main" | "others",
  ) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav, index) =>
        nav.name ? (
          <li key={nav.name}>
            {nav.subItems ? (
              <button
                onClick={() => handleSubmenuToggle(index, menuType)}
                className={`menu-item group  ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-active"
                    : "menu-item-inactive"
                } cursor-pointer ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "lg:justify-start"
                }`}
              >
                <span
                  className={` ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className={`menu-item-text`}>{nav.name}</span>
                )}
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group ${
                    isActive(nav.path)
                      ? "menu-item-active"
                      : "menu-item-inactive"
                  }`}
                >
                  <span
                    className={`${
                      isActive(nav.path)
                        ? "menu-item-icon-active"
                        : "menu-item-icon-inactive"
                    }`}
                  >
                    {nav.icon}
                  </span>
                  {(isExpanded || isHovered || isMobileOpen) && (
                    <span className={`menu-item-text`}>{nav.name}</span>
                  )}
                </Link>
              )
            )}
            {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
              <div
                ref={(el) => {
                  subMenuRefs.current[`${menuType}-${index}`] = el;
                }}
                className="overflow-hidden transition-all duration-300"
                style={{
                  height:
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? `${subMenuHeight[`${menuType}-${index}`]}px`
                      : "0px",
                }}
              >
                <ul className="mt-2 space-y-1 ml-9">
                  {nav.subItems.map((subItem) => (
                    <li key={subItem.name}>
                      <Link
                        href={subItem.path}
                        className={`menu-dropdown-item ${
                          isActive(subItem.path)
                            ? "menu-dropdown-item-active"
                            : "menu-dropdown-item-inactive"
                        }`}
                      >
                        {subItem.name}
                        <span className="flex items-center gap-1 ml-auto">
                          {subItem.new && (
                            <span
                              className={`ml-auto ${
                                isActive(subItem.path)
                                  ? "menu-dropdown-badge-active"
                                  : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge `}
                            >
                              new
                            </span>
                          )}
                          {subItem.pro && (
                            <span
                              className={`ml-auto ${
                                isActive(subItem.path)
                                  ? "menu-dropdown-badge-active"
                                  : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge `}
                            >
                              pro
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ) : null,
      )}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {},
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isActive = useCallback(
    (path: string) => {
      if (path === "/admin") return pathname === "/admin";
      return pathname === path || pathname.startsWith(path + "/");
    },
    [pathname],
  );

  useEffect(() => {
    // Check if the current path matches any submenu item
    const submenuMatched = false;

    // If no submenu item matches, close the open submenu
    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive]);

  useEffect(() => {
    // Set the height of the submenu items when the submenu is opened
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 glass dark:glass-dark text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 shadow-premium
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
              ? "w-[290px]"
              : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={` flex  ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        } mb-2`}
      >
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <Image
                className="dark:hidden mt-2"
                src="/images/Syllabuild_AI_log.png"
                alt="Logo"
                width={120}
                height={20}
              />

              <Image
                className="hidden dark:block"
                src="/images/syllabuild_logo.png"
                alt="Logo"
                width={150}
                height={40}
              />
            </>
          ) : (
            <Image
              className="dark:hidden mt-2"
              src="/images/Syllabuild_AI_log.png"
              alt="Logo"
              width={120}
              height={20}
            />
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              {renderMenuItems(
                (roleId === 3 ? navItemsForRole3 : navItems).filter((item) => {
                  if (item.name === "Dashboard") return true;
                  const perm = getPermission(item.name);
                  return perm && roleId !== 3 ? perm.can_view : true;
                }),
                "main",
              )}
            </div>

            <div className="">
              {/* {roleId === 3 && (
                <Link href="/admin" className="flex flex-col items-center group">
                  <HiHome className="size-[56px] text-black dark:text-white transition-transform" />
                </Link>
              )} */}

              {(roleId === 2 || roleId === 3) && !isImpersonated && Number(isSchoolAdmin) === 1 && (
                <button
                  onClick={() => handleRoleSwitch(roleId === 3 ? 2 : 3)}
                  className="flex items-center gap-3 w-full px-3 py-3 mt-4 text-sm font-bold text-gray-700 dark:text-white border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group"
                >
                  <HiOutlineLogout className="size-5 transition-transform group-hover:-translate-x-1" />
                  <span className="underline decoration-1 underline-offset-4">
                    {roleId === 3
                      ? "Return as School Admin"
                      : "Return as Instructor"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
