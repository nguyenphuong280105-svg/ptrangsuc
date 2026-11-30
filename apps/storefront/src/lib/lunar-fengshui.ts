// Reusable Vietnamese Lunar Calendar & Phong Thủy Ngũ Hành Library
// Precise conversion using Lunar New Year (Mùng 1 Tết) table (1930–2030)
// 60 Hoa Giáp & Nạp Âm Lục Thập Hoa Giáp

export type FengShuiElement = 'METAL' | 'WOOD' | 'WATER' | 'FIRE' | 'EARTH';

// Solar date of Lunar New Year (Mùng 1 Tết) for years 1930 to 2030
// Format: [month, day] (month is 1-indexed)
export const TET_DATES: Record<number, [number, number]> = {
  1930: [1, 30], 1931: [2, 17], 1932: [2, 6],  1933: [1, 26], 1934: [2, 14],
  1935: [2, 4],  1936: [1, 24], 1937: [2, 11], 1938: [1, 31], 1939: [2, 19],
  1940: [2, 8],  1941: [1, 27], 1942: [2, 15], 1943: [2, 5],  1944: [1, 25],
  1945: [2, 13], 1946: [2, 2],  1947: [1, 22], 1948: [2, 10], 1949: [1, 29],
  1950: [2, 17], 1951: [2, 6],  1952: [1, 27], 1953: [2, 14], 1954: [2, 3],
  1955: [1, 24], 1956: [2, 12], 1957: [1, 31], 1958: [2, 18], 1959: [2, 8],
  1960: [1, 28], 1961: [2, 15], 1962: [2, 5],  1963: [1, 25], 1964: [2, 13],
  1965: [2, 2],  1966: [1, 21], 1967: [2, 9],  1968: [1, 30], 1969: [2, 17],
  1970: [2, 6],  1971: [1, 27], 1972: [2, 15], 1973: [2, 3],  1974: [1, 23],
  1975: [2, 11], 1976: [1, 31], 1977: [2, 18], 1978: [2, 7],  1979: [1, 28],
  1980: [2, 16], 1981: [2, 5],  1982: [1, 25], 1983: [2, 13], 1984: [2, 2],
  1985: [2, 20], 1986: [2, 9],  1987: [1, 29], 1988: [2, 17], 1989: [2, 6],
  1990: [1, 27], 1991: [2, 15], 1992: [2, 4],  1993: [1, 23], 1994: [2, 10],
  1995: [1, 31], 1996: [2, 19], 1997: [2, 7],  1998: [1, 28], 1999: [2, 16],
  2000: [2, 5],  2001: [1, 24], 2002: [2, 12], 2003: [2, 1],  2004: [1, 22],
  2005: [2, 9],  2006: [1, 29], 2007: [2, 18], 2008: [2, 7],  2009: [1, 26],
  2010: [2, 14], 2011: [2, 3],  2012: [1, 23], 2013: [2, 10], 2014: [1, 31],
  2015: [2, 19], 2016: [2, 8],  2017: [1, 28], 2018: [2, 16], 2019: [2, 5],
  2020: [1, 25], 2021: [2, 12], 2022: [2, 1],  2023: [1, 22], 2024: [2, 10],
  2025: [1, 29], 2026: [2, 17], 2027: [2, 6],  2028: [1, 26], 2029: [2, 13],
  2030: [2, 3]
};

export function getLunarYearFromSolar(solarYear: number, solarMonth: number, solarDay: number): number {
  const tet = TET_DATES[solarYear];
  if (!tet) return solarYear;
  const [tetMonth, tetDay] = tet;
  if (solarMonth < tetMonth || (solarMonth === tetMonth && solarDay < tetDay)) {
    return solarYear - 1;
  }
  return solarYear;
}

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

export function getCanChiFromLunarYear(lunarYear: number): string {
  const can = CAN[(lunarYear + 6) % 10];
  const chi = CHI[(lunarYear + 8) % 12];
  return `${can} ${chi}`;
}

export function getCanValue(lunarYear: number): number {
  const lastDigit = ((lunarYear % 10) + 10) % 10;
  if (lastDigit === 0 || lastDigit === 1) return 4; // Canh, Tân
  if (lastDigit === 2 || lastDigit === 3) return 5; // Nhâm, Quý
  if (lastDigit === 4 || lastDigit === 5) return 1; // Giáp, Ất
  if (lastDigit === 6 || lastDigit === 7) return 2; // Bính, Đinh
  return 3; // Mậu, Kỷ (8, 9)
}

