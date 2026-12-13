import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Users,
  BriefcaseBusiness,
  CalendarDays,
  CalendarCheck,
  Search,
  ArrowLeft,
  Eye,
  Mail,
  Phone,
  GraduationCap,
  UserRound,
  Code2,
  FileText,
  ClipboardCheck,
  FolderKanban,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  TrendingUp,
  XCircle,
  BookOpen,
  Clock3,
  ExternalLink,
  Target,
  ListTodo,
  MessageSquare,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type Category = "fulltime" | "45days" | "15days" | "employee";

type TaskStatus = "Completed" | "Pending" | "Rejected";

interface Task {
  title: string;
  status: TaskStatus;
  submittedAt: string;
  feedback: string;
}

interface Project {
  title: string;
  description: string;
  technologies: string[];
  githubUrl: string;
  status: string;
  feedback: string;
  tasks: {
    title: string;
    status: TaskStatus;
  }[];
}

interface Intern {
  _id: string;
  name: string;
  internId: string;
  email: string;
  phone: string;
  profilePhoto: string;
  category: Category;
  status: string;
  joiningDate: string;
  college: string;
  degree: string;
  department: string;
  cgpa: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  internshipStart: string;
  internshipEnd: string;
  duration: string;
  mentor: string;
  skills: string[];
  projects: string[];
  attendance: {
    present: number;
    absent: number;
    percentage: number;
  };
  learning: {
    completed: number;
    total: number;
    percentage: number;
  };
  learningDays: {
    day: number;
    topic: string;
    status: "Completed" | "Pending";
  }[];
  tasks: Task[];
  projectDetails: Project[];
  documents: string[];
}

// ==========================================
// MOCK DATA
// ==========================================

