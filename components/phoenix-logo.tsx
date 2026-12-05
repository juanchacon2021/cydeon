import Image from "next/image";

type PhoenixLogoProps = {
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
};

/**
 * Reusable CYDEON logo (phoenix + CD monogram + wordmark).
 * Uses the brand asset provided in public/images/cydeon-logo.png.
 */
export function PhoenixLogo({
  width = 64,
  height = 64,
  priority = false,
  className,
}: PhoenixLogoProps) {
  return (
    <Image
      src="/images/cydeon-logo.png"
      alt="CYDEON"
      width={width}
      height={height}
      priority={priority}
      className={className}
    />
  );
}
