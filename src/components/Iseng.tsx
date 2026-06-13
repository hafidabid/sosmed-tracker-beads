import { useState, useEffect, useMemo } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Lightbulb,
  TableProperties,
  Settings,
  Plus,
  Trash2,
  Download,
  Activity,
  X,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  KanbanSquare,
  Edit2,
  Upload,
  Users,
  TrendingUp,
  TrendingDown,
  Eye,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Layers,
  NotepadText,
} from "lucide-react";

type PlannerItem = Record<string, any> & {
  id: number | string;
};

type TrackerData = {
  setup: {
    platforms: string[];
    targets: Record<string, Record<string, number>>;
    monthlyFollowers: Record<string, Record<string, Record<string, number>>>;
  };
  planner: PlannerItem[];
  ideas: PlannerItem[];
};

type SharedViewProps = {
  data: TrackerData;
  updateData: (key: string, value: any) => void;
  showToast: (message: string) => void;
  filterYear: string;
  setFilterYear: Dispatch<SetStateAction<string>>;
  filterMonth: string;
  setFilterMonth: Dispatch<SetStateAction<string>>;
};

declare global {
  interface Window {
    XLSX?: any;
  }
}

// --- NICSLAB BRAND IDENTITY ---
const BRAND = {
  primary: "#0B4A7B",
  primaryHover: "#083A61",
  primaryLight: "#EBF3FA",
  accent: "#00A9E0",
  bgSystem: "#F4F7F9",
  textMain: "#1C1C1E",
  textMuted: "#8E8E93",
  success: "#00B06B",
  successBg: "#E1F3EA",
  danger: "#FF3B30",
  dangerBg: "#FFECEB",
};

const MONTHS: [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS: [string, string, string, string, string, string, string] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];
const YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];
const GOALS = [
  "Branding",
  "Awareness",
  "Conversion",
  "Engagement",
  "Educational",
  "Other",
];
const METRICS = ["views", "likes", "comment", "repost", "saved", "engagement"];
const KANBAN_COLUMNS = ["Idea", "Planned", "In Progress", "On Hold", "Publish"];

const CURRENT_MONTH_INDEX = new Date().getMonth();
const YTD_MONTHS = MONTHS.slice(0, CURRENT_MONTH_INDEX + 1);

// --- METRIC COLORS & FORMATTERS ---
const METRIC_COLORS: Record<string, string> = {
  views: "#00A9E0",
  likes: "#FF3B30",
  comment: "#FF9500",
  repost: "#AF52DE",
  saved: "#FFCC00",
  engagement: "#0B4A7B",
};

const abbreviateNum = (num: number) => {
  if (!num || num === 0) return "0";
  if (num >= 1000000000)
    return (num / 1000000000).toFixed(1).replace(/\.0$/, "") + "B";
  if (num >= 1000000)
    return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return num.toString();
};

const formatNum = (num: number) => {
  if (!num || num === 0) return "0";
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toLocaleString();
};

// --- INITIAL DUMMY DATA ---
const initialData: TrackerData = {
  setup: {
    platforms: ["Facebook", "Instagram", "X", "YouTube", "LinkedIn"],
    targets: {
      "2026": {
        Facebook: 1000,
        Instagram: 2000,
        X: 3000,
        YouTube: 4000,
        LinkedIn: 5000,
      },
    },
    monthlyFollowers: {
      "2026": {
        Facebook: {
          January: 0,
          February: 0,
          March: 0,
          April: 0,
          May: 0,
          June: 0,
          July: 0,
          August: 0,
          September: 0,
          October: 0,
          November: 0,
          December: 0,
        },
        Instagram: {
          January: 0,
          February: 0,
          March: 0,
          April: 0,
          May: 0,
          June: 0,
          July: 0,
          August: 0,
          September: 0,
          October: 0,
          November: 0,
          December: 0,
        },
        X: {
          January: 0,
          February: 0,
          March: 0,
          April: 0,
          May: 0,
          June: 0,
          July: 0,
          August: 0,
          September: 0,
          October: 0,
          November: 0,
          December: 0,
        },
        YouTube: {
          January: 0,
          February: 0,
          March: 0,
          April: 0,
          May: 0,
          June: 0,
          July: 0,
          August: 0,
          September: 0,
          October: 0,
          November: 0,
          December: 0,
        },
        LinkedIn: {
          January: 0,
          February: 0,
          March: 0,
          April: 0,
          May: 0,
          June: 0,
          July: 0,
          August: 0,
          September: 0,
          October: 0,
          November: 0,
          December: 0,
        },
      },
    },
  },
  planner: [],
  ideas: [], // Disimpan hanya untuk kompatibilitas data lama
};

// --- IOS COLORS & STYLES ---
const getPlatformStyle = (platform: string) => {
  const p = String(platform || "").toLowerCase();
  if (p.includes("facebook"))
    return {
      bg: "bg-[#E8F1FD]",
      text: "text-[#1877F2]",
      icon: Facebook,
      color: "#1877F2",
    };
  if (p.includes("instagram"))
    return {
      bg: "bg-[#FCECF3]",
      text: "text-[#E1306C]",
      icon: Instagram,
      color: "#E1306C",
    };
  if (p.includes("x") || p.includes("twitter"))
    return {
      bg: "bg-[#EAECEE]",
      text: "text-[#0F1419]",
      icon: Twitter,
      color: "#0F1419",
    };
  if (p.includes("youtube"))
    return {
      bg: "bg-[#FDECEB]",
      text: "text-[#FF0000]",
      icon: Youtube,
      color: "#FF0000",
    };
  if (p.includes("linkedin"))
    return {
      bg: "bg-[#E8F0F9]",
      text: "text-[#0A66C2]",
      icon: Linkedin,
      color: "#0A66C2",
    };
  return {
    bg: "bg-[#E5E5EA]",
    text: "text-[#8E8E93]",
    icon: Layers,
    color: "#8E8E93",
  };
};

// --- REUSABLE COMPONENTS ---
const ConfirmDialog = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[24px] p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
        <h3 className="text-[18px] font-semibold text-[#1C1C1E] tracking-tight mb-2">
          {title}
        </h3>
        <p className="text-[14px] font-medium text-[#8E8E93] mb-6 leading-relaxed">
          {message}
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 bg-[#F4F7F9] hover:bg-[#E5E5EA] text-[#1C1C1E] rounded-xl text-[14px] font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="px-5 py-2.5 bg-[#FF3B30] hover:bg-[#D92D20] text-white rounded-xl text-[14px] font-semibold transition-colors"
          >
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
};

const Toast = ({
  message,
  isVisible,
}: {
  message: string;
  isVisible: boolean;
}) => {
  if (!isVisible) return null;
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] bg-[#1C1C1E] text-white px-6 py-3 rounded-full shadow-xl text-[13px] font-medium flex items-center gap-2 animate-in slide-in-from-top-4 fade-in duration-300">
      <Activity size={16} /> {message}
    </div>
  );
};

