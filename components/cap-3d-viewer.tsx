"use client";

import dynamic from "next/dynamic";
import { CapVisual } from "./cap-visual";

// Load the 3D viewer on the client only (WebGL), showing the SVG as fallback.
const Cap3D = dynamic(() => import("./cap-3d"), {
  ssr: false,
  loading: () => <CapVisual className="h-full w-full" />,
});

export function Cap3DViewer() {
  return <Cap3D />;
}
