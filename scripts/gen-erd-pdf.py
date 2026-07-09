# -*- coding: utf-8 -*-
"""FoodPet ADB 의미화 레이어 ERD — IE(까마귀발) 표기, A3 가로 PDF.
근거: docs/oci/ddl.sql v2 · 3자 ERD 검수 반영(AK/뷰/외부경계/동사구/음영/도메인).
재생성: python scripts/gen-erd-pdf.py"""
import math
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A3, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("Malgun", r"C:\Windows\Fonts\malgun.ttf"))
pdfmetrics.registerFont(TTFont("MalgunBd", r"C:\Windows\Fonts\malgunbd.ttf"))

OUT = r"C:\Users\subin\Documents\jupyter-share\foodpet\docs\oci\FoodPet_ADB_ERD.pdf"
W, H = landscape(A3)  # 1190.55 x 841.89
c = canvas.Canvas(OUT, pagesize=(W, H))

PK_H, ROW_H, PAD_B = 20, 13, 6
SHADE = (0.93, 0.95, 0.99)  # 검수 대상(review_status) 박스 배경

class Box:
    def __init__(self, title, sub, x, top, w, pk, attrs, pk_note="", shade=False):
        self.title, self.sub, self.x, self.top, self.w = title, sub, x, top, w
        self.pk, self.attrs, self.pk_note, self.shade = pk, attrs, pk_note, shade
        self.h = PK_H + len(attrs) * ROW_H + PAD_B
        self.bottom = top - self.h
        self.cx = x + w / 2

    def draw(self):
        x, top, w, h = self.x, self.top, self.w, self.h
        c.setFillColorRGB(0.75, 0.75, 0.75); c.setStrokeColorRGB(0.75, 0.75, 0.75)
        c.rect(x + 3, top - h - 3, w, h, fill=1, stroke=0)  # 그림자
        c.setFillColorRGB(*(SHADE if self.shade else (1, 1, 1)))
        c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(1)
        c.rect(x, top - h, w, h, fill=1, stroke=1)
        c.line(x, top - PK_H, x + w, top - PK_H)
        c.setFillColorRGB(0, 0, 0)
        c.setFont("MalgunBd", 9); c.drawString(x, top + 4, self.title)
        tw = c.stringWidth(self.title, "MalgunBd", 9)
        c.setFont("Malgun", 7.3); c.drawString(x + tw + 5, top + 4, self.sub)
        c.setFont("MalgunBd", 8.5); c.drawString(x + 6, top - 14, self.pk)
        if self.pk_note:
            pw = c.stringWidth(self.pk, "MalgunBd", 8.5)
            c.setFont("Malgun", 7); c.drawString(x + 6 + pw + 4, top - 14, self.pk_note)
        for i, a in enumerate(self.attrs):
            bold = "(VECTOR)" in a
            c.setFont("MalgunBd" if bold else "Malgun", 8)
            c.drawString(x + 6, top - PK_H - 11 - i * ROW_H, a)

    def edge(self, side, frac=0.5):
        if side == "L": return (self.x, self.top - self.h * frac)
        if side == "R": return (self.x + self.w, self.top - self.h * frac)
        if side == "T": return (self.x + self.w * frac, self.top)
        if side == "B": return (self.x + self.w * frac, self.bottom)

# ── 엔티티 (ddl.sql v2 + 검수 반영: AK 대체키 · FK · NULL · {ext} 외부참조) ──
dic = Box("TAG_DICTIONARY", "통제 어휘 사전(조인 축)", 70, 755, 200, "tag_code",
          ["kind  (CHECK)", "label", "valence  (-1~1)", "arousal  (0~1)", "active", "created_at"])
ali = Box("TAG_ALIAS", "자유표현 승격 통로", 70, 620, 200, "alias_id", ["alias_text  (AK)",
          "tag_code  (FK, AK)", "source", "confidence", "status", "created_at", "updated_at"], pk_note="(IDENTITY)")
tag = Box("MENU_TAG", "메뉴 감성 태그 · 검수대상", 345, 755, 215, "tag_id",
          ["menu_id  (FK, AK)", "tag_code  (FK, AK)", "confidence", "source", "review_status ▨",
           "reviewed_by", "reviewed_at", "created_at", "updated_at"], pk_note="(IDENTITY)", shade=True)
ref = Box("MENU_REF", "메뉴 참조(허브)", 345, 585, 215, "menu_id",
          ["external_menu_id  {ext}", "shop_ref  {ext}", "shop_name_cache", "name_cache",
           "source_system", "is_active", "source_updated_at", "last_seen_at", "created_at"])
