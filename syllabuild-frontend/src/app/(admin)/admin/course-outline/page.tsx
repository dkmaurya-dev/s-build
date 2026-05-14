// app/(layouts)/course-outline/page.tsx (Server Component)
import { Suspense } from "react";
import CreateCourseOutline from "./CourseOutlineForm";

export default function CourseOutlinePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CreateCourseOutline />
    </Suspense>
  );
}
