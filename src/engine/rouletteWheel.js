/* ============================================================================
   rouletteWheel — 캔버스 룰렛판 그리기 + 당첨 계산 (health-app 룰렛에서 추출·정리)
   ----------------------------------------------------------------------------
   회전 물리/상태는 컴포넌트가 갖고, 여기서는 "그리기"와 "각도→당첨 인덱스"
   순수 계산만 담당합니다. (winnerIndex 는 테스트 가능한 순수 함수)
============================================================================ */

// foodpet 라이트 테마 룰렛 색
export const WHEEL_THEME = {
  slotA: "#FFE1E2",
  slotB: "#FFF4EF",
  text: "#9f1239",
  divider: "rgba(0,0,0,0.06)",
  ring: "#FA0050",
};

// 12시(위쪽) 고정 포인터 기준으로 최종 각도에서 당첨 인덱스 산출 (순수)
export function winnerIndex(count, finalAngle) {
  if (!count || count <= 0) return -1;
  const arc = (2 * Math.PI) / count;
  const pointer = 1.5 * Math.PI; // 캔버스에서 12시 방향
  let a = (pointer - finalAngle) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return Math.floor(a / arc) % count;
}

// 너무 긴 이름은 줄여서 판 위 가독성 유지
function fit(name, max = 8) {
  return name.length > max ? name.slice(0, max - 1) + "…" : name;
}

// 캔버스에 룰렛판 그리기 (ctx 의 canvas.width/height 기준)
export function drawWheel(ctx, foods, currentAngle = 0, theme = WHEEL_THEME) {
  const { width, height } = ctx.canvas;
  const cx = width / 2;
  const cy = height / 2;
  const radius = cx - 8;

  ctx.clearRect(0, 0, width, height);
  if (!foods || foods.length === 0) return;

  const arc = (2 * Math.PI) / foods.length;

  foods.forEach((food, i) => {
    const a = currentAngle + i * arc;

    // 부채꼴
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, a, a + arc, false);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? theme.slotA : theme.slotB;
    ctx.fill();
    ctx.strokeStyle = theme.divider;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 이름
    ctx.save();
    ctx.fillStyle = theme.text;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.translate(cx, cy);
    ctx.rotate(a + arc / 2);
    ctx.fillText(fit(food.name), radius - 14, 0);
    ctx.restore();
  });

  // 바깥 링
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = 4;
  ctx.stroke();
}
