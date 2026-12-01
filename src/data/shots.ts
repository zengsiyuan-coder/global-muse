export interface ShotOption {
  id: string;
  label: string;
  labelZh: string;
}

export const SHOTS: ShotOption[] = [
  { id: "closeup", label: "Close-up", labelZh: "特写" },
  { id: "headshot", label: "Headshot", labelZh: "头肩" },
  { id: "halfbody", label: "Half-body", labelZh: "半身" },
];