export function getChiValue(lunarYear: number): number {
  const mod12 = ((lunarYear % 12) + 12) % 12;
  if ([4, 5, 10, 11].includes(mod12)) return 0; // Tý, Sửu, Ngọ, Mùi
  if ([6, 7, 0, 1].includes(mod12)) return 1;    // Dần, Mão, Thân, Dậu
  return 2;                                       // Thìn, Tỵ, Tuất, Hợi
}

export interface NapAmEntry {
  napAm: string;
  element: FengShuiElement;
  meaning: string;
}

export const NAP_AM_TABLE: Record<string, NapAmEntry> = {
  'Giáp Tý': { napAm: 'Hải Trung Kim', element: 'METAL', meaning: 'Vàng trong biển' },
  'Ất Sửu': { napAm: 'Hải Trung Kim', element: 'METAL', meaning: 'Vàng trong biển' },
  'Bính Dần': { napAm: 'Lư Trung Hỏa', element: 'FIRE', meaning: 'Lửa trong lò' },
  'Đinh Mão': { napAm: 'Lư Trung Hỏa', element: 'FIRE', meaning: 'Lửa trong lò' },
  'Mậu Thìn': { napAm: 'Đại Lâm Mộc', element: 'WOOD', meaning: 'Gỗ rừng già' },
  'Kỷ Tỵ': { napAm: 'Đại Lâm Mộc', element: 'WOOD', meaning: 'Gỗ rừng già' },
  'Canh Ngọ': { napAm: 'Lộ Bàng Thổ', element: 'EARTH', meaning: 'Đất ven đường' },
  'Tân Mùi': { napAm: 'Lộ Bàng Thổ', element: 'EARTH', meaning: 'Đất ven đường' },
  'Nhâm Thân': { napAm: 'Kiếm Phong Kim', element: 'METAL', meaning: 'Vàng mũi kiếm' },
  'Quý Dậu': { napAm: 'Kiếm Phong Kim', element: 'METAL', meaning: 'Vàng mũi kiếm' },
  'Giáp Tuất': { napAm: 'Sơn Đầu Hỏa', element: 'FIRE', meaning: 'Lửa đầu núi' },
  'Ất Hợi': { napAm: 'Sơn Đầu Hỏa', element: 'FIRE', meaning: 'Lửa đầu núi' },
  'Bính Tý': { napAm: 'Giản Hạ Thủy', element: 'WATER', meaning: 'Nước dưới khe' },
  'Đinh Sửu': { napAm: 'Giản Hạ Thủy', element: 'WATER', meaning: 'Nước dưới khe' },
  'Mậu Dần': { napAm: 'Thành Đầu Thổ', element: 'EARTH', meaning: 'Đất trên thành' },
  'Kỷ Mão': { napAm: 'Thành Đầu Thổ', element: 'EARTH', meaning: 'Đất trên thành' },
  'Canh Thìn': { napAm: 'Bạch Lạp Kim', element: 'METAL', meaning: 'Vàng sáp ong' },
  'Tân Tỵ': { napAm: 'Bạch Lạp Kim', element: 'METAL', meaning: 'Vàng sáp ong' },
  'Nhâm Ngọ': { napAm: 'Dương Liễu Mộc', element: 'WOOD', meaning: 'Gỗ cây dương' },
  'Quý Mùi': { napAm: 'Dương Liễu Mộc', element: 'WOOD', meaning: 'Gỗ cây dương' },
  'Giáp Thân': { napAm: 'Tuyền Trung Thủy', element: 'WATER', meaning: 'Nước trong suối' },
  'Ất Dậu': { napAm: 'Tuyền Trung Thủy', element: 'WATER', meaning: 'Nước trong suối' },
  'Bính Tuất': { napAm: 'Ốc Thượng Thổ', element: 'EARTH', meaning: 'Đất trên nóc nhà' },
  'Đinh Hợi': { napAm: 'Ốc Thượng Thổ', element: 'EARTH', meaning: 'Đất trên nóc nhà' },
  'Mậu Tý': { napAm: 'Tích Lịch Hỏa', element: 'FIRE', meaning: 'Lửa sấm sét' },
  'Kỷ Sửu': { napAm: 'Tích Lịch Hỏa', element: 'FIRE', meaning: 'Lửa sấm sét' },
  'Canh Dần': { napAm: 'Tùng Bách Mộc', element: 'WOOD', meaning: 'Gỗ cây tùng bách' },
  'Tân Mão': { napAm: 'Tùng Bách Mộc', element: 'WOOD', meaning: 'Gỗ cây tùng bách' },
  'Nhâm Thìn': { napAm: 'Trường Lưu Thủy', element: 'WATER', meaning: 'Nước sông dài' },
  'Quý Tỵ': { napAm: 'Trường Lưu Thủy', element: 'WATER', meaning: 'Nước sông dài' },
  'Giáp Ngọ': { napAm: 'Sa Trung Kim', element: 'METAL', meaning: 'Vàng trong cát' },
  'Ất Mùi': { napAm: 'Sa Trung Kim', element: 'METAL', meaning: 'Vàng trong cát' },
  'Bính Thân': { napAm: 'Sơn Hạ Hỏa', element: 'FIRE', meaning: 'Lửa chân núi' },
  'Đinh Dậu': { napAm: 'Sơn Hạ Hỏa', element: 'FIRE', meaning: 'Lửa chân núi' },
  'Mậu Tuất': { napAm: 'Bình Địa Mộc', element: 'WOOD', meaning: 'Gỗ đồng bằng' },
  'Kỷ Hợi': { napAm: 'Bình Địa Mộc', element: 'WOOD', meaning: 'Gỗ đồng bằng' },
  'Canh Tý': { napAm: 'Bích Thượng Thổ', element: 'EARTH', meaning: 'Đất trên vách' },
  'Tân Sửu': { napAm: 'Bích Thượng Thổ', element: 'EARTH', meaning: 'Đất trên vách' },
  'Nhâm Dần': { napAm: 'Kim Bạch Kim', element: 'METAL', meaning: 'Vàng pha bạc' },
  'Quý Mão': { napAm: 'Kim Bạch Kim', element: 'METAL', meaning: 'Vàng pha bạc' },
  'Giáp Thìn': { napAm: 'Phúc Đăng Hỏa', element: 'FIRE', meaning: 'Lửa ngọn đèn' },
  'Ất Tỵ': { napAm: 'Phúc Đăng Hỏa', element: 'FIRE', meaning: 'Lửa ngọn đèn' },
  'Bính Ngọ': { napAm: 'Thiên Hà Thủy', element: 'WATER', meaning: 'Nước trên trời' },
  'Đinh Mùi': { napAm: 'Thiên Hà Thủy', element: 'WATER', meaning: 'Nước trên trời' },
  'Mậu Thân': { napAm: 'Đại Trạch Thổ', element: 'EARTH', meaning: 'Đất cồn bãi' },
  'Kỷ Dậu': { napAm: 'Đại Trạch Thổ', element: 'EARTH', meaning: 'Đất cồn bãi' },
  'Canh Tuất': { napAm: 'Thoa Xuyến Kim', element: 'METAL', meaning: 'Vàng trang sức' },
  'Tân Hợi': { napAm: 'Thoa Xuyến Kim', element: 'METAL', meaning: 'Vàng trang sức' },
  'Nhâm Tý': { napAm: 'Tang Đố Mộc', element: 'WOOD', meaning: 'Gỗ cây dâu' },
  'Quý Sửu': { napAm: 'Tang Đố Mộc', element: 'WOOD', meaning: 'Gỗ cây dâu' },
  'Giáp Dần': { napAm: 'Đại Khê Thủy', element: 'WATER', meaning: 'Nước khe lớn' },
  'Ất Mão': { napAm: 'Đại Khê Thủy', element: 'WATER', meaning: 'Nước khe lớn' },
  'Bính Thìn': { napAm: 'Sa Trung Thổ', element: 'EARTH', meaning: 'Đất trong cát' },
  'Đinh Tỵ': { napAm: 'Sa Trung Thổ', element: 'EARTH', meaning: 'Đất trong cát' },
  'Mậu Ngọ': { napAm: 'Thiên Thượng Hỏa', element: 'FIRE', meaning: 'Lửa trên trời' },
  'Kỷ Mùi': { napAm: 'Thiên Thượng Hỏa', element: 'FIRE', meaning: 'Lửa trên trời' },
  'Canh Thân': { napAm: 'Thạch Lựu Mộc', element: 'WOOD', meaning: 'Gỗ cây lựu' },
  'Tân Dậu': { napAm: 'Thạch Lựu Mộc', element: 'WOOD', meaning: 'Gỗ cây lựu' },
  'Nhâm Tuất': { napAm: 'Đại Hải Thủy', element: 'WATER', meaning: 'Nước biển lớn' },
  'Quý Hợi': { napAm: 'Đại Hải Thủy', element: 'WATER', meaning: 'Nước biển lớn' },
};

