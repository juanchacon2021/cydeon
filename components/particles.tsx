type Particle = {
  left: string;
  top: string;
  size: number;
  delay: number;
  duration: number;
};

const PARTICLES: Particle[] = [
  { left: "8%", top: "22%", size: 3, delay: 0, duration: 9 },
  { left: "16%", top: "64%", size: 2, delay: 1.4, duration: 8 },
  { left: "24%", top: "34%", size: 2, delay: 2.2, duration: 10 },
  { left: "31%", top: "72%", size: 3, delay: 0.6, duration: 9 },
  { left: "40%", top: "18%", size: 2, delay: 3, duration: 8 },
  { left: "47%", top: "58%", size: 2, delay: 1, duration: 11 },
  { left: "55%", top: "28%", size: 3, delay: 2.6, duration: 9 },
  { left: "62%", top: "70%", size: 2, delay: 0.3, duration: 8 },
  { left: "70%", top: "20%", size: 2, delay: 1.8, duration: 10 },
  { left: "78%", top: "52%", size: 3, delay: 3.4, duration: 9 },
  { left: "85%", top: "30%", size: 2, delay: 0.9, duration: 8 },
  { left: "92%", top: "62%", size: 2, delay: 2, duration: 10 },
];

/**
 * Floating golden dust particles. Deterministic positions (no randomness) so
 * server and client render identically; the motion is pure CSS.
 */
export function GoldParticles({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="particle absolute rounded-full bg-gold-light"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            opacity: 0,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
