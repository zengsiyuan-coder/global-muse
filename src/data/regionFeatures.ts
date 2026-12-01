export interface RegionFace {
  male: string;
  female: string;
}

export const REGION_FACES: Record<string, RegionFace> = {
  asia: {
    male:
      "East/Southeast Asian young man. Defined high cheekbones, clean angular jawline, varied eye shapes with sharp calm gaze, matte ivory to warm beige skin with natural pores and fine skin texture, a faint subtle beauty mark near the jawline, modern hairstyle with natural texture, clean-shaven, understated groomed brows.",
    female:
      "East/Southeast Asian young woman. Soft oval face with gentle cheekbone contour, varied eye shapes with poised gaze, porcelain to warm beige skin with natural pores and a lit-from-within glow, a tiny beauty mark below the eye, modern hairstyle that varies naturally, bare minimal makeup with blurred lip tint.",
  },

  "europe-america": {
    male:
      "European young man. Deep-set eyes with varied iris color, prominent straight nose bridge, defined brow bone, square jaw with subtle stubble, fair warm-beige skin with a scattering of faint sun-kissed freckles across the nose and cheeks, modern hairstyle that varies naturally, effortlessly undone.",
    female:
      "European young woman. Sculpted high cheekbones with a narrow straight nose, deep-set eyes with varied iris color and a composed gaze, luminous fair skin with cool-pink undertone and delicate sun-kissed freckles scattered across the bridge of the nose, modern hairstyle with soft face-framing detail, dewy minimal makeup with a nude lip.",
  },

  "middle-east": {
    male:
      "Middle Eastern young man. Strong prominent brow ridge, large dark brown eyes with thick lashes, aquiline nose with defined bridge, warm olive-to-wheat skin with a natural matte finish, a subtle beauty mark on the cheek, modern hairstyle that varies naturally, well-groomed facial hair.",
    female:
      "Middle Eastern young woman. Striking arched brows framing large deep-brown almond eyes, full defined lips, warm golden-olive skin with a satin finish, a faint beauty mark near the lip, modern hairstyle that varies naturally, subtle kohl-lined lower lash line as the only visible makeup.",
  },

  africa: {
    male:
      "African young man. Rich deep-brown skin with visible natural skin texture and pores, broad nose with a strong rounded bridge, full lips, prominent square jawline, dark brown eyes with an intense direct gaze, modern hairstyle that varies naturally, natural oil sheen on the forehead and cheekbones.",
    female:
      "African young woman. Radiant deep-ebony skin with a luminous satin sheen and visible natural pores, high rounded forehead, wide-set dark brown eyes with an assured gaze, full sculptured lips, defined nose, modern hairstyle showcasing natural hair texture, glowing bare skin with no visible makeup.",
  },

  "latin-america": {
    male:
      "Latin American young man. Warm golden-bronze skin with a natural sun-touched glow and light sun-kissed freckles across the cheekbones, soft rounded jaw, gentle brow, dark brown eyes with a relaxed warmth, modern hairstyle with natural volume, light stubble along the jawline.",
    female:
      "Latin American young woman. Warm caramel-tan skin with a dewy golden undertone and faint sun-kissed freckles dusted across the nose, soft rounded cheekbones, full lips with a natural flush, modern hairstyle that varies naturally, brown eyes with a vivid spark, fresh bare-face sun-kissed look.",
  },
};

export const REGION_LABELS: Record<string, string> = {
  asia: "East & Southeast Asia",
  "europe-america": "Europe & Americas",
  "middle-east": "Middle East",
  africa: "Africa",
  "latin-america": "Latin America",
};
