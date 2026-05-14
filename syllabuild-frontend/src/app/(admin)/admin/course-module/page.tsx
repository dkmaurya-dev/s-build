import { Suspense } from "react";
import CourseContentTable from "./CourseModuleList";

export default function CourseDescriptionPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CourseContentTable />
    </Suspense>
  );
}
