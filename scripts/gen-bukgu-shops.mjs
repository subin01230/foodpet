/* 공공데이터(광주 북구 음식점현황) → src/data/bukguShops.js 생성기.
   실행: BUKGU_KEY=<serviceKey> node gen_bukgu.mjs <출력경로>            */
import fs from "node:fs";

const KEY = process.env.BUKGU_KEY;
const OUT = process.argv[2];
if (!KEY || !OUT) { console.error("BUKGU_KEY env + 출력경로 인자 필요"); process.exit(1); }
const BASE = "https://api.odcloud.kr/api/15040931/v1/uddi:a9fc3018-7198-4a15-8e86-8bc99d76165d";

// 상호명 → 카테고리 추정 규칙 (첫 매치 우선). 데모 탭 체계와 동일한 라벨.
const RULES = [
  ["치킨", /치킨|통닭|닭강정|후라이드|비비큐|교촌|굽네|푸라닭|네네치|호식이|처갓집|멕시카나|또래오래|bbq|bhc/i],
  ["버거", /버거|햄버거/i],
  ["피자/양식", /피자|파스타|스파게티|스테이크|이태리|이탈리|피제리아|리조또|비스트로|파스토/i],
  ["중식", /반점|중화|중국집|짬뽕|짜장|마라탕|마라샹|양꼬치|훠궈|딤섬/i],
  ["일식", /초밥|스시|사시미|횟집|참치|라멘|우동|소바|돈까스|돈가스|돈카츠|카츠|이자카야|텐동|규동|오마카세|일식|덮밥/i],
  ["분식", /분식|떡볶이|김밥|순대|만두|토스트|컵밥|와플/i],
  ["건강식", /샐러드|포케|보울|샌드위치|다이어트|건강/i],
  ["한식", /국밥|백반|한식|찌개|감자탕|삼겹|갈비|족발|보쌈|곱창|막창|닭갈비|추어탕|설렁탕|해장국|한우|칼국수|수제비|냉면|국수|밥상|식당|한정식|숯불|구이|전골|오리|장어|매운탕|아구|낙지|보리밥|비빔밥|두부|버섯|가든|촌|정식|쭈꾸미|돼지|국물/i],
];
const CAFE = /카페|커피|cafe|coffee|베이커리|빵|제과|디저트|케이크|도넛|빙수|스무디|쥬스|주스|차|티룸/i;

const inferCat = (name) => { for (const [c, re] of RULES) if (re.test(name)) return c; return null; };
const dongOf = (row) => {
  const m = (row["소재지(도로명)"] || "").match(/\(([^)]*동[0-9가-힣]*)\)\s*$/);
  if (m) return m[1].replace(/\d+가$/, "").trim();
  const m2 = (row["소재지(지번)"] || "").match(/북구\s+(\S+?동)/);
  return m2 ? m2[1] : "북구";
};

const all = [];
for (let p = 1; p <= 7; p++) {
  const res = await fetch(`${BASE}?page=${p}&perPage=1000&returnType=JSON&serviceKey=${KEY}`);
  if (!res.ok) throw new Error(`page ${p}: HTTP ${res.status}`);
  const j = await res.json();
  all.push(...(j.data || []));
  console.log(`page ${p}: +${j.currentCount} (누적 ${all.length})`);
}

const stats = { total: all.length, byType: {}, cafeLike: 0, tagged: 0, byCat: {}, dataDate: null };
const tagged = [];
for (const r of all) {
  const type = r["업종명"] || "?";
  stats.byType[type] = (stats.byType[type] || 0) + 1;
  stats.dataDate = stats.dataDate || r["데이터기준일자"] || null;
  const name = (r["업소명"] || "").trim();
  if (!name || name.length > 20) continue;
  if (CAFE.test(name)) { stats.cafeLike++; continue; }
  const cat = inferCat(name);
  if (!cat) continue;
  stats.tagged++;
  stats.byCat[cat] = (stats.byCat[cat] || 0) + 1;
  tagged.push({ name, cat, dong: dongOf(r), address: (r["소재지(도로명)"] || r["소재지(지번)"] || "").trim(), since: (r["영업자시작일"] || "").slice(0, 4) });
}

