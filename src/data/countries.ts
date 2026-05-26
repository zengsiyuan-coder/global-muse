export interface Country {
  code: string;
  name: string;
  nameEn: string;
}

export interface Region {
  id: string;
  label: string;
  countries: Country[];
}

export const REGIONS: Region[] = [
  {
    id: "asia",
    label: "亚洲地区",
    countries: [
      { code: "jp", name: "日本", nameEn: "Japan" },
      { code: "kr", name: "韩国", nameEn: "South Korea" },
      { code: "uz", name: "乌兹别克斯坦", nameEn: "Uzbekistan" },
    ],
  },
  {
    id: "europe-america",
    label: "欧美地区",
    countries: [
      { code: "us", name: "美国", nameEn: "United States" },
      { code: "ca", name: "加拿大", nameEn: "Canada" },
      { code: "eng", name: "英格兰", nameEn: "England" },
      { code: "hr", name: "克罗地亚", nameEn: "Croatia" },
      { code: "fr", name: "法国", nameEn: "France" },
      { code: "de", name: "德国", nameEn: "Germany" },
      { code: "nl", name: "荷兰", nameEn: "Netherlands" },
      { code: "es", name: "西班牙", nameEn: "Spain" },
      { code: "ch", name: "瑞士", nameEn: "Switzerland" },
      { code: "au", name: "澳大利亚", nameEn: "Australia" },
      { code: "nz", name: "新西兰", nameEn: "New Zealand" },
      { code: "at", name: "奥地利", nameEn: "Austria" },
      { code: "ba", name: "波黑", nameEn: "Bosnia and Herzegovina" },
      { code: "cz", name: "捷克", nameEn: "Czechia" },
      { code: "no", name: "挪威", nameEn: "Norway" },
      { code: "pt", name: "葡萄牙", nameEn: "Portugal" },
      { code: "sco", name: "苏格兰", nameEn: "Scotland" },
      { code: "se", name: "瑞典", nameEn: "Sweden" },
      { code: "be", name: "比利时", nameEn: "Belgium" },
    ],
  },
  {
    id: "middle-east",
    label: "中东地区",
    countries: [
      { code: "sa", name: "沙特阿拉伯", nameEn: "Saudi Arabia" },
      { code: "ir", name: "伊朗", nameEn: "Iran" },
      { code: "qa", name: "卡塔尔", nameEn: "Qatar" },
      { code: "iq", name: "伊拉克", nameEn: "Iraq" },
      { code: "jo", name: "约旦", nameEn: "Jordan" },
      { code: "tr", name: "土耳其", nameEn: "Türkiye" },
    ],
  },
  {
    id: "africa",
    label: "非洲地区",
    countries: [
      { code: "za", name: "南非", nameEn: "South Africa" },
      { code: "ma", name: "摩洛哥", nameEn: "Morocco" },
      { code: "ci", name: "科特迪瓦", nameEn: "Côte d'Ivoire" },
      { code: "tn", name: "突尼斯", nameEn: "Tunisia" },
      { code: "eg", name: "埃及", nameEn: "Egypt" },
      { code: "cv", name: "佛得角", nameEn: "Cape Verde" },
      { code: "sn", name: "塞内加尔", nameEn: "Senegal" },
      { code: "dz", name: "阿尔及利亚", nameEn: "Algeria" },
      { code: "cd", name: "刚果民主共和国", nameEn: "DR Congo" },
      { code: "gh", name: "加纳", nameEn: "Ghana" },
    ],
  },
  {
    id: "latin-america",
    label: "拉美地区",
    countries: [
      { code: "mx", name: "墨西哥", nameEn: "Mexico" },
      { code: "br", name: "巴西", nameEn: "Brazil" },
      { code: "ar", name: "阿根廷", nameEn: "Argentina" },
      { code: "co", name: "哥伦比亚", nameEn: "Colombia" },
      { code: "ec", name: "厄瓜多尔", nameEn: "Ecuador" },
      { code: "py", name: "巴拉圭", nameEn: "Paraguay" },
      { code: "uy", name: "乌拉圭", nameEn: "Uruguay" },
      { code: "ht", name: "海地", nameEn: "Haiti" },
      { code: "cw", name: "库拉索", nameEn: "Curaçao" },
      { code: "pa", name: "巴拿马", nameEn: "Panama" },
    ],
  },
];
