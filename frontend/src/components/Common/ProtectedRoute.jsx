import React from "react";
import {
  Navigate,
  useLocation,
} from "react-router-dom";
import { useAuth } from "../../AuthContext";

const ACTIVE_EXAM_KEY =
  "ai_proctoring_active_exam";

const ProtectedRoute = ({
  children,
  allowedRoles,
}) => {
  const { user, token } = useAuth();
  const location = useLocation();

  if (!user || !token) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to="/unauthorized"
        replace
      />
    );
  }

  // --------------------------------------------------
  // ACTIVE EXAM LOCK
  // --------------------------------------------------
  const activeExamRaw =
    sessionStorage.getItem(
      ACTIVE_EXAM_KEY
    );

  if (activeExamRaw) {
    let activeExam = null;

    try {
      activeExam =
        JSON.parse(activeExamRaw);
    } catch {
      sessionStorage.removeItem(
        ACTIVE_EXAM_KEY
      );
    }

    if (activeExam?.examId) {
      const currentPath =
        location.pathname;

      const examPathPrefix =
        `/student/exam/${activeExam.examId}`;

      // The student is allowed to remain
      // inside the active exam route.
      const isCurrentExam =
        currentPath === examPathPrefix ||
        currentPath.startsWith(
          `${examPathPrefix}/`
        );

      if (
        user.role === "student" &&
        !isCurrentExam
      ) {
        return (
          <Navigate
            to={examPathPrefix}
            replace
          />
        );
      }
    }
  }

  return children;
};

export default ProtectedRoute;