export interface DetailedElementInfo {
  element: FengShuiElement;
  name: string;
  lunarYear: number;
  solarYear: number;
  canChi: string;
  napAm: string;
  meaning: string;
  fullName: string;
  supportingElement: FengShuiElement;
  supportingName: string;
  supportingDesc: string;
  restrainingElement: FengShuiElement;
  restrainingName: string;
  luckyColors: string;
  avoidColors: string;
  luckyStones: string;
  luckyMaterials: string;
  explanation: string;
}

export const ELEMENT_PROFILES: Record<FengShuiElement, {
  name: string;
  supportingElement: FengShuiElement;
  supportingName: string;
  supportingDesc: string;
  restrainingElement: FengShuiElement;
  restrainingName: string;
  luckyColors: string;
  avoidColors: string;
  luckyStones: string;
  luckyMaterials: string;
  explanation: string;
}> = {
  METAL: {
    name: 'Mệnh Kim',
    supportingElement: 'EARTH',
    supportingName: 'Mệnh Thổ',
    supportingDesc: 'Thổ sinh Kim (Đất sinh dưỡng khoáng kim loại quý)',
    restrainingElement: 'FIRE',
    restrainingName: 'Mệnh Hỏa',
    luckyColors: 'Trắng, ánh kim, xám ghi, vàng hoàng yến, nâu đất (hành Thổ tương sinh)',
    avoidColors: 'Đỏ, cam, hồng, tím (hành Hỏa khắc Kim)',
    luckyStones: 'Thạch anh trắng, Thạch anh tóc vàng, Bạch ngọc, Kim cương, Topaz trắng',
    luckyMaterials: 'Vàng 18K, Vàng 10K/14K, Bạc 925, Bạch kim',
    explanation: 'Người mệnh Kim tịnh khiết, quả quyết, có tư duy sắc sảo và ý chí kiên định. Đeo trang sức bạc sáng hoặc vàng kết hợp đá thạch anh vàng, bạch ngọc giúp bồi đắp linh khí, thăng hoa sự nghiệp và giữ vững bình an tâm trí.',
  },
  WOOD: {
    name: 'Mệnh Mộc',
    supportingElement: 'WATER',
    supportingName: 'Mệnh Thủy',
    supportingDesc: 'Thủy sinh Mộc (Nước nguồn tưới tắm cỏ cây tươi tốt)',
    restrainingElement: 'METAL',
    restrainingName: 'Mệnh Kim',
    luckyColors: 'Xanh lá, xanh ngọc bích, xanh rêu, xanh dương, đen tuyền (hành Thủy tương sinh)',
    avoidColors: 'Trắng, ánh kim sáng chói (hành Kim khắc Mộc)',
    luckyStones: 'Ngọc bích phỉ thúy, Cẩm thạch xanh, Peridot, Thạch anh dâu tây xanh, Gỗ đàn hương',
    luckyMaterials: 'Ngọc bích tự nhiên, Phỉ thúy, Vàng 14K/18K đính ngọc, Bạc 925',
    explanation: 'Người mệnh Mộc dạt dào sức sống, nhân hậu, sáng tạo và luôn hướng về sự phát triển. Tuyệt tác ngọc bích phỉ thúy cùng sắc xanh nước nguồn giúp điều hòa sinh khí, gia tăng tài lộc và nuôi dưỡng tâm hồn thư thái.',
  },
  WATER: {
    name: 'Mệnh Thủy',
    supportingElement: 'METAL',
    supportingName: 'Mệnh Kim',
    supportingDesc: 'Kim sinh Thủy (Kim loại nung chảy thành dòng nước vượng khí)',
    restrainingElement: 'EARTH',
    restrainingName: 'Mệnh Thổ',
    luckyColors: 'Xanh dương, xanh biển thẫm, đen tuyền, trắng, xám, ánh bạc (hành Kim tương sinh)',
    avoidColors: 'Vàng sậm, nâu đất, cam đất (hành Thổ khắc Thủy)',
    luckyStones: 'Ngọc trai biển, Aquamarine, Sapphire xanh, Topaz xanh, Hắc diệu thạch (Obsidian)',
    luckyMaterials: 'Ngọc trai biển tự nhiên, Bạc 925 xi bạch kim, Vàng 14K/18K',
    explanation: 'Người mệnh Thủy thông tuệ, uyển chuyển, giàu lòng nhân ái và trực giác nhạy bén. Trang sức ngọc trai biển ánh xà cừ hoặc chuỗi đá obsidian đen sâu thẫm là điểm tựa phong thủy hanh thông, mang lại tài vận và sự an nhiên tuyệt đối.',
  },
  FIRE: {
    name: 'Mệnh Hỏa',
    supportingElement: 'WOOD',
    supportingName: 'Mệnh Mộc',
    supportingDesc: 'Mộc sinh Hỏa (Cây gỗ bồi đắp ngọn lửa ấm áp và rạng ngời)',
    restrainingElement: 'WATER',
    restrainingName: 'Mệnh Thủy',
    luckyColors: 'Đỏ, cam, hồng, tím, xanh lá cây (hành Mộc tương sinh)',
    avoidColors: 'Xanh dương, xanh nước biển, đen tuyền (hành Thủy khắc Hỏa)',
    luckyStones: 'Hồng ngọc Ruby, Garnet, Mã não đỏ, Thạch anh hồng, Thạch anh tím',
    luckyMaterials: 'Vàng 18K đính Ruby, Vàng hồng 10K/14K, Bạc 925 mạ vàng',
    explanation: 'Người mệnh Hỏa nhiệt thành, đam mê, giàu năng lượng tích cực và luôn tỏa sáng. Nhẫn hoặc dây chuyền điểm sắc Ruby đỏ thắm hay thạch anh hồng vừa tôn vinh khí chất quý phái, vừa thắp sáng vận may công danh và nhân duyên tốt lành.',
  },
  EARTH: {
    name: 'Mệnh Thổ',
    supportingElement: 'FIRE',
    supportingName: 'Mệnh Hỏa',
    supportingDesc: 'Hỏa sinh Thổ (Lửa thiêu đốt sinh tro bụi bồi đắp đất mẹ phì nhiêu)',
    restrainingElement: 'WOOD',
    restrainingName: 'Mệnh Mộc',
    luckyColors: 'Vàng mật ong, nâu hoàng thổ, đỏ, cam, hồng, tím (hành Hỏa tương sinh)',
    avoidColors: 'Xanh lá cây, xanh lục bích (hành Mộc khắc Thổ)',
    luckyStones: 'Thạch anh vàng Citrine, Mắt hổ vàng nâu, Hổ phách, Thạch anh tóc vàng',
    luckyMaterials: 'Vàng nguyên chất 24K, Vàng 18K chạm khắc, Vàng 10K/14K',
    explanation: 'Người mệnh Thổ điềm đạm, bao dung, trọng chữ tín và là điểm tựa vững chãi cho gia đình và sự nghiệp. Trang sức vàng ta hoặc vàng 18K đính đá thạch anh vàng, mắt hổ giúp tích lũy tài lộc bền vững và gìn giữ bình an trọn đời.',
  },
};

