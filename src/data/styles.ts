export interface StyleOption {
  id: string;
  label: string;
  labelZh: string;
  color: string; // placeholder color for card thumbnail
}

export const STYLES: StyleOption[] = [
  {
    id: "natural",
    label: "Natural",
    labelZh: "自然",
    color: "#A8B5A2",
  },
  {
    id: "quality",
    label: "Editorial",
    labelZh: "高级感",
    color: "#B8A898",
  },
  {
    id: "soft",
    label: "Soft",
    labelZh: "柔美",
    color: "#D4B8C4",
  },
  {
    id: "mood",
    label: "Mood",
    labelZh: "情绪",
    color: "#7A7A8E",
  },
  {
    id: "classic",
    label: "Classic",
    labelZh: "经典",
    color: "#C4A87A",
  },
];
