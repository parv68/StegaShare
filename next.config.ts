import type { NextConfig } from "next";

const isTauri = process.env.NEXT_PUBLIC_BUILD_TARGET === 'tauri';

const nextConfig: NextConfig = {
  /* config options here */
  ...(isTauri && {
    output: 'export',
    images: {
      unoptimized: true,
    },
  }),
};

export default nextConfig;
