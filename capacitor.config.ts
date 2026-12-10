import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.yawmatic.vault",
  appName: "YAWMATIC Keep",
  webDir: "out",
  server: {
    androidScheme: "https",
    // For hybrid live-API mode (to use /api/parse-document on Vercel Free Tier),
    // uncomment and point `url` to your deployed Next.js URL:
    // url: "https://your-yawmatic-vault.vercel.app",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#0B1120",
      showSpinner: false,
    },
  },
};

export default config;