const mockInterns: Intern[] = [
  {
    _id: "1",
    name: "Naveen Kumar",
    internId: "INT-2026-001",
    email: "naveen@example.com",
    phone: "+91 98765 43210",
    profilePhoto: "",
    category: "fulltime",
    status: "Active",
    joiningDate: "01 Dec 2026",
    college: "Bannari Amman Institute of Technology",
    degree: "B.E",
    department: "Computer Science",
    cgpa: "8.2",
    dateOfBirth: "15 May 2004",
    gender: "Male",
    address: "Salem, Tamil Nadu",
    internshipStart: "01 Dec 2026",
    internshipEnd: "01 Jun 2027",
    duration: "6 Months",
    mentor: "Arun Kumar",
    skills: ["React", "Node.js", "MongoDB", "TypeScript", "Tailwind CSS"],
    projects: ["E-Commerce Website", "Admin Dashboard"],
    attendance: { present: 10, absent: 1, percentage: 91 },
    learning: { completed: 12, total: 15, percentage: 80 },
    learningDays: [
      { day: 1, topic: "HTML & CSS Fundamentals", status: "Completed" },
      { day: 2, topic: "JavaScript Fundamentals", status: "Completed" },
      { day: 3, topic: "ES6 Concepts", status: "Completed" },
      { day: 4, topic: "React Introduction", status: "Completed" },
      { day: 5, topic: "React Hooks", status: "Completed" },
      { day: 6, topic: "React Router", status: "Completed" },
      { day: 7, topic: "Tailwind CSS", status: "Completed" },
      { day: 8, topic: "Redux Toolkit", status: "Completed" },
      { day: 9, topic: "Node.js", status: "Completed" },
      { day: 10, topic: "Express.js", status: "Completed" },
      { day: 11, topic: "MongoDB", status: "Completed" },
      { day: 12, topic: "REST APIs", status: "Completed" },
      { day: 13, topic: "Authentication", status: "Pending" },
      { day: 14, topic: "Deployment", status: "Pending" },
      { day: 15, topic: "Final Revision", status: "Pending" },
    ],
    tasks: [
      {
        title: "Build Responsive Navbar",
        status: "Completed",
        submittedAt: "02 Dec 2026",
        feedback: "Good implementation and responsive design.",
      },
      {
        title: "Create Login Page",
        status: "Completed",
        submittedAt: "04 Dec 2026",
        feedback: "Excellent work.",
      },
      {
        title: "Implement Redux Store",
        status: "Completed",
        submittedAt: "06 Dec 2026",
        feedback: "State management implemented correctly.",
      },
      {
        title: "Build REST API",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Awaiting submission.",
      },
      {
        title: "Implement JWT Authentication",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Not yet submitted.",
      },
    ],
    projectDetails: [
      {
        title: "E-Commerce Website",
        description:
          "Full stack shopping application with product management and authentication.",
        technologies: [
          "React",
          "Node.js",
          "MongoDB",
          "Express",
          "Tailwind CSS",
        ],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "Continue backend integration.",
        tasks: [
          { title: "Setup & Planning", status: "Completed" },
          { title: "Frontend Development", status: "Completed" },
          { title: "Backend Development", status: "Pending" },
          { title: "Authentication", status: "Pending" },
          { title: "Final Integration", status: "Pending" },
        ],
      },
      {
        title: "Admin Dashboard",
        description: "Admin dashboard with analytics and user management.",
        technologies: ["React", "TypeScript", "Tailwind CSS", "Redux Toolkit"],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "Dashboard UI is progressing well.",
        tasks: [
          { title: "Dashboard UI Setup", status: "Completed" },
          { title: "Analytics Components", status: "Completed" },
          { title: "User Management", status: "Pending" },
        ],
      },
    ],
    documents: ["Resume.pdf", "College ID.pdf", "Offer Letter.pdf"],
  },
  {
    _id: "2",
    name: "Priya Sharma",
    internId: "INT-2026-002",
    email: "priya@example.com",
    phone: "+91 98765 12345",
    profilePhoto: "",
    category: "fulltime",
    status: "Active",
    joiningDate: "02 Dec 2026",
    college: "PSG College of Technology",
    degree: "B.Tech",
    department: "Information Technology",
    cgpa: "8.7",
    dateOfBirth: "22 Aug 2004",
    gender: "Female",
    address: "Coimbatore, Tamil Nadu",
    internshipStart: "02 Dec 2026",
    internshipEnd: "02 Jun 2027",
    duration: "6 Months",
    mentor: "Karthik Raj",
    skills: ["JavaScript", "React", "Figma", "CSS"],
    projects: ["Portfolio Website", "UI Dashboard"],
    attendance: { present: 11, absent: 0, percentage: 100 },
    learning: { completed: 10, total: 15, percentage: 67 },
    learningDays: Array.from({ length: 15 }, (_, i) => ({
      day: i + 1,
      topic: [
        "HTML Fundamentals",
        "CSS Styling",
        "JavaScript Basics",
        "ES6 Concepts",
        "React Basics",
        "Components",
        "React Hooks",
        "React Router",
        "State Management",
        "API Integration",
        "Advanced React",
        "Responsive Design",
        "Testing",
        "Deployment",
        "Final Revision",
      ][i],
      status: i < 10 ? "Completed" : "Pending",
    })),
    tasks: [
      {
        title: "Create Portfolio UI",
        status: "Completed",
        submittedAt: "03 Dec 2026",
        feedback: "Great design.",
      },
      {
        title: "Responsive Design",
        status: "Completed",
        submittedAt: "05 Dec 2026",
        feedback: "Good work.",
      },
      {
        title: "API Integration",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Awaiting submission.",
      },
    ],
    projectDetails: [
      {
        title: "Portfolio Website",
        description: "Personal portfolio with responsive UI.",
        technologies: ["React", "CSS", "JavaScript"],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "Improve mobile responsiveness.",
        tasks: [
          { title: "UI Design", status: "Completed" },
          { title: "Frontend Development", status: "Completed" },
          { title: "Deployment", status: "Pending" },
        ],
      },
    ],
    documents: ["Resume.pdf", "College ID.pdf"],
  },
  {
    _id: "3",
    name: "Arun Prakash",
    internId: "INT-2026-003",
    email: "arun@example.com",
    phone: "+91 91234 56789",
    profilePhoto: "",
    category: "45days",
    status: "Active",
    joiningDate: "01 Dec 2026",
    college: "Kongu Engineering College",
    degree: "B.E",
    department: "Computer Science",
    cgpa: "7.9",
    dateOfBirth: "12 Jan 2004",
    gender: "Male",
    address: "Erode, Tamil Nadu",
    internshipStart: "01 Dec 2026",
    internshipEnd: "15 Jan 2027",
    duration: "45 Days",
    mentor: "Arun Kumar",
    skills: ["Python", "React", "HTML", "CSS"],
    projects: ["Weather Application"],
    attendance: { present: 9, absent: 2, percentage: 82 },
    learning: { completed: 8, total: 15, percentage: 53 },
    learningDays: Array.from({ length: 15 }, (_, i) => ({
      day: i + 1,
      topic: `Learning Module ${i + 1}`,
      status: i < 8 ? "Completed" : "Pending",
    })),
    tasks: [
      {
        title: "HTML Assignment",
        status: "Completed",
        submittedAt: "03 Dec 2026",
        feedback: "Good.",
      },
      {
        title: "Python Basics",
        status: "Rejected",
        submittedAt: "05 Dec 2026",
        feedback: "Please correct the logic and resubmit.",
      },
      {
        title: "React Components",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Awaiting submission.",
      },
    ],
    projectDetails: [
      {
        title: "Weather Application",
        description: "Weather app using API integration.",
        technologies: ["React", "Python", "CSS"],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "API integration needs improvement.",
        tasks: [
          { title: "UI Setup", status: "Completed" },
          { title: "API Integration", status: "Pending" },
          { title: "Final Testing", status: "Pending" },
        ],
      },
    ],
    documents: ["Resume.pdf", "College ID.pdf"],
  },
  {
    _id: "4",
    name: "Divya S",
    internId: "INT-2026-004",
    email: "divya@example.com",
    phone: "+91 99887 66554",
    profilePhoto: "",
    category: "45days",
    status: "Active",
    joiningDate: "03 Dec 2026",
    college: "Sri Krishna College",
    degree: "B.Tech",
    department: "IT",
    cgpa: "8.5",
    dateOfBirth: "18 Mar 2004",
    gender: "Female",
    address: "Tiruppur, Tamil Nadu",
    internshipStart: "03 Dec 2026",
    internshipEnd: "17 Jan 2027",
    duration: "45 Days",
    mentor: "Karthik Raj",
    skills: ["Java", "SQL", "React"],
    projects: ["Student Management System"],
    attendance: { present: 8, absent: 1, percentage: 89 },
    learning: { completed: 9, total: 15, percentage: 60 },
    learningDays: Array.from({ length: 15 }, (_, i) => ({
      day: i + 1,
      topic: `Learning Module ${i + 1}`,
      status: i < 9 ? "Completed" : "Pending",
    })),
    tasks: [
      {
        title: "Java Assignment",
        status: "Completed",
        submittedAt: "04 Dec 2026",
        feedback: "Good work.",
      },
      {
        title: "SQL Queries",
        status: "Completed",
        submittedAt: "06 Dec 2026",
        feedback: "Correct.",
      },
      {
        title: "React UI",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Awaiting submission.",
      },
    ],
    projectDetails: [
      {
        title: "Student Management System",
        description: "Student records and management application.",
        technologies: ["Java", "SQL", "React"],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "Continue frontend work.",
        tasks: [
          { title: "Database Design", status: "Completed" },
          { title: "Backend Development", status: "Pending" },
          { title: "Frontend Integration", status: "Pending" },
        ],
      },
    ],
    documents: ["Resume.pdf", "Offer Letter.pdf"],
  },
  {
    _id: "5",
    name: "Vijay Kumar",
    internId: "INT-2026-005",
    email: "vijay@example.com",
    phone: "+91 98765 11111",
    profilePhoto: "",
    category: "15days",
    status: "Active",
    joiningDate: "05 Dec 2026",
    college: "NPR College of Engineering",
    degree: "B.E",
    department: "ECE",
    cgpa: "7.8",
    dateOfBirth: "10 Feb 2004",
    gender: "Male",
    address: "Dindigul, Tamil Nadu",
    internshipStart: "05 Dec 2026",
    internshipEnd: "20 Dec 2026",
    duration: "15 Days",
    mentor: "Arun Kumar",
    skills: ["HTML", "CSS", "JavaScript"],
    projects: ["Landing Page"],
    attendance: { present: 7, absent: 1, percentage: 88 },
    learning: { completed: 7, total: 10, percentage: 70 },
    learningDays: Array.from({ length: 10 }, (_, i) => ({
      day: i + 1,
      topic: `Learning Module ${i + 1}`,
      status: i < 7 ? "Completed" : "Pending",
    })),
    tasks: [
      {
        title: "HTML Page",
        status: "Completed",
        submittedAt: "06 Dec 2026",
        feedback: "Nice work.",
      },
      {
        title: "CSS Styling",
        status: "Completed",
        submittedAt: "07 Dec 2026",
        feedback: "Good.",
      },
      {
        title: "JavaScript Functionality",
        status: "Pending",
        submittedAt: "Not submitted",
        feedback: "Awaiting submission.",
      },
    ],
    projectDetails: [
      {
        title: "Landing Page",
        description: "Responsive landing page.",
        technologies: ["HTML", "CSS", "JavaScript"],
        githubUrl: "https://github.com/",
        status: "In Progress",
        feedback: "Improve responsive layout.",
        tasks: [
          { title: "HTML Structure", status: "Completed" },
          { title: "CSS Styling", status: "Completed" },
          { title: "JavaScript", status: "Pending" },
        ],
      },
    ],
    documents: ["Resume.pdf", "College ID.pdf"],
  },
  {
    _id: "6",
    name: "Karthik M",
    internId: "INT-2026-006",
    email: "karthik@example.com",
    phone: "+91 90000 12345",
    profilePhoto: "",
    category: "15days",
    status: "Active",
    joiningDate: "05 Dec 2026",
    college: "BIT",
    degree: "B.E",
    department: "CSE",
    cgpa: "8.1",
    dateOfBirth: "20 Jun 2004",
    gender: "Male",
    address: "Salem, Tamil Nadu",
    internshipStart: "05 Dec 2026",
    internshipEnd: "20 Dec 2026",
    duration: "15 Days",
    mentor: "Karthik Raj",
    skills: ["React", "Tailwind CSS", "JavaScript"],
    projects: ["Personal Portfolio"],
    attendance: { present: 8, absent: 0, percentage: 100 },
    learning: { completed: 8, total: 10, percentage: 80 },
    learningDays: Array.from({ length: 10 }, (_, i) => ({
      day: i + 1,
      topic: `Learning Module ${i + 1}`,
      status: i < 8 ? "Completed" : "Pending",
    })),
    tasks: [
      {
        title: "React Components",
        status: "Completed",
        submittedAt: "06 Dec 2026",
        feedback: "Excellent.",
      },
      {
        title: "Tailwind UI",
        status: "Completed",
        submittedAt: "07 Dec 2026",
        feedback: "Good work.",
      },
      {
        title: "Portfolio Deployment",
        status: "Completed",
        submittedAt: "09 Dec 2026",
        feedback: "Verified.",
      },
    ],
    projectDetails: [
      {
        title: "Personal Portfolio",
        description: "Portfolio website with modern design.",
        technologies: ["React", "Tailwind CSS", "JavaScript"],
        githubUrl: "https://github.com/",
        status: "Completed",
        feedback: "Project completed successfully.",
        tasks: [
          { title: "UI Design", status: "Completed" },
          { title: "Development", status: "Completed" },
          { title: "Deployment", status: "Completed" },
        ],
      },
    ],
    documents: ["Resume.pdf", "College ID.pdf"],
  },
  {
    _id: "7",
    name: "Suresh Kumar",
    internId: "EMP-2026-001",
    email: "suresh@a2technologies.com",
    phone: "+91 94444 55555",
    profilePhoto: "",
    category: "employee",
    status: "Active",
    joiningDate: "01 Jan 2025",
    college: "Anna University",
    degree: "B.E",
    department: "Computer Science",
    cgpa: "8.8",
    dateOfBirth: "12 Dec 2000",
    gender: "Male",
    address: "Coimbatore, Tamil Nadu",
    internshipStart: "01 Jan 2025",
    internshipEnd: "Permanent",
    duration: "Full Time",
    mentor: "Management",
    skills: ["Node.js", "React", "AWS", "MongoDB"],
    projects: ["A2 Intern Portal", "Internal Management System"],
    attendance: { present: 22, absent: 1, percentage: 96 },
    learning: { completed: 15, total: 15, percentage: 100 },
    learningDays: Array.from({ length: 15 }, (_, i) => ({
      day: i + 1,
      topic: `Learning Module ${i + 1}`,
      status: "Completed",
    })),
    tasks: [
      {
        title: "Backend Development",
        status: "Completed",
        submittedAt: "10 Dec 2026",
        feedback: "Verified.",
      },
      {
        title: "API Integration",
        status: "Completed",
        submittedAt: "11 Dec 2026",
        feedback: "Excellent.",
      },
    ],
    projectDetails: [
      {
        title: "A2 Intern Portal",
        description: "Internal intern management portal.",
        technologies: ["React", "Node.js", "MongoDB", "TypeScript"],
        githubUrl: "https://github.com/",
        status: "Completed",
        feedback: "Successfully completed.",
        tasks: [
          { title: "Frontend", status: "Completed" },
          { title: "Backend", status: "Completed" },
          { title: "Integration", status: "Completed" },
        ],
      },
    ],
    documents: ["Resume.pdf", "Appointment Letter.pdf"],
  },
];

