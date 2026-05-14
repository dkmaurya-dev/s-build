"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Checkbox,
  Button,
  Typography,
  LinearProgress,
} from "@mui/material";
import { useRouter, useSearchParams } from "next/navigation";

interface CourseModule {
  id: string;
  estimated_time: string;
  subtopics: string;
  module: string;
}

export default function CourseContentTable() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ✅ Stable memoized value to avoid infinite render issues
  const courseId = useMemo(() => searchParams.get("courseId"), [searchParams]);

  const [courseContent, setCourseContent] = useState<CourseModule[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // ✅ Memoize fetch function to satisfy useEffect deps without infinite loop
  const fetchCourseModules = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_API_URL}course/course-modules/${courseId}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        }
      );
      const result = await response.json();
      console.log(result, "responseresponse==List");
      setCourseContent(result.data);

      if (Array.isArray(result?.data)) {
        setCourseContent(result.data);
      }
    } catch (error) {
      console.error("Fetch course modules failed:", error);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourseModules();
  }, [fetchCourseModules]); // ✅ no infinite loop now

  if (loading) return <LinearProgress />;

  return (
    <div className="p-4 bg-gray-100 min-h-screen">
      <Typography variant="h5" align="center" className="font-bold mb-4">
        Create a Course
      </Typography>

      <TableContainer component={Paper} elevation={3}>
        <Table>
          <TableHead>
            <TableRow className="bg-[#4FA6B9] text-white">
              <TableCell className="border-white" sx={{ color: "white" }}>
                Select
              </TableCell>
              <TableCell className="border-white" sx={{ color: "white" }}>
                Alloted Time
              </TableCell>
              <TableCell className="border-white" sx={{ color: "white" }}>
                Modules
              </TableCell>
              <TableCell className="border-white" sx={{ color: "white" }}>
                Sub Topics <br />
                {/* <span className="text-sm font-normal">
                  (At the end of the course, the students must be able to:)
                </span> */}
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {courseContent.map((item, idx) => (
              <TableRow
                key={item.id || idx}
                className={idx % 2 === 0 ? "bg-cyan-200" : "bg-cyan-300"}
              >
                <TableCell className="border-r border-white">
                  <Checkbox color="primary" />
                </TableCell>
                <TableCell className="border-r border-white">
                  {item.estimated_time}
                </TableCell>
                <TableCell className="border-r border-white">
                  {item.module}
                </TableCell>
                <TableCell className="border-r border-white">
                  {item.subtopics}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <div className="flex justify mt-6">
        <Button
          variant="outlined"
          className="text-black border-2 border-blue-800 px-8 py-2 rounded-md shadow hover:shadow-lg"
          onClick={() => router.push(`/course-outline?courseId=${courseId}`)}
        >
          Previous
        </Button>
      </div>

      <div className="flex justify-end mt-6">
        <Button
          variant="outlined"
          className="text-black border-2 border-blue-800 px-8 py-2 rounded-md shadow hover:shadow-lg"
        >
          Submit
        </Button>
      </div>
    </div>
  );
}
