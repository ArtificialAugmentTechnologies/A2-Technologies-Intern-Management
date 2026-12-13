import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { logoutUser } from "../store/userSlice";

const BASE_URL = import.meta.env.VITE_BASE_URL;

const ProtectedRoute = () => {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.user.user);

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const response = await axios.get(`${BASE_URL}/checkAuth`, {
          withCredentials: true,
        });

        if (response.data.success) {
          setAuthenticated(true);
        } else {
          dispatch(logoutUser());
          setAuthenticated(false);
        }
      } catch (error) {
        dispatch(logoutUser());
        setAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    verifyAuth();
  }, [dispatch]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-orange-500" />
      </div>
    );
  }

  if (!authenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
