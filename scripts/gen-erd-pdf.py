# -*- coding: utf-8 -*-
"""FoodPet ADB 의미화 레이어 ERD — IE(까마귀발) 표기법, A3 가로 PDF (ddl.sql v2 기준)"""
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

class Box:
    def __init__(self, title, sub, x, top, w, pk, attrs, pk_fk=False):
        self.title, self.sub, self.x, self.top, self.w = title, sub, x, top, w
        self.pk, self.attrs, self.pk_fk = pk, attrs, pk_fk
        self.h = PK_H + len(attrs) * ROW_H + PAD_B
        self.bottom = top - self.h
        self.cx = x + w / 2

    def draw(self):
        x, top, w, h = self.x, self.top, self.w, self.h
        # 그림자(예제 스타일) + 본체
        c.setFillColorRGB(0.75, 0.75, 0.75); c.setStrokeColorRGB(0.75, 0.75, 0.75)
        c.rect(x + 3, top - h - 3, w, h, fill=1, stroke=0)
        c.setFillColorRGB(1, 1, 1); c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(1)
        c.rect(x, top - h, w, h, fill=1, stroke=1)
        c.line(x, top - PK_H, x + w, top - PK_H)  # PK 구획선
        # 엔티티명(박스 위)
        c.setFillColorRGB(0, 0, 0)
        c.setFont("MalgunBd", 9); c.drawString(x, top + 4, self.title)
        tw = c.stringWidth(self.title, "MalgunBd", 9)
        c.setFont("Malgun", 7.5); c.drawString(x + tw + 5, top + 4, self.sub)
        # PK
        c.setFont("MalgunBd", 8.5)
        c.drawString(x + 6, top - 14, self.pk + ("  (FK)" if self.pk_fk else ""))
        # 속성
        c.setFont("Malgun", 8)
        for i, a in enumerate(self.attrs):
            c.drawString(x + 6, top - PK_H - 11 - i * ROW_H, a)

    # 변 위 접점 좌표
    def edge(self, side, frac=0.5):
        if side == "L": return (self.x, self.top - self.h * frac)
        if side == "R": return (self.x + self.w, self.top - self.h * frac)
        if side == "T": return (self.x + self.w * frac, self.top)
        if side == "B": return (self.x + self.w * frac, self.bottom)

# ── 엔티티 정의 (ddl.sql v2와 1:1) ─────────────────────────────────────────
dic = Box("TAG_DICTIONARY", "통제 어휘 사전(조인 축)", 60, 745, 200, "tag_code",
          ["kind", "label", "valence", "arousal", "active", "created_at"])
ali = Box("TAG_ALIAS", "자유표현 승격 통로", 60, 505, 200, "alias_id",
          ["alias_text", "tag_code  (FK)", "source", "confidence", "status", "created_at", "updated_at"])
tag = Box("MENU_TAG", "메뉴 감성 태그(검수 대상)", 360, 768, 210, "tag_id",
          ["menu_id  (FK)", "tag_code  (FK)", "confidence", "source", "review_status",
           "reviewed_by", "reviewed_at", "created_at", "updated_at"])
ref = Box("MENU_REF", "메뉴 참조(허브)", 360, 580, 210, "menu_id",
          ["external_menu_id", "shop_ref", "shop_name_cache", "name_cache", "source_system",
           "is_active", "source_updated_at", "last_seen_at", "created_at"])
emo = Box("EMOTION_EVENT", "감정×주문 신호", 360, 355, 210, "event_id",
          ["user_uuid", "menu_id  (FK)", "order_ref", "emotion_code  (FK)", "emotion_raw",
           "ordered_at", "source", "created_at"])
nut = Box("MENU_NUTRITION", "영양·알레르겐 보강(1:1)", 690, 775, 205, "menu_id",
          ["kcal", "carbs", "protein", "fat", "sodium", "sugar", "fiber",
           "allergens  (JSON)", "source", "review_status", "reviewed_by", "reviewed_at", "updated_at"],
          pk_fk=True)
