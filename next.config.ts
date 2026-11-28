import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  basePath: "/examenes-anteriores-itcr",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { useTypeScriptCli: false, globalNotFound: true },
};

export default config;
