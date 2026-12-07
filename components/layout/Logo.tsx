import Image from "next/image";
import Link from "next/link";

/** Brand logo (symbol + "TryoutApp" wordmark). `light` swaps the navy parts to white for dark backgrounds. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center" aria-label="TryoutApp beranda">
      <Image
        src={light ? "/brand/full-logo-white.svg" : "/brand/full-logo.svg"}
        alt="TryoutApp"
        width={1096}
        height={223}
        priority
        unoptimized
        className="h-8 w-auto"
      />
    </Link>
  );
}
