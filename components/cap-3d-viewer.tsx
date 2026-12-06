"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

// Load the 3D viewer on the client only, and only once it nears the viewport.
// This keeps the initial page load fast (the heavy geometry is built on demand).
const Cap3D = dynamic(() => import("./cap-3d"), { ssr: false });

export function Cap3DViewer() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className="h-full w-full">{inView ? <Cap3D /> : null}</div>;
}