export default function Iseng() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [imgError, setImgError] = useState(false);

  // GLOBAL FILTERS
  const [filterYear, setFilterYear] = useState("2026");
  const [filterMonth, setFilterMonth] = useState("Full Year");

  // Custom Alert/Toast State
  const [toastMessage, setToastMessage] = useState("");
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  // Inject SheetJS (xlsx) dynamically
  useEffect(() => {
    if (!document.getElementById("sheetjs-lib")) {
      const script = document.createElement("script");
      script.id = "sheetjs-lib";
      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      document.head.appendChild(script);
    }
  }, []);

  const [data, setData] = useState<TrackerData>(() => {
    let parsed = initialData;
    try {
      const saved = localStorage.getItem("nicslab_tracker_data_final_v3");
      if (saved && saved !== "undefined") parsed = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse local data", e);
    }

    // MIGRATION: Gabungkan 'ideas' yang terpisah ke dalam satu kesatuan 'planner'
    if (parsed.ideas && parsed.ideas.length > 0) {
      const migratedIdeas = parsed.ideas.map((i) => ({
        id: i.id || Date.now() + Math.random(),
        month: MONTHS[CURRENT_MONTH_INDEX],
        date: `${new Date().getFullYear()}-${String(CURRENT_MONTH_INDEX + 1).padStart(2, "0")}-01`,
        platform: i.platform || "Multiple",
        theme: i.idea || "",
        references: i.reference || "",
        caption: i.visual || "",
        notes: "",
        goal: "Awareness",
        status: "Idea",
        views: 0,
        likes: 0,
        repost: 0,
        saved: 0,
        comment: 0,
      }));
      parsed.planner = [...(parsed.planner || []), ...migratedIdeas];
      parsed.ideas = [];
    }
    return parsed;
  });

  useEffect(() => {
    localStorage.setItem("nicslab_tracker_data_final_v3", JSON.stringify(data));
  }, [data]);

  const updateData = (key: string, value: any) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const navItems = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "kanban", icon: KanbanSquare, label: "Board" },
    { id: "planner", icon: TableProperties, label: "Planner" },
    { id: "calendar", icon: CalendarIcon, label: "Calendar" },
    { id: "ideas", icon: Lightbulb, label: "Ideas" },
    { id: "setup", icon: Settings, label: "Settings" },
  ];

  return (
    <div
      className="flex h-screen w-full selection:bg-[#0B4A7B]/20"
      style={{
        backgroundColor: BRAND.bgSystem,
        fontFamily:
          '"Avenir", "Avenir Next", "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <Toast message={toastMessage} isVisible={!!toastMessage} />

      {/* FONT INJECTION */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap');
        h1, h2, h3, h4, h5, h6, th { font-family: 'Poppins', sans-serif !important; font-weight: 500 !important; }
        .uppercase.tracking-wider, .uppercase.tracking-widest, aside p.uppercase { font-family: 'Poppins', sans-serif !important; font-weight: 500 !important; }
        .snap-start > div:first-child > span:first-child, .snap-start p.font-medium { font-family: 'Poppins', sans-serif !important; font-weight: 500 !important; }
        div[class*="lg:grid-cols-4"] > div > div:first-child > span { font-family: 'Poppins', sans-serif !important; }
        .font-semibold, .font-bold, .font-black { font-weight: 600 !important; }
        
        /* Custom Scrollbar for better UI */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #D1D1D6;
          border-radius: 10px;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `,
        }}
      />

      {/* SIDEBAR */}
      <aside
        className={`${isSidebarOpen ? "w-64" : "w-20"} border-r border-[#E5E5EA] flex flex-col hidden md:flex shrink-0 relative bg-white transition-all duration-300 z-30`}
      >
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute -right-3 top-10 bg-white border border-[#E5E5EA] text-[#8E8E93] hover:text-[#0B4A7B] rounded-full p-1 shadow-sm z-40 transition-transform"
        >
          {isSidebarOpen ? (
            <ChevronLeft size={16} strokeWidth={2} />
          ) : (
            <ChevronRight size={16} strokeWidth={2} />
          )}
        </button>

        <div
          className={`pt-8 pb-4 ${isSidebarOpen ? "px-6" : "px-0 flex flex-col items-center"}`}
        >
          <div
            className={`flex flex-col ${isSidebarOpen ? "mb-4" : "items-center mb-4"}`}
          >
            {isSidebarOpen ? (
              <>
                {!imgError ? (
                  <img
                    src="Nicslab LOGO NEW (1) (1).png"
                    alt="Nicslab Logo"
                    className="h-10 w-auto object-contain object-left mb-2 transition-all duration-300"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <h1
                    className="text-2xl font-semibold tracking-tight items-center gap-1.5 uppercase flex"
                    style={{ color: BRAND.primary }}
                  >
                    <div className="w-7 h-7 rounded bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center">
                      <Activity size={16} strokeWidth={2.5} />
                    </div>
                    NICSLAB
                  </h1>
                )}
                <p className="text-[#8E8E93] text-[10px] font-medium tracking-[0.2em] uppercase mt-1.5 whitespace-nowrap overflow-hidden text-ellipsis">
                  Social Media Tracker
                </p>
              </>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center shadow-sm">
                <Activity size={22} strokeWidth={2} />
              </div>
            )}
          </div>
        </div>

        <nav
          className={`flex-1 space-y-1.5 mt-2 overflow-x-hidden ${isSidebarOpen ? "px-4" : "px-3"}`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={!isSidebarOpen ? item.label : undefined}
              className={`w-full flex items-center ${isSidebarOpen ? "justify-start gap-3 px-3 py-3" : "justify-center p-3"} rounded-xl text-[14px] font-medium transition-all duration-200 ${activeTab === item.id ? "text-[#0B4A7B] shadow-sm bg-[#F4F7F9] border border-[#E5E5EA]" : "text-[#8E8E93] hover:bg-[#F4F7F9] hover:text-[#1C1C1E] border border-transparent"}`}
            >
              <item.icon
                size={20}
                style={{
                  color: activeTab === item.id ? BRAND.primary : undefined,
                }}
                className="shrink-0"
                strokeWidth={activeTab === item.id ? 2.5 : 2}
              />
              {isSidebarOpen && (
                <span className="whitespace-nowrap">{item.label}</span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="flex-1 overflow-auto pb-24 md:pb-8 px-safe-left px-safe-right custom-scrollbar">
          {activeTab !== "dashboard" && (
            <div
              className="px-4 md:px-10 pt-10 pb-4 sticky top-0 z-20"
              style={{
                backgroundColor: `${BRAND.bgSystem}E6`,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
              }}
            >
              <h1 className="text-[34px] leading-tight font-semibold tracking-tight text-[#000000]">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h1>
            </div>
          )}

          <div
            className={`px-4 md:px-10 ${activeTab === "dashboard" ? "pt-8" : ""}`}
          >
            {activeTab === "dashboard" && (
              <Dashboard
                data={data}
                filterYear={filterYear}
                setFilterYear={setFilterYear}
                filterMonth={filterMonth}
                setFilterMonth={setFilterMonth}
              />
            )}
            {activeTab === "kanban" && (
              <KanbanBoard
                data={data}
                updateData={updateData}
                showToast={showToast}
                filterYear={filterYear}
                setFilterYear={setFilterYear}
                filterMonth={filterMonth}
                setFilterMonth={setFilterMonth}
              />
            )}
            {activeTab === "planner" && (
              <Planner
                data={data}
                updateData={updateData}
                showToast={showToast}
                filterYear={filterYear}
                setFilterYear={setFilterYear}
                filterMonth={filterMonth}
                setFilterMonth={setFilterMonth}
              />
            )}
            {activeTab === "calendar" && (
              <Calendar
                data={data}
                updateData={updateData}
                showToast={showToast}
                filterYear={filterYear}
                setFilterYear={setFilterYear}
                filterMonth={filterMonth}
                setFilterMonth={setFilterMonth}
              />
            )}
            {activeTab === "ideas" && (
              <IdeasBank
                data={data}
                updateData={updateData}
                showToast={showToast}
              />
            )}
            {activeTab === "setup" && (
              <Setup
                data={data}
                updateData={updateData}
                showToast={showToast}
                filterYear={filterYear}
                setFilterYear={setFilterYear}
              />
            )}
          </div>
        </div>
      </main>

      {/* MOBILE BOTTOM TAB BAR */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#F8F8F8]/90 backdrop-blur-xl border-t border-[#C6C6C8]/50 pb-safe-bottom z-50">
        <div className="flex justify-around items-center h-[54px] px-2 pt-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === item.id ? "font-medium" : "text-[#999999] font-medium"}`}
              style={{
                color: activeTab === item.id ? BRAND.primary : undefined,
              }}
            >
              <item.icon
                size={22}
                strokeWidth={activeTab === item.id ? 2.5 : 2}
                className={
                  activeTab === item.id ? "fill-current opacity-20" : ""
                }
              />
              <span className="text-[10px] leading-none">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- VIEWS COMPONENTS ---

function Dashboard({
  data,
  filterYear,
  setFilterYear,
  filterMonth,
  setFilterMonth,
}: Pick<
  SharedViewProps,
  "data" | "filterYear" | "setFilterYear" | "filterMonth" | "setFilterMonth"
>) {
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [activeMetrics, setActiveMetrics] = useState(["engagement"]);

  const toggleMetric = (metricId: string) => {
    setActiveMetrics((prev) => {
      if (prev.includes(metricId)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== metricId);
      }
      return [...prev, metricId];
    });
  };

  const isAggregate =
    filterMonth === "Full Year" || filterMonth === "Year-To-Date (YTD)";

  const calcMetrics = (
    yearFilter: string,
    monthFilter: string,
    platform: string,
  ) => {
    let views = 0,
      likes = 0,
      comment = 0,
      repost = 0,
      saved = 0,
      engagement = 0,
      followers = 0;

    const posts = data.planner.filter((p) => {
      const dateStr = p.date ? String(p.date) : "";
      const postYear = dateStr.split("-")[0];
      if (postYear !== String(yearFilter)) return false;

      let matchMonth = true;
      if (monthFilter === "Year-To-Date (YTD)")
        matchMonth = YTD_MONTHS.includes(p.month);
      else if (monthFilter !== "Full Year")
        matchMonth = p.month === monthFilter;

      const matchPlatform = platform === "All" || p.platform === platform;
      return p.status === "Publish" && matchMonth && matchPlatform;
    });

    posts.forEach((p) => {
      views += Number(p.views) || 0;
      likes += Number(p.likes) || 0;
      comment += Number(p.comment) || 0;
      repost += Number(p.repost) || 0;
      saved += Number(p.saved) || 0;
      engagement +=
        (Number(p.likes) || 0) +
        (Number(p.repost) || 0) +
        (Number(p.comment) || 0) +
        (Number(p.saved) || 0);
    });

    if (platform === "All") {
      data.setup.platforms.forEach((p) => {
        if (isAggregate) {
          let latest = 0;
          for (const m of MONTHS) {
            if (data.setup.monthlyFollowers?.[yearFilter]?.[p]?.[m] > 0)
              latest = data.setup.monthlyFollowers[yearFilter][p][m];
          }
          followers += latest;
        } else {
          followers +=
            data.setup.monthlyFollowers?.[yearFilter]?.[p]?.[monthFilter] || 0;
        }
      });
    } else {
      if (isAggregate) {
        let latest = 0;
        for (const m of MONTHS) {
          if (data.setup.monthlyFollowers?.[yearFilter]?.[platform]?.[m] > 0)
            latest = data.setup.monthlyFollowers[yearFilter][platform][m];
        }
        followers = latest;
      } else {
        followers =
          data.setup.monthlyFollowers?.[yearFilter]?.[platform]?.[
            monthFilter
          ] || 0;
      }
    }

    const engRate = views > 0 ? (engagement / views) * 100 : 0;
    return {
      views,
      likes,
      comment,
      repost,
      saved,
      engagement,
      followers,
      engRate,
      totalPosts: posts.length,
    };
  };

  const currentMetrics = calcMetrics(filterYear, filterMonth, filterPlatform);
  const currentMonthIndex = MONTHS.indexOf(filterMonth);
  const prevMonth =
    currentMonthIndex > 0 ? MONTHS[currentMonthIndex - 1] : null;
  const prevMetrics =
    !isAggregate && prevMonth
      ? calcMetrics(filterYear, prevMonth, filterPlatform)
      : null;

  const getGrowth = (curr: number, prev?: number | null) => {
    if (!prev || prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / prev) * 100;
  };

  const growthData = {
    engagement: getGrowth(currentMetrics.engagement, prevMetrics?.engagement),
    followers: currentMetrics.followers - (prevMetrics?.followers || 0),
    followerPct: getGrowth(currentMetrics.followers, prevMetrics?.followers),
    views: getGrowth(currentMetrics.views, prevMetrics?.views),
    engRate: currentMetrics.engRate - (prevMetrics?.engRate || 0),
  };

  const GrowthBadge = ({
    value,
    isPercent = true,
    isAbsolute = false,
  }: {
    value: number;
    isPercent?: boolean;
    isAbsolute?: boolean;
  }) => {
    if (isAggregate) return null;

    const isPositive = value >= 0;
    const colorClass = isPositive ? "text-[#00B06B]" : "text-[#FF3B30]";
    const bgClass = isPositive ? "bg-[#E1F3EA]" : "bg-[#FFECEB]";
    const Icon = isPositive ? TrendingUp : TrendingDown;
    const displayVal = isAbsolute
      ? value.toLocaleString()
      : Math.abs(value).toFixed(1) + "%";

    if (value === 0)
      return (
        <span className="text-[11px] font-medium text-[#8E8E93] bg-[#E5E5EA] px-1.5 py-0.5 rounded ml-2 mt-1">
          No change
        </span>
      );

    return (
      <span
        className={`flex items-center gap-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded ${colorClass} ${bgClass} ml-2 mt-1 whitespace-nowrap shrink-0`}
      >
        <Icon size={12} strokeWidth={2.5} />
        {isPositive ? "+" : ""}
        {displayVal} {isPercent && !isAbsolute ? "vs last month" : ""}
      </span>
    );
  };

  const platformPostCounters = useMemo(() => {
    const counters: Record<string, number> = { All: 0 };
    data.setup.platforms.forEach((p) => {
      counters[p] = 0;
    });

    data.planner.forEach((p) => {
      const dateStr = p.date ? String(p.date) : "";
      const postYear = dateStr.split("-")[0];
      if (postYear !== String(filterYear)) return;

      let matchMonth = true;
      if (filterMonth === "Year-To-Date (YTD)")
        matchMonth = YTD_MONTHS.includes(p.month);
      else if (filterMonth !== "Full Year")
        matchMonth = p.month === filterMonth;

      if (p.status === "Publish" && matchMonth) {
        counters.All += 1;
        if (counters[p.platform] !== undefined) {
          counters[p.platform] += 1;
        }
      }
    });
    return counters;
  }, [data.planner, data.setup.platforms, filterYear, filterMonth]);

  const chartData = useMemo(() => {
    const dataMap = MONTHS.reduce<Record<string, any>>(
      (acc, m) => ({
        ...acc,
        [m]: {
          metrics: {
            views: 0,
            likes: 0,
            comment: 0,
            repost: 0,
            saved: 0,
            engagement: 0,
          },
          title: "",
        },
      }),
      {},
    );

    const posts = data.planner.filter((p) => {
      const dateStr = p.date ? String(p.date) : "";
      const postYear = dateStr.split("-")[0];
      if (postYear !== String(filterYear)) return false;

      let matchMonth = true;
      if (filterMonth === "Year-To-Date (YTD)")
        matchMonth = YTD_MONTHS.includes(p.month);
      else if (filterMonth !== "Full Year")
        matchMonth = p.month === filterMonth;

      return (
        p.status === "Publish" &&
        matchMonth &&
        (filterPlatform === "All" || p.platform === filterPlatform)
      );
    });

    posts.forEach((p) => {
      if (dataMap[p.month]) {
        METRICS.forEach((m) => {
          if (m === "engagement")
            dataMap[p.month].metrics[m] +=
              (Number(p.likes) || 0) +
              (Number(p.repost) || 0) +
              (Number(p.comment) || 0) +
              (Number(p.saved) || 0);
          else dataMap[p.month].metrics[m] += Number(p[m]) || 0;
        });
        dataMap[p.month].title = p.theme;
      }
    });

    return MONTHS.map((m) => ({
      month: m,
      metrics: dataMap[m].metrics,
      tooltip: dataMap[m].title || "No Posts",
      label: m.substring(0, 3),
    }));
  }, [data.planner, filterYear, filterMonth, filterPlatform]);

  let maxChartVal = 10;
  chartData.forEach((d) => {
    activeMetrics.forEach((m) => {
      if (d.metrics[m] > maxChartVal) maxChartVal = d.metrics[m];
    });
  });
  maxChartVal = maxChartVal * 1.25;

  const getX = (index: number) => (index / 11) * 100;
  const getY = (val: number) => 100 - (val / maxChartVal) * 100;

  const metricLabels: Record<string, string> = {
    views: "Impressions",
    comment: "Comments",
    repost: "Shares",
    saved: "Saved",
    likes: "Likes",
    engagement: "Total Eng.",
  };

  const platformEngRates = useMemo(() => {
    return data.setup.platforms
      .map((platform) => {
        const curr = calcMetrics(filterYear, filterMonth, platform);
        const prev =
          !isAggregate && prevMonth
            ? calcMetrics(filterYear, prevMonth, platform)
            : null;
        return {
          platform,
          engRate: curr.engRate,
          prevEngRate: prev ? prev.engRate : 0,
          delta: curr.engRate - (prev ? prev.engRate : 0),
          posts: curr.totalPosts,
          style: getPlatformStyle(platform),
        };
      })
      .sort((a, b) => b.engRate - a.engRate);
  }, [
    data.setup.platforms,
    filterYear,
    filterMonth,
    prevMonth,
    data.planner,
    isAggregate,
  ]);

  const totalPiePosts = platformEngRates.reduce(
    (sum, stat) => sum + stat.posts,
    0,
  );
  let pieCumulativePercent = 0;
  const maxEngRate = Math.max(...platformEngRates.map((p) => p.engRate), 10);

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto pb-12">
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 pb-1 border-b border-[#E5E5EA]">
        <div>
          <h1 className="text-[34px] leading-tight font-semibold tracking-tight text-[#000000]">
            Dashboard
          </h1>
          <p className="text-[14px] text-[#8E8E93] font-medium mt-1">
            Social Media Analytics & Slicer Platform
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-[#8E8E93] uppercase tracking-wider mb-1">
              Periode
            </span>
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[13px] font-medium text-[#1C1C1E] outline-none cursor-pointer hover:bg-[#F4F7F9] transition-colors"
            >
              <option value="Full Year">Full Year</option>
              <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-[#8E8E93] uppercase tracking-wider mb-1">
              Tahun
            </span>
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[13px] font-medium text-[#1C1C1E] outline-none cursor-pointer hover:bg-[#F4F7F9] transition-colors"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-[24px] shadow-sm border border-[#E5E5EA]/60">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-[#0B4A7B]" />
            <span className="text-[12px] font-semibold text-[#0B4A7B] uppercase tracking-wider">
              Slicer Platform
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#8E8E93]">
            Pilih untuk memfilter seluruh visualisasi data
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setFilterPlatform("All")}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all duration-300 border ${filterPlatform === "All" ? "bg-[#0B4A7B] text-white border-transparent shadow-md shadow-[#0B4A7B]/10 scale-[1.02]" : "bg-[#F4F7F9] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]/60 hover:border-[#D1D1D6]"}`}
          >
            <Layers
              size={15}
              className={
                filterPlatform === "All" ? "text-white" : "text-[#0B4A7B]"
              }
            />
            <span>Semua Platform</span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${filterPlatform === "All" ? "bg-white/20 text-white" : "bg-[#E5E5EA] text-[#1C1C1E]"}`}
            >
              {platformPostCounters.All} posts
            </span>
          </button>
          {data.setup.platforms.map((plat) => {
            const isSelected = filterPlatform === plat;
            const style = getPlatformStyle(plat);
            const Icon = style.icon;
            return (
              <button
                key={plat}
                onClick={() => setFilterPlatform(plat)}
                style={{
                  backgroundColor: isSelected ? style.color : undefined,
                  borderColor: isSelected ? "transparent" : undefined,
                  color: isSelected ? "#FFFFFF" : undefined,
                }}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all duration-300 border ${isSelected ? "text-white shadow-md scale-[1.02]" : "bg-[#F4F7F9] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]/60 hover:border-[#D1D1D6]"}`}
              >
                <Icon
                  size={15}
                  style={{ color: isSelected ? "#FFFFFF" : style.color }}
                />
                <span>{plat}</span>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full transition-colors ${isSelected ? "bg-white/25 text-white" : "bg-[#E5E5EA] text-[#1C1C1E]"}`}
                >
                  {platformPostCounters[plat] || 0} posts
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
          <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
            <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
              <Activity size={16} />
            </div>
            <span className="text-[13px] font-medium">Total Engagement</span>
          </div>
          <div className="flex flex-wrap items-end gap-1">
            <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
              {formatNum(currentMetrics.engagement)}
            </h2>
            <GrowthBadge value={growthData.engagement} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
          <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
            <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
              <Users size={16} />
            </div>
            <span className="text-[13px] font-medium">Follower Growth</span>
          </div>
          <div className="flex flex-wrap items-end gap-1">
            <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
              +{formatNum(growthData.followers > 0 ? growthData.followers : 0)}
            </h2>
            <GrowthBadge value={growthData.followerPct} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
          <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
            <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
              <Eye size={16} />
            </div>
            <span className="text-[13px] font-medium">Impressions</span>
          </div>
          <div className="flex flex-wrap items-end gap-1">
            <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
              {formatNum(currentMetrics.views)}
            </h2>
            <GrowthBadge value={growthData.views} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
          <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
            <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
              <BarChart2 size={16} />
            </div>
            <span className="text-[13px] font-medium">Engagement Rate</span>
          </div>
          <div className="flex flex-wrap items-end gap-1">
            <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
              {currentMetrics.engRate.toFixed(1)}%
            </h2>
            <GrowthBadge
              value={growthData.engRate}
              isAbsolute={true}
              isPercent={true}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-[#E5E5EA]/50 p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h3 className="text-[18px] font-semibold text-[#1C1C1E] tracking-tight">
              Engagement Performance
            </h3>
            <p className="text-[12px] text-[#8E8E93] mt-1 font-medium">
              Trends over {filterYear}
            </p>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto overflow-x-auto hide-scrollbar">
            <div className="flex bg-[#F4F7F9] p-1 rounded-xl flex-nowrap">
              {METRICS.map((m) => {
                const isActive = activeMetrics.includes(m);
                return (
                  <label
                    key={m}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer select-none ${isActive ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#8E8E93] hover:text-[#1C1C1E]"}`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={isActive}
                      onChange={() => toggleMetric(m)}
                    />
                    <div
                      className="w-2.5 h-2.5 rounded-[3px] transition-colors"
                      style={{
                        backgroundColor: isActive
                          ? METRIC_COLORS[m]
                          : "#C6C6C8",
                      }}
                    ></div>
                    {metricLabels[m]}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
        <div className="w-full h-[340px] relative mt-6">
          <div className="absolute inset-0 px-6 sm:px-8 pt-8 pb-10">
            {/* Internal container to hold the chart context within the padded area */}
            <div className="w-full h-full relative">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible absolute inset-0 z-0"
              >
                <defs>
                  {activeMetrics.map((m) => (
                    <linearGradient
                      key={`grad-${m}`}
                      id={`grad-${m}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={METRIC_COLORS[m]}
                        stopOpacity="0.25"
                      />
                      <stop
                        offset="100%"
                        stopColor={METRIC_COLORS[m]}
                        stopOpacity="0"
                      />
                    </linearGradient>
                  ))}
                </defs>
                {[0, 25, 50, 75, 100].map((line) => (
                  <line
                    key={`grid-${line}`}
                    x1="0"
                    y1={line}
                    x2="100"
                    y2={line}
                    stroke="#E5E5EA"
                    strokeWidth="1.5px"
                    strokeDasharray="6 6"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {activeMetrics.map((m, mIdx) => {
                  const color = METRIC_COLORS[m];
                  const pts = chartData
                    .map((d, i) => `${getX(i)},${getY(d.metrics[m] || 0)}`)
                    .join(" ");
                  const areaPts = `0,100 ${pts} 100,100`;
                  return (
                    <g key={`series-${m}`}>
                      {mIdx === 0 && (
                        <polygon
                          points={areaPts}
                          fill={`url(#grad-${m})`}
                          opacity={0.8}
                        />
                      )}
                      <polyline
                        fill="none"
                        stroke={color}
                        strokeWidth="2.5px"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={pts}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="absolute inset-0 z-10 pointer-events-none">
                {activeMetrics.map((m) => {
                  const color = METRIC_COLORS[m];
                  return chartData.map((d, i) => {
                    const val = d.metrics[m] || 0;
                    const cx = getX(i);
                    const cy = getY(val);
                    return (
                      <div
                        key={`pt-html-${m}-${i}`}
                        className="absolute group cursor-pointer pointer-events-auto"
                        style={{
                          left: `${cx}%`,
                          top: `${cy}%`,
                          transform: "translate(-50%, -50%)",
                        }}
                      >
                        <div
                          className="w-[10px] h-[10px] bg-white rounded-full border-[2.5px] transition-all duration-200 group-hover:scale-150"
                          style={{
                            borderColor: color,
                            boxShadow: `0 0 6px ${color}40`,
                          }}
                        ></div>
                        {val > 0 && (
                          <div
                            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 text-[10px] font-medium"
                            style={{ color: color }}
                          >
                            {abbreviateNum(val)}
                          </div>
                        )}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex flex-col items-center z-50">
                          <div className="absolute bottom-full mb-5 bg-[#1C1C1E] text-white px-3 py-2 rounded-xl shadow-xl min-w-[140px] text-center -translate-x-1/2 left-1/2">
                            <p className="text-[11px] font-medium text-[#8E8E93] mb-1">
                              {d.month} - {metricLabels[m]}
                            </p>
                            <p
                              className="text-[16px] font-semibold"
                              style={{ color: color }}
                            >
                              {formatNum(val)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  });
                })}
              </div>
              {/* Updated Labels Container bounded strictly within padded area */}
              <div className="absolute top-full left-0 right-0 mt-4 pointer-events-none">
                {chartData.map((d, i) => (
                  <span
                    key={d.month}
                    className="text-[12px] font-medium text-[#8E8E93] w-12 text-center absolute -translate-x-1/2"
                    style={{ left: `${getX(i)}%` }}
                  >
                    {d.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[24px] shadow-sm border border-[#E5E5EA]/50">
          <h3 className="text-[18px] font-semibold tracking-tight text-[#000000] mb-8">
            Posts per Channel
          </h3>
          <div className="flex flex-col items-center gap-8">
            <div className="relative w-40 h-40 drop-shadow-sm">
              {totalPiePosts > 0 ? (
                <svg
                  viewBox="0 0 42 42"
                  className="w-full h-full transform -rotate-90"
                >
                  {platformEngRates.map((stat) => {
                    if (stat.posts === 0) return null;
                    const percent = (stat.posts / totalPiePosts) * 100;
                    const dashArray = `${percent} ${100 - percent}`;
                    const offset = 100 - pieCumulativePercent;
                    pieCumulativePercent += percent;
                    return (
                      <circle
                        key={stat.platform}
                        cx="21"
                        cy="21"
                        r="15.91549430918954"
                        fill="transparent"
                        stroke={stat.style.color}
                        strokeWidth="6"
                        strokeDasharray={dashArray}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </svg>
              ) : (
                <div className="w-full h-full rounded-full border-[6px] border-[#F2F2F7]"></div>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[28px] font-semibold tracking-tight">
                  {totalPiePosts}
                </span>
                <span className="text-[13px] font-medium text-[#8E8E93] uppercase tracking-widest -mt-1">
                  Posts
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-3 w-full">
              {platformEngRates.map((stat) => (
                <div
                  key={stat.platform}
                  className="flex items-center justify-between text-[15px]"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: stat.style.color }}
                    ></div>
                    <span className="text-[#1C1C1E] font-medium">
                      {stat.platform}
                    </span>
                  </div>
                  <span className="font-medium text-[#8E8E93]">
                    {stat.posts}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[24px] shadow-sm border border-[#E5E5EA]/50 lg:col-span-2 flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-[18px] font-semibold tracking-tight text-[#000000]">
                Engagement Rate by Channel
              </h3>
              <p className="text-[12px] text-[#8E8E93] mt-1 font-medium">
                {isAggregate
                  ? `Average rate over ${filterMonth}`
                  : "Comparing current period vs previous month"}
              </p>
            </div>
            <div className="p-2 bg-[#F4F7F9] rounded-full text-[#8E8E93] hidden sm:flex">
              <BarChart2 size={18} />
            </div>
          </div>
          <div className="flex-1 space-y-6 overflow-y-auto pr-4 custom-scrollbar">
            {platformEngRates.map((stat) => {
              const Icon = stat.style.icon;
              const percentage =
                maxEngRate > 0 ? (stat.engRate / maxEngRate) * 100 : 0;
              const isPositive = stat.delta >= 0;
              const deltaColor = isPositive
                ? "text-[#00B06B]"
                : "text-[#FF3B30]";
              const deltaIcon = isPositive ? "+" : "";
              return (
                <div key={stat.platform} className="w-full">
                  <div className="flex justify-between items-center text-[14px] font-medium mb-2">
                    <span className="flex items-center gap-2 text-[#1C1C1E] shrink-0">
                      <Icon size={16} style={{ color: stat.style.color }} />{" "}
                      {stat.platform}
                    </span>
                    <span className="text-[#1C1C1E] text-[14px] flex items-center gap-2 shrink-0 whitespace-nowrap">
                      {stat.engRate.toFixed(1)}%
                      {!isAggregate && (
                        <span
                          className={`${deltaColor} text-[11px] bg-opacity-10 px-1.5 py-0.5 rounded font-medium`}
                          style={{
                            backgroundColor: isPositive
                              ? BRAND.successBg
                              : BRAND.dangerBg,
                          }}
                        >
                          {deltaIcon}
                          {stat.delta.toFixed(1)}%
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-[#F4F7F9] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: stat.style.color,
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function KanbanBoard({
  data,
  updateData,
  showToast,
  filterYear,
  setFilterYear,
  filterMonth,
  setFilterMonth,
}: SharedViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlannerItem | null>(null);

  const [formData, setFormData] = useState({
    theme: "",
    platform: "",
    date: "",
    goal: "Awareness",
    references: "",
    caption: "",
    notes: "",
    status: "Planned",
  });

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    id: number | string,
  ) => {
    e.dataTransfer.setData("itemId", String(id));
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: string,
  ) => {
    e.preventDefault();
    const itemId = Number(e.dataTransfer.getData("itemId"));
    if (!itemId) return;

    const updatedPlanner = data.planner.map((p) => {
      if (p.id === itemId) return { ...p, status: targetStatus };
      return p;
    });
    updateData("planner", updatedPlanner);
  };

  const handleOpenAddModal = (col: string) => {
    const monthToUse =
      filterMonth === "Full Year" || filterMonth === "Year-To-Date (YTD)"
        ? MONTHS[CURRENT_MONTH_INDEX]
        : filterMonth;
    setEditingItem(null);
    setFormData({
      theme: "",
      platform: data.setup.platforms[0] || "Multiple",
      date: `${filterYear}-${String(MONTHS.indexOf(monthToUse) + 1).padStart(2, "0")}-01`,
      goal: "Awareness",
      references: "",
      caption: "",
      notes: "",
      status: col,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: PlannerItem) => {
    setEditingItem(item);
    setFormData({
      theme: item.theme,
      platform: item.platform,
      date: item.date || "",
      goal: item.goal || "Awareness",
      references: item.references || "",
      caption: item.caption || "",
      notes: item.notes || "",
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const handleDeleteItem = () => {
    if (!editingItem) return;
    updateData(
      "planner",
      data.planner.filter((p) => p.id !== editingItem.id),
    );
    setIsModalOpen(false);
    showToast("Task berhasil dihapus");
  };

  const handleSaveTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.theme.trim()) return;

    const dateObj = new Date(formData.date || new Date());
    const monthStr = isNaN(dateObj.getTime())
      ? MONTHS[CURRENT_MONTH_INDEX]
      : MONTHS[dateObj.getMonth()];
    const dateStr = isNaN(dateObj.getTime())
      ? new Date().toISOString().split("T")[0]
      : formData.date;

    if (editingItem) {
      updateData(
        "planner",
        data.planner.map((p) =>
          p.id === editingItem.id
            ? {
                ...p,
                theme: formData.theme,
                platform: formData.platform,
                date: dateStr,
                month: monthStr,
                goal: formData.goal,
                references: formData.references,
                caption: formData.caption,
                notes: formData.notes,
                status: formData.status,
              }
            : p,
        ),
      );
      showToast("Perubahan disimpan");
    } else {
      const newPlan = {
        id: Date.now(),
        month: monthStr,
        date: dateStr,
        platform: formData.platform,
        theme: formData.theme,
        references: formData.references,
        caption: formData.caption,
        notes: formData.notes,
        goal: formData.goal,
        status: formData.status,
        views: 0,
        likes: 0,
        repost: 0,
        saved: 0,
        comment: 0,
      };
      updateData("planner", [...data.planner, newPlan]);
      showToast("Task ditambahkan");
    }
    setIsModalOpen(false);
  };

  const getItemsForColumn = (status: string) => {
    return data.planner.filter((p) => {
      const dateStr = p.date ? String(p.date) : "";
      const postYear = dateStr.split("-")[0];

      if (postYear !== String(filterYear) && p.date) return false;
      let matchMonth = true;
      if (filterMonth === "Year-To-Date (YTD)")
        matchMonth = YTD_MONTHS.includes(p.month);
      else if (filterMonth !== "Full Year")
        matchMonth = p.month === filterMonth;
      return matchMonth && p.status === status;
    });
  };

  return (
    <div className="space-y-6 h-full flex flex-col relative pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#0B4A7B] outline-none cursor-pointer"
          >
            <option value="Full Year">Full Year</option>
            <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#0B4A7B] outline-none cursor-pointer"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden snap-x pb-4 custom-scrollbar">
        <div className="flex gap-4 h-full min-w-max items-start">
          {KANBAN_COLUMNS.map((col) => {
            const items = getItemsForColumn(col);
            return (
              <div
                key={col}
                className="w-[300px] bg-[#E5E5EA]/40 rounded-[20px] flex flex-col max-h-full snap-start border border-[#E5E5EA]"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col)}
              >
                <div className="px-5 py-4 font-medium text-[#1C1C1E] flex justify-between items-center">
                  <span className="text-[16px] font-semibold">{col}</span>
                  <span className="bg-[#D1D1D6] text-[#1C1C1E] px-2 py-0.5 rounded-full text-[12px] font-medium">
                    {items.length}
                  </span>
                </div>

                <div className="px-3 pb-3 flex-1 overflow-y-auto flex flex-col gap-3 min-h-[150px] custom-scrollbar">
                  {items.map((item) => {
                    const style = getPlatformStyle(item.platform);
                    const Icon = style.icon;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item.id)}
                        onClick={() => handleOpenEditModal(item)}
                        className="bg-white p-4 rounded-[16px] shadow-sm border border-[#E5E5EA]/50 cursor-pointer active:cursor-grabbing hover:border-[#0B4A7B]/30 hover:shadow-md transition-all group relative"
                      >
                        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-md p-1 shadow-sm border border-[#E5E5EA] text-[#8E8E93]">
                          <Edit2 size={14} />
                        </div>
                        <div className="flex items-center gap-2 text-[12px] font-medium text-[#8E8E93] mb-2">
                          <Icon size={14} style={{ color: style.color }} />
                          <span>{item.platform}</span>
                        </div>
                        <p className="font-medium text-[#1C1C1E] text-[14px] leading-snug mb-2 pr-4">
                          {item.theme}
                        </p>

                        {/* INDIKATOR NOTES */}
                        {item.notes && (
                          <div className="flex items-center gap-1.5 text-[11px] text-[#8E8E93] mb-3 font-medium bg-[#F4F7F9] px-2 py-1 rounded-md w-fit">
                            <NotepadText size={12} /> Notes attached
                          </div>
                        )}

                        <div className="flex justify-between items-center mt-2">
                          {item.date && (
                            <span className="text-[12px] font-medium text-[#8E8E93]">
                              {new Date(item.date).getDate()}{" "}
                              {item.month?.substring(0, 3)}
                            </span>
                          )}
                          {item.goal && (
                            <span className="bg-[#F4F7F9] text-[#3A3A3C] px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider">
                              {item.goal}
                            </span>
                          )}
                        </div>

                        {item.status === "Idea" && (
                          <div className="text-[10px] text-[#FF9500] font-medium uppercase tracking-wider mt-2">
                            💡 Idea Bank
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    onClick={() => handleOpenAddModal(col)}
                    className="w-full py-3 text-[14px] font-medium rounded-[16px] transition-colors flex items-center justify-center gap-1.5 mt-1 bg-white text-[#0B4A7B] border border-[#E5E5EA] shadow-sm hover:bg-[#EBF3FA]"
                  >
                    <Plus size={18} /> New Task
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={() => handleOpenAddModal("Idea")}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95"
        style={{ backgroundColor: BRAND.primary }}
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          ></div>
          <div className="bg-white w-full sm:max-w-md rounded-t-[32px] sm:rounded-[24px] relative z-10 flex flex-col overflow-hidden max-h-[85vh] sm:max-h-[90vh] shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#E5E5EA]">
              <h3 className="text-[18px] font-semibold tracking-tight text-[#000000]">
                {editingItem ? "Edit Task" : `New to ${formData.status}`}
              </h3>
              <div className="flex items-center gap-2">
                {editingItem && (
                  <button
                    type="button"
                    onClick={handleDeleteItem}
                    className="w-8 h-8 bg-[#FFECEB] rounded-full flex items-center justify-center text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 bg-[#F4F7F9] rounded-full flex items-center justify-center text-[#8E8E93] hover:bg-[#E5E5EA]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <form
              id="addKanbanForm"
              onSubmit={handleSaveTask}
              className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar"
            >
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Content Theme
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  value={formData.theme}
                  onChange={(e) =>
                    setFormData({ ...formData, theme: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                  placeholder="What's the post about?"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    Platform
                  </label>
                  <select
                    value={formData.platform}
                    onChange={(e) =>
                      setFormData({ ...formData, platform: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none appearance-none cursor-pointer"
                  >
                    <option value="Multiple">Multiple</option>
                    {data.setup.platforms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                    required={formData.status !== "Idea"}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Goal
                </label>
                <select
                  value={formData.goal}
                  onChange={(e) =>
                    setFormData({ ...formData, goal: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none appearance-none cursor-pointer"
                >
                  {GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  References
                </label>
                <input
                  type="text"
                  value={formData.references || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, references: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Caption
                </label>
                <textarea
                  value={formData.caption || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, caption: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                  placeholder="Draft Caption..."
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                  <NotepadText size={14} /> Notes
                </label>
                <textarea
                  value={formData.notes || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none min-h-[60px]"
                  placeholder="Add any extra notes or requirements here..."
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none appearance-none cursor-pointer"
                >
                  {KANBAN_COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </form>
            <div className="p-5 sm:p-6 bg-white border-t border-[#E5E5EA] pb-8 sm:pb-6">
              <button
                type="submit"
                form="addKanbanForm"
                className="w-full py-3.5 text-white text-[15px] font-semibold rounded-xl transition-colors"
                style={{ backgroundColor: BRAND.primary }}
              >
                {editingItem ? "Simpan Perubahan" : "Save Task"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Planner({
  data,
  updateData,
  showToast,
  filterYear,
  setFilterYear,
  filterMonth,
  setFilterMonth,
}: SharedViewProps) {
  const [deleteId, setDeleteId] = useState<number | string | null>(null);

  const filteredData = data.planner.filter((p) => {
    const dateStr = p.date ? String(p.date) : "";
    const postYear = dateStr.split("-")[0];
    if (postYear !== String(filterYear)) return false;

    let matchMonth = true;
    if (filterMonth === "Year-To-Date (YTD)")
      matchMonth = YTD_MONTHS.includes(p.month);
    else if (filterMonth !== "Full Year") matchMonth = p.month === filterMonth;
    return matchMonth;
  });

  const downloadTemplate = () => {
    if (!window.XLSX) {
      showToast("Library Excel masih dimuat, tunggu...");
      return;
    }
    const templateData = [
      {
        Date: "2026-01-01",
        Platform: "Instagram",
        "Content Theme": "Contoh Judul Konten",
        References: "https://link.com",
        Caption: "Draft caption...",
        Notes: "Add extra info...",
        Goal: "Awareness",
        Status: "Planned",
        Impression: 0,
        Likes: 0,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
    ];
    const ws = window.XLSX.utils.json_to_sheet(templateData);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Template_Import");
    window.XLSX.writeFile(wb, "Template_Import_Nicslab.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.XLSX) {
      showToast("Library Excel masih dimuat, tunggu...");
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result;
      if (!result) return;
      const buffer = new Uint8Array(result as ArrayBuffer);
      const wb = window.XLSX.read(buffer, { type: "array" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const jsonData = window.XLSX.utils.sheet_to_json(ws);

      if (jsonData.length === 0) {
        showToast("Gagal: File kosong atau format salah.");
        return;
      }

      const newPlannerItems = jsonData.map((row: any, i: number) => {
        const rawDate = row.Date;
        let dateStr = "2026-01-01";
        if (rawDate !== undefined && rawDate !== null && rawDate !== "") {
          if (typeof rawDate === "number") {
            const jsDate = new Date(
              Math.round((rawDate - 25569) * 86400 * 1000),
            );
            dateStr = jsDate.toISOString().split("T")[0];
          } else {
            dateStr = String(rawDate);
            const parsed = new Date(dateStr);
            if (!isNaN(parsed.getTime())) {
              dateStr = parsed.toISOString().split("T")[0];
            }
          }
        }

        const dateObj = new Date(dateStr);
        const monthName = isNaN(dateObj.getTime())
          ? "January"
          : MONTHS[dateObj.getMonth()];

        let finalPlatform = row.Platform || "";
        let finalTheme = row["Content Theme"] || "";
        let finalReferences = row.References || "";
        let finalCaption = row.Caption || "";
        let finalNotes = row.Notes || "";

        const knownPlatforms = [
          "Facebook",
          "Instagram",
          "X",
          "YouTube",
          "LinkedIn",
          "Twitter",
        ];
        const isShifted = knownPlatforms.some((p) =>
          String(row["Content Theme"] || "")
            .toLowerCase()
            .includes(p.toLowerCase()),
        );

        if (isShifted) {
          finalPlatform = row["Content Theme"];
          finalTheme = row.References || "";
          finalReferences = row.Caption || "";
          finalCaption = row.Notes || "";
          finalNotes = "";
        }

        return {
          id: Date.now() + i,
          month: monthName || "January",
          date: dateStr,
          platform: finalPlatform,
          theme: finalTheme,
          references: finalReferences,
          caption: finalCaption,
          notes: finalNotes,
          goal: row.Goal || "Awareness",
          status: row.Status || "Planned",
          views: Number(row.Impression) || 0,
          likes: Number(row.Likes) || 0,
          comment: Number(row.Comment) || 0,
          repost: Number(row.Repost) || 0,
          saved: Number(row.Saved) || 0,
        };
      });
      updateData("planner", [...data.planner, ...newPlannerItems]);
      showToast(`Berhasil mengimpor ${newPlannerItems.length} data`);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const exportToExcel = () => {
    if (!window.XLSX) {
      showToast("Library Excel masih dimuat, tunggu...");
      return;
    }
    const exportData = data.planner.map((row) => {
      const dayName = new Date(row.date).toLocaleDateString("en-US", {
        weekday: "long",
      });
      const engagement =
        (Number(row.likes) || 0) +
        (Number(row.repost) || 0) +
        (Number(row.comment) || 0) +
        (Number(row.saved) || 0);
      const views = Number(row.views) || 0;
      const engRate =
        views > 0 ? ((engagement / views) * 100).toFixed(1) + "%" : "0%";
      return {
        Day: dayName,
        Date: row.date,
        Platform: row.platform,
        "Content Theme": row.theme,
        References: row.references,
        Caption: row.caption,
        Notes: row.notes,
        Goal: row.goal,
        Status: row.status,
        Impression: row.views,
        Likes: row.likes,
        Comment: row.comment,
        Repost: row.repost,
        Saved: row.saved || 0,
        Engagement: engagement,
        "Engagement Rate": engRate,
      };
    });
    const ws = window.XLSX.utils.json_to_sheet(exportData);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Planner_Data");
    window.XLSX.writeFile(wb, "Nicslab_Content_Planner.xlsx");
  };

  const addRow = () => {
    const monthToUse =
      filterMonth === "Full Year" || filterMonth === "Year-To-Date (YTD)"
        ? MONTHS[CURRENT_MONTH_INDEX]
        : filterMonth;
    const newRow = {
      id: Date.now(),
      month: monthToUse,
      date: `${filterYear}-${String(MONTHS.indexOf(monthToUse) + 1).padStart(2, "0")}-01`,
      platform: data.setup.platforms[0] || "",
      theme: "",
      references: "",
      caption: "",
      notes: "",
      goal: "Awareness",
      status: "Planned",
      views: 0,
      likes: 0,
      repost: 0,
      saved: 0,
      comment: 0,
    };
    updateData("planner", [...data.planner, newRow]);
  };

  const updateRow = (id: number | string, field: string, value: any) => {
    const updated = data.planner.map((row) => {
      if (row.id === id) {
        if (field === "date") {
          const dateObj = new Date(value);
          const newMonth = isNaN(dateObj.getTime())
            ? row.month
            : MONTHS[dateObj.getMonth()];
          return { ...row, [field]: value, month: newMonth };
        }
        return { ...row, [field]: value };
      }
      return row;
    });
    updateData("planner", updated);
  };

  const confirmDelete = () => {
    updateData(
      "planner",
      data.planner.filter((row) => row.id !== deleteId),
    );
    setDeleteId(null);
    showToast("Baris berhasil dihapus");
  };
  const getDayName = (dateString: string) => {
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? "-" : DAYS[date.getDay()];
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-10 relative">
      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Hapus Baris"
        message="Yakin ingin menghapus baris konten ini permanen?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex gap-2">
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer"
            style={{ color: BRAND.primary }}
          >
            <option value="Full Year">Full Year</option>
            <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer"
            style={{ color: BRAND.primary }}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={downloadTemplate}
            className="hidden sm:flex items-center gap-2 bg-white border border-[#E5E5EA] px-3 py-2 rounded-xl font-medium text-[13px] shadow-sm hover:bg-[#F4F7F9]"
            style={{ color: BRAND.primary }}
          >
            <FileSpreadsheet size={16} /> Template XLSX
          </button>
          <label
            className="hidden sm:flex items-center gap-2 bg-white border border-[#E5E5EA] px-3 py-2 rounded-xl font-medium text-[13px] shadow-sm hover:bg-[#F4F7F9] cursor-pointer"
            style={{ color: BRAND.primary }}
          >
            <Upload size={16} /> Import
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
          <button
            onClick={exportToExcel}
            className="hidden sm:flex items-center gap-2 bg-white border border-[#E5E5EA] px-3 py-2 rounded-xl font-medium text-[13px] shadow-sm hover:bg-[#F4F7F9]"
            style={{ color: BRAND.primary }}
          >
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm border border-[#E5E5EA] flex-1 overflow-hidden flex flex-col relative">
        <div className="overflow-x-auto flex-1 custom-scrollbar">
          <table className="w-full text-left whitespace-nowrap min-w-[1500px]">
            <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium sticky top-0 z-10 border-b border-[#E5E5EA]">
              <tr>
                <th className="p-4 w-12 text-center font-medium">Day</th>
                <th className="p-4 w-32 font-medium">Date</th>
                <th className="p-4 w-28 font-medium">Platform</th>
                <th className="p-4 w-40 font-medium">Content Theme</th>
                <th className="p-4 w-28 font-medium">References</th>
                <th className="p-4 w-40 font-medium">Caption</th>
                <th className="p-4 w-40 font-medium text-[#0B4A7B]">Notes</th>
                <th className="p-4 w-28 font-medium">Goal</th>
                <th className="p-4 w-28 font-medium">Status</th>
                <th className="p-4 w-16 text-center font-medium">Impr</th>
                <th className="p-4 w-14 text-center font-medium">Likes</th>
                <th className="p-4 w-14 text-center font-medium">Comm</th>
                <th className="p-4 w-14 text-center font-medium">Repost</th>
                <th className="p-4 w-14 text-center font-medium text-[#FFCC00]">
                  Saved
                </th>
                <th className="p-4 w-16 text-center font-medium text-[#0B4A7B]">
                  Total Eng
                </th>
                <th className="p-4 w-16 text-center font-medium text-[#0B4A7B]">
                  Rate
                </th>
                <th className="p-4 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan={17}
                    className="p-10 text-center text-[#8E8E93] font-medium text-[14px]"
                  >
                    No content found for {filterMonth} {filterYear}.
                  </td>
                </tr>
              ) : (
                filteredData
                  .sort(
                    (a, b) =>
                      new Date(a.date || "").getTime() -
                      new Date(b.date || "").getTime(),
                  )
                  .map((row) => {
                    const engagement =
                      (Number(row.likes) || 0) +
                      (Number(row.repost) || 0) +
                      (Number(row.comment) || 0) +
                      (Number(row.saved) || 0);
                    const views = Number(row.views) || 0;
                    const engRate =
                      views > 0
                        ? ((engagement / views) * 100).toFixed(1) + "%"
                        : "0%";
                    const style = getPlatformStyle(row.platform);

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-[#F4F7F9] transition-colors bg-white"
                      >
                        <td className="p-3 text-[#8E8E93] text-[11px] font-medium text-center uppercase">
                          {getDayName(row.date)}
                        </td>
                        <td className="p-3">
                          <input
                            type="date"
                            value={row.date}
                            onChange={(e) =>
                              updateRow(row.id, "date", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3">
                          <select
                            value={row.platform}
                            onChange={(e) =>
                              updateRow(row.id, "platform", e.target.value)
                            }
                            className={`w-full bg-transparent outline-none rounded-md px-2 py-1 text-[12px] font-medium appearance-none cursor-pointer ${style.text}`}
                          >
                            {data.setup.platforms.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.theme}
                            onChange={(e) =>
                              updateRow(row.id, "theme", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px] font-medium"
                            placeholder="Title..."
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.references}
                            onChange={(e) =>
                              updateRow(row.id, "references", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px]"
                            style={{ color: BRAND.primary }}
                            placeholder="Link"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.caption}
                            onChange={(e) =>
                              updateRow(row.id, "caption", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px]"
                            placeholder="Draft..."
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.notes || ""}
                            onChange={(e) =>
                              updateRow(row.id, "notes", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px]"
                            placeholder="Notes..."
                          />
                        </td>
                        <td className="p-3">
                          <select
                            value={row.goal}
                            onChange={(e) =>
                              updateRow(row.id, "goal", e.target.value)
                            }
                            className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[12px] font-medium cursor-pointer"
                          >
                            {GOALS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <select
                            value={row.status}
                            onChange={(e) =>
                              updateRow(row.id, "status", e.target.value)
                            }
                            className="bg-transparent outline-none font-medium px-2 py-1 rounded-full text-[10px] uppercase tracking-wider appearance-none bg-[#E5E5EA] cursor-pointer"
                          >
                            {KANBAN_COLUMNS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.views}
                            onChange={(e) =>
                              updateRow(row.id, "views", e.target.value)
                            }
                            className="w-full text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-1 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.likes}
                            onChange={(e) =>
                              updateRow(row.id, "likes", e.target.value)
                            }
                            className="w-full text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-1 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.comment}
                            onChange={(e) =>
                              updateRow(row.id, "comment", e.target.value)
                            }
                            className="w-full text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-1 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.repost}
                            onChange={(e) =>
                              updateRow(row.id, "repost", e.target.value)
                            }
                            className="w-full text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-1 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.saved || 0}
                            onChange={(e) =>
                              updateRow(row.id, "saved", e.target.value)
                            }
                            className="w-full text-center bg-transparent outline-none focus:bg-[#FFF9D6] rounded-md px-1 py-1 text-[13px] font-medium"
                          />
                        </td>
                        <td className="p-3 text-center font-semibold text-[#000000] text-[13px]">
                          {engagement}
                        </td>
                        <td
                          className="p-3 text-center font-semibold text-[13px]"
                          style={{ color: BRAND.primary }}
                        >
                          {engRate}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setDeleteId(row.id)}
                            className="text-[#FF3B30] hover:bg-[#FF3B30]/10 p-1.5 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-[#E5E5EA] bg-white flex justify-between items-center">
          <span className="text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
            {filteredData.length} entries
          </span>
          <button
            onClick={addRow}
            className="hidden sm:flex items-center gap-1.5 font-medium text-[14px] hover:opacity-80 transition-opacity"
            style={{ color: BRAND.primary }}
          >
            <Plus size={16} /> Add Row
          </button>
        </div>
      </div>
      <button
        onClick={addRow}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95"
        style={{ backgroundColor: BRAND.primary }}
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>
    </div>
  );
}

function Calendar({
  data,
  updateData,
  showToast,
  filterYear,
  setFilterYear,
  filterMonth,
  setFilterMonth,
}: SharedViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlannerItem | null>(null);

  const [formData, setFormData] = useState({
    theme: "",
    platform: data.setup.platforms[0] || "",
    date: "",
    goal: "Awareness",
    status: "Planned",
    references: "",
    caption: "",
    notes: "",
  });

  const handleOpenAddModal = (dateStr: string) => {
    setEditingItem(null);
    setFormData({
      theme: "",
      platform: data.setup.platforms[0] || "",
      date: dateStr,
      goal: "Awareness",
      status: "Planned",
      references: "",
      caption: "",
      notes: "",
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: PlannerItem) => {
    setEditingItem(item);
    setFormData({
      theme: item.theme,
      platform: item.platform,
      date: item.date,
      goal: item.goal,
      status: item.status,
      references: item.references || "",
      caption: item.caption || "",
      notes: item.notes || "",
    });
    setIsModalOpen(true);
  };

  const handleDeleteItem = () => {
    if (!editingItem) return;
    updateData(
      "planner",
      data.planner.filter((p) => p.id !== editingItem.id),
    );
    setEditingItem(null);
    setIsModalOpen(false);
    showToast("Jadwal dihapus");
  };

  const handleSaveContent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.theme.trim()) return;
    const dateObj = new Date(formData.date);

    if (editingItem) {
      updateData(
        "planner",
        data.planner.map((p) =>
          p.id === editingItem.id
            ? {
                ...p,
                theme: formData.theme,
                platform: formData.platform,
                date: formData.date,
                month: MONTHS[dateObj.getMonth()],
                goal: formData.goal,
                status: formData.status,
                references: formData.references,
                caption: formData.caption,
                notes: formData.notes,
              }
            : p,
        ),
      );
      showToast("Jadwal diperbarui");
    } else {
      const newPlan = {
        id: Date.now(),
        month: MONTHS[dateObj.getMonth()],
        date: formData.date,
        platform: formData.platform,
        theme: formData.theme,
        references: formData.references,
        caption: formData.caption,
        notes: formData.notes,
        goal: formData.goal,
        status: formData.status,
        views: 0,
        likes: 0,
        repost: 0,
        saved: 0,
        comment: 0,
      };
      updateData("planner", [...data.planner, newPlan]);
      showToast("Jadwal ditambahkan");
    }
    setIsModalOpen(false);
  };

  const monthsToRender =
    filterMonth === "Full Year"
      ? MONTHS
      : filterMonth === "Year-To-Date (YTD)"
        ? YTD_MONTHS
        : [filterMonth];

  const generateDaysForMonth = (monthName: string) => {
    const monthIndex = MONTHS.indexOf(monthName);
    const year = parseInt(filterYear, 10);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const firstDay = new Date(year, monthIndex, 1).getDay();

    const padding = Array.from({ length: firstDay }).fill(null);

    const days = Array.from({ length: daysInMonth }).map((_, i) => {
      const day = i + 1;
      const dateStr = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const contents = data.planner.filter((p) => p.date === dateStr);
      return { day, dateStr, contents };
    });

    return { days, padding };
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-10 relative">
      <div className="flex justify-between items-end">
        <div className="flex gap-2">
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer"
            style={{ color: BRAND.primary }}
          >
            <option value="Full Year">Full Year</option>
            <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer"
            style={{ color: BRAND.primary }}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm p-6 overflow-y-auto flex-1 custom-scrollbar border border-[#E5E5EA]">
        <div className="space-y-12">
          {monthsToRender.map((monthName) => {
            const { days, padding } = generateDaysForMonth(monthName);
            return (
              <div key={monthName} className="space-y-4">
                <h3
                  className="text-[18px] font-medium tracking-tight"
                  style={{ color: BRAND.primary }}
                >
                  {monthName} {filterYear}
                </h3>
                <div className="grid grid-cols-7 gap-px bg-[#E5E5EA] min-w-[800px] border border-[#E5E5EA] rounded-[16px] overflow-hidden">
                  {DAYS.map((day) => (
                    <div
                      key={day}
                      className="bg-[#F4F7F9] p-3 text-center font-medium text-[#8E8E93] text-[11px] uppercase tracking-widest"
                    >
                      {day}
                    </div>
                  ))}
                  {padding.map((_, idx) => (
                    <div
                      key={`pad-${idx}`}
                      className="bg-white min-h-[120px] p-2"
                    ></div>
                  ))}
                  {days.map(({ day, dateStr, contents }) => (
                    <div
                      key={day}
                      className="bg-white min-h-[120px] p-2 hover:bg-[#F4F7F9] transition-colors relative group flex flex-col border-t border-[#E5E5EA]"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span
                          className={`font-medium text-[14px] inline-flex items-center justify-center w-7 h-7 rounded-full ${contents.length > 0 ? "bg-[#000000] text-white" : "text-[#1C1C1E]"}`}
                        >
                          {day}
                        </span>
                        <button
                          onClick={() => handleOpenAddModal(dateStr)}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1 rounded-full"
                          style={{
                            color: BRAND.primary,
                            backgroundColor: BRAND.primaryLight,
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <div className="space-y-2 flex-1 overflow-y-auto custom-scrollbar">
                        {contents.map((c) => {
                          const style = getPlatformStyle(c.platform);
                          return (
                            <div
                              key={c.id}
                              onClick={() => handleOpenEditModal(c)}
                              className={`text-[11px] p-2 rounded-lg truncate font-medium border ${style.bg} ${style.text} border-transparent hover:border-current cursor-pointer`}
                            >
                              <span className="font-medium opacity-80 mr-1">
                                {String(c.platform || "").substring(0, 2)}
                              </span>{" "}
                              {c.theme}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={() =>
          handleOpenAddModal(new Date().toISOString().split("T")[0])
        }
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95"
        style={{ backgroundColor: BRAND.primary }}
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          ></div>
          <div className="bg-white w-full sm:max-w-md rounded-t-[32px] sm:rounded-[24px] relative z-10 flex flex-col overflow-hidden max-h-[85vh] sm:max-h-[90vh] shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#E5E5EA]">
              <h3 className="text-[18px] font-semibold tracking-tight text-[#000000]">
                {editingItem ? "Edit Content" : "Add to Calendar"}
              </h3>
              <div className="flex items-center gap-2">
                {editingItem && (
                  <button
                    type="button"
                    onClick={handleDeleteItem}
                    className="w-8 h-8 bg-[#FFECEB] rounded-full flex items-center justify-center text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 bg-[#F4F7F9] rounded-full flex items-center justify-center text-[#8E8E93] hover:bg-[#E5E5EA]"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <form
              id="addCalendarForm"
              onSubmit={handleSaveContent}
              className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar"
            >
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Theme
                </label>
                <input
                  type="text"
                  autoFocus
                  value={formData.theme}
                  onChange={(e) =>
                    setFormData({ ...formData, theme: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none focus:ring-2 focus:ring-[#0B4A7B]"
                  required
                  placeholder="Theme..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    Platform
                  </label>
                  <select
                    value={formData.platform}
                    onChange={(e) =>
                      setFormData({ ...formData, platform: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none appearance-none cursor-pointer"
                  >
                    {data.setup.platforms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none appearance-none cursor-pointer"
                  >
                    {KANBAN_COLUMNS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Goal
                </label>
                <select
                  value={formData.goal}
                  onChange={(e) =>
                    setFormData({ ...formData, goal: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none appearance-none cursor-pointer"
                >
                  {GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  References
                </label>
                <input
                  type="text"
                  value={formData.references || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, references: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Caption
                </label>
                <textarea
                  value={formData.caption || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, caption: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none"
                  placeholder="Draft Caption..."
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                  <NotepadText size={14} /> Notes
                </label>
                <textarea
                  value={formData.notes || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3 text-[15px] outline-none"
                  placeholder="Additional Notes..."
                  rows={2}
                />
              </div>
            </form>
            <div className="p-5 sm:p-6 bg-white border-t border-[#E5E5EA] pb-8 sm:pb-6">
              <button
                type="submit"
                form="addCalendarForm"
                className="w-full py-3.5 text-white text-[15px] font-medium rounded-xl transition-colors"
                style={{ backgroundColor: BRAND.primary }}
              >
                {editingItem ? "Save Changes" : "Add Content"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function IdeasBank({
  data,
  updateData,
  showToast,
}: Pick<SharedViewProps, "data" | "updateData" | "showToast">) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [deleteId, setDeleteId] = useState<number | string | null>(null);

  const [formData, setFormData] = useState({
    theme: "",
    platform: data.setup.platforms[0] || "Multiple",
    references: "",
    notes: "",
    addToPlanner: false,
    plannerDate: new Date().toISOString().split("T")[0],
    plannerGoal: "Awareness",
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({
      theme: "",
      platform: data.setup.platforms[0] || "Multiple",
      references: "",
      notes: "",
      addToPlanner: false,
      plannerDate: new Date().toISOString().split("T")[0],
      plannerGoal: "Awareness",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (idea: PlannerItem) => {
    setEditingId(idea.id);
    setFormData({
      theme: idea.theme,
      platform: idea.platform,
      references: idea.references || "",
      notes: idea.notes || "",
      addToPlanner: false,
      plannerDate: idea.date || new Date().toISOString().split("T")[0],
      plannerGoal: idea.goal || "Awareness",
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.theme.trim()) return;

    const targetStatus = formData.addToPlanner ? "Planned" : "Idea";

    // Jika diedit, ambil tanggal yang sudah ada, kecuali kalau user centang Add to Planner
    const targetDate = formData.addToPlanner
      ? formData.plannerDate
      : editingId
        ? data.planner.find((p) => p.id === editingId)?.date
        : new Date().toISOString().split("T")[0];
    const dateObj = new Date(targetDate || new Date());
    const targetMonth = isNaN(dateObj.getTime())
      ? MONTHS[CURRENT_MONTH_INDEX]
      : MONTHS[dateObj.getMonth()];

    if (editingId) {
      const updated = data.planner.map((p) =>
        p.id === editingId
          ? {
              ...p,
              theme: formData.theme,
              platform: formData.platform,
              references: formData.references,
              notes: formData.notes,
              status: targetStatus,
              date: targetDate,
              month: targetMonth,
              goal: formData.addToPlanner ? formData.plannerGoal : p.goal,
            }
          : p,
      );
      updateData("planner", updated);
      showToast(
        formData.addToPlanner
          ? "Terkirim ke Content Planner"
          : "Perubahan ide disimpan",
      );
    } else {
      const newIdea = {
        id: Date.now(),
        month: targetMonth,
        date: targetDate,
        platform: formData.platform,
        theme: formData.theme,
        references: formData.references,
        caption: "",
        notes: formData.notes,
        goal: formData.addToPlanner ? formData.plannerGoal : "Awareness",
        status: targetStatus,
        views: 0,
        likes: 0,
        repost: 0,
        saved: 0,
        comment: 0,
      };
      updateData("planner", [...data.planner, newIdea]);
      showToast(
        formData.addToPlanner
          ? "Terkirim ke Content Planner"
          : "Ide baru ditambahkan",
      );
    }

    setIsModalOpen(false);
    setEditingId(null);
  };

  const confirmDelete = () => {
    updateData(
      "planner",
      data.planner.filter((i) => i.id !== deleteId),
    );
    setDeleteId(null);
    showToast("Ide berhasil dihapus");
  };

  // Hanya menampilkan data yang berstatus Idea
  const ideasData = data.planner.filter((p) => p.status === "Idea");

  return (
    <div className="space-y-6 h-full flex flex-col relative pb-10">
      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Hapus Ide"
        message="Yakin ingin menghapus ide ini permanen?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex justify-end items-center">
        <button
          onClick={handleOpenAdd}
          className="hidden sm:flex text-white px-5 py-2.5 rounded-xl font-medium text-[14px] shadow-sm items-center gap-1.5 hover:opacity-90"
          style={{ backgroundColor: BRAND.primary }}
        >
          <Plus size={18} /> New Idea
        </button>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm flex-1 flex flex-col overflow-hidden border border-[#E5E5EA]">
        <div className="flex-1 overflow-auto custom-scrollbar">
          <table className="w-full text-left whitespace-nowrap min-w-full">
            <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium sticky top-0 z-10 border-b border-[#E5E5EA]">
              <tr>
                <th className="p-4 w-1/3">Content Idea</th>
                <th className="p-4">Platform</th>
                <th className="p-4">References</th>
                <th className="p-4">Notes</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {ideasData.map((idea) => (
                <tr
                  key={idea.id}
                  className="hover:bg-[#F4F7F9]/50 transition-colors"
                >
                  <td className="p-4 font-medium text-[#1C1C1E] text-[14px] whitespace-normal">
                    {idea.theme}
                  </td>
                  <td className="p-4">
                    <span className="bg-[#E5E5EA] text-[#1C1C1E] px-2.5 py-1 rounded-md text-[12px] font-medium uppercase tracking-wider">
                      {idea.platform}
                    </span>
                  </td>
                  <td
                    className="p-4 text-[14px] hover:underline cursor-pointer"
                    style={{ color: BRAND.primary }}
                  >
                    {idea.references || "-"}
                  </td>
                  <td className="p-4 text-[#8E8E93] text-[14px] whitespace-normal">
                    {idea.notes || "-"}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center gap-3">
                      <button
                        onClick={() => handleOpenEdit(idea)}
                        className="p-1.5 rounded-lg"
                        style={{
                          color: BRAND.primary,
                          backgroundColor: BRAND.primaryLight,
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteId(idea.id)}
                        className="text-[#FF3B30] p-1.5 bg-[#FF3B30]/10 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {ideasData.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-[#8E8E93] font-medium text-[14px]"
                  >
                    No ideas yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button
        onClick={handleOpenAdd}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95"
        style={{ backgroundColor: BRAND.primary }}
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          ></div>
          <div className="bg-white w-full sm:max-w-lg rounded-t-[32px] sm:rounded-[24px] relative z-10 flex flex-col overflow-hidden max-h-[85vh] sm:max-h-[90vh] shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#E5E5EA]">
              <h3 className="text-[18px] font-medium tracking-tight">
                {editingId ? "Edit Idea" : "New Idea"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 bg-[#F4F7F9] rounded-full flex items-center justify-center text-[#8E8E93] hover:bg-[#E5E5EA]"
              >
                <X size={18} />
              </button>
            </div>
            <form
              id="addIdeaForm"
              onSubmit={handleSave}
              className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar"
            >
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Content Idea
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  value={formData.theme}
                  onChange={(e) =>
                    setFormData({ ...formData, theme: e.target.value })
                  }
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    Platform
                  </label>
                  <select
                    value={formData.platform}
                    onChange={(e) =>
                      setFormData({ ...formData, platform: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none appearance-none cursor-pointer"
                  >
                    <option value="Multiple">Multiple</option>
                    {data.setup.platforms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                    References
                  </label>
                  <input
                    type="text"
                    value={formData.references}
                    onChange={(e) =>
                      setFormData({ ...formData, references: e.target.value })
                    }
                    className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  rows={2}
                  className="w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] outline-none"
                />
              </div>

              <div className="bg-[#EBF3FA] p-5 rounded-xl mt-4 border border-[#0B4A7B]/20">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.addToPlanner}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        addToPlanner: e.target.checked,
                      })
                    }
                    className="w-5 h-5 rounded cursor-pointer border-[#0B4A7B]"
                    style={{ accentColor: BRAND.primary }}
                  />
                  <span className="font-semibold text-[#0B4A7B] text-[15px]">
                    Push to Content Planner
                  </span>
                </label>

                {formData.addToPlanner && (
                  <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-[#0B4A7B]/10">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#0B4A7B] mb-1.5 uppercase tracking-wider">
                        Plan Date
                      </label>
                      <input
                        type="date"
                        value={formData.plannerDate}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            plannerDate: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-[#E5E5EA] shadow-sm rounded-lg p-2.5 text-[14px] outline-none focus:ring-2 focus:ring-[#0B4A7B]/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#0B4A7B] mb-1.5 uppercase tracking-wider">
                        Goal
                      </label>
                      <select
                        value={formData.plannerGoal}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            plannerGoal: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-[#E5E5EA] shadow-sm rounded-lg p-2.5 text-[14px] outline-none appearance-none cursor-pointer focus:ring-2 focus:ring-[#0B4A7B]/50"
                      >
                        {GOALS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </form>
            <div className="p-5 sm:p-6 bg-white border-t border-[#E5E5EA] pb-8 sm:pb-6">
              <button
                type="submit"
                form="addIdeaForm"
                className="w-full py-3.5 text-white text-[15px] font-medium rounded-xl transition-colors"
                style={{ backgroundColor: BRAND.primary }}
              >
                {editingId ? "Save Changes" : "Save Idea"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Setup({
  data,
  updateData,
  showToast,
  filterYear,
  setFilterYear,
}: Pick<
  SharedViewProps,
  "data" | "updateData" | "showToast" | "filterYear" | "setFilterYear"
>) {
  const [newPlatform, setNewPlatform] = useState("");
  const [deletePlatform, setDeletePlatform] = useState<string | null>(null);

  const handleAddPlatform = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPlatform.trim() || data.setup.platforms.includes(newPlatform))
      return;

    const updatedTargets = { ...data.setup.targets };
    const updatedFollowers = { ...data.setup.monthlyFollowers };

    YEARS.forEach((y) => {
      if (!updatedTargets[y]) updatedTargets[y] = {};
      if (!updatedFollowers[y]) updatedFollowers[y] = {};
      if (!updatedFollowers[y][newPlatform])
        updatedFollowers[y][newPlatform] = {};
      updatedTargets[y][newPlatform] = 1000;
      MONTHS.forEach((m) => (updatedFollowers[y][newPlatform][m] = 0));
    });

    updateData("setup", {
      ...data.setup,
      platforms: [...data.setup.platforms, newPlatform],
      targets: updatedTargets,
      monthlyFollowers: updatedFollowers,
    });
    setNewPlatform("");
    showToast(`Platform ${newPlatform} berhasil ditambahkan`);
  };

  const confirmDeletePlatform = () => {
    updateData("setup", {
      ...data.setup,
      platforms: data.setup.platforms.filter((p) => p !== deletePlatform),
    });
    setDeletePlatform(null);
    showToast(`Platform dihapus`);
  };

  const updateTarget = (platform: string, value: string) => {
    const updatedTargets = { ...data.setup.targets };
    if (!updatedTargets[filterYear]) updatedTargets[filterYear] = {};
    updatedTargets[filterYear][platform] = Number(value);
    updateData("setup", { ...data.setup, targets: updatedTargets });
  };

  const updateMonthlyFollower = (
    platform: string,
    month: string,
    value: string,
  ) => {
    const updatedMonthly = { ...data.setup.monthlyFollowers };
    if (!updatedMonthly[filterYear]) updatedMonthly[filterYear] = {};
    if (!updatedMonthly[filterYear][platform])
      updatedMonthly[filterYear][platform] = {};
    updatedMonthly[filterYear][platform][month] = Number(value);
    updateData("setup", { ...data.setup, monthlyFollowers: updatedMonthly });
  };

  return (
    <div className="max-w-7xl mx-auto pb-10 space-y-8 relative">
      <ConfirmDialog
        isOpen={deletePlatform !== null}
        title="Hapus Platform"
        message={`Yakin ingin menghapus platform ini? (Tidak bisa dikembalikan)`}
        onConfirm={confirmDeletePlatform}
        onCancel={() => setDeletePlatform(null)}
      />

      {/* PLATFORMS CONFIGURATION */}
      <div className="max-w-2xl">
        <div className="px-4 mb-2 text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
          Platforms & Channels
        </div>
        <div className="bg-white rounded-[20px] overflow-hidden shadow-sm border border-[#E5E5EA] divide-y divide-[#E5E5EA]">
          {data.setup.platforms.map((p) => (
            <div
              key={p}
              className="flex items-center justify-between px-5 py-3.5 bg-white"
            >
              <span className="text-[15px] font-medium text-[#1C1C1E]">
                {p}
              </span>
              <button
                onClick={() => setDeletePlatform(p)}
                className="text-[#FF3B30] flex items-center justify-center w-8 h-8 rounded-full hover:bg-[#F4F7F9]"
              >
                <X size={18} />
              </button>
            </div>
          ))}
          <form
            onSubmit={handleAddPlatform}
            className="flex items-center gap-3 px-5 py-3 bg-[#F4F7F9]"
          >
            <input
              type="text"
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value)}
              placeholder="Add new platform..."
              className="flex-1 bg-transparent border-none text-[15px] font-medium focus:ring-0 outline-none py-1"
            />
            <button
              type="submit"
              className="font-medium text-[15px]"
              style={{ color: BRAND.primary }}
            >
              Add
            </button>
          </form>
        </div>
      </div>

      {/* MONTHLY FOLLOWERS TRACKER TABLE */}
      <div>
        <div className="px-4 mb-3 flex items-center justify-between">
          <span className="text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
            Followers Tracker {filterYear}
          </span>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-lg px-3 py-1.5 text-[12px] font-medium text-[#0B4A7B] outline-none cursor-pointer"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm border border-[#E5E5EA] overflow-hidden relative">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left whitespace-nowrap min-w-[1200px]">
              <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium border-b border-[#E5E5EA]">
                <tr>
                  <th className="px-5 py-4 sticky left-0 bg-[#F4F7F9] z-10 shadow-[1px_0_0_#E5E5EA]">
                    Channel
                  </th>
                  <th className="px-5 py-4 text-center border-r border-[#E5E5EA]">
                    Target {filterYear}
                  </th>
                  {MONTHS.map((m) => (
                    <th key={m} className="px-5 py-4 text-center">
                      {m.substring(0, 3)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {data.setup.platforms.map((p) => (
                  <tr
                    key={p}
                    className="hover:bg-[#F4F7F9] transition-colors bg-white"
                  >
                    <td className="px-5 py-3 text-[14px] font-medium text-[#1C1C1E] sticky left-0 bg-white group-hover:bg-[#F4F7F9] shadow-[1px_0_0_#E5E5EA] z-10">
                      {p}
                    </td>
                    <td className="px-5 py-3 border-r border-[#E5E5EA]">
                      <input
                        type="number"
                        value={data.setup.targets?.[filterYear]?.[p] || 0}
                        onChange={(e) => updateTarget(p, e.target.value)}
                        className="w-full min-w-[80px] text-center bg-transparent outline-none focus:bg-[#EBF3FA] rounded-md px-2 py-1.5 text-[14px] font-medium"
                        style={{ color: BRAND.primary }}
                      />
                    </td>
                    {MONTHS.map((m) => (
                      <td key={m} className="px-5 py-3">
                        <input
                          type="number"
                          value={
                            data.setup.monthlyFollowers?.[filterYear]?.[p]?.[
                              m
                            ] || 0
                          }
                          onChange={(e) =>
                            updateMonthlyFollower(p, m, e.target.value)
                          }
                          className="w-full min-w-[70px] text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-2 py-1.5 text-[14px] font-medium text-[#1C1C1E]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="max-w-2xl">
        <div className="px-4 mb-2 text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
          Data Sync & Storage
        </div>
        <div className="bg-white rounded-[20px] overflow-hidden shadow-sm border border-[#E5E5EA]">
          <div className="flex gap-4 p-5 items-start">
            <div
              className="mt-0.5 w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                color: BRAND.primary,
                backgroundColor: BRAND.primaryLight,
              }}
            >
              <Settings size={20} />
            </div>
            <div>
              <p className="text-[16px] text-[#1C1C1E] font-medium leading-tight mb-1.5">
                Local Storage Active
              </p>
              <p className="text-[14px] text-[#8E8E93] leading-snug font-medium">
                This tracker securely saves your data to this browser's local
                storage. Use the <b>Export CSV</b> option in the Content Planner
                to sync to your master spreadsheet.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
