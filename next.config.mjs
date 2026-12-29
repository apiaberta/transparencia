/** @type {import('next').NextConfig} */
const nextConfig = {
    cacheComponents: true,
    serverExternalPackages: ["@modelcontextprotocol/sdk", "mongodb", "nodemailer", "@simplewebauthn/server"],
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
