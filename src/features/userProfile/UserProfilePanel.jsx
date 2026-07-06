import React from "react";
import { FEATURES } from "../../config.js";
import { useUserProfile } from "./useUserProfile.js";
import { standardWeight, healthyWeightRange, bmr, dailyCalories } from "./healthMetrics.js";

/* ============================================================================
   UserProfilePanel (Track P / 내 건강 기준) — 나이·성별·키 → 평균 수치 (런타임 on/off)
   ----------------------------------------------------------------------------
   사용자가 "켜기"를 눌러야 입력·수치가 보인다(원할 때만). 자기 플래그·자기 스타일 소유.
   pet 상태에 의존하지 않는 독립 패널(입력·계산만).
============================================================================ */
const clampN = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v) || 0)));

export default function UserProfilePanel() {
  const prof = useUserProfile();
  if (!FEATURES.userProfile) return null;

  const { enabled, gender, age, height, weight, set } = prof;

  if (!enabled) {
    return (
      <div style={s.collapsed}>
        <span style={s.collapsedLabel}>👤 내 건강 기준</span>
        <button style={s.toggleOn} onClick={() => set({ enabled: true })}>켜기</button>
      </div>
    );
  }

  const stdW = standardWeight(height);
  const range = healthyWeightRange(height);
  const bmrVal = bmr({ gender, age, heightCm: height, weightKg: weight }); // 실제 체중 반영
  const cals = dailyCalories(bmrVal);
  const gate = prof.gate; // 건강 게이팅(P1-2) — 비정상·극단(BMI<15·>35)이면 수치 중단 + 수정 유도

  return (
    <div style={s.box}>
      <div style={s.head}>
        <span style={s.title}>
          👤 내 건강 기준 <span style={s.stateChip}>사용 중</span>
        </span>
        {/* "끄기"만 있으면 상태인지 명령인지 모호(Codex §4) → 상태 칩 병기 */}
        <button style={s.toggleOff} onClick={() => set({ enabled: false })}>끄기</button>
      </div>

      {/* 입력 1행: 성별 · 나이 */}
      <div style={{ ...s.inputs, marginBottom: 8 }}>
        <div style={{ ...s.field, flex: 1.4 }}>
          <span style={s.flabel}>성별</span>
          <div style={s.segwrap}>
            <button style={{ ...s.seg, ...(gender === "male" ? s.segOn : {}) }} onClick={() => set({ gender: "male" })}>남</button>
            <button style={{ ...s.seg, ...(gender === "female" ? s.segOn : {}) }} onClick={() => set({ gender: "female" })}>여</button>
          </div>
        </div>
        <div style={s.field}>
          <span style={s.flabel}>나이</span>
          <input type="number" style={s.num} value={age} min={1} max={120}
            onChange={(e) => set({ age: clampN(e.target.value, 1, 120) })} />
        </div>
      </div>
      {/* 입력 2행: 키 · 체중 */}
      <div style={s.inputs}>
        <div style={s.field}>
          <span style={s.flabel}>키(cm)</span>
          <input type="number" style={s.num} value={height} min={100} max={220}
            onChange={(e) => set({ height: clampN(e.target.value, 100, 220) })} />
        </div>
        <div style={s.field}>
          <span style={s.flabel}>체중(kg)</span>
          <input type="number" style={s.num} value={weight} min={20} max={300}
            onChange={(e) => set({ weight: clampN(e.target.value, 20, 300) })} />
        </div>
      </div>

      {/* 평균 수치 — 비현실·극단 조합이면 수치 계산을 멈추고 수정 유도(#12·P1-2 게이팅) */}
      {gate.active ? (
        <>
          <div style={s.metrics}>
            <Metric k="표준 체중" v={`${stdW}kg`} sub={`건강 체중 ${range.min}~${range.max}kg (BMI 18.5~24.9 기준)`} />
            <Metric k="기초대사량" v={`${bmrVal.toLocaleString()}kcal`} sub="가만히 있어도 쓰는 열량" />
            <Metric k="권장 칼로리" v={`${cals.toLocaleString()}kcal`} sub="하루(가벼운 활동)" />
          </div>
          <div style={s.note}>※ 키·나이·성별 기반 일반 참고치(의학 진단 아님)</div>
        </>
      ) : (
        <div style={s.warn}>
          ⚠️ 입력값을 다시 확인해주세요
          {/* 원인 항목별 분리(3차 P1) — BMI 수치는 BMI가 실제 차단 사유일 때만 언급한다.
              나이만 문제인데 정상 BMI에 "벗어났어요"가 붙어 원인을 오도하던 결함 수정. */}
          {gate.issues.map((issue) => (
            <div key={issue} style={s.warnSub}>
              {issue === "나이"
                ? "· 나이를 다시 확인해주세요 (10~100세 기준)"
                : `· 키·체중 조합을 확인해주세요 — 체질량(BMI) ${gate.bmi}`}
            </div>
          ))}
          <div style={s.warnSub}>수정할 때까지 건강 수치 계산·반영을 잠시 멈출게요</div>
        </div>
      )}
    </div>
  );
}

