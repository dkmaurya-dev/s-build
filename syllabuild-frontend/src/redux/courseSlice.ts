// src/redux/courseSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import swal from "sweetalert";
// Type for the course data
export interface Course {
  allocated_time: string;
  content_description: string;
  content_objectives: string;
  taxonomy: string;
  outline: string;
  content_summary: string;
  course_id: string;
  course_imscc_url: string;
  course_step: string;
  created_at: string;
  degree: string;
  email: string;
  language: string;
  learning_approach: string;
  mode_of_delivery: string;
  no_of_modules: string;
  skills: string;
  status: string;
  task_id: string;
  tone: string;
  topic: string;
  weblinks: Record<string, string>; // fixed from {} to proper typing
}

interface CourseDetail {
  course_id: string;
  topic: string;
  email: string;
  status: string;
  course_imscc_url: string | null;
  task_id: string | null;
  skills: string;
  degree: string;
  allocated_time: string;
  language: string;
  mode_of_delivery: string;
  tone: string;
  course_step: number;
  no_of_modules: number | null;
  no_of_questions: number | null;
  content_description: string;
  taxonomy: string;
  content_objectives: string | null;
  content_summary: string | null;
  content_outcomes: string | null;
  outline: string | null;
  learning_approach: string | null;
  level_of_difficulty: string | null;
  type_of_assessment: string | null;
  weblinks: string;
  created_at: string;
  markdown_content: string | null;
  course_content: string | null;
}

export interface courseTOC {
  course_id: string;
  course_content: string;
  created_at: string;
  error: string | null;
  status: string;
  level?: number;
  title?: string;
  slug?: string;
  path?: string;
  content?: string;
  children?: Course[];
}

interface CourseState {
  courses: Course[];
  courseDetail: CourseDetail | null; // ✅ Add this line
  courseTOC: courseTOC | null; // ✅ Add this line
  status: "idle" | "loading" | "succeeded" | "failed";
  listStatus: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

// Initial state
const initialState: CourseState = {
  courses: [],
  courseDetail: null, // ✅ Initialize it
  courseTOC: null, // ✅ Initialize it
  status: "idle",
  listStatus: "idle",
  error: null,
};
export interface Courses {
  searchTerm?: string;
  course_status: "Ready" | "Processing" | "Pending" | "Failed" | "Deleted" | "Published" | "Unpublished";
  limit?: number;
  offset?: number;
}
export const getMail = () => {
  // const canvasData = localStorage.getItem("canvas_data");
  const userId = localStorage.getItem("user_id");
  const emailAuthMeJson = localStorage.getItem("user");
  const emailAuthMe = JSON.parse(emailAuthMeJson || "{}");
  // const userDta = JSON.parse(canvasData || "{}");
  // const email =
  //   userDta && userDta?.custom_email
  //     ? userDta?.custom_email
  //     : userDta && userDta?.custom_canvas_user_login_id
  //       ? userDta.custom_canvas_user_login_id
  //       : userDta && userDta?.custom_canvas_user_id
  //         ? userDta.custom_canvas_user_id
  //         : localStorage.getItem("email");
  return { email: emailAuthMe.email, userId: userId || "" };
};
// Async thunk for fetching courses
export const fetchCourses = createAsyncThunk<Course[], Courses>(
  "course/fetchCourses",
  async (data: Courses) => {
    const limit = data.limit || 10;
    const offset = data.offset || 0;
    const token = localStorage.getItem("token");

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/list?search=${data.searchTerm ?? ""}&course_status=${data.course_status}&limit=${limit}&offset=${offset}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch courses");
    }

    const result = await response.json();

    if (result.redirect_url) {
      window.location.href = result.redirect_url;
    }
    return result.data || [];
  }
);