// ==========================================
// CATEGORY CONFIG
// ==========================================

const categories = [
  {
    id: "fulltime" as Category,
    title: "Full Time Interns",
    subtitle: "Full-time internship program",
    icon: BriefcaseBusiness,
    color: "text-orange-500",
    bg: "bg-orange-50",
    number: "01",
  },
  {
    id: "45days" as Category,
    title: "45 Days Internship",
    subtitle: "45 days internship program",
    icon: CalendarDays,
    color: "text-blue-600",
    bg: "bg-blue-50",
    number: "02",
  },
  {
    id: "15days" as Category,
    title: "15 Days Internship",
    subtitle: "15 days internship program",
    icon: CalendarCheck,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    number: "03",
  },
  {
    id: "employee" as Category,
    title: "Full Time Employees",
    subtitle: "Permanent employees",
    icon: Users,
    color: "text-purple-600",
    bg: "bg-purple-50",
    number: "04",
  },
];

// ==========================================
// PROFILE TABS
// ==========================================

const tabs = [
  { id: "overview", label: "Overview", icon: UserRound },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "internship", label: "Internship", icon: BriefcaseBusiness },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
];

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

const DetailCard = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
}) => (
  <div className="bg-[#F8F7F3] border border-[#EFEEE9] rounded-xl p-4">
    <div className="flex items-center gap-2 mb-2">
      {Icon && <Icon size={15} className="text-orange-500" />}
      <p className="text-xs font-medium text-gray-500">{label}</p>
    </div>
    <p className="text-sm font-bold text-[#1B1934] break-words">
      {value || "Not provided"}
    </p>
  </div>
);

