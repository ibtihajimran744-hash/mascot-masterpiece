import type { AuthConfig } from "convex/server";

export default {
  providers: [
    // Zorbi's own Convex Auth provider. The deployment self-issues JWTs
    // with iss = CONVEX_SITE_URL, validated through OIDC discovery served
    // by auth.addHttpRoutes() in convex/http.ts. Keep this as the standard
    // provider; converting it to customJwt breaks this sign-in flow.
    {
      domain: process.env.CONVEX_SITE_URL!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
