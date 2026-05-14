import { roboto } from "@/util/font";
import React from "react";
import localFont from 'next/font/local';

const helveticaBold = localFont({
  src: '../../../../../public/fonts/Helvetica-Bold.ttf',
  weight: '400',
  style: 'normal',
  display: 'swap',
});
const SyllabuildBenefits: React.FC = () => {
  return (
    <div className="min-h-screen p-8 bg-gradient-to-b from-cyan-200 to-white">
      <div className="max-w-4xl mx-auto py-12">
        {/* Title Section */}
        <header className={`${helveticaBold.className} text-center mb-12`}  >
          <h1 className="text-4xl font-extrabold text-[#07328e] mb-2">
          Frequently Asked Questions

          </h1>
          <h2 className="text-2xl font-semibold text-[#da4a26]">
          Benefits for Teachers
          </h2>
        </header>

        {/* Content Box */}
        <div className={`bg-opacity-70 p-8 rounded-lg ${roboto.className}`}>
          {/* Features & Benefits Section */}
          <section className="mb-10">
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              What are Syllabuild AI&apos;s main features, and how can it benefit educators?
            </h3>
            <p className="mb-6">
              Syllabuild AI was developed by a team of Instructional Designers and Subject Matter Experts who understand the unique needs of Higher Education instructors when it comes to learning resources. With this tool, educators can:
            </p>
            <ul className="list-inside list-[lower-alpha] space-y-2 pl-4 marker:font-bold">

              <li>Customize course modules based on their teaching pedagogy and preferred learning approach.</li>
              <li>Align content with their syllabus to ensure compliance with institutional requirements.</li>
              <li>Generate content in minutes, reducing preparation time.</li>
              <li>Focus more on teaching and student development since Syllabuild AI streamlines the creation of course materials.</li>
              <li>By leveraging Syllabuild AI, instructors can dedicate more time to strengthening students’ skills and competencies while relying on well-structured, curriculum-aligned resources.</li>
            </ul>
          </section>

          <hr className="border-t border-gray-300 my-8" />

          {/* Teachers Section */}
          <section className="mb-10">
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              Can Syllabuild AI replace teachers?
            </h3>
            <p className="mb-4">
              No. Syllabuild AI is not designed to replace educators. Instead, it serves as an AI-assisted tool that supports teachers in generating course modules efficiently. The content it produces still requires the expert judgment, contextualization, and intervention of educators to ensure alignment with specific course requirements and the needs of their students.
            </p>
            <p>
              Educators remain at the heart of the teaching and learning process. Syllabuild AI simply helps them save time and focus more on delivering meaningful instruction.
            </p>
          </section>

          <hr className="border-t border-gray-300 my-8" />

          {/* Resources Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              Can Syllabuild AI replace existing learning resources?
            </h3>
            <p className="mb-4">
              No. Syllabuild AI is an AI-assisted tool designed to support, not replace, existing learning resources such as textbooks and instructional materials. While some countries recognize AI-assisted works for copyright purposes, the Philippines and many other Asian countries do not yet have a national policy governing the use of artificial intelligence in the publishing industry.
            </p>
            <p>
              Syllabuild AI exists to assist educators by streamlining content creation and reducing administrative tasks. Traditional resources such as textbooks, faculty-designed modules, and other references remain essential and irreplaceable in higher education.
            </p>
          </section>
        </div>

       
      </div>
    </div>
  );
};

export default SyllabuildBenefits;
