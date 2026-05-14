"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { Box, Typography, Card, CardContent, Button } from "@mui/material";
import SearchAndSelect from "@/app/components/shared/SearchAndSelect";
import CustomInput from "@/app/components/shared/CustomInput";
import { useEffect, useMemo } from "react";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { courseDetails } from "@/redux/courseSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { varela } from "@/util/font";
import { toast } from 'react-toastify';
import { updateCourse } from "@/services/api/course";
import { useState } from "react";
import Swal from "sweetalert2";

interface CourseOutlineFormValues {
  outline: string;
  learning_approach: string;
  level_of_difficulty: string;
  type_of_assessment: string[] | string;
  no_of_modules: number | string;
  no_of_questions: number | string;
}

// Yup Validation Schema
const validationSchema = Yup.object({
  outline: Yup.string().required("Outline is required"),
  learning_approach: Yup.string().required("Learning approach is required"),
  level_of_difficulty: Yup.string().required("Difficulty level is required"),
  // type_of_assessment: Yup.array().min(1, "Select at least one assessment type"),
  type_of_assessment: Yup.string().required("Assessment type is required"),

  no_of_modules: Yup.number()
    .required("Number of modules is required")
    .min(1, "Must be at least 1"),
  no_of_questions: Yup.number()
    .required("Number of questions is required")
    .min(1, "Must be at least 1"),
});

