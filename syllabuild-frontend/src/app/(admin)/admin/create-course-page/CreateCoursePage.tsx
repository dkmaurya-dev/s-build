"use client";
import {
  Box,
  Button,
  LinearProgress,
  MenuItem,
  TextField,
} from "@mui/material";
import { useFormik } from "formik";
import React, { useEffect } from "react";
import * as Yup from "yup";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { getMail, courseDetails } from "@/redux/courseSlice";
// import languageData from "../../../data/language.json";


import { createCourse, updateCourse } from "@/services/api/course";
import Swal from "sweetalert2";
import { toast } from "react-toastify";

const validationSchema = Yup.object().shape({
  topic: Yup.string()
    .transform(
      (value: string) =>
        value
          .trim() // Trim whitespace
          .replace(/[^a-zA-Z0-9 ]/g, "") // Remove non-alphanumeric characters (except space)
          .replace(/\s+/g, " ") // Replace multiple spaces with one
    )
    .required("Course topic is required")
    .min(5, "Course topic must be at least 5 characters"),

  skills: Yup.string().required("Skill development is required"),
  degree: Yup.string().required("Education degree is required"),
  allocated_time: Yup.number()
    .required("Allocated time is required")
    .typeError("Must be a number")
    .min(5, "Allocated time must be at least 5 hours")
    .max(200, "Allocated time cannot exceed 200 hours"),
  mode_of_delivery: Yup.string().required("Mode of delivery is required"),
  tone: Yup.string().required("Tone is required"),
  language: Yup.string().required("Language is required"),
  no_of_modules: Yup.number()
    .required("Number of modules is required")
    .typeError("Must be a number")
    .min(5, "Minimum 5 modules are required")
    .max(15, "Maximum 15 modules are allowed"),
  taxonomy: Yup.string().required("Content Outcomes is required"),
  outline: Yup.string().required("Content Outline is required"),
  learning_approach: Yup.string().required("Learning Approach is required"),
  weblinks: Yup.string()
    .nullable()
    .transform((value, originalValue) => (originalValue === "" ? null : value))
    .test(
      "is-valid-multiple-urls",
      "Enter valid comma-separated URLs",
      (value) => {
        if (!value) return true; // allow null or empty

        const urls = value.split(",").map((url) => url.trim());
        const urlRegex =
          /^(https?:\/\/)?([\w\-]+(\.[\w\-]+)+)(:[0-9]+)?(\/[\w\-._~:/?#[\]@!$&'()*+,;=]*)?$/i;

        return urls.every((url) => urlRegex.test(url));
      }
    ),
  user_id: Yup.string().optional(),
});

const CreateCoursePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const courses = useAppSelector((state) => state.course.courseDetail);
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");
  const canvasData = localStorage.getItem("canvas_data");
  const userDta = JSON.parse(canvasData || "{}");
  const email = getMail();
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    if (courseId) {
      dispatch(courseDetails(courseId));
    }
  }, [dispatch, courseId]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      allocated_time: courses?.allocated_time || "10",
      topic: courses?.topic || "",
      degree: courses?.degree || "bachelor",
      language: courses?.language || "English",
      mode_of_delivery: courses?.mode_of_delivery || "asynchronous",
      skills: courses?.skills || "foundational",
      tone: courses?.tone || "formal",
      weblinks: courses?.weblinks || "",
      no_of_modules: courses?.no_of_modules || 8,
      taxonomy: courses?.taxonomy || "bloom",
      outline: courses?.outline || "inquiry",
      learning_approach: courses?.learning_approach || "design",
      user_id: userDta?.custom_canvas_user_id ?? "",
    },
    validationSchema,
    onSubmit: async (values, formikHelpers) => {
      const { resetForm } = formikHelpers;
      setLoading(true);

      try {
        const newData = {
          ...values,
          email: email.email,
          no_of_modules: Number(values.no_of_modules),
          allocated_time: values.allocated_time.toString(),
        };

        const result = courseId
          ? await updateCourse(courseId, newData)
          : await createCourse(newData);

        if (result.status === 200 || result.status === 201) {
          toast.success(result.message || "Course created successfully");
          resetForm();
          router.push(`/admin/course-description?courseId=${result.data?.course_id}`);
        } else {
          toast.error(result.message || "Something went wrong");
        }
      } catch (error: any) {
        console.error(error);
        toast.error(error?.response?.data?.message || "Failed to process course request");
      } finally {
        setLoading(false);
      }
    },
  });

  if (courseId && !courses?.topic) {
    return (
      <Box p={8}>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-cyan-200 via-white to-cyan-100 p-4 sm:p-8 md:p-12">
      <div className="relative w-full h-full">
        {/* Background Image */}
        <Image
          src="/images/Syllabuild-BG.png"
          alt="form bg"
          width={100}
          height={100}
          className="absolute inset-0 w-full h-full object-cover opacity-100 rounded-2xl"
        />

        {/* Form Container */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 md:px-16 lg:px-24 py-6 sm:py-10 md:py-14">
          <form
            onSubmit={formik.handleSubmit}
            className="rounded-2xl bg-white/70 backdrop-blur-md p-4 sm:p-6 md:p-8 flex flex-col w-full gap-6"
          >
            {/* Course Topic */}
            <TextField
              label="Course Topic"
              name="topic"
              value={formik.values.topic}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.topic && Boolean(formik.errors.topic)}
              helperText={formik.touched.topic && formik.errors.topic}
              className="bg-white rounded-lg h-14 w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            />


            {/* Degree */}
            <TextField
              select
              label="Degree in Education"
              name="degree"
              value={formik.values.degree}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.degree && Boolean(formik.errors.degree)}
              helperText={formik.touched.degree && formik.errors.degree}
              className="bg-white rounded-lg w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            >
              <MenuItem value="bachelor">Bachelor&apos;s</MenuItem>
              <MenuItem value="master">Master&apos;s</MenuItem>
              <MenuItem value="doctoral">Doctoral</MenuItem>
              <MenuItem value="senior_high_school">Senior High School</MenuItem>
            </TextField>

            {/* Mode of Delivery */}
            <TextField
              select
              label="Mode of Delivery"
              name="mode_of_delivery"
              value={formik.values.mode_of_delivery}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.mode_of_delivery &&
                Boolean(formik.errors.mode_of_delivery)
              }
              helperText={
                formik.touched.mode_of_delivery && formik.errors.mode_of_delivery
              }
              className="bg-white rounded-lg w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            >
              <MenuItem value="asynchronous">Asynchronous</MenuItem>
              <MenuItem value="synchronous">Synchronous</MenuItem>
              <MenuItem value="face_to_face">Face to Face</MenuItem>
            </TextField>

            {/* Language */}
            <TextField
              select
              label="Language"
              name="language"
              value={formik.values.language}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.language && Boolean(formik.errors.language)}
              helperText={formik.touched.language && formik.errors.language}
              className="bg-white rounded-lg w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            >
              {/* {languageData.topLanguages.map((lang) => (
                <MenuItem key={lang.value} value={lang.value}>
                  {lang.label}
                </MenuItem>
              ))} */}
              <MenuItem value="English">
                English
              </MenuItem>
            </TextField>

            {/* Skills */}
            <TextField
              select
              label="Skill Development"
              name="skills"
              value={formik.values.skills}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.skills && Boolean(formik.errors.skills)}
              helperText={formik.touched.skills && formik.errors.skills}
              className="bg-white rounded-lg w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            >
              <MenuItem value="foundational">Foundational Level</MenuItem>
              <MenuItem value="proficient">Proficient Level</MenuItem>
              <MenuItem value="expert">Expert Level</MenuItem>
            </TextField>

            {/* Allocated Time */}
            <TextField
              type="number"
              label="Allocated Time (in hours)"
              name="allocated_time"
              value={formik.values.allocated_time}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.allocated_time &&
                Boolean(formik.errors.allocated_time)
              }
              helperText={
                formik.touched.allocated_time && formik.errors.allocated_time
              }
              className="bg-white rounded-lg h-14 w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            />

            {/* Tone */}
            <TextField
              select
              label="Tone"
              name="tone"
              value={formik.values.tone}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.tone && Boolean(formik.errors.tone)}
              helperText={formik.touched.tone && formik.errors.tone}
              className="bg-white rounded-lg w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            >
              <MenuItem value="formal">Formal</MenuItem>
              <MenuItem value="informal">Informal</MenuItem>
              <MenuItem value="descriptive">Descriptive</MenuItem>
              <MenuItem value="didactic">Didactic</MenuItem>
            </TextField>

            {/* Weblink */}
            <TextField
              label="Weblink Source (URL)"
              name="weblinks"
              value={formik.values.weblinks}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.weblinks && Boolean(formik.errors.weblinks)}
              helperText={formik.touched.weblinks && formik.errors.weblinks}
              className="bg-white rounded-lg h-14 w-full"
              slotProps={{
                inputLabel: { shrink: true },
              }}
              sx={{
                "& .MuiInputLabel-root": {
                  pt: "14px",
                  color: "black",
                  fontSize: "16px",
                },
                "& .MuiOutlinedInput-root": {
                  "& fieldset": {
                    top: 0,              // move border to top
                  },
                  "& legend": {
                    display: "none",     // hide the cutout gap
                  },
                },
              }}
            />

            {/* CREATE button */}
            <div className="relative flex justify-end pt-4">
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                className="!bg-white !text-teal-600 !text-lg sm:!text-xl px-4 sm:px-6 py-2 sm:py-3 rounded-lg shadow-md disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <span className="size-4 border-2 border-teal-600/30 border-t-teal-600 rounded-full animate-spin mr-2" />
                    CREATING...
                  </>
                ) : (
                  <>
                    <AutoAwesomeIcon className="text-teal-600 mr-2" />
                    {courseId ? "UPDATE" : "CREATE"}
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );

};

export default CreateCoursePage;
