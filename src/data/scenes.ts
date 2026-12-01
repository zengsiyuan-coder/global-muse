export interface SceneOption {
  id: string;
  label: string;
  labelZh: string;
}

export const SCENES: SceneOption[] = [
  { id: "studio", label: "Studio", labelZh: "棚拍" },
  { id: "indoor", label: "Indoor", labelZh: "室内" },
  { id: "outdoor", label: "Outdoor", labelZh: "户外" },
  { id: "selfie", label: "Selfie", labelZh: "自拍" },
];