emb = Box("MENU_EMBEDDING", "임베딩 벡터(Vector Search)", 690, 485, 205, "embedding_id",
          ["menu_id  (FK)", "embedding_text", "embedding_model", "content_hash",
           "is_current", "embedding  (VECTOR)", "created_at"])
boxes = [dic, ali, tag, ref, emo, nut, emb]

# 레이아웃 검증 — 페이지 경계·박스 겹침(제목 여백 포함) 어서션
for b in boxes:
    assert b.x >= 30 and b.x + b.w <= W - 30 and b.bottom >= 40 and b.top + 16 <= H - 30, b.title
for i, a in enumerate(boxes):
    for b in boxes[i + 1:]:
        sep = (a.x + a.w + 8 < b.x or b.x + b.w + 8 < a.x or
               a.bottom - 20 > b.top or b.bottom - 20 > a.top)
        assert sep, f"overlap: {a.title} / {b.title}"

# 박스 먼저(관계선이 위에 얹힘)
for b in boxes:
    b.draw()

# ── 관계선 + IE 기수성 기호 ────────────────────────────────────────────────
def _unit(p, q):
    dx, dy = q[0] - p[0], q[1] - p[1]
    d = math.hypot(dx, dy) or 1.0
    return dx / d, dy / d

def draw_symbol(end, prev, kind):
    """end 지점(엔티티 변)에 기수성 기호. prev→end 방향 기준.
    kind: 'one'(─┼), 'zero_one'(─O┼), 'many'(≡<), 'zero_many'(─O<)"""
    ux, uy = _unit(prev, end)
    px, py = -uy, ux  # 수직 벡터
    c.setDash()  # 기호는 항상 실선
    c.setLineWidth(1)
    def tick(dist, half=5):
        mx, my = end[0] - ux * dist, end[1] - uy * dist
        c.line(mx - px * half, my - py * half, mx + px * half, my + py * half)
    def circle(dist, r=3.6):
        mx, my = end[0] - ux * dist, end[1] - uy * dist
        c.circle(mx, my, r, stroke=1, fill=0)
    def crow(spread=6, depth=13):
        ix, iy = end[0] - ux * depth, end[1] - uy * depth
        c.line(ix, iy, end[0] + px * spread, end[1] + py * spread)
        c.line(ix, iy, end[0], end[1])
        c.line(ix, iy, end[0] - px * spread, end[1] - py * spread)
    if kind == "one":       tick(10)
    elif kind == "zero_one": circle(17); tick(9)
    elif kind == "many":    crow()
    elif kind == "zero_many": circle(20); crow()

def rel(points, parent_kind, child_kind, dashed=True):
    """points[0]=부모 변 접점 … points[-1]=자식 변 접점. 폴리라인 + 양끝 기호."""
    c.setLineWidth(1)
    c.setDash(4, 3) if dashed else c.setDash()
    for a, b in zip(points, points[1:]):
        c.line(a[0], a[1], b[0], b[1])
    c.setDash()
    draw_symbol(points[0], points[1], parent_kind)              # 부모 끝
    draw_symbol(points[-1], points[-2], child_kind)             # 자식 끝

BLACK = (0, 0, 0)
c.setStrokeColorRGB(*BLACK)

# dictionary ─< alias (1 : 0..N, 비식별) — 제목 텍스트 우측 통로(frac 0.88)
rel([dic.edge("B", 0.88), ali.edge("T", 0.88)], "one", "zero_many")
# dictionary ─< menu_tag (1 : 0..N, 비식별)
rel([dic.edge("R", 0.30), tag.edge("L", 0.55)], "one", "zero_many")
# dictionary ─< emotion_event (0..1 : 0..N — emotion_code nullable, 비식별, 좌측 우회 엘보)
# 코리도 y=316(알리아스 하단 388 아래·범례 상단 270 위) — 겹침 없는 통로
p0 = dic.edge("L", 0.5)
pe = emo.edge("L", 0.30)
rel([p0, (36, p0[1]), (36, pe[1]), pe], "zero_one", "zero_many")
# menu_ref ─< menu_tag (1 : 0..N, 비식별) — 제목 텍스트 우측 통로(frac 0.8)
rel([ref.edge("T", 0.8), tag.edge("B", 0.8)], "one", "zero_many")
# menu_ref ── menu_nutrition (1 : 0..1, 식별 — PK=FK, 실선)
rel([ref.edge("R", 0.25), nut.edge("L", 0.60)], "one", "zero_one", dashed=False)
# menu_ref ─< menu_embedding (1 : 0..N, 비식별)
rel([ref.edge("R", 0.70), emb.edge("L", 0.45)], "one", "zero_many")
# menu_ref ─< emotion_event (1 : 0..N, 비식별) — 제목 텍스트 우측 통로(frac 0.85)
rel([ref.edge("B", 0.85), emo.edge("T", 0.85)], "one", "zero_many")

