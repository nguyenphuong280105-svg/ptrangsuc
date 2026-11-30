// Test nạp âm calculation and lunar conversion

// Solar date of Lunar New Year (Mùng 1 Tết) for years 1930 to 2030
// Month is 1-indexed (1 = Jan, 2 = Feb)
const TET_DATES = {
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

function getLunarYear(solarYear, solarMonth, solarDay) {
  const tet = TET_DATES[solarYear];
  if (!tet) return solarYear;
  const [tetMonth, tetDay] = tet;
  if (solarMonth < tetMonth || (solarMonth === tetMonth && solarDay < tetDay)) {
    return solarYear - 1;
  }
  return solarYear;
}

// 60 Hoa Giáp Can Chi
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

function getCanChi(lunarYear) {
  const can = CAN[(lunarYear + 6) % 10];
  const chi = CHI[(lunarYear + 8) % 12];
  return `${can} ${chi}`;
}

// Can value: 0,1 -> 4; 2,3 -> 5; 4,5 -> 1; 6,7 -> 2; 8,9 -> 3
function getCanValue(lunarYear) {
  const lastDigit = lunarYear % 10;
  if (lastDigit === 0 || lastDigit === 1) return 4;
  if (lastDigit === 2 || lastDigit === 3) return 5;
  if (lastDigit === 4 || lastDigit === 5) return 1;
  if (lastDigit === 6 || lastDigit === 7) return 2;
  return 3; // 8, 9
}

// Chi value:
// 4 (Tý), 5 (Sửu), 10 (Ngọ), 11 (Mùi) -> 0
// 6 (Dần), 7 (Mão), 0 (Thân), 1 (Dậu) -> 1
// 8 (Thìn), 9 (Tỵ), 2 (Tuất), 3 (Hợi) -> 2
function getChiValue(lunarYear) {
  const mod12 = lunarYear % 12;
  if ([4, 5, 10, 11].includes(mod12)) return 0;
  if ([6, 7, 0, 1].includes(mod12)) return 1;
  return 2; // 8, 9, 2, 3
}

// 30 Nạp Âm
const NAP_AM_TABLE = {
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

function calculateMenh(solarDateStr) {
  const [yearStr, monthStr, dayStr] = solarDateStr.split('-');
  const y = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const d = parseInt(dayStr, 10);

  const lunarYear = getLunarYear(y, m, d);
  const canChi = getCanChi(lunarYear);

  // Formula
  const canVal = getCanValue(lunarYear);
  const chiVal = getChiValue(lunarYear);
  let sum = canVal + chiVal;
  if (sum > 5) sum -= 5;

  const elementMap = { 1: 'METAL', 2: 'WATER', 3: 'FIRE', 4: 'EARTH', 5: 'WOOD' };
  const calculatedElement = elementMap[sum];

  const napAmInfo = NAP_AM_TABLE[canChi] || {
    napAm: 'Bản Mệnh',
    element: calculatedElement,
    meaning: ''
  };

  return {
    solarYear: y,
    lunarYear,
    canChi,
    sum,
    element: napAmInfo.element,
    napAm: napAmInfo.napAm,
    meaning: napAmInfo.meaning,
    fullName: `${canChi} – ${napAmInfo.napAm}`
  };
}

// Unit test cases specified by user:
const testCases = [
  { input: '1985-06-15', expectedCanChi: 'Ất Sửu', expectedElement: 'METAL', expectedNapAm: 'Hải Trung Kim' },
  { input: '1988-07-20', expectedCanChi: 'Mậu Thìn', expectedElement: 'WOOD', expectedNapAm: 'Đại Lâm Mộc' },
  { input: '1990-06-15', expectedCanChi: 'Canh Ngọ', expectedElement: 'EARTH', expectedNapAm: 'Lộ Bàng Thổ' },
  { input: '1992-08-10', expectedCanChi: 'Nhâm Thân', expectedElement: 'METAL', expectedNapAm: 'Kiếm Phong Kim' },
  { input: '1995-05-12', expectedCanChi: 'Ất Hợi', expectedElement: 'FIRE', expectedNapAm: 'Sơn Đầu Hỏa' },
  { input: '1996-08-18', expectedCanChi: 'Bính Tý', expectedElement: 'WATER', expectedNapAm: 'Giản Hạ Thủy' },
  { input: '1998-04-10', expectedCanChi: 'Mậu Dần', expectedElement: 'EARTH', expectedNapAm: 'Thành Đầu Thổ' },
  { input: '2000-05-05', expectedCanChi: 'Canh Thìn', expectedElement: 'METAL', expectedNapAm: 'Bạch Lạp Kim' },
  { input: '2002-09-09', expectedCanChi: 'Nhâm Ngọ', expectedElement: 'WOOD', expectedNapAm: 'Dương Liễu Mộc' },
  // EDGE CASE: 20/01/1990 is before Tết Canh Ngọ (27/01/1990) -> lunar year 1989 Kỷ Tỵ -> Mộc (Đại Lâm Mộc)
  { input: '1990-01-20', expectedCanChi: 'Kỷ Tỵ', expectedElement: 'WOOD', expectedNapAm: 'Đại Lâm Mộc' },
];

console.log('--- RUNNING FENG SHUI UNIT TESTS ---');
let allPassed = true;
for (const tc of testCases) {
  const res = calculateMenh(tc.input);
  const match = res.canChi === tc.expectedCanChi && res.element === tc.expectedElement && res.napAm === tc.expectedNapAm;
  console.log(
    `[${match ? 'PASS' : 'FAIL'}] ${tc.input} -> ${res.fullName} (${res.element}) | Expected: ${tc.expectedCanChi} - ${tc.expectedNapAm} (${tc.expectedElement})`
  );
  if (!match) allPassed = false;
}

if (allPassed) {
  console.log('✅ ALL UNIT TESTS PASSED 100%!');
} else {
  console.error('❌ SOME TESTS FAILED');
  process.exit(1);
}
