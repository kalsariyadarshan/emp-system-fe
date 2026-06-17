import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useAuth } from "../context/auth-context";
import { useRouter } from "next/router";
import { clientCompanyApi } from "../utils/client-company-api";

interface HeaderProps {
  currentPage?: string;
}

interface NavLink {
  href: string;
  label: string;
  key: string;
}

interface NavGroup {
  label: string;
  key: string;
  links: NavLink[];
}

const isValidClientCompanyId = (value: unknown) => {
  const id = String(value ?? "").trim();
  if (!id) return false;
  if (id === "undefined" || id === "null" || id === "{}") return false;
  if (id === "[object Object]") return false;
  if (/^\{.*\}$/.test(id)) return false;
  return true;
};

const normalizeSelectionType = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");

const isDaySelectionType = (value: unknown) => {
  const normalized = normalizeSelectionType(value);
  return (
    normalized === "day" ||
    normalized === "days" ||
    normalized === "daywise" ||
    normalized === "daily"
  );
};

const isMonthSelectionType = (value: unknown) => {
  const normalized = normalizeSelectionType(value);
  return (
    normalized === "month" ||
    normalized === "months" ||
    normalized === "monthly" ||
    normalized === "monthwise"
  );
};

const Header: React.FC<HeaderProps> = ({ currentPage }) => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedCompanySelectionType, setSelectedCompanySelectionType] =
    useState<string>("");
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role?.id === "1";
  const isAssistant = user?.companyRole === "assistant";
  const hasAllottedClientCompany = (user?.clientCompanies || []).some(
    (entry: any) =>
      isValidClientCompanyId(
        entry?.clientCompany?.id ??
          entry?.clientCompanyId ??
          entry?.companyId ??
          entry?.id
      )
  );
  const canAccessClientAttendance = Boolean(
    isAdmin || hasAllottedClientCompany
  );
  const showTodayAttendance = isAdmin
    ? isDaySelectionType(selectedCompanySelectionType)
    : (user?.clientCompanies || []).some((entry: any) =>
        isDaySelectionType(
          entry?.clientCompany?.attendanceSelectionType ??
            entry?.attendanceSelectionType ??
            entry?.type
        )
      );
  const showMonthAttendance = isAdmin
    ? isMonthSelectionType(selectedCompanySelectionType)
    : (user?.clientCompanies || []).some((entry: any) =>
        isMonthSelectionType(
          entry?.clientCompany?.attendanceSelectionType ??
            entry?.attendanceSelectionType ??
            entry?.type
        )
      );

  const lastIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    let isMounted = true;

    const loadSelectionType = async () => {
      const selectedCompanyId = localStorage.getItem("SPACE_ID_KEY");

      // Skip if ID hasn't changed to prevent infinite API calls
      if (selectedCompanyId === lastIdRef.current && selectedCompanySelectionType !== "") {
        return;
      }
      lastIdRef.current = selectedCompanyId;

      if (!selectedCompanyId) {
        if (isMounted) setSelectedCompanySelectionType("");
        return;
      }

      if (!isAdmin) {
        // Non-admins get their data from the user object, but we still track the ID
        return;
      }

      try {
        const company = await clientCompanyApi.getById(selectedCompanyId);
        const selectionType = String(
          (company as any)?.attendanceSelectionType ||
            (company as any)?.type ||
            ""
        );
        if (isMounted) setSelectedCompanySelectionType(selectionType);
      } catch {
        if (isMounted) setSelectedCompanySelectionType("");
      }
    };

    void loadSelectionType();
    const interval = window.setInterval(() => {
      void loadSelectionType();
    }, 2000);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [isAdmin, user?.clientCompanies, router.pathname, selectedCompanySelectionType]);

  const standaloneLinks: NavLink[] = [
    { href: "/attendance-list", label: "Attendance", key: "attendance-list" },
  ];

  const groupedLinks: NavGroup[] = [
    {
      label: "Biodata",
      key: "biodata-gunman",
      links: [
        { href: "/", label: "Biodata", key: "biodata" },
        { href: "/gunman", label: "Gunman", key: "gunman" },
      ],
    },
    {
      label: "Users",
      key: "users-company",
      links: isAdmin
        ? [
            { href: "/user-list", label: "Users", key: "users" },
            { href: "/company", label: "Company", key: "company" },
              {
                href: "/client-company-attendance-users",
                label: "Attendance Users",
                key: "client-company-attendance-users",
              },
              {
                href: "/admin-activity-log",
                label: "Activity Log",
                key: "admin-activity-log",
              },
            ]
        : [],
    },
    {
      label: "Client Attendance",
      key: "client-attendance",
      links: canAccessClientAttendance
        ? [
            {
              href: "/client-company-attendance-employees",
              label: "Attendance Employees",
              key: "client-company-attendance-employees",
            },
            {
              href: "/client-company-attendance-list",
              label: "Attendance List",
              key: "client-company-attendance-list",
            },
            ...(showTodayAttendance
              ? [
                  {
                    href: "/client-company-bulk-attendance",
                    label: "Today Attendance",
                    key: "client-company-bulk-attendance",
                  },
                ]
              : []),
            ...(showMonthAttendance
              ? [
                  {
                    href: "/client-company-month-attendance",
                    label: "Month Attendance",
                    key: "client-company-month-attendance",
                  },
                ]
              : []),
            {
              href: "/client-company-generate-attendance",
              label: "Generate Attendance",
              key: "client-company-generate-attendance",
            },
          ]
        : [],
    },
    {
      label: "Salary",
      key: "salary-client-company",
      links: [
        ...(isAdmin
          ? [{ href: "/salary-list", label: "Salary List", key: "salary-list" }]
          : []),
        ...(isAdmin || isAssistant
          ? [
              {
                href: "/client-company",
                label: "Client Company",
                key: "client-company",
              },
            ]
          : []),
      ],
    },
    {
      label: "Billing",
      key: "billing",
      links:
        isAdmin || isAssistant
          ? [
              {
                href: "/gst-billing-client-company",
                label: "GST Client Company",
                key: "gst-billing-client-company",
              },
              {
                href: "/without-gst-billing-client-company",
                label: "None GST Client Company",
                key: "without-gst-billing-client-company",
              },
              {
                href: "/billing",
                label: "Billing",
                key: "billing",
              },
              ...(isAdmin
                ? [
                    {
                      href: "/collection-list",
                      label: "Collection List",
                      key: "collection-list",
                    },
                  ]
                : []),
            ]
          : [],
    },
  ].filter((group) => group.links.length > 0);

  const mobileLinks: NavLink[] = [
    ...standaloneLinks,
    ...groupedLinks.flatMap((group) => group.links),
  ];

  const getActiveLinkClass = (key: string, href: string) => {
    const isActive =
      currentPage === key ||
      (key === "biodata" && router.pathname === "/") ||
      (key === "users" && router.pathname === "/user-list") ||
      (key !== "biodata" && key !== "users" && router.pathname === href);
    return isActive
      ? "font-semibold text-blue-600"
      : "text-gray-600 hover:text-blue-600";
  };

  const isGroupActive = (group: NavGroup) => {
    return group.links.some((link) => {
      return (
        currentPage === link.key ||
        (link.key === "biodata" && router.pathname === "/") ||
        (link.key === "users" && router.pathname === "/user-list") ||
        (link.key !== "biodata" &&
          link.key !== "users" &&
          router.pathname === link.href)
      );
    });
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  // Close mobile menu when route changes
  useEffect(() => {
    const handleRouteChange = () => {
      setIsMobileMenuOpen(false);
    };
    router.events.on("routeChangeComplete", handleRouteChange);
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [router]);

  // Close mobile menu when clicking outside (backdrop handles this now)
  // The backdrop div handles closing on click, so this is mainly for ESC key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when menu is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <header className="relative z-50 bg-white shadow" ref={menuRef}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-2">
            {/* Logo */}
            <div className="flex items-center">
              <Image
                src="/logo.png"
                alt="logo"
                className="h-20 w-auto"
                width={100}
                height={50}
              />
            </div>

            {/* Desktop Navigation */}
            <div className="hidden w-full items-center justify-between space-x-4 md:flex md:w-auto">
              <div className="flex items-center gap-4">
                {standaloneLinks.map((link) => (
                  <Link
                    key={link.key}
                    href={link.href}
                    className={getActiveLinkClass(link.key, link.href)}
                  >
                    {link.label}
                  </Link>
                ))}
                {groupedLinks.map((group) => (
                  <div key={group.key} className="group relative">
                    <button
                      type="button"
                      className={
                        isGroupActive(group)
                          ? "inline-flex items-center gap-1 font-semibold text-blue-600"
                          : "inline-flex items-center gap-1 text-gray-600 hover:text-blue-600"
                      }
                    >
                      {group.label}
                      <svg
                        className="h-4 w-4 transform transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:rotate-180"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path
                          d="M5 8L10 13L15 8"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <div className="invisible absolute left-0 top-full z-50 mt-2 min-w-[220px] rounded-md border border-gray-200 bg-white py-2 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
                      {group.links.map((link) => (
                        <Link
                          key={link.key}
                          href={link.href}
                          className={`block px-4 py-2 text-sm ${getActiveLinkClass(
                            link.key,
                            link.href
                          )}`}
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4">
                <span className="hidden text-gray-700 lg:block">
                  Welcome, {user?.firstName} {user?.lastName}
                </span>
                <button
                  onClick={logout}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Mobile - Right Side Hamburger */}
            <div className="flex items-center gap-3 md:hidden">
              <span className="max-w-[120px] truncate text-sm text-gray-700">
                {user?.firstName} {user?.lastName}
              </span>
              <button
                onClick={toggleMobileMenu}
                className="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-gray-500 bg-opacity-75 md:hidden"
            onClick={closeMobileMenu}
          ></div>
          {/* Mobile Menu Dropdown */}
          <div className="fixed right-4 top-[88px] z-50 w-64 rounded-lg border border-gray-200 bg-white shadow-xl md:hidden">
            <div className="py-2">
              <div className="border-b border-gray-200 px-4 py-2">
                <p className="text-sm font-medium text-gray-900">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
              <div className="py-2">
                {mobileLinks.map((link) => (
                  <Link
                    key={link.key}
                    href={link.href}
                    onClick={closeMobileMenu}
                    className={`block px-4 py-2 text-base font-medium transition-colors ${getActiveLinkClass(
                      link.key,
                      link.href
                    )} hover:bg-gray-50`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <div className="border-t border-gray-200 pt-2">
                <button
                  onClick={() => {
                    closeMobileMenu();
                    logout();
                  }}
                  className="block w-full px-4 py-2 text-left text-base font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Header;
