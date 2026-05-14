import React, { Suspense } from "react";
import CreateCoursePage from "./CreateCoursePage";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <CreateCoursePage />
    </Suspense>
  );
}

