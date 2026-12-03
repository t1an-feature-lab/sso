import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
  experimental: {
    mdxRs: {
      mdxType: "gfm",
    },
    serverActions: {
      bodySizeLimit: "11mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/docs/oauth",
        destination: "/docs/oauth-oidc/oauth",
        permanent: false,
      },
      {
        source: "/docs/oidc",
        destination: "/docs/oauth-oidc/oidc",
        permanent: false,
      },
      {
        source: "/docs/reference",
        destination: "/docs/oauth-oidc/reference",
        permanent: false,
      },
    ];
  },
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
});

export default withMDX(nextConfig);
