import { roboto } from "@/util/font";
import React from "react";
import localFont from 'next/font/local';

const helveticaBold = localFont({
  src: '../../../../../public/fonts/Helvetica-Bold.ttf',
  weight: '400',
  style: 'normal',
  display: 'swap',
});
const SyllabuildSupport: React.FC = () => {
  return (
    <div className="min-h-screen p-8 bg-gradient-to-b from-cyan-200 to-white">
      <div className="max-w-4xl mx-auto py-12">
        {/* Title Section */}
        <header className={`${helveticaBold.className} text-center mb-12`}  >
        <h1 className="text-4xl font-extrabold text-[#07328e] mb-2">
                       Frequently Asked Questions

          </h1>
          <h2 className="text-2xl font-semibold text-[#da4a26]">
          Support          </h2>
        </header>

        {/* Content Box */}
        <div className={`bg-opacity-70 p-8 rounded-lg  space-y-10 ${roboto.className}`}>
          {/* Support Details Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              What support does Syllabuild AI provide?
            </h3>
            <p className="mb-4 ">
              CE Nexus, the official distributor of Syllabuild AI, extends comprehensive support to both individual and institutional subscribers, including:
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1 font-medium mb-4">
              <li>Onboarding Training</li>
              <li>Post-sales Support</li>
              <li>Technical support hours: Every Monday to Friday, 9:00 AM to 5:00 PM (Philippine Time)</li>
            </ul>
          </section>

          {/* Trial Account Section */}
          <section>
            <h3 className="text-2xl font-bold text-[#05070a] mb-4">
              How can we request a Trial Account?
            </h3>
            <p>
              Educators may request a Trial Account through _____.
            </p>
          </section>
        </div>

      </div>
    </div>
  );
};

export default SyllabuildSupport;
