"use client";

import React, { useState, useEffect } from "react";
import { Box, Button, Card, CardContent } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useRouter, useSearchParams } from "next/navigation";
import SearchAndSelect from "@/app/components/shared/SearchAndSelect";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { courseDetails } from "@/redux/courseSlice";
import { varela } from "@/util/font";
import { toast } from 'react-toastify';
import { generateAICourseContent, updateCourse } from "@/services/api/course";

const CourseContentSection: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");
  const dispatch = useAppDispatch();
  const coursesDetail = useAppSelector((state) => state.course.courseDetail);
  const [taxonomy, setTaxonomy] = useState<string>(
    coursesDetail?.taxonomy || "bloom"
  );
  const [contentDescription, setContentDescription] = useState(
    coursesDetail?.content_description || ""
  );
  const [outcomeDescription, setOutcomeDescription] = useState(
    coursesDetail?.content_outcomes || ""
  );
  const [error, setError] = useState<string | null>(null);
  const [loadingType, setLoadingType] = useState<
    null | "content_description" | "content_outcomes"
  >(null);

  const generateAI = async (
    type: "content_description" | "content_outcomes"
  ) => {
    if (!courseId) {
      toast.error("Course ID is missing");
      return;
    }
    setLoadingType(type);
    try {
      const result = await generateAICourseContent(courseId, type, type === "content_outcomes" ? taxonomy : undefined);
      
      if (result.status === 200) {
        if (type === "content_description") {
          setContentDescription(result?.data?.content_description || "");
        } else {
          setOutcomeDescription(result?.data?.content_outcomes || "");
        }
        localStorage.setItem("course", JSON.stringify(result?.data));
        toast.success(`${type.replace('_', ' ').charAt(0).toUpperCase() + type.replace('_', ' ').slice(1)} generated successfully`);
      } else {
        toast.error(result.message || "Failed to generate AI content");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Something went wrong during AI generation");
    } finally {
      setLoadingType(null);
    }
  };

  const saveAndProceed = async () => {
    if (!courseId) {
      toast.error("Course ID is missing");
      return;
    }
    if (contentDescription && outcomeDescription && taxonomy) {
      try {
        const payload = {
          content_description: contentDescription,
          content_outcomes: outcomeDescription,
          taxonomy,
        };
        const result = await updateCourse(courseId, payload, "2");

        if (result.status === 200) {
          localStorage.setItem("course", JSON.stringify(result?.data));
          toast.success("Course details saved successfully");
          router.push(`/admin/course-outline?courseId=${result.data?.course_id}`);
        } else {
          toast.error(result.message || "Failed to save course details");
        }
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Save failed");
      }
    } else {
      setError("Please fill in all the fields");
    }
  };
  useEffect(() => {
    if (courseId) {
      dispatch(courseDetails(courseId));
    }
  }, [dispatch, courseId]);

  useEffect(() => {
    if (coursesDetail) {
      setContentDescription(coursesDetail?.content_description || "");
      setOutcomeDescription(coursesDetail?.content_outcomes || "");
      setTaxonomy(coursesDetail?.taxonomy || "bloom");
    }
  }, [coursesDetail]);

  return (
    <div className={``}>
      <div
        className={`min-h-screen px-8 py-6 bg-gradient-to-b from-cyan-200 via-cyan-100 to-white ${varela.className}`}
      >
        {/* Content Description */}
        <Card className="mb-4 shadow-md">
          <CardContent className="bg-[#115bbf] text-white text-lg font-semibold px-6 py-3">
            <p className={`${varela.className} text-white p-1 text-center text-xl`}>
              Content Description
            </p>
          </CardContent>
          <CardContent>
            <textarea
              rows={5}
              className="w-full p-2 border border-gray-300 rounded-md"
              value={contentDescription}
              onChange={(e) => {setContentDescription(e.target.value)
                setError(null);
              }}
            />
          </CardContent>
        </Card>

        <Box className="mb-6">
          <Button
            variant="outlined"
            startIcon={
              loadingType === "content_description" ? (
                <AutoAwesomeIcon className="animate-spin text-cyan-500" />
              ) : (
                <AutoAwesomeIcon />
              )
            }
            className={`!bg-white  border-2 border-cyan-500 text-black`}
            onClick={() => {
              generateAI("content_description");
              setError(null);

            }}
            disabled={loadingType === "content_description"}
          >
            CREATE
          </Button>
        </Box>

        {/* Content Outcomes */}
        <Card className="mb-4 shadow-md">
          <CardContent className="bg-[#4cb7ba]">
          <p className={`${varela.className} text-white p-1 text-center text-xl`}>
          Content Outcomes
            </p>
          </CardContent>
          <CardContent>
            <SearchAndSelect
              name="taxonomy"
              options={[
                { label: "Revised Bloom's Taxonomy", value: "bloom" },
                { label: "Solo Taxonomy", value: "solo" },
                { label: "Webb's Depth of Knowledge", value: "webb" },
              ]}
              value={taxonomy}
              setValue={(value) => setTaxonomy(value as string)}
              placeholder="Select Taxonomy"
              label="Content Outcomes"
            />
            <textarea
              rows={5}
              className="w-full p-2 mt-4 border border-gray-300 rounded-md"
              value={outcomeDescription}
              onChange={(e) => {setOutcomeDescription(e.target.value)
                setError(null);

              }}
            />
          </CardContent>
        </Card>

        <Box className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="outlined"
            startIcon={
              loadingType === "content_outcomes" ? (
                <AutoAwesomeIcon className="animate-spin !text-teal-600" />
              ) : (
                <AutoAwesomeIcon className="text-teal-600" />
              )
            }
            className="!bg-white border-2 border-cyan-500 !text-teal-600"
            onClick={() => {
              generateAI("content_outcomes");
              setError(null);

            }}
            disabled={loadingType === "content_outcomes"}
          >
            CREATE
          </Button>
          <div className="flex items-center gap-4">
            {error && <p className="text-red-500">{error}</p>}
            {!coursesDetail?.credits_deducted && (
              <Button
                variant="outlined"
                className="px-10 py-2 border-blue-700 border-2 !text-teal-600 bg-blue-50 hover:bg-blue-100 rounded-md"
                onClick={() =>
                  router.push(`/admin/create-course-page?courseId=${courseId}`)
                }
              >
                Previous
              </Button>
            )}
            <Button
              variant="outlined"
              className="px-10 py-2 border-blue-700 border-2  !text-teal-600 bg-blue-50 hover:bg-blue-100 rounded-md"
              onClick={saveAndProceed}
              disabled={loadingType!==null}
            >
              Next
            </Button>
          </div>
        </Box>

        {/* Navigation Buttons */}
        <Box className="flex justify-between">
         
          <div></div>
        </Box>
      </div>
    </div>
  );
};

export default CourseContentSection;
