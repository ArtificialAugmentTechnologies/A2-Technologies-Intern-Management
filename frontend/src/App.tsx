import Login from "./components/Login";
import { Provider } from "react-redux";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router";

import { store } from "./components/store/store";
import DashboardLayout from "./components/DashboardLayout";
import Profile from "./components/Profile";
import ScrollToTop from "./components/ScrollToTop";
import CourseDetails from "./components/learning-components/CourseDetails";
import AddCourse from "./components/learning-components/AddCourse";
import ManageInterns from "./components/ManageInterns";
import AddIntern from "./components/AddIntern";
import { Toaster } from "react-hot-toast";
import DailyLearningPlan from "./components/learning-components/DailyLearningPlan";
import AdminDailyTaskReview from "./components/learning-components/AdminLearningSubmissions";
import AssignLearningTask from "./components/learning-components/AssignLearningTask";
import ManageMockInterview from "./components/learning-components/ManageMockInterview";
import ManageProjects from "./components/projects/MyProjects";
import AdminProjectSubmissions from "./components/projects/AdminProjectSubmissions";
import AssignProject from "./components/projects/AssignProject";
import GenerateAttendanceOTP from "./components/GenerateAttendanceOTP";
import MyAttendance from "./components/MyAttendance";
import AdminDashboard from "./components/AdminDashboard";

const RootLayout = () => {
  return (
    <>
      <Toaster position="top-right" />
      <ScrollToTop />
      <Outlet />
    </>
  );
};

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/",
        element: <DashboardLayout />,
        children: [
          {
            element: <Profile />,
          },
          {
            path: "profile",
            element: <Profile />,
          },
          {
            path: "learning",
            element: <DailyLearningPlan />,
          },
          {
            path: "learning/:courseId",
            element: <CourseDetails />,
          },
          {
            path: "add-course",
            element: <AddCourse />,
          },
          {
            path: "manage-interns",
            element: <ManageInterns />,
          },
          {
            path: "add-intern",
            element: <AddIntern />,
          },
          {
            path: "manage-learning",
            element: <AdminDailyTaskReview />,
          },
          {
            path: "add-task",
            element: <AssignLearningTask />,
          },
          {
            path: "mock-interview",
            element: <ManageMockInterview />,
          },
          {
            path: "project",
            element: <ManageProjects />,
          },
          {
            path: "manage-project",
            element: <AdminProjectSubmissions />,
          },
          {
            path: "assign-project",
            element: <AssignProject />,
          },
          {
            path: "/generate-attendence",
            element: <GenerateAttendanceOTP />,
          },
          {
            path: "/attendance",
            element: <MyAttendance />,
          },
          {
            path: "/admin-dashboard",
            element: <AdminDashboard />,
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}
