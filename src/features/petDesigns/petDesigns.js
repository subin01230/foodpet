export const PET_DESIGNS = [
  { id: "default", name: "기본", icon: "☁️", group: "basic" },
  { id: "rain", name: "비", icon: "🌧", group: "basic" },
  { id: "snow", name: "눈", icon: "❄", group: "basic" },
  { id: "thunder", name: "천둥", icon: "⛈", group: "basic" },
  { id: "beach", name: "해변", icon: "🏄", group: "subscription" },
  { id: "santa", name: "산타", icon: "🎅", group: "subscription" },
];

export const DEFAULT_PET_DESIGN_ID = PET_DESIGNS[0].id;
export const PET_DESIGN_STORAGE_KEY = "foodpet_selectedPetDesign_v1";
export const PET_DESIGN_CHANGE_EVENT = "foodpet:pet-design-change";

export function normalizePetDesignId(id) {
  return PET_DESIGNS.some((design) => design.id === id) ? id : DEFAULT_PET_DESIGN_ID;
}

export function findPetDesign(id) {
  return PET_DESIGNS.find((design) => design.id === normalizePetDesignId(id)) || PET_DESIGNS[0];
}

export function loadSelectedPetDesignId() {
  try {
    const selectedId = normalizePetDesignId(localStorage.getItem(PET_DESIGN_STORAGE_KEY));
    localStorage.setItem(PET_DESIGN_STORAGE_KEY, selectedId);
    return selectedId;
  } catch {
    return DEFAULT_PET_DESIGN_ID;
  }
}

export function saveSelectedPetDesignId(id) {
  const selected = findPetDesign(id);
  try {
    localStorage.setItem(PET_DESIGN_STORAGE_KEY, selected.id);
  } catch {
    /* noop */
  }
  try {
    window.dispatchEvent(new CustomEvent(PET_DESIGN_CHANGE_EVENT, { detail: selected.id }));
  } catch {
    /* noop */
  }
  return selected.id;
}