# ── 제목 ──────────────────────────────────────────────────────────────────
c.setFont("MalgunBd", 15)
c.drawString(60, H - 42, "FoodPet — OCI ADB 의미화 레이어 ERD")
c.setFont("Malgun", 9)
c.drawString(60, H - 58, "IE(까마귀발) 표기 · 근거: foodpet/docs/oci/ddl.sql v2 — 데이터모델 재정리 개정안 §8-4·§10-3 승인(2026-07-08) · 테이블 접두사 FOODPET_ 생략")

# ── 범례 ──────────────────────────────────────────────────────────────────
lx, ltop, lw, lh = 60, 270, 200, 128
c.setLineWidth(1); c.rect(lx, ltop - lh, lw, lh)
c.setFont("MalgunBd", 9); c.drawString(lx + 8, ltop - 16, "범례")
c.setFont("Malgun", 8)
def legend_line(i, kind, label, dashed=False):
    y = ltop - 34 - i * 18
    c.setDash(4, 3) if dashed else c.setDash()
    c.line(lx + 10, y, lx + 58, y)
    c.setDash()
    draw_symbol((lx + 58, y), (lx + 10, y), kind)
    c.setFont("Malgun", 8); c.drawString(lx + 66, y - 3, label)
legend_line(0, "one", "정확히 1 (필수)")
legend_line(1, "zero_one", "0 또는 1")
legend_line(2, "zero_many", "0 이상 다수 (0..N)")
c.drawString(lx + 10, ltop - 34 - 3 * 18 - 3, "실선 = 식별 관계(FK가 PK)")
c.drawString(lx + 10, ltop - 34 - 4 * 18 - 3, "점선 = 비식별 관계 · (FK) = 외래키")

# ── 설계 노트 ─────────────────────────────────────────────────────────────
nx, ntop, nw = 940, 790, 215
notes = [
    ("소유권 경계", ["가게·주문·가격은 요기요/mock 소유.", "shop_ref · order_ref 는 외부 참조", "문자열(FK 아님) — ADB는 커머스를", "복제하지 않는다."]),
    ("V_MENU_ENRICHMENT (뷰)", ["approved 태그 + 영양을 menu_id로", "사전 조인 — 앱의 단일 소비 표면.", "approved-only 규칙을 뷰가 강제."]),
    ("하이브리드 2계층 어휘", ["emotion_code = 조인 축(통제어휘,", "valence/arousal 좌표로 이웃 조인).", "emotion_raw = 자유표현(개방) —", "펫 대사 생성 재료. 코드 라벨의", "대사 노출 금지."]),
    ("개인정보", ["user_uuid = 익명 UUID (PII 금지)"]),
]
c.setLineWidth(1)
nh = 30 + sum(16 + len(body) * 12 + 8 for _, body in notes)
c.rect(nx, ntop - nh, nw, nh)
c.setFont("MalgunBd", 9); c.drawString(nx + 8, ntop - 16, "설계 노트")
yy = ntop - 34
for head, body in notes:
    c.setFont("MalgunBd", 8); c.drawString(nx + 8, yy, "· " + head); yy -= 13
    c.setFont("Malgun", 7.5)
    for line in body:
        c.drawString(nx + 16, yy, line); yy -= 12
    yy -= 8

c.showPage()
c.save()
print("OK:", OUT)
