"use client";

import { useEffect, useRef } from "react";

// Google Colors
const COLORS = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];

export default function HeroSection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let animationFrameId: number;

    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    window.addEventListener("resize", resize);
    resize();

    // Configuration
    const PARTICLE_COUNT = 800; // Dense ring
    const RING_RADIUS = 300; // Base size of the orbit
    const RING_THICKNESS = 80;
    const PERSPECTIVE = 800; // 3D Camera depth
    const TILT_X = 1.2; // Perspective tilt (radians)

    let mouseX = width / 2;
    let mouseY = height / 2;
    let isMouseActive = false;
    let time = 0;

    const handleMouseMove = (e: MouseEvent) => {
      // Get mouse position relative to canvas
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      isMouseActive = true;
    };

    const handleMouseLeave = () => {
      isMouseActive = false;
    };

    // Attach to window to handle dragging outside the react container
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);

    class Particle {
      angle: number;
      radiusOffset: number;
      yOffset: number;
      size: number;
      color: string;
      speed: number;

      currentX: number = 0;
      currentY: number = 0;
      vx: number = 0;
      vy: number = 0;

      constructor() {
        this.angle = Math.random() * Math.PI * 2;

        // Gaussian-like distribution for a denser center orbit and scattered edges
        const u = Math.random();
        const v = Math.random();
        const randNormal =
          Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);

        this.radiusOffset = randNormal * RING_THICKNESS;
        // The vertical scatter
        this.yOffset = (Math.random() - 0.5) * 60;

        // Base size, will scale with Z perspective
        this.size = Math.random() * 2 + 1;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.speed = 0.001 + Math.random() * 0.002; // Slow elegant rotation
      }

      updateAndDraw(
        ctx: CanvasRenderingContext2D,
        centerX: number,
        centerY: number,
        t: number
      ) {
        this.angle += this.speed;

        // "Center focus animation" -> subtle breathing and undulating
        const breathe = Math.sin(t * 0.5 + this.radiusOffset * 0.01) * 15;
        const r = RING_RADIUS + this.radiusOffset + breathe;

        // 3D coordinates based on circular orbit
        const x3d = r * Math.cos(this.angle);
        const z3d = r * Math.sin(this.angle);
        // Add waving motion to the Y axis
        const y3d = this.yOffset + Math.sin(t + this.angle * 3) * 15;

        // Tilt the ring for 3D perspective
        const yRot = y3d * Math.cos(TILT_X) - z3d * Math.sin(TILT_X);
        const zRot = y3d * Math.sin(TILT_X) + z3d * Math.cos(TILT_X);

        // Project 3D to 2D
        const scale = PERSPECTIVE / (PERSPECTIVE + zRot);
        // Don't render if it's "behind" the camera
        if (zRot < -PERSPECTIVE) return;

        let targetX = centerX + x3d * scale;
        let targetY = centerY + yRot * scale;

        // Mouse Magnet Effect
        if (isMouseActive) {
          const dx = mouseX - targetX;
          const dy = mouseY - targetY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          const magnetRadius = 250;
          if (dist < magnetRadius) {
            const force = (magnetRadius - dist) / magnetRadius;
            // Pull particles towards the mouse pointer, creating a dynamic distortion
            const pullStrength = 0.5;
            targetX += dx * force * pullStrength;
            targetY += dy * force * pullStrength;
          }
        }

        // Initialize position on first visible render
        if (this.currentX === 0 && this.currentY === 0) {
          this.currentX = targetX;
          this.currentY = targetY;
        }

        // Apply smooth spring physics
        const spring = 0.05;
        const friction = 0.85;

        this.vx += (targetX - this.currentX) * spring;
        this.vy += (targetY - this.currentY) * spring;

        this.vx *= friction;
        this.vy *= friction;

        this.currentX += this.vx;
        this.currentY += this.vy;

        const renderedSize = this.size * scale;

        // Skip drawing if incredibly small
        if (renderedSize < 0.1) return;

        // Draw glowing particle
        ctx.beginPath();

        // Gradient for a glowing orb effect
        const grad = ctx.createRadialGradient(
          this.currentX,
          this.currentY,
          0,
          this.currentX,
          this.currentY,
          Math.max(0.1, renderedSize * 2.5)
        );

        ctx.globalAlpha = Math.min(1, Math.max(0.1, scale * 1.5));
        grad.addColorStop(0, this.color);
        grad.addColorStop(1, "transparent");

        ctx.fillStyle = grad;
        ctx.arc(
          this.currentX,
          this.currentY,
          Math.max(0.1, renderedSize * 2.5),
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Reset alpha to not leak
        ctx.globalAlpha = 1.0;
      }
    }

    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(new Particle());
    }

    const render = () => {
      // Clear with dark background
      ctx.fillStyle = "#050505"; // Deep space very dark grey/black
      ctx.fillRect(0, 0, width, height);

      // Add a subtle radial glow at the very center (from text focus)
      const centerGrad = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, width * 0.6
      );
      centerGrad.addColorStop(0, "rgba(255, 255, 255, 0.04)");
      centerGrad.addColorStop(1, "transparent");
      ctx.fillStyle = centerGrad;
      ctx.fillRect(0, 0, width, height);

      time += 0.015; // Animation speed
      const centerX = width / 2;
      const centerY = height / 2;

      // Additive blending for the glowing particles
      ctx.globalCompositeOperation = "lighter";

      // Iterate and draw all particles
      for (let i = 0; i < particles.length; i++) {
        particles[i].updateAndDraw(ctx, centerX, centerY, time);
      }

      ctx.globalCompositeOperation = "source-over"; // Reset for next frame background

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    // Cleanup
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="relative h-screen flex items-center justify-center overflow-hidden bg-[#050505]">
      {/* Canvas Background Element */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 h-full w-full pointer-events-none"
      />

      {/* Main Foreground Content */}
      <div className="relative z-10 text-center max-w-3xl pointer-events-none px-4">
        {/* We use pointer-events-none on the wrapper, and auto on the interactive bits */}
        <h1 className="text-5xl md:text-6xl font-bold leading-tight text-white pointer-events-auto tracking-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.1)]">
          Experience liftoff with the next-generation IDE
        </h1>

        <p className="mt-6 text-gray-400 pointer-events-auto text-xl md:text-2xl font-light">
          Built for speed, collaboration, and modern developers.
        </p>

        <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center pointer-events-auto">
          <button className="px-8 py-4 bg-white text-black font-semibold rounded-full hover:scale-105 hover:bg-gray-100 transition-all duration-300 shadow-[0_0_30px_rgba(255,255,255,0.2)]">
            Download for Linux
          </button>
          <button className="px-8 py-4 bg-transparent border border-gray-600 text-white font-semibold rounded-full hover:bg-white/10 hover:border-gray-400 transition-all duration-300">
            Explore use cases
          </button>
        </div>
      </div>
    </div>
  );
}