emo = Box("EMOTION_EVENT", "감정×주문 신호", 345, 413, 215, "event_id",
          ["user_uuid", "menu_id  (FK, AK)", "order_ref  (AK, {ext})", "emotion_code  (FK, NULL)",
           "emotion_raw", "ordered_at", "source", "created_at"], pk_note="(IDENTITY)")
nut = Box("MENU_NUTRITION", "영양·알레르겐 보강 · 검수대상", 615, 755, 210, "menu_id",
          ["kcal", "carbs", "protein", "fat", "sodium", "sugar", "fiber", "allergens  (JSON)",
           "source", "review_status ▨", "reviewed_by", "reviewed_at", "updated_at"],
          pk_note="(FK · 식별관계)", shade=True)
emb = Box("MENU_EMBEDDING", "임베딩 벡터", 615, 533, 210, "embedding_id",
          ["menu_id  (FK, AK)", "embedding_text", "embedding_model  (AK)", "content_hash",
           "is_current", "embedding  (VECTOR)", "created_at"], pk_note="(IDENTITY)")
boxes = [dic, ali, tag, ref, emo, nut, emb]

for b in boxes:
    assert b.x >= 45 and b.x + b.w <= W - 30 and b.bottom >= 40 and b.top + 16 <= H - 30, b.title
for i, a in enumerate(boxes):
    for b in boxes[i + 1:]:
        sep = (a.x + a.w + 8 < b.x or b.x + b.w + 8 < a.x or a.bottom - 20 > b.top or b.bottom - 20 > a.top)
        assert sep, f"overlap: {a.title} / {b.title}"

# ── 소유권 경계 컨테이너 (ADB) — 테이블 뒤에 옅게 ─────────────────────────
c.setStrokeColorRGB(0.55, 0.6, 0.7); c.setLineWidth(1.2); c.setDash(2, 3)
c.roundRect(50, 272, 795, 508, 10, stroke=1, fill=0)
c.setDash()
c.setFillColorRGB(0.4, 0.45, 0.55); c.setFont("MalgunBd", 8)
c.drawCentredString(690, 772, "◯ 경계 안 = OCI ADB 23ai (FoodPet 소유)")  # 부제목 아래·박스 제목 위, 우측 여백
c.setFillColorRGB(0, 0, 0)

for b in boxes:
    b.draw()

# ── 관계선 + IE 기수성 기호 ────────────────────────────────────────────────
def _unit(p, q):
    dx, dy = q[0] - p[0], q[1] - p[1]; d = math.hypot(dx, dy) or 1.0
    return dx / d, dy / d

def draw_symbol(end, prev, kind):
    ux, uy = _unit(prev, end); px, py = -uy, ux
    c.setDash(); c.setLineWidth(1)
    def tick(dist, half=5):
        mx, my = end[0] - ux * dist, end[1] - uy * dist
        c.line(mx - px * half, my - py * half, mx + px * half, my + py * half)
    def circle(dist, r=3.6):
        mx, my = end[0] - ux * dist, end[1] - uy * dist
        c.circle(mx, my, r, stroke=1, fill=0)
    def crow(spread=6, depth=13):
        ix, iy = end[0] - ux * depth, end[1] - uy * depth
        c.line(ix, iy, end[0] + px * spread, end[1] + py * spread)
        c.line(ix, iy, end[0], end[1]); c.line(ix, iy, end[0] - px * spread, end[1] - py * spread)
    if kind == "one": tick(10)
    elif kind == "zero_one": circle(17); tick(9)
    elif kind == "many": crow()
    elif kind == "zero_many": circle(20); crow()

def rel(points, parent_kind, child_kind, dashed=True, label=None):
    c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(1)
    c.setDash(4, 3) if dashed else c.setDash()
    for a, b in zip(points, points[1:]):
        c.line(a[0], a[1], b[0], b[1])
    c.setDash()
    draw_symbol(points[0], points[1], parent_kind)
    draw_symbol(points[-1], points[-2], child_kind)
    if label:
        # 첫 세그먼트 중점(엔티티 사이 빈 간격)에 배치 — 박스 내용과 겹침 회피
        mx = (points[0][0] + points[1][0]) / 2
        my = (points[0][1] + points[1][1]) / 2
        c.setFillColorRGB(0.35, 0.35, 0.35); c.setFont("Malgun", 6.8)
        c.drawCentredString(mx, my + 3, label); c.setFillColorRGB(0, 0, 0)

