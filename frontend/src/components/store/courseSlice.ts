import { createSlice } from "@reduxjs/toolkit";

interface CourseTask {
  id: number;
  title: string;
}

interface CourseDay {
  id: number;
  title: string;
  tasks: CourseTask[];
}

interface CourseSprint {
  id: number;
  title: string;
  days: CourseDay[];
}

interface Course {
  _id?: string;
  title: string;
  description: string;
  category: string;
  duration: number;
  level: string;
  type: string;
  banner?: string;
  sprints: CourseSprint[];
}

interface CourseState {
  courses: Course[];
  selectedCourse: Course | null;
}

const initialState: CourseState = {
  courses: [],
  selectedCourse: null,
};

const courseSlice = createSlice({
  name: "course",
  initialState,

  reducers: {
    // Add new course
    addCourse: (state, action) => {
      state.courses.push(action.payload);
    },

    // Update course
    updateCourse: (state, action) => {
      const index = state.courses.findIndex(
        (course) => course._id === action.payload._id,
      );

      if (index !== -1) {
        state.courses[index] = {
          ...state.courses[index],
          ...action.payload,
        };
      }
    },

    // Delete course
    deleteCourse: (state, action) => {
      state.courses = state.courses.filter(
        (course) => course._id !== action.payload,
      );
    },

    // Store all courses
    setCourses: (state, action) => {
      state.courses = action.payload;
    },

    // Select particular course
    setSelectedCourse: (state, action) => {
      state.selectedCourse = action.payload;
    },

    // Clear selected course
    clearSelectedCourse: (state) => {
      state.selectedCourse = null;
    },

    // Clear all courses
    clearCourses: (state) => {
      state.courses = [];
      state.selectedCourse = null;
    },
  },
});

export const {
  addCourse,
  updateCourse,
  deleteCourse,
  setCourses,
  setSelectedCourse,
  clearSelectedCourse,
  clearCourses,
} = courseSlice.actions;

export default courseSlice.reducer;