// 큐레이션: 카테고리별 정원, 최신 개업 우선, 동(洞) 분산, 결정론적(무작위 없음)
const QUOTA = { "한식": 8, "분식": 5, "치킨": 5, "일식": 5, "중식": 5, "피자/양식": 4, "버거": 2, "건강식": 2 };
const EMOJI = { "한식": "🍚", "분식": "🌶️", "치킨": "🍗", "일식": "🍥", "중식": "🍜", "피자/양식": "🍕", "버거": "🍔", "건강식": "🥗" };
const seen = new Set();
const picked = [];
for (const [cat, quota] of Object.entries(QUOTA)) {
  const cands = tagged
    .filter((t) => t.cat === cat && t.name.length <= 12 && t.address)
    .sort((a, b) => (b.since || "").localeCompare(a.since || "") || a.name.localeCompare(b.name, "ko"));
  const out = []; const usedDong = new Set();
  for (const c of cands) { if (out.length >= quota) break; if (!usedDong.has(c.dong) && !seen.has(c.name)) { out.push(c); usedDong.add(c.dong); seen.add(c.name); } }
  for (const c of cands) { if (out.length >= quota) break; if (!seen.has(c.name)) { out.push(c); seen.add(c.name); } }
  picked.push(...out);
}

const shops = picked.map((t, i) => ({
  id: `bk-${String(i + 1).padStart(3, "0")}`,
  name: t.name, area: t.dong, address: t.address, cat: t.cat,
  public: true, rating: null, reviews: null, eta: null, fee: null, minOrder: null,
  badges: ["공공데이터"], thumb: EMOJI[t.cat] || "🍽️", tint: "#EEF2F7", since: t.since || null,
}));

const pct = Math.round((stats.tagged / stats.total) * 1000) / 10;
const header = `/* ============================================================================
   bukguShops — 광주광역시 북구 "실존" 음식점 (공공데이터 스냅샷, 자동 생성)
   ----------------------------------------------------------------------------
   ⚠️ 이 파일은 생성물입니다. 수정 대신 재생성하세요.
   출처: 공공데이터포털 15040931 "광주광역시 북구_음식점현황"
         (기준일 ${stats.dataDate} · 총 ${stats.total.toLocaleString("en-US")}곳 · 이용허락범위 제한 없음)
   재생성: BUKGU_KEY=<data.go.kr serviceKey> node gen_bukgu.mjs <이 파일 경로>
           (키는 .env.local — 저장소에 커밋 금지)

   정직성 원칙(실존 상호이므로):
   · 평점·리뷰수·배달시간·배달비·최소주문 = 날조 금지 → 전부 null 유지
   · 메뉴는 이 파일에 없음 — shopCatalog 가 같은 카테고리 가상 템플릿을
     "시연용 예시(sample:true)"로 부착한다 (UI 에 예시 표기 필수)
   · 카테고리는 상호명 키워드 추정(콜드스타트 초벌 태깅) — 사람 검수 전 단계.
     전체 ${stats.total.toLocaleString("en-US")}곳 중 키워드 태깅 성공 ${stats.tagged.toLocaleString("en-US")}곳(${pct}%),
     나머지는 사람 검수·벡터 유사도 태깅 대상 = AI Vector Search 서사의 실측 근거.
============================================================================ */

export const BUKGU_STATS = ${JSON.stringify({ total: stats.total, tagged: stats.tagged, taggedRate: pct, cafeLike: stats.cafeLike, byType: stats.byType, byCat: stats.byCat, dataDate: stats.dataDate }, null, 2)};

export const BUKGU_SHOPS = [
`;
const lines = shops.map((s) => "  " + JSON.stringify(s)).join(",\n");
fs.writeFileSync(OUT, header + lines + ",\n];\n", "utf8");
console.log(`\n생성 완료: ${OUT}`);
console.log(`통계: 총 ${stats.total} · 태깅 ${stats.tagged}(${pct}%) · 카페류 ${stats.cafeLike} · 큐레이션 ${shops.length}곳`);
console.log("byCat:", JSON.stringify(stats.byCat));
