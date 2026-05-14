import { Suspense } from "react";
import CourseContentSection from "./CourseDescriptionForm";

export default function CourseDescriptionPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CourseContentSection />
    </Suspense>
  );
}