export function calculateDetailedFengShui(solarDateStr: string): DetailedElementInfo {
  const parts = solarDateStr.split('-');
  const y = parseInt(parts[0], 10) || 1996;
  const m = parseInt(parts[1], 10) || 1;
  const d = parseInt(parts[2], 10) || 1;

  const lunarYear = getLunarYearFromSolar(y, m, d);
  const canChi = getCanChiFromLunarYear(lunarYear);

  // Thiên can + Địa chi formula
  const canVal = getCanValue(lunarYear);
  const chiVal = getChiValue(lunarYear);
  let sum = canVal + chiVal;
  if (sum > 5) sum -= 5;

  const elementMap: Record<number, FengShuiElement> = {
    1: 'METAL',
    2: 'WATER',
    3: 'FIRE',
    4: 'EARTH',
    5: 'WOOD',
  };
  const calculatedElement = elementMap[sum] || 'WOOD';

  const napAmEntry = NAP_AM_TABLE[canChi] || {
    napAm: 'Bản Mệnh',
    element: calculatedElement,
    meaning: '',
  };

  const profile = ELEMENT_PROFILES[napAmEntry.element];

  return {
    element: napAmEntry.element,
    name: profile.name,
    lunarYear,
    solarYear: y,
    canChi,
    napAm: napAmEntry.napAm,
    meaning: napAmEntry.meaning,
    fullName: `${canChi} – ${napAmEntry.napAm}`,
    supportingElement: profile.supportingElement,
    supportingName: profile.supportingName,
    supportingDesc: profile.supportingDesc,
    restrainingElement: profile.restrainingElement,
    restrainingName: profile.restrainingName,
    luckyColors: profile.luckyColors,
    avoidColors: profile.avoidColors,
    luckyStones: profile.luckyStones,
    luckyMaterials: profile.luckyMaterials,
    explanation: profile.explanation,
  };
}
