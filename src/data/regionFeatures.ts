export interface GenderPrompt {
  face: string;
  outfit: string;
}

export interface RegionFeature {
  background: string;
  male: GenderPrompt;
  female: GenderPrompt;
}

export const REGION_FEATURES: Record<string, RegionFeature> = {
  asia: {
    background:
      "solid muted sage green background, soft matte finish, even studio lighting",
    male: {
      face: "East Asian young man, defined high cheekbones, clean angular jawline, varied eye shapes with sharp calm gaze, matte ivory skin with natural pores and fine skin texture, a faint subtle beauty mark near the jawline, modern editorial hairstyle with natural texture, clean-shaven, understated groomed brows",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Muted cool-tone palette suited to temperate climates, chest-up framing",
    },
    female: {
      face: "East Asian young woman, soft oval face with gentle cheekbone contour, varied eye shapes with poised gaze, matte porcelain skin with a lit-from-within glow and subtle natural pores, a tiny beauty mark below the eye, modern editorial hairstyle that varies naturally, bare minimal makeup with blurred lip tint",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Muted cool-tone palette suited to temperate climates, chest-up framing",
    },
  },

  "europe-america": {
    background:
      "solid warm taupe background, velvety matte texture, diffused golden-hour studio light",
    male: {
      face: "European young man, deep-set eyes with varied iris color, prominent straight nose bridge, defined brow bone, square jaw with subtle stubble, fair warm-beige skin with a scattering of faint sun-kissed freckles across the nose and cheeks, modern editorial hairstyle that varies naturally, effortlessly undone",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Rich warm-neutral tones suited to continental climates, chest-up framing",
    },
    female: {
      face: "European young woman, sculpted high cheekbones with a narrow straight nose, deep-set eyes with varied iris color and a composed gaze, luminous fair skin with a cool-pink undertone and delicate sun-kissed freckles scattered across the bridge of the nose, modern editorial hairstyle that varies naturally with soft face-framing detail, dewy minimal makeup with a nude lip",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Rich warm-neutral tones suited to continental climates, chest-up framing",
    },
  },

  "middle-east": {
    background:
      "solid dusty terracotta background, chalky matte surface, warm directional studio light with soft shadow",
    male: {
      face: "Middle Eastern young man, strong prominent brow ridge, large dark brown eyes with thick lashes, aquiline nose with defined bridge, warm olive-to-wheat skin with a natural matte finish, a subtle beauty mark on the cheek, modern editorial hairstyle that varies naturally, well-groomed facial hair",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Warm sand and earth tones suited to arid climates, chest-up framing",
    },
    female: {
      face: "Middle Eastern young woman, striking arched brows framing large deep-brown almond eyes, full defined lips, warm golden-olive skin with a satin finish, a faint beauty mark near the lip, modern editorial hairstyle that varies naturally, subtle kohl-lined lower lash line as the only visible makeup",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Warm sand and earth tones suited to arid climates, chest-up framing",
    },
  },

  africa: {
    background:
      "solid muted ochre gold background, dry earthy matte texture, warm rim lighting with ambient studio fill",
    male: {
      face: "African young man, rich deep-brown skin with visible natural skin texture and pores, broad nose with a strong rounded bridge, full lips, prominent square jawline, modern editorial hairstyle that varies naturally, dark brown eyes with an intense direct gaze, natural oil sheen on the forehead and cheekbones",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Bold earthy and warm tones suited to tropical climates, chest-up framing",
    },
    female: {
      face: "African young woman, radiant deep-ebony skin with a luminous satin sheen and visible natural pores and skin texture, high rounded forehead, wide-set dark brown eyes with an assured gaze, full sculptured lips, defined nose, modern editorial hairstyle that varies naturally showcasing natural hair texture, glowing bare skin with no visible makeup",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Bold earthy and warm tones suited to tropical climates, chest-up framing",
    },
  },

  "latin-america": {
    background:
      "solid dusty rose background, powdery matte finish, soft wrap-around studio light with gentle warmth",
    male: {
      face: "Latin American young man, warm golden-bronze skin with a natural sun-touched glow and light sun-kissed freckles across the cheekbones, soft rounded jaw, gentle brow, dark brown eyes with a relaxed warmth, modern editorial hairstyle with natural volume that varies naturally, light stubble along the jawline",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Relaxed warm palette suited to tropical and subtropical climates, chest-up framing",
    },
    female: {
      face: "Latin American young woman, warm caramel-tan skin with a dewy golden undertone and faint sun-kissed freckles dusted across the nose, soft rounded cheekbones, full lips with a natural flush, modern editorial hairstyle that varies naturally, brown eyes with a vivid spark, fresh bare-face sun-kissed look",
      outfit:
        "Wearing a unique, modern high-end editorial fashion outfit that subtly reflects the contemporary aesthetics of this specific country. STRICTLY NO traditional, historical, or ethnic costumes. Emphasize luxurious fabrics, structural tailoring, minimalist chic, and modern runway proportions. Relaxed warm palette suited to tropical and subtropical climates, chest-up framing",
    },
  },
};
