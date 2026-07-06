import React, { useEffect, useState } from "react";
import { getPetImage } from "../features/petDesigns/petDesignImages.js";
import { PET_DESIGN_CHANGE_EVENT, PET_DESIGN_STORAGE_KEY, loadSelectedPetDesignId } from "../features/petDesigns/petDesigns.js";

export default function PetAvatar({ stage, mood = "idle", size }) {
  const [designId, setDesignId] = useState(loadSelectedPetDesignId);
  const s = size || stage.size;
  const wobble = mood === "walking" ? "petWalk" : mood === "talking" ? "petTalk" : "petBreath";
  const src = getPetImage(stage.key, designId);

  useEffect(() => {
    const onChange = (event) => setDesignId(event.detail || loadSelectedPetDesignId());
    const onStorage = (event) => {
      if (event.key === PET_DESIGN_STORAGE_KEY) setDesignId(loadSelectedPetDesignId());
    };
    window.addEventListener(PET_DESIGN_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(PET_DESIGN_CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return (
    <img
      src={src}
      width={s}
      height={s}
      alt=""
      draggable={false}
      style={{
        width: s,
        height: s,
        display: "block",
        objectFit: "contain",
        animation: `${wobble} 1.6s ease-in-out infinite`,
        transformOrigin: "center bottom",
        userSelect: "none",
        WebkitUserSelect: "none",
        pointerEvents: "none",
      }}
    />
  );
}
