import { createContext } from "react";

export const NightModeContext = createContext(false);

export const nightColors = {
  background: "#0F0E47",
  cardBackground: "#1D1B55",
  letterBackground: "#39325D",
  letterPlaceholder: "#C7BEDC",
  accent: "#A5D8FF",
  letterAccent: "#175373",
  text: "#F4F4FB",
  tabInactive: "#596A82",
  writeButtonBackground: "#262559",
  writeButtonIcon: "#ffffff",
  writeButtonShadow: "rgba(29, 27, 85, 0.5)",
};

export const dayColors = {
  background: "#FBF9F4",
  cardBackground: "#FFFFFF",
  letterBackground: "#FFF0C2",
  letterPlaceholder: "#625B50",
  accent: "#FFC107",
  letterAccent: "#805400",
  text: "#171717",
  tabInactive: "#756959",
  writeButtonBackground: "#FFC107",
  writeButtonIcon: "#3D2B00",
  writeButtonShadow: "rgba(128, 84, 0, 0.18)",
};
