import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.mind",
  appName: "Mind",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
