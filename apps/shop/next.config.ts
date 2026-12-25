import path from "node:path";
import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/lib/image-hosts";

// Dockerfile đặt NEXT_OUTPUT=standalone để đóng gói server tối giản; chạy bằng terminal không bị ảnh hưởng.
const standalone = process.env.NEXT_OUTPUT === "standalone";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({ protocol: "https" as const, hostname })),
    qualities: [75],
  },
  ...(standalone && { output: "standalone", outputFileTracingRoot: path.resolve(process.cwd(), "../..") }),
};

export default nextConfig;