// Delete a single course by ID
export const deleteCourse = createAsyncThunk<string, string>(
  "course/deleteCourse",
  async (courseId: string, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/delete/${courseId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete course");
      }

      const result = await response.json();
      console.log(result, "delete-course");

      // Return the deleted course ID to update state
      return courseId;
    } catch (error: unknown) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue("Unknown error");
    }
  }
);
interface courseDownload {
  courseId: string;
  topic: string;
  format?: string;
}
export const downloadImscc = createAsyncThunk<void, courseDownload>(
  "course/downloadImscc",
  async (data: courseDownload, { rejectWithValue }) => {
    try {
      const url = `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/download-imscc?course_id=${encodeURIComponent(
        data.courseId
      )}&file_type=${encodeURIComponent(data.format || "imscc")}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to download IMSCC file");
      }

      const blob = await response.blob();

      // Extract filename from content-disposition header
      const disposition = response.headers.get("content-disposition");
      let filename = data.topic
        ? data.topic.replaceAll(" ", "_") + "." + data.format
        : "download.imscc";
      if (disposition) {
        const filenameMatch = disposition.match(/filename="?(.+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }

      // Trigger browser download
      const link = document.createElement("a");
      const urlBlob = window.URL.createObjectURL(blob);
      link.href = urlBlob;
      link.download = filename;
      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(urlBlob);

      return;
    } catch (error: unknown) {
      if (error instanceof Error) {
        return rejectWithValue(error.message || "Unknown download error");
      }
      return rejectWithValue("Unknown download error");
    }
  }
);
interface importCourse {
  courseId: string;
  userId: number;
}
export const importCourse = createAsyncThunk<void, importCourse>(
  "course/importCourse",
  async (payload: importCourse, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/import-course?course_id=${payload.courseId}&user_id=${payload.userId}`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to import course");
      }

      const result = await response.json();
      console.log(result, "import-course");
      if (result.status == 200) {
        swal("Imported!", "Your course has been imported!", "success");
      } else {
        swal("Failed!", "Your course has been failed to import!", "error");
      }
      //  return result;
      // Return the deleted course ID to update state
    } catch (error: unknown) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue("Unknown error");
    }
  }
);

// Async thunk for fetching courses
export const courseDetails = createAsyncThunk<CourseDetail, string>(
  "course/courseDetails",
  async (courseId: string) => {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/get/${courseId}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch courses");
    }

    const result = await response.json();
    console.log(result, "course-detail");

    // Adjust according to actual API response structure
    return result.data || null; // fallback to empty array if no data
  }
);

export const courseDetailsById = createAsyncThunk<courseTOC, string>(
  "course/courseDetailsById",
  async (courseId: string) => {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/details/${courseId}`
    );
    if (!response.ok) {
      throw new Error("Failed to fetch course details");
    }
    const result = await response.json();
    // console.log(result, "course-detail-by-id");
    return result.data || null; // fallback to null if no data
  }
);
// Slice
const courseSlice = createSlice({
  name: "course",
  initialState,
  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.listStatus = "loading";
        state.error = null;
      })
      .addCase(
        fetchCourses.fulfilled,
        (state, action: PayloadAction<Course[]>) => {
          state.listStatus = "succeeded";
          state.courses = action.payload;
        }
      )
      .addCase(fetchCourses.rejected, (state, action) => {
        state.listStatus = "failed";
        state.error = action.error.message ?? "Something went wrong";
      })
      .addCase(deleteCourse.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(deleteCourse.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(deleteCourse.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Something went wrong";
      })
      .addCase(downloadImscc.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(downloadImscc.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(downloadImscc.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Something went wrong";
      })
      .addCase(courseDetails.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(
        courseDetails.fulfilled,
        (state, action: PayloadAction<CourseDetail>) => {
          state.status = "succeeded";
          state.courseDetail = action.payload;
        }
      )
      .addCase(courseDetails.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Something went wrong";
      })
      .addCase(courseDetailsById.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(
        courseDetailsById.fulfilled,
        (state, action: PayloadAction<courseTOC>) => {
          state.status = "succeeded";
          state.courseTOC = action.payload;
        }
      )
      .addCase(courseDetailsById.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Something went wrong";
      }).addCase(importCourse.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(importCourse.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(importCourse.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Something went wrong";
      });
  }
});

export default courseSlice.reducer;