function Metric({ k, v, sub }) {
  return (
    <div style={s.metric}>
      <div style={s.mk}>{k}</div>
      <div style={s.mv}>{v}</div>
      <div style={s.msub}>{sub}</div>
    </div>
  );
}

const s = {
  collapsed: { display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 18px 6px", padding: "10px 14px", background: "#f8fafc", border: "1px solid #eef2f7", borderRadius: 14 },
  collapsedLabel: { fontSize: 13, fontWeight: 700, color: "#475569" },
  toggleOn: { fontSize: 12, fontWeight: 700, border: "none", background: "#FA0050", color: "#fff", padding: "6px 14px", borderRadius: 16, cursor: "pointer" },

  box: { margin: "0 18px 8px", padding: "12px 14px", background: "#f8fafc", border: "1px solid #eef2f7", borderRadius: 16 },
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { fontSize: 13, fontWeight: 800, color: "#1e293b" },
  toggleOff: { fontSize: 11, fontWeight: 600, border: "1px solid #e2e8f0", background: "#fff", color: "#94a3b8", padding: "5px 11px", borderRadius: 14, cursor: "pointer" },
  stateChip: { fontSize: 9.5, fontWeight: 800, color: "#0f766e", background: "#f0fdfa", border: "1px solid #99f6e4", borderRadius: 8, padding: "2px 7px", marginLeft: 6, verticalAlign: "1px" },

  inputs: { display: "flex", gap: 8, marginBottom: 12 },
  field: { flex: 1, display: "flex", flexDirection: "column", gap: 5 },
  flabel: { fontSize: 10, color: "#94a3b8", fontWeight: 600 },
  segwrap: { display: "flex", gap: 4 },
  seg: { flex: 1, fontSize: 13, fontWeight: 700, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", padding: "7px 0", borderRadius: 9, cursor: "pointer" },
  segOn: { background: "#FA0050", color: "#fff", border: "1px solid #FA0050" },
  num: { width: "100%", boxSizing: "border-box", border: "1px solid #e2e8f0", borderRadius: 9, padding: "7px 9px", fontSize: 13, fontWeight: 600, color: "#1e293b", outline: "none" },

  metrics: { display: "flex", gap: 6 },
  metric: { flex: 1, textAlign: "center", background: "#fff", border: "1px solid #f1f5f9", borderRadius: 12, padding: "9px 4px" },
  mk: { fontSize: 10, color: "#94a3b8", marginBottom: 3 },
  mv: { fontSize: 14, fontWeight: 800, color: "#FA0050", marginBottom: 2 },
  msub: { fontSize: 9, color: "#cbd5e1", lineHeight: 1.2 },
  note: { fontSize: 9.5, color: "#cbd5e1", textAlign: "center", marginTop: 8 },
  warn: { background: "#FFF7ED", border: "1px solid #fed7aa", borderRadius: 12, padding: "12px 14px", fontSize: 12.5, fontWeight: 700, color: "#c2410c", textAlign: "center", lineHeight: 1.5 },
  warnSub: { fontSize: 10.5, fontWeight: 600, color: "#ea9a6a", marginTop: 4 },
};
