const productionBuild = process.env.APP_RELEASE_PROFILE === "production";
const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || "";
const privacyPolicyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim() || "";
const easProjectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim() || "";
const isEasProjectId = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function isReadyHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.hostname.toUpperCase().includes("YOUR_");
  } catch {
    return false;
  }
}

if (productionBuild && !isReadyHttpsUrl(apiUrl)) {
  throw new Error("Set EXPO_PUBLIC_API_URL to the deployed HTTPS backend before making a production build.");
}

if (productionBuild && !isReadyHttpsUrl(privacyPolicyUrl)) {
  throw new Error("Set EXPO_PUBLIC_PRIVACY_POLICY_URL to the public privacy policy page before making a production build.");
}
module.exports = ({ config }) => {
  const projectId = easProjectId || config.extra?.eas?.projectId || "";
  if (productionBuild && !isEasProjectId(projectId)) {
    throw new Error("Set EXPO_PUBLIC_EAS_PROJECT_ID to the linked EAS project UUID before making a production build.");
  }
  return {
    ...config,
    extra: {
      ...config.extra,
      apiUrl,
      privacyPolicyUrl,
      eas: {
        ...config.extra?.eas,
        ...(projectId ? { projectId } : {}),
      },
    },
  };
};
