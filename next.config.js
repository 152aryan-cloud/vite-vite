/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allows web-push (Node-only) to run only in API routes
  serverExternalPackages: ["web-push"],
};

module.exports = nextConfig;