rel([dic.edge("B", 0.85), ali.edge("T", 0.85)], "one", "zero_many", label="별칭 승격")
rel([dic.edge("R", 0.30), tag.edge("L", 0.55)], "one", "zero_many", label="메뉴 분류")
p0 = dic.edge("L", 0.5); pe = emo.edge("L", 0.30)
rel([p0, (36, p0[1]), (36, pe[1]), pe], "zero_one", "zero_many", label="감정 축")
rel([ref.edge("T", 0.8), tag.edge("B", 0.8)], "one", "zero_many", label="태그 보유")
rel([ref.edge("R", 0.25), nut.edge("L", 0.60)], "one", "zero_one", dashed=False, label="영양 1:1(식별)")
rel([ref.edge("R", 0.70), emb.edge("L", 0.45)], "one", "zero_many", label="임베딩")
rel([ref.edge("B", 0.85), emo.edge("T", 0.85)], "one", "zero_many", label="주문 기록")

# ── V_MENU_ENRICHMENT 뷰 박스 + 의존선(기수성 기호 없음, 열린 화살표) ──────
# 박스를 아래로 내려(top=232) 의존선 수직 진입 여유 확보 — 선이 박스 상단
# 경계선과 겹치지 않게 한다(시인성).
c.setDash(3, 3); c.setStrokeColorRGB(0.3, 0.45, 0.35); c.setLineWidth(1)
c.setFillColorRGB(0.95, 0.98, 0.95)
c.roundRect(605, 150, 258, 82, 6, stroke=1, fill=1)
c.setDash()
c.setFillColorRGB(0.15, 0.35, 0.2); c.setFont("MalgunBd", 8.5)
c.drawString(613, 220, "«view»  V_MENU_ENRICHMENT")
c.setFont("Malgun", 7.3); c.setFillColorRGB(0.2, 0.3, 0.25)
c.drawString(613, 206, "approved 태그·영양 + active 사전만 조인")
c.drawString(613, 194, "→ 앱의 단일 소비 표면 (읽기 전용)")
c.drawString(613, 182, "읽음: menu_ref · menu_tag · dictionary · nutrition")
c.drawString(613, 170, "(점선=대표 의존 3개 · embedding 미포함)")
c.setFillColorRGB(0, 0, 0)

def dep(points):
    c.setStrokeColorRGB(0.35, 0.5, 0.4); c.setLineWidth(0.9); c.setDash(2, 3)
    for a, b in zip(points, points[1:]):
        c.line(a[0], a[1], b[0], b[1])
    c.setDash()
    ux, uy = _unit(points[-2], points[-1]); px, py = -uy, ux
    e = points[-1]
    c.line(e[0], e[1], e[0] - ux * 7 + px * 4, e[1] - uy * 7 + py * 4)
    c.line(e[0], e[1], e[0] - ux * 7 - px * 4, e[1] - uy * 7 - py * 4)
    c.setStrokeColorRGB(0, 0, 0)
vt = 232  # 뷰 박스 상단 — 여기서 수직으로 빠져나와 상단 경계선과 분리
dep([(838, vt), (838, 650), (nut.x + nut.w, 650)])                       # → nutrition(우측 마진 통로)
dep([(720, vt), (720, 258), (590, 258), (590, 530), (ref.x + ref.w, 530)])  # → menu_ref
dep([(700, vt), (700, 266), (578, 266), (578, 690), (tag.x + tag.w, 690)])  # → menu_tag
# dictionary 의존선은 생략(하단 경계선 영역 교차 방지) — 박스 텍스트로 표기

# ── 외부 커머스 경계 (요기요/mock) — FK 아님, 기수성 기호 금지 ─────────────
c.setStrokeColorRGB(0.5, 0.5, 0.5); c.setLineWidth(1); c.setFillColorRGB(0.94, 0.94, 0.94)
c.setDash(3, 2)
c.roundRect(70, 196, 218, 56, 6, stroke=1, fill=1); c.setDash()
c.setFillColorRGB(0.3, 0.3, 0.3); c.setFont("MalgunBd", 8.3)
c.drawString(78, 236, "요기요 / mock  (커머스 — 소유 밖)")
c.setFont("Malgun", 7.2)
c.drawString(78, 222, "가게 · 메뉴 · 주문 · 가격")
c.drawString(78, 210, "shop_ref · order_ref = 논리 참조 (FK 아님)")
# 경계 참조선(점선, 열린 화살표, 기수성 기호 금지) → EMOTION_EVENT(order_ref).
# 이 선은 위 외부 박스와 EMOTION_EVENT 를 잇는 유일한 선이므로 라벨은 화살표 옆에.
c.setStrokeColorRGB(0.5, 0.5, 0.5); c.setLineWidth(1); c.setDash(2, 3)
# order_ref 행(frac 0.44)에 연결 — dict→emotion 관계선(frac 0.30)과 겹치지 않게 분리
bx0, by0 = 288, 226; bx1, by1 = emo.x, emo.top - emo.h * 0.44
c.line(bx0, by0, bx1, by1); c.setDash()
uxb, uyb = _unit((bx0, by0), (bx1, by1))
c.line(bx1, by1, bx1 - uxb * 7 + (-uyb) * 4, by1 - uyb * 7 + uxb * 4)
c.line(bx1, by1, bx1 - uxb * 7 - (-uyb) * 4, by1 - uyb * 7 - uxb * 4)
c.setFillColorRGB(0.4, 0.4, 0.4); c.setFont("Malgun", 6.8)
c.drawRightString(bx1 - 4, by1 + 5, "논리 참조 · FK 아님")  # 화살표(emotion) 바로 옆
c.setFillColorRGB(0, 0, 0); c.setStrokeColorRGB(0, 0, 0)

