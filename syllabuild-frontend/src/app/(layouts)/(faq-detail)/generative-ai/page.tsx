import { roboto } from "@/util/font";
import localFont from 'next/font/local';

const helveticaBold = localFont({
  src: '../../../../../public/fonts/Helvetica-Bold.ttf',
  weight: '400',
  style: 'normal',
  display: 'swap',
});
const SyllabuildFAQ: React.FC = () => {
    return (
      // Main container with the light blue gradient background
      <div className="min-h-screen p-8 bg-gradient-to-b from-cyan-200 to-white">
        <div className="max-w-4xl mx-auto py-12">
          {/* Title Section */}
          <header className={`${helveticaBold.className} text-center mb-12`}  >
          <h1 className="text-4xl font-extrabold text-[#07328e] mb-2">
              Frequently Asked Questions
            </h1>
            <h2 className="text-2xl font-semibold text-[#da4a26]">
              Generating Courses with Syllabuild AI
            </h2>
          </header>
  
          {/* Content Box - mimicking the light translucent area */}
          <div className={`bg-opacity-70 p-8 rounded-lg ${roboto.className}`}>
            {/* How does this Syllabuild AI Work? Section */}
            <section className="mb-10">
              <h3 className="text-2xl font-bold text-[#05070a] mb-4">
                How does this Syllabuild AI Work?
              </h3>
              <p className="mb-6">
                Syllabuild AI generates course modules for Higher Education instructors tailored to their specific teaching requirements and syllabi. Instructors can customize their modules by providing the required information.
              </p>
  
              {/* Required Information Section */}
              <div className="mb-6">
                <h4 className="text-xl font-bold text-[#040708] mb-2">
                  Required Information
                </h4>
                <ul className="list-disc list-inside space-y-1 pl-4 font-medium">
                  <li>Course Topic</li>
                  <li>Degree in Education</li>
                  <li>Skills Development</li>
                  <li>Allotted Time</li>
                  <li>Tone</li>
                  <li>Course Description</li>
                  <li>Course Outcomes</li>
                  <li>Course Outline</li>
                  <li>Desired Learning Approach</li>
                </ul>
              </div>
  
              <p>
                By leveraging these inputs, Syllabuild AI produces modules that are both personalized and accessible, enabling Higher Education instructors to deliver learning experiences that align with their curriculum while addressing the unique needs of their students.
              </p>
            </section>
  
            {/* Horizontal Divider - Added for visual separation, often implied in design. */}
            <hr className="border-t border-gray-300 my-8" />
  
            {/* Are the generated contents curriculum-compliant? Section */}
            <section>
              <h3 className="text-2xl font-bold text-[#03060c] mb-4">
                Are the generated contents curriculum-compliant?
              </h3>
              <p>
                Yes. Syllabuild AI is designed to enable higher education instructors to customize course modules based on their institution&apos;s curriculum and syllabus. As a result, the generated modules are tailored to meet the institution&apos;s academic requirements.
              </p>
            </section>
          </div>
        </div>
      </div>
    );
  };
  export default SyllabuildFAQ;