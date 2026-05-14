
import { roboto } from "@/util/font";
import React from "react";
import localFont from 'next/font/local';

const helveticaBold = localFont({
  src: '../../../../../public/fonts/Helvetica-Bold.ttf',
  weight: '400',
  style: 'normal',
  display: 'swap',
});
const SyllabuildAccuracy: React.FC = () => {
  return (
    <div className="min-h-screen p-8 bg-gradient-to-b from-cyan-200 to-white">
      <div className="max-w-4xl mx-auto py-12">
        {/* Title Section */}
        <header className={`${helveticaBold.className} text-center mb-12`}  >
          <h1 className="text-4xl font-extrabold text-[#07328e] mb-2">
          Frequently Asked Questions
          </h1>
          <h2 className="text-2xl font-semibold text-[#da4a26]">
          Features of Syllabuild AI
        </h2>
        </header>

        {/* Content Box */}
        <div className={`bg-opacity-70 p-8 rounded-lg  space-y-10 ${roboto.className}`}>
          {/* Accuracy Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              How does Syllabuild AI ensure the accuracy of the content it generates?
            </h3>
            <p className="mb-4">
              Syllabuild AI was developed in close collaboration with Instructional Designers and Subject Matter Experts with extensive experience in teaching in Higher Education. Their expertise guided the design of the tool to address the real challenges faced by educators and ensure that the generated content is relevant, contextualized, and responsive to academic requirements.
            </p>
            <p>
              In addition, Syllabuild AI underwent rigorous quality assurance processes led by Instructional Designers and developers to uphold accuracy, coherence, and academic integrity. This ensures that the modules produced are of high quality and aligned with the standards of Higher Education institutions.
            </p>
          </section>

          {/* 21st Century Skills Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              How can Syllabuild AI ensure that the course modules embed 21st Century Skills? (Critical Thinking, Creativity, Collaboration, and Communication)
            </h3>
            <p className="mb-4">
              Syllabuild AI was designed using an instructional design framework that incorporates course outlines, learning approaches, and course outcomes aligned with the requirements of Higher Education. To support the integration of 21st Century Skills, the developers, guided by Instructional Designers, applied structured templates that ensure every generated module fosters these competencies.
            </p>
            <p className="mb-2">Each course module also includes supplementary materials to strengthen continuous learning, such as:</p>
            <ul className="list-disc list-inside pl-4 space-y-1 mb-4 marker:font-xl">
              <li>Additional reference resources</li>
              <li>Instructional videos from open sources</li>
              <li>Glossary of key terms</li>
              <li>Summative and formative assessments</li>
            </ul>
            <p>
              These features provide multiple opportunities to evaluate student learning, allowing educators to implement timely interventions and ensure that students develop critical 21st-century skills.
            </p>
          </section>

          {/* Editing Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              Can educators edit or revise the output of Syllabuild AI?
            </h3>
            <p>
              Yes. Educators can directly edit and refine the generated modules within Canvas LMS to better align with their teaching needs. Additionally, the development of a stand-alone version of Syllabuild AI is included in the roadmap, which will provide greater flexibility and accessibility for educators.
            </p>
          </section>

          {/* LLM Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              What is the LLM of Syllabuild AI?
            </h3>
            <p>Syllabuild AI is supported by ChatGPT 4.0 and ChatGPT 4.0 mini.</p>
          </section>
        </div>

        {/* Footer */}
        
      </div>
    </div>
  );
};

export default SyllabuildAccuracy;
