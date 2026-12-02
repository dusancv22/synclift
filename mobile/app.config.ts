import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "SyncLift",
  slug: "synclift-mobile",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "synclift",
  userInterfaceStyle: "light",
  plugins: ["expo-router", "expo-font"],
  experiments: {
    typedRoutes: true,
    reactCompiler: true
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.synclift.mobile"
  },
  android: {
    package: "com.synclift.mobile"
  },
  web: {
    bundler: "metro"
  },
  extra: {
    appName: "SyncLift"
  }
};

export default config;
