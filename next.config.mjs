/** @type {import('next').NextConfig} */
const nextConfig = {
  // Hostnames/IPs only — no http:// and no port
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '192.168.193.178', // <-- YOUR machine’s IP
  ],
}

export default nextConfig