const ProgressBar = ({
  value,
  color = "bg-orange-500",
}: {
  value: number;
  color?: string;
}) => (
  <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
    <div
      className={`h-full ${color} rounded-full transition-all duration-500`}
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    Completed: "bg-emerald-50 text-emerald-600 border-emerald-100",
    Pending: "bg-amber-50 text-amber-600 border-amber-100",
    Rejected: "bg-red-50 text-red-600 border-red-100",
    "In Progress": "bg-blue-50 text-blue-600 border-blue-100",
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold ${
        styles[status] || "bg-gray-50 text-gray-500 border-gray-100"
      }`}
    >
      {status}
    </span>
  );
};

// ==========================================
// COMPONENT
// ==========================================

const AdminDashboard = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const [selectedIntern, setSelectedIntern] = useState<Intern | null>(null);
  const [selectedProgressIntern, setSelectedProgressIntern] =
    useState<Intern | null>(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [expandedOverviewProgress, setExpandedOverviewProgress] = useState<
    "learning" | "tasks" | null
  >(null);
  const [progressTab, setProgressTab] = useState<
    "learning" | "tasks" | "projects"
  >("learning");

  // ========================================
  // CATEGORY DATA
  // ========================================

  const categoryInterns = useMemo(() => {
    if (!selectedCategory) return [];
    return mockInterns.filter((intern) => intern.category === selectedCategory);
  }, [selectedCategory]);

  const filteredInterns = useMemo(() => {
    return categoryInterns
      .filter((intern) => {
        const searchMatch = [intern.name, intern.email, intern.internId].some(
          (value) => value.toLowerCase().includes(search.toLowerCase().trim()),
        );

        const statusMatch =
          statusFilter === "All" || intern.status === statusFilter;

        const departmentMatch =
          departmentFilter === "All" || intern.department === departmentFilter;

        return searchMatch && statusMatch && departmentMatch;
      })
      .sort((a, b) =>
        a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
      );
  }, [categoryInterns, search, statusFilter, departmentFilter]);

  // ========================================
  // PROGRESS SUMMARY
  // ========================================

  const taskSummary = (intern: Intern) => {
    const completed = intern.tasks.filter(
      (t) => t.status === "Completed",
    ).length;
    const pending = intern.tasks.filter((t) => t.status === "Pending").length;
    const rejected = intern.tasks.filter((t) => t.status === "Rejected").length;
    const total = intern.tasks.length;
    const percentage = total ? Math.round((completed / total) * 100) : 0;

    return { completed, pending, rejected, total, percentage };
  };

  const allTaskCount = mockInterns.reduce(
    (total, intern) => total + intern.tasks.length,
    0,
  );

  const allCompletedTasks = mockInterns.reduce(
    (total, intern) =>
      total + intern.tasks.filter((task) => task.status === "Completed").length,
    0,
  );

  const overallTaskProgress = allTaskCount
    ? Math.round((allCompletedTasks / allTaskCount) * 100)
    : 0;

  const overallLearningProgress = mockInterns.length
    ? Math.round(
        mockInterns.reduce(
          (total, intern) => total + intern.learning.percentage,
          0,
        ) / mockInterns.length,
      )
    : 0;

  // ========================================
  // PROFILE DETAILS
  // ========================================

  const renderProfile = () => {
    if (!selectedIntern) return null;

    const intern = selectedIntern;

    const renderGrid = (data: Record<string, string | number>) => (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(data).map(([key, value]) => (
          <DetailCard key={key} label={key} value={value} />
        ))}
      </div>
    );

    switch (activeTab) {
      case "overview": {
        const learningDays = intern.learningDays ?? [];
        const tasks = intern.tasks ?? [];

        const completedDays = learningDays.filter(
          (day) => day.status === "Completed",
        ).length;

        const pendingDays = learningDays.filter(
          (day) => day.status === "Pending",
        ).length;

        const completedTasks = tasks.filter(
          (task) => task.status === "Completed",
        ).length;

        const pendingTasks = tasks.filter(
          (task) => task.status === "Pending",
        ).length;

        const rejectedTasks = tasks.filter(
          (task) => task.status === "Rejected",
        ).length;

        const taskPercentage = tasks.length
          ? Math.round((completedTasks / tasks.length) * 100)
          : 0;

        const learningPercentage = intern.learning.total
          ? Math.round((completedDays / intern.learning.total) * 100)
          : 0;

        const isLearningExpanded = expandedOverviewProgress === "learning";

        const isTaskExpanded = expandedOverviewProgress === "tasks";

        return (
          <div className="space-y-7">
            {/* GENERAL INFORMATION */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1B1934]">
                    General Information
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Overview of intern information and program details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <DetailCard
                  icon={UserRound}
                  label="Intern ID"
                  value={intern.internId}
                />
                <DetailCard
                  icon={Mail}
                  label="Email Address"
                  value={intern.email}
                />
                <DetailCard
                  icon={Phone}
                  label="Phone Number"
                  value={intern.phone}
                />
                <DetailCard
                  icon={BriefcaseBusiness}
                  label="Department"
                  value={intern.department}
                />
                <DetailCard
                  icon={CalendarDays}
                  label="Joining Date"
                  value={intern.joiningDate}
                />
                <DetailCard
                  icon={Clock3}
                  label="Program Duration"
                  value={intern.duration}
                />
              </div>
            </section>

            {/* PROGRESS OVERVIEW */}
            <section>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1B1934]">
                    Progress Overview
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Track learning and task completion.
                  </p>
                </div>

                <span className="text-xs text-gray-400">
                  Click a card to view details
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* LEARNING PROGRESS */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverviewProgress(
                      isLearningExpanded ? null : "learning",
                    )
                  }
                  className={`w-full text-left bg-white border rounded-2xl p-5 transition-all duration-300 hover:shadow-lg ${
                    isLearningExpanded
                      ? "border-blue-300 shadow-md shadow-blue-500/5"
                      : "border-gray-200 hover:border-blue-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                        <BookOpen size={21} className="text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1B1934]">
                          Learning Progress
                        </h4>
                        <p className="text-xs text-gray-400 mt-1">
                          Day-wise learning completion
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      size={19}
                      className={`text-gray-400 transition-transform ${
                        isLearningExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>

                  <div className="flex items-end justify-between mt-6 mb-3">
                    <div>
                      <p className="text-3xl font-bold text-[#1B1934]">
                        {learningPercentage}%
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Overall completion
                      </p>
                    </div>

                    <p className="text-sm font-semibold text-gray-500">
                      {completedDays}/{learningDays.length} Days
                    </p>
                  </div>

                  <ProgressBar value={learningPercentage} color="bg-blue-500" />

                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    <span className="text-xs font-semibold text-emerald-600">
                      <CheckCircle2 size={13} className="inline mr-1" />
                      {completedDays} Completed
                    </span>
                    <span className="text-xs font-semibold text-amber-600">
                      <Clock3 size={13} className="inline mr-1" />
                      {pendingDays} Pending
                    </span>
                    <span className="ml-auto text-xs font-bold text-blue-600">
                      {isLearningExpanded ? "Hide Details" : "View Details"}
                    </span>
                  </div>
                </button>

                {/* TASK PROGRESS */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverviewProgress(isTaskExpanded ? null : "tasks")
                  }
                  className={`w-full text-left bg-white border rounded-2xl p-5 transition-all duration-300 hover:shadow-lg ${
                    isTaskExpanded
                      ? "border-orange-300 shadow-md shadow-orange-500/5"
                      : "border-gray-200 hover:border-orange-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                        <ClipboardCheck size={21} className="text-[#FF5F2E]" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1B1934]">
                          Task Progress
                        </h4>
                        <p className="text-xs text-gray-400 mt-1">
                          Assigned task completion
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      size={19}
                      className={`text-gray-400 transition-transform ${
                        isTaskExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>

                  <div className="flex items-end justify-between mt-6 mb-3">
                    <div>
                      <p className="text-3xl font-bold text-[#1B1934]">
                        {taskPercentage}%
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Overall completion
                      </p>
                    </div>

                    <p className="text-sm font-semibold text-gray-500">
                      {completedTasks}/{tasks.length} Tasks
                    </p>
                  </div>

                  <ProgressBar value={taskPercentage} color="bg-[#FF5F2E]" />

                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    <span className="text-xs font-semibold text-emerald-600">
                      {completedTasks} Completed
                    </span>
                    <span className="text-xs font-semibold text-amber-600">
                      {pendingTasks} Pending
                    </span>
                    <span className="text-xs font-semibold text-red-500">
                      {rejectedTasks} Rejected
                    </span>
                    <span className="ml-auto text-xs font-bold text-[#FF5F2E]">
                      {isTaskExpanded ? "Hide Details" : "View Details"}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* LEARNING DETAILS */}
            {isLearningExpanded && (
              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 border-b border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                        <BookOpen size={21} className="text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#1B1934]">
                          Learning Details
                        </h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Individual day-wise learning status.
                        </p>
                      </div>
                    </div>

                    <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg text-xs font-bold">
                      {completedDays} / {learningDays.length} Completed
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                    <div className="rounded-xl bg-blue-50/70 p-4">
                      <p className="text-xs font-semibold text-blue-600">
                        Total Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {learningDays.length}
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50/70 p-4">
                      <p className="text-xs font-semibold text-emerald-600">
                        Completed Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {completedDays}
                      </p>
                    </div>

                    <div className="rounded-xl bg-amber-50/70 p-4">
                      <p className="text-xs font-semibold text-amber-600">
                        Pending Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {pendingDays}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-sm text-[#1B1934]">
                      Day-wise Learning Schedule
                    </h4>
                    <span className="text-xs text-gray-400">
                      {learningDays.length} Modules
                    </span>
                  </div>

                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {learningDays.length ? (
                      learningDays.map((day) => (
                        <div
                          key={day.day}
                          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-gray-100 bg-[#FAFAFC]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                              {String(day.day).padStart(2, "0")}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-[#1B1934]">
                                Day {day.day}
                              </p>
                              <p className="text-xs text-gray-500 mt-1 break-words">
                                {day.topic}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={day.status} />
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-400 py-8">
                        No learning details available.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProgressTab("learning");
                      setSelectedProgressIntern(intern);
                    }}
                    className="mt-5 w-full py-3 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm hover:bg-blue-100 transition"
                  >
                    View Full Learning Details
                    <ArrowLeft size={15} className="inline ml-2 rotate-180" />
                  </button>
                </div>
              </section>
            )}

            {/* TASK DETAILS */}
            {isTaskExpanded && (
              <section className="bg-white border border-orange-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 border-b border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                        <ClipboardCheck size={21} className="text-[#FF5F2E]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#1B1934]">
                          Task Details
                        </h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Assigned tasks, submissions and admin reviews.
                        </p>
                      </div>
                    </div>

                    <span className="bg-orange-50 text-[#FF5F2E] px-4 py-2 rounded-lg text-xs font-bold">
                      {tasks.length} Tasks
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
                    <div className="bg-[#F8F7F3] rounded-xl p-4">
                      <p className="text-xs text-gray-500">Total Tasks</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {tasks.length}
                      </p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-4">
                      <p className="text-xs text-emerald-600">Completed</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {completedTasks}
                      </p>
                    </div>
                    <div className="bg-amber-50 rounded-xl p-4">
                      <p className="text-xs text-amber-600">Pending</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {pendingTasks}
                      </p>
                    </div>
                    <div className="bg-red-50 rounded-xl p-4">
                      <p className="text-xs text-red-600">Rejected</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {rejectedTasks}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                    {tasks.length ? (
                      tasks.map((task, index) => (
                        <div
                          key={`${task.title}-${index}`}
                          className="p-4 rounded-xl border border-gray-100 bg-[#FAFAFC]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF5F2E] flex items-center justify-center shrink-0">
                                <ListTodo size={19} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-[#1B1934]">
                                  {task.title}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Submitted: {task.submittedAt}
                                </p>
                              </div>
                            </div>
                            <StatusBadge status={task.status} />
                          </div>

                          <div className="mt-4 ml-0 sm:ml-[52px] p-3 rounded-lg bg-white border border-gray-100">
                            <div className="flex items-center gap-2 mb-1">
                              <MessageSquare
                                size={14}
                                className="text-[#FF5F2E]"
                              />
                              <span className="text-xs font-bold text-[#1B1934]">
                                Admin Feedback
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 leading-relaxed">
                              {task.feedback || "No feedback available yet."}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-400 py-8">
                        No tasks assigned yet.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProgressTab("tasks");
                      setSelectedProgressIntern(intern);
                    }}
                    className="mt-5 w-full py-3 rounded-xl bg-orange-50 text-[#FF5F2E] font-bold text-sm hover:bg-orange-100 transition"
                  >
                    View Full Task Details
                    <ArrowLeft size={15} className="inline ml-2 rotate-180" />
                  </button>
                </div>
              </section>
            )}

            {/* ATTENDANCE QUICK SUMMARY */}
            <section>
              <h3 className="text-lg font-bold text-[#1B1934] mb-4">
                Attendance Summary
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <DetailCard
                  icon={CheckCircle2}
                  label="Present Days"
                  value={intern.attendance.present}
                />
                <DetailCard
                  icon={XCircle}
                  label="Absent Days"
                  value={intern.attendance.absent}
                />
                <DetailCard
                  icon={TrendingUp}
                  label="Attendance Percentage"
                  value={`${intern.attendance.percentage}%`}
                />
              </div>
            </section>
          </div>
        );
      }

      case "personal":
        return renderGrid({
          "Full Name": intern.name,
          Email: intern.email,
          Phone: intern.phone,
          "Date of Birth": intern.dateOfBirth,
          Gender: intern.gender,
          Address: intern.address,
        });

      case "education":
        return renderGrid({
          College: intern.college,
          Degree: intern.degree,
          Department: intern.department,
          CGPA: intern.cgpa,
          "Student ID": intern.internId,
        });

      case "internship":
        return renderGrid({
          "Internship Type":
            categories.find((c) => c.id === intern.category)?.title ||
            "Employee",
          Duration: intern.duration,
          "Joining Date": intern.joiningDate,
          "Start Date": intern.internshipStart,
          "End Date": intern.internshipEnd,
          Mentor: intern.mentor,
          Status: intern.status,
        });

      case "skills":
        return (
          <div className="flex flex-wrap gap-3">
            {intern.skills.map((skill) => (
              <div
                key={skill}
                className="flex items-center gap-2 bg-[#F8F7F3] border border-gray-100 px-4 py-3 rounded-xl"
              >
                <Code2 size={17} className="text-orange-500" />
                <span className="text-sm font-semibold text-[#1B1934]">
                  {skill}
                </span>
              </div>
            ))}
          </div>
        );

      case "documents":
        return (
          <div className="space-y-3">
            {intern.documents.map((doc) => (
              <div
                key={doc}
                className="flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-[#F8F7F3]"
              >
                <div className="flex items-center gap-3">
                  <FileText className="text-orange-500" />
                  <p className="text-sm font-bold text-[#1B1934]">{doc}</p>
                </div>
                <span className="text-xs text-emerald-600 font-bold">
                  Sample
                </span>
              </div>
            ))}
          </div>
        );

      case "attendance":
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DetailCard
                label="Present Days"
                value={intern.attendance.present}
                icon={CheckCircle2}
              />
              <DetailCard
                label="Absent Days"
                value={intern.attendance.absent}
                icon={XCircle}
              />
              <DetailCard
                label="Attendance Percentage"
                value={`${intern.attendance.percentage}%`}
                icon={TrendingUp}
              />
            </div>
            <div className="bg-[#F8F7F3] p-5 rounded-xl">
              <p className="font-bold text-[#1B1934] mb-3">
                Attendance Overview
              </p>
              <ProgressBar
                value={intern.attendance.percentage}
                color="bg-emerald-500"
              />
            </div>
          </div>
        );

      case "projects":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {intern.projectDetails.map((project) => (
              <div
                key={project.title}
                className="p-5 border border-gray-200 rounded-xl"
              >
                <FolderKanban className="text-orange-500 mb-3" />
                <p className="font-bold text-[#1B1934]">{project.title}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {project.description}
                </p>
                <div className="mt-4">
                  <StatusBadge status={project.status} />
                </div>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  // ========================================
  // INTERN HEADER
  // ========================================

  const InternHeader = ({ intern }: { intern: Intern }) => (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-20 h-20 shrink-0 rounded-2xl bg-orange-100 flex items-center justify-center text-3xl font-bold text-orange-600">
          {intern.name.charAt(0)}
        </div>

        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[#1B1934]">{intern.name}</h1>
          <p className="text-sm text-gray-500 mt-1">{intern.internId}</p>
          <div className="flex flex-wrap gap-4 mt-3">
            <span className="flex items-center gap-2 text-xs text-gray-500">
              <Mail size={14} /> {intern.email}
            </span>
            <span className="flex items-center gap-2 text-xs text-gray-500">
              <Phone size={14} /> {intern.phone}
            </span>
          </div>
        </div>

        <span className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-lg text-xs font-bold">
          {intern.status}
        </span>
      </div>
    </div>
  );

  // ========================================
  // PROGRESS DETAILS SCREEN
  // ========================================

  if (selectedProgressIntern) {
    const intern = selectedProgressIntern;
    const summary = taskSummary(intern);

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <button
            onClick={() => {
              setSelectedProgressIntern(null);
              setProgressTab("learning");
            }}
            className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-500"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <InternHeader intern={intern} />

          {/* PROGRESS SUMMARY */}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <BookOpen className="text-orange-500" />
                <span className="text-orange-500 font-bold text-xl">
                  {intern.learning.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Learning Progress
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {intern.learning.completed}/{intern.learning.total} days
                completed
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <ListTodo className="text-blue-600" />
                <span className="text-blue-600 font-bold text-xl">
                  {summary.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Task Progress
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {summary.completed}/{summary.total} tasks completed
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <FolderKanban className="text-purple-600" />
                <span className="text-purple-600 font-bold text-xl">
                  {intern.projectDetails.length}
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Assigned Projects
              </p>
              <p className="text-xs text-gray-400 mt-1">Total projects</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <CalendarCheck className="text-emerald-600" />
                <span className="text-emerald-600 font-bold text-xl">
                  {intern.attendance.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Attendance
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {intern.attendance.present} present days
              </p>
            </div>
          </div>

          {/* PROGRESS TABS */}

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="flex gap-2 p-3 border-b border-gray-100 overflow-x-auto">
              {[
                { id: "learning", label: "Learning Details", icon: BookOpen },
                { id: "tasks", label: "Task Details", icon: ListTodo },
                {
                  id: "projects",
                  label: "Project Details",
                  icon: FolderKanban,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setProgressTab(tab.id as typeof progressTab)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      progressTab === tab.id
                        ? "bg-[#1B1934] text-white"
                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-500"
                    }`}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-7">
              {progressTab === "learning" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#1B1934]">
                        Learning Progress
                      </h2>
                      <p className="text-sm text-gray-400 mt-1">
                        Day-wise learning completion status.
                      </p>
                    </div>
                    <div className="text-2xl font-bold text-orange-500">
                      {intern.learning.percentage}%
                    </div>
                  </div>

                  <ProgressBar value={intern.learning.percentage} />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <DetailCard
                      label="Total Days"
                      value={intern.learning.total}
                      icon={CalendarDays}
                    />
                    <DetailCard
                      label="Completed Days"
                      value={intern.learning.completed}
                      icon={CheckCircle2}
                    />
                    <DetailCard
                      label="Pending Days"
                      value={intern.learning.total - intern.learning.completed}
                      icon={Clock3}
                    />
                  </div>

                  <div className="space-y-3">
                    {intern.learningDays.map((day) => (
                      <div
                        key={day.day}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-100 bg-[#F8F7F3]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 shrink-0 bg-[#1B1934] text-white rounded-xl flex items-center justify-center text-sm font-bold">
                            {String(day.day).padStart(2, "0")}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#1B1934]">
                              Day {day.day}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {day.topic}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={day.status} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {progressTab === "tasks" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B1934]">
                      Task Progress
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">
                      Assigned task submissions and admin reviews.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <DetailCard
                      label="Total Tasks"
                      value={summary.total}
                      icon={ListTodo}
                    />
                    <DetailCard
                      label="Completed"
                      value={summary.completed}
                      icon={CheckCircle2}
                    />
                    <DetailCard
                      label="Pending"
                      value={summary.pending}
                      icon={Clock3}
                    />
                    <DetailCard
                      label="Rejected"
                      value={summary.rejected}
                      icon={XCircle}
                    />
                  </div>

                  <div className="space-y-3">
                    {intern.tasks.map((task, index) => (
                      <div
                        key={`${task.title}-${index}`}
                        className="border border-gray-100 rounded-xl p-5 bg-[#F8F7F3]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                              <ClipboardCheck
                                className="text-blue-600"
                                size={19}
                              />
                            </div>
                            <div>
                              <p className="font-bold text-sm text-[#1B1934]">
                                {task.title}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                Submitted: {task.submittedAt}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={task.status} />
                        </div>

                        <div className="mt-4 bg-white border border-gray-100 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1934] mb-1">
                            <MessageSquare
                              size={14}
                              className="text-orange-500"
                            />
                            Admin Feedback
                          </div>
                          <p className="text-xs text-gray-500">
                            {task.feedback}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {progressTab === "projects" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B1934]">
                      Project Details
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">
                      Projects, technologies, submissions and review feedback.
                    </p>
                  </div>

                  {intern.projectDetails.map((project, index) => {
                    const completed = project.tasks.filter(
                      (task) => task.status === "Completed",
                    ).length;
                    const percentage = project.tasks.length
                      ? Math.round((completed / project.tasks.length) * 100)
                      : 0;

                    return (
                      <div
                        key={`${project.title}-${index}`}
                        className="border border-gray-200 rounded-2xl overflow-hidden"
                      >
                        <div className="p-5 sm:p-6 bg-[#F8F7F3]">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <FolderKanban
                                  className="text-orange-500"
                                  size={19}
                                />
                                <span className="text-xs text-gray-400 font-bold">
                                  PROJECT {index + 1}
                                </span>
                              </div>
                              <h3 className="text-lg font-bold text-[#1B1934]">
                                {project.title}
                              </h3>
                              <p className="text-sm text-gray-500 mt-2">
                                {project.description}
                              </p>
                            </div>
                            <StatusBadge status={project.status} />
                          </div>

                          <div className="flex flex-wrap gap-2 mt-4">
                            {project.technologies.map((tech) => (
                              <span
                                key={tech}
                                className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-600"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>

                          <div className="mt-5">
                            <div className="flex justify-between text-xs font-bold mb-2">
                              <span className="text-[#1B1934]">
                                Project Completion
                              </span>
                              <span className="text-orange-500">
                                {percentage}%
                              </span>
                            </div>
                            <ProgressBar value={percentage} />
                          </div>

                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 mt-5 text-sm font-bold text-blue-600 hover:text-orange-500"
                          >
                            <Code2 size={17} />
                            View GitHub Repository
                            <ExternalLink size={13} />
                          </a>
                        </div>

                        <div className="p-5 sm:p-6 space-y-4">
                          <h4 className="font-bold text-[#1B1934] text-sm">
                            Project Tasks
                          </h4>

                          {project.tasks.map((task, taskIndex) => (
                            <div
                              key={`${task.title}-${taskIndex}`}
                              className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0"
                            >
                              <div className="flex items-center gap-3">
                                {task.status === "Completed" ? (
                                  <CheckCircle2
                                    className="text-emerald-500"
                                    size={18}
                                  />
                                ) : (
                                  <Clock3
                                    className="text-amber-500"
                                    size={18}
                                  />
                                )}
                                <p className="text-sm font-medium text-gray-700">
                                  {task.title}
                                </p>
                              </div>
                              <StatusBadge status={task.status} />
                            </div>
                          ))}

                          <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                            <p className="flex items-center gap-2 text-xs font-bold text-[#1B1934] mb-2">
                              <MessageSquare
                                size={14}
                                className="text-orange-500"
                              />
                              Admin Feedback
                            </p>
                            <p className="text-sm text-gray-600">
                              {project.feedback}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 pb-4">
            A2 Technologies · Intern Progress Management
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // PROFILE SCREEN
  // ==========================================

  if (selectedIntern) {
    const intern = selectedIntern;

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <button
            onClick={() => {
              setSelectedIntern(null);
              setActiveTab("overview");
            }}
            className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-500"
          >
            <ArrowLeft size={17} />
            Back to Intern List
          </button>

          <InternHeader intern={intern} />

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="flex gap-2 p-3 border-b border-gray-100 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      activeTab === tab.id
                        ? "bg-[#1B1934] text-white"
                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-500"
                    }`}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-7">
              <h2 className="text-lg font-bold text-[#1B1934] mb-6">
                {tabs.find((tab) => tab.id === activeTab)?.label}
              </h2>
              {renderProfile()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // INTERN LIST SCREEN
  // ==========================================

  if (selectedCategory) {
    const category = categories.find((item) => item.id === selectedCategory)!;

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <button
            onClick={() => {
              setSelectedCategory(null);
              setSearch("");
              setStatusFilter("All");
              setDepartmentFilter("All");
            }}
            className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-500"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-orange-500 text-xs font-bold uppercase tracking-widest mb-2">
                <Sparkles size={14} />
                A2 Technologies
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1B1934]">
                {category.title}
              </h1>
              <p className="text-sm text-gray-500 mt-2">
                Manage and view all members in this category.
              </p>
            </div>
            <div className="bg-white border border-orange-100 text-orange-600 px-5 py-3 rounded-xl font-bold text-sm">
              {filteredInterns.length} Members
            </div>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or Intern ID..."
              className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div className="bg-white border border-[#E9E7E0] rounded-2xl overflow-hidden shadow-sm">
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-[#1B1934]">
                  Intern Directory
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Manage your organization's member records.
                </p>
              </div>
              <span className="bg-[#F6F3EC] text-[#1B1934] px-4 py-2 rounded-lg text-xs font-bold">
                {filteredInterns.length} Records
              </span>
            </div>

            {filteredInterns.length === 0 ? (
              <div className="p-16 text-center">
                <Users size={40} className="mx-auto text-gray-300" />
                <h3 className="font-bold text-[#1B1934] mt-4">
                  No Members Found
                </h3>
                <p className="text-sm text-gray-500 mt-2">
                  Try searching with another keyword.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead>
                    <tr className="bg-[#F6F3EC] border-y border-[#EFEEE9]">
                      {[
                        "#",
                        "Intern ID",
                        "Name",
                        "College",
                        "Joining Date",
                        "Status",
                        "Actions",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-6 py-5 text-sm font-bold text-[#1B1934]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInterns.map((intern, index) => (
                      <tr
                        key={intern._id}
                        className="border-b border-gray-100 hover:bg-[#FAF9F6] transition"
                      >
                        <td className="px-6 py-5 text-sm text-gray-500">
                          {index + 1}
                        </td>
                        <td className="px-6 py-5 text-sm font-semibold text-gray-600">
                          {intern.internId}
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#1B1934] text-white flex items-center justify-center font-bold">
                              {intern.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#1B1934]">
                                {intern.name}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                {intern.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-sm text-gray-500 max-w-[230px]">
                          {intern.college}
                        </td>
                        <td className="px-6 py-5 text-sm text-gray-500 whitespace-nowrap">
                          {intern.joiningDate}
                        </td>
                        <td className="px-6 py-5">
                          <StatusBadge status={intern.status} />
                        </td>
                        <td className="px-6 py-5 text-center">
                          <button
                            onClick={() => {
                              setSelectedIntern(intern);
                              setActiveTab("overview");
                            }}
                            className="inline-flex items-center gap-2 bg-[#1B1934] text-white px-4 py-2.5 rounded-lg text-xs font-bold hover:bg-orange-500 transition"
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-gray-400 pb-4">
            A2 Technologies · Admin Management Portal
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-[#F6F3EC]">
      <div className="max-w-[1450px] mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-orange-500 text-xs font-bold uppercase tracking-widest mb-2">
              <Sparkles size={15} />
              A2 Technologies
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1B1934]">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              Welcome back! Here's your workforce overview.
            </p>
          </div>
        </div>

        {/* CATEGORY CARDS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {categories.map((category) => {
            const Icon = category.icon;
            const count = mockInterns.filter(
              (intern) => intern.category === category.id,
            ).length;

            return (
              <button
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.id);
                  setSearch("");
                  setStatusFilter("All");
                  setDepartmentFilter("All");
                }}
                className="group bg-white text-left border border-[#E9E7E0] rounded-2xl p-5 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/5 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`w-12 h-12 rounded-xl ${category.bg} flex items-center justify-center`}
                  >
                    <Icon size={23} className={category.color} />
                  </div>
                  <span className="text-xs text-gray-300 font-bold">
                    {category.number}
                  </span>
                </div>
                <div className="mt-6">
                  <p className="text-3xl font-bold text-[#1B1934]">
                    {count.toString().padStart(2, "0")}
                  </p>
                  <h3 className="font-bold text-[#1B1934] mt-2">
                    {category.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {category.subtitle}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-gray-100 mt-5 pt-4">
                  <span className="text-xs font-semibold text-gray-500">
                    View Members
                  </span>
                  <ChevronRight
                    size={17}
                    className="text-gray-400 group-hover:text-orange-500 group-hover:translate-x-1 transition"
                  />
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-gray-400 pb-3">
          A2 Technologies · Admin Management Portal
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;
