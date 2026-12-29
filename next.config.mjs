/** @type {import('next').NextConfig} */
const nextConfig = {
    cacheComponents: true,
    serverExternalPackages: ["@modelcontextprotocol/sdk"],
    partialPrefetching: true,
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

export default nextConfig;
