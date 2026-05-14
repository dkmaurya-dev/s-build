'use client'; // Needed if using App Router

import React from 'react';
import Image from 'next/image';
import Button from '@mui/material/Button';

const Welcome: React.FC = () => {
  return (
    <section
      className="flex flex-col md:flex-row items-center justify-between px-6 py-16 bg-gradient-to-br from-[#000814] to-[#001d3d] text-white min-h-screen"
      aria-label="Welcome Section"
    >
      <div className="max-w-xl mb-10 md:mb-0">
        <h1 className="text-4xl md:text-5xl font-bold mb-2">
          <span className="text-cyan-400 block">SYLLABUILD</span>
          AI ASSISTANT
        </h1>
        <p className="text-lg text-gray-400 mb-2">Empowering Educators with AI</p>
        <p className="text-gray-400 mb-4">
          Streamline your course creation process. Generate comprehensive syllabi, modules, and content in seconds using advanced artificial intelligence.
        </p>
        <Button variant="contained" color="info">
          Start Building
        </Button>
      </div>

      <div className="flex justify-center">
        <Image
          src="https://www.shutterstock.com/image-vector/futuristic-technology-globe-hologram-globalization-600nw-2491912241.jpg"
          alt="Futuristic AI Globe"
          width={300}
          height={300}
          className="rounded-full border-4 border-cyan-400 shadow-[0_0_30px_#00ffff] object-cover"
        />
      </div>
    </section>
  );
};

export default Welcome;
