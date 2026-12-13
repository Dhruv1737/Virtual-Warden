const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const noReferrerHeaders = [{ key: "Referrer-Policy", value: "no-referrer" }];

const nextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/verify-email", headers: noReferrerHeaders },
      { source: "/reset-password", headers: noReferrerHeaders },
    ];
  },
};

export default nextConfig;