import React from "react";
import eggCloud from "../assets/cloud-pet/stage-01-egg.png";
import smallCloud from "../assets/cloud-pet/stage-02-small-cloud.png";
import mediumCloud from "../assets/cloud-pet/stage-03-medium-cloud.png";
import largeCloud from "../assets/cloud-pet/stage-04-large-cloud.png";
import bagCloud from "../assets/cloud-pet/stage-05-large-cloud-bag.png";
import helmetCloud from "../assets/cloud-pet/stage-06-large-cloud-bag-helmet.png";
import riderCloud from "../assets/cloud-pet/stage-07-final-cloud-rider.png";

const CLOUD_PET_IMAGES = {
  egg: eggCloud,
  smallCloud,
  mediumCloud,
  largeCloud,
  bagCloud,
  helmetCloud,
  riderCloud,
};

export default function PetAvatar({ stage, mood = "idle", size }) {
  const s = size || stage.size;
  const wobble = mood === "walking" ? "petWalk" : mood === "talking" ? "petTalk" : "petBreath";
  const src = CLOUD_PET_IMAGES[stage.key] || eggCloud;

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