# ── 제목 ──────────────────────────────────────────────────────────────────
c.setFont("MalgunBd", 15); c.drawString(60, H - 42, "FoodPet — OCI ADB 의미화 레이어 ERD")
c.setFont("Malgun", 9)
c.drawString(60, H - 58, "IE(까마귀발) 표기 · ddl.sql v2 · 3자 검수 반영(AK 대체키·뷰·외부경계·동사구·검수대상 음영) · 접두사 FOODPET_ 생략")

# ── 범례 ──────────────────────────────────────────────────────────────────
lx, ltop, lw, lh = 70, 185, 218, 132
c.setLineWidth(1); c.setStrokeColorRGB(0, 0, 0); c.rect(lx, ltop - lh, lw, lh)
c.setFont("MalgunBd", 9); c.drawString(lx + 8, ltop - 15, "범례")
def legend_line(i, kind, label):
    y = ltop - 32 - i * 16
    c.setDash(); c.setStrokeColorRGB(0, 0, 0); c.line(lx + 10, y, lx + 52, y)
    draw_symbol((lx + 52, y), (lx + 10, y), kind)
    c.setFont("Malgun", 7.6); c.setFillColorRGB(0, 0, 0); c.drawString(lx + 60, y - 3, label)
legend_line(0, "one", "정확히 1 (필수)")
legend_line(1, "zero_one", "0 또는 1")
legend_line(2, "zero_many", "0 이상 다수 (0..N)")
c.setFont("Malgun", 7.6)
c.drawString(lx + 10, ltop - 32 - 3 * 16 - 2, "실선=식별(FK가 PK) · 점선=비식별")
c.drawString(lx + 10, ltop - 32 - 4 * 16 - 2, "AK=대체키(UNIQUE) · {ext}=외부참조(FK 아님)")
c.setFillColorRGB(*SHADE); c.rect(lx + 10, ltop - 32 - 5 * 16 - 8, 12, 10, fill=1, stroke=1)
c.setFillColorRGB(0, 0, 0); c.drawString(lx + 28, ltop - 32 - 5 * 16 - 6, "▨ 음영 = 검수대상(pending→approved)")

# ── 설계 노트 ─────────────────────────────────────────────────────────────
nx, ntop, nw = 858, 755, 300
notes = [
    ("소유권 경계", ["가게·주문·가격은 요기요/mock 소유.", "shop_ref·order_ref 는 외부 참조 문자열", "(FK 아님) — ADB는 커머스를 복제 안 함."]),
    ("V_MENU_ENRICHMENT (뷰)", ["approved 태그+영양을 menu_id로 사전", "조인 — 앱 단일 소비 표면. 뷰가", "approved-only 를 강제."]),
    ("하이브리드 2계층 어휘", ["emotion_code=조인 축(통제어휘,", "valence/arousal 좌표 이웃 조인).", "emotion_raw=자유표현(개방) — 펫 대사", "재료. 코드 라벨의 대사 노출 금지."]),
    ("검수 도메인", ["review_status: pending → approved/rejected.", "앱 소비는 approved 만. kind ∈ {emotion,", "texture, temperature, situation}."]),
    ("검수 반영 스키마 수정", ["emotion UNIQUE(order_ref, menu_id) —", "다품목 주문의 메뉴별 감정 허용.", "embedding: menu당 current 1건 유니크.", "valence/arousal CHECK 범위."]),
    ("개인정보", ["user_uuid = 익명 UUID (PII 금지)"]),
]
nh = 26 + sum(15 + len(body) * 11.5 + 7 for _, body in notes)
c.setLineWidth(1); c.rect(nx, ntop - nh, nw, nh)
c.setFont("MalgunBd", 9); c.drawString(nx + 8, ntop - 15, "설계 노트")
yy = ntop - 32
for head, body in notes:
    c.setFont("MalgunBd", 7.8); c.drawString(nx + 8, yy, "· " + head); yy -= 12.5
    c.setFont("Malgun", 7.2)
    for line in body:
        c.drawString(nx + 15, yy, line); yy -= 11.5
    yy -= 7

c.showPage(); c.save()
print("OK:", OUT)
