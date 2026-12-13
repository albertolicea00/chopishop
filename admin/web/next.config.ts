import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@chopi/shared"],
  env: { NEXT_PUBLIC_CHOPI_APP: "admin" },
};

export default config;