const CreateCourseOutline = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");
  const dispatch = useAppDispatch();
  const coursesDetail = useAppSelector((state) => state.course.courseDetail);
  const [loading, setLoading] = useState(false);

  // Fetch course details
  useEffect(() => {
    if (courseId) dispatch(courseDetails(courseId));
  }, [dispatch, courseId]);

  // Memoize initial values after data loads
  const initialValues = useMemo(
    () => ({
      outline: coursesDetail?.outline || "",
      learning_approach: coursesDetail?.learning_approach || "",
      level_of_difficulty: coursesDetail?.level_of_difficulty || "",
      type_of_assessment: coursesDetail?.type_of_assessment
        ? coursesDetail?.type_of_assessment
          .split(",")
          .map((item) => item.trim())
        : [],
      no_of_modules: coursesDetail?.no_of_modules || "",
      no_of_questions: coursesDetail?.no_of_questions || "",
    }),
    [coursesDetail]
  );
  const handleSubmit = async (values: CourseOutlineFormValues) => {
    if (!courseId) {
      toast.error("Course ID is missing");
      return;
    }

    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "You are about to finalize the course creation. This will deduct 1 course credit.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2C3CC1",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, finalize it!",
    });

    if (confirmResult.isConfirmed) {
      setLoading(true);
      try {
        const payload = {
          ...values,
          type_of_assessment: Array.isArray(values.type_of_assessment)
            ? values.type_of_assessment.join(",")
            : values.type_of_assessment,
        };

        const result = await updateCourse(courseId, payload, "3");

        if (result.status === 200) {
          toast.success("Course finalized successfully");
          router.push(`/admin/library`);
        } else {
          toast.error(result.message || "Finalization failed");
        }
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Something went wrong during finalization");
      } finally {
        setLoading(false);
      }
    }
  };
  return (
    <Box className="min-h-[89vh] bg-gradient-to-b from-cyan-200 via-cyan-200 to-white px-16 py-6 sm:px-6 lg:px-24">
      <Typography
        variant="h5"
        className="text-center font-bold mb-8"
      ></Typography>

      <Formik
        initialValues={initialValues}
        enableReinitialize={true}
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
      >
        {({ values, setFieldValue, errors, touched }) => (
          <Form>
            <Card className="shadow-md mb-6 ">
              <CardContent className="bg-[#2C3CC1] text-white rounded-t-md">
                <p className={`${varela.className} text-white p-1 text-center text-2xl`}>                  Create a Course
                </p>
              </CardContent>
              <CardContent>
                <div className="flex flex-wrap gap-4 w-full">
                  {/* Outline */}
                  <div className="w-full md:w-[48%]">
                    <SearchAndSelect
                      name="outline"
                      label="Content Outline"
                      placeholder="Content Outline"
                      options={[
                        { label: "Inquiry-based", value: "inquiry" },
                        { label: "ADDIE Model", value: "addie" },
                        { label: "Modular Design", value: "modular" },
                      ]}
                      formik={{
                        values,
                        setFieldValue,
                        errors,
                      }}
                    />
                  </div>

                  {/* Learning Approach */}
                  <div className="w-full md:w-[48%]">
                    <SearchAndSelect
                      name="learning_approach"
                      label="Learning Approach"
                      placeholder="Learning Approach"
                      value={values.learning_approach}
                      options={[
                        { label: "Design Thinking Process", value: "design" },
                        { label: "Project-based Approach", value: "project" },
                        {
                          label: "Competency-based Approach",
                          value: "competency",
                        },
                        { label: "21st century learning", value: "21century" },
                        {
                          label: "Interdisciplinary Approach",
                          value: "interdisciplinary",
                        },
                      ]}
                      formik={{
                        values,
                        setFieldValue,
                        errors,
                      }}
                    />
                  </div>

                  {/* Assessment Type (multiple) */}
                  <div className="w-full md:w-[48%]">
                    <SearchAndSelect
                      name="type_of_assessment"
                      label="Type of Assessment"
                      placeholder="Select Assessments"
                      // multiple
                      value={values.type_of_assessment}
                      options={[
                        { label: "Multiple Choice Questions", value: "mcq" },
                        {
                          label: "Fill-in-the-Blanks",
                          value: "fill-in-the-blanks",
                        },
                        { label: "True/False", value: "true-false" },
                        { label: "Short Essay", value: "short-essay" },
                      ]}
                      formik={{
                        values,
                        setFieldValue,
                        errors,
                      }}
                    />
                  </div>

                  {/* Questions */}
                  <div className="w-full md:w-[48%]">
                    <CustomInput
                      name="no_of_questions"
                      label="No of Questions"
                      placeholder="No of Questions"
                      value={values.no_of_questions}
                      onChange={(e) =>
                        setFieldValue("no_of_questions", e.target.value)
                      }
                      error={
                        touched.no_of_questions &&
                        Boolean(errors.no_of_questions)
                      }
                      helperText={
                        touched.no_of_questions && errors.no_of_questions
                      }
                    />
                  </div>
                  {/* Difficulty */}
                  <div className="w-full md:w-[48%]">
                    <SearchAndSelect
                      name="level_of_difficulty"
                      label="Level of Difficulty"
                      placeholder="Level of Difficulty"
                      value={values.level_of_difficulty}
                      options={[
                        { label: "Easy", value: "easy" },
                        { label: "Average", value: "average" },
                        { label: "Difficult", value: "difficult" },
                      ]}
                      formik={{
                        values,
                        setFieldValue,
                        errors,
                      }}
                    />
                  </div>
                  {/* Modules */}
                  <div className="w-full md:w-[48%]">
                    <CustomInput
                      name="no_of_modules"
                      label="No of Modules"
                      placeholder="No of Modules"
                      value={values.no_of_modules}
                      onChange={(e) =>
                        setFieldValue("no_of_modules", e.target.value)
                      }
                      error={
                        touched.no_of_modules && Boolean(errors.no_of_modules)
                      }
                      helperText={touched.no_of_modules && errors.no_of_modules}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Buttons */}
            <Box className="flex justify-between mt-4">
              <Button
                variant="outlined"
                className="rounded-xl border-2 border-blue-800 px-10  !text-teal-600 !bg-white hover:bg-blue-100"
                onClick={() =>
                  router.push(`/admin/course-description?courseId=${courseId}`)
                }
              >
                Previous
              </Button>
              <Button
                type="submit"
                variant="outlined"
                disabled={loading}
                startIcon={
                  loading ? (
                    <span className="size-4 border-2 border-teal-600/30 border-t-teal-600 rounded-full animate-spin mr-2" />
                  ) : (
                    <AutoAwesomeIcon className="text-teal-600" />
                  )
                }
                className="rounded-xl border-2 border-blue-800 px-10  !text-teal-600 !bg-white hover:bg-blue-100 disabled:opacity-70"
              >
                {loading ? "FINALIZING..." : "CREATE"}
              </Button>
            </Box>
          </Form>
        )}
      </Formik>
    </Box>
  );
};

export default CreateCourseOutline;
