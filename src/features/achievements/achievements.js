export const ACHIEVEMENTS = [
  {
    id: "first_meet",
    title: "첫 만남",
    icon: "🏆",
    description: "푸드펫과 처음 만났어요.",
  },
];

export const DEFAULT_ACHIEVEMENT_ID = ACHIEVEMENTS[0].id;

export function findAchievement(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || ACHIEVEMENTS[0];
}
