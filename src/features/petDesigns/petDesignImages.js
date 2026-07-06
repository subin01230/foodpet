import defaultEgg from "../../assets/cloud-pet/stage-01-egg.png";
import defaultSmall from "../../assets/cloud-pet/stage-02-small-cloud.png";
import defaultMedium from "../../assets/cloud-pet/stage-03-medium-cloud.png";
import defaultLarge from "../../assets/cloud-pet/stage-04-large-cloud.png";
import defaultBag from "../../assets/cloud-pet/stage-05-large-cloud-bag.png";
import defaultHelmet from "../../assets/cloud-pet/stage-06-large-cloud-bag-helmet.png";
import defaultRider from "../../assets/cloud-pet/stage-07-final-cloud-rider.png";

import rainSmall from "../../assets/cloud-pet/designs/rain/stage-02-small-cloud.png";
import rainMedium from "../../assets/cloud-pet/designs/rain/stage-03-medium-cloud.png";
import rainLarge from "../../assets/cloud-pet/designs/rain/stage-04-large-cloud.png";
import rainBag from "../../assets/cloud-pet/designs/rain/stage-05-large-cloud-bag.png";
import rainHelmet from "../../assets/cloud-pet/designs/rain/stage-06-large-cloud-bag-helmet.png";
import rainRider from "../../assets/cloud-pet/designs/rain/stage-07-final-cloud-rider.png";

import snowSmall from "../../assets/cloud-pet/designs/snow/stage-02-small-cloud.png";
import snowMedium from "../../assets/cloud-pet/designs/snow/stage-03-medium-cloud.png";
import snowLarge from "../../assets/cloud-pet/designs/snow/stage-04-large-cloud.png";
import snowBag from "../../assets/cloud-pet/designs/snow/stage-05-large-cloud-bag.png";
import snowHelmet from "../../assets/cloud-pet/designs/snow/stage-06-large-cloud-bag-helmet.png";
import snowRider from "../../assets/cloud-pet/designs/snow/stage-07-final-cloud-rider.png";

import thunderSmall from "../../assets/cloud-pet/designs/thunder/stage-02-small-cloud.png";
import thunderMedium from "../../assets/cloud-pet/designs/thunder/stage-03-medium-cloud.png";
import thunderLarge from "../../assets/cloud-pet/designs/thunder/stage-04-large-cloud.png";
import thunderBag from "../../assets/cloud-pet/designs/thunder/stage-05-large-cloud-bag.png";
import thunderHelmet from "../../assets/cloud-pet/designs/thunder/stage-06-large-cloud-bag-helmet.png";
import thunderRider from "../../assets/cloud-pet/designs/thunder/stage-07-final-cloud-rider.png";

export const DEFAULT_PET_IMAGES = {
  egg: defaultEgg,
  smallCloud: defaultSmall,
  mediumCloud: defaultMedium,
  largeCloud: defaultLarge,
  bagCloud: defaultBag,
  helmetCloud: defaultHelmet,
  riderCloud: defaultRider,
};

export const PET_IMAGES_BY_DESIGN = {
  rain: {
    smallCloud: rainSmall,
    mediumCloud: rainMedium,
    largeCloud: rainLarge,
    bagCloud: rainBag,
    helmetCloud: rainHelmet,
    riderCloud: rainRider,
  },
  snow: {
    smallCloud: snowSmall,
    mediumCloud: snowMedium,
    largeCloud: snowLarge,
    bagCloud: snowBag,
    helmetCloud: snowHelmet,
    riderCloud: snowRider,
  },
  thunder: {
    smallCloud: thunderSmall,
    mediumCloud: thunderMedium,
    largeCloud: thunderLarge,
    bagCloud: thunderBag,
    helmetCloud: thunderHelmet,
    riderCloud: thunderRider,
  },
};

export function getPetImage(stageKey, designId) {
  if (stageKey === "egg") return DEFAULT_PET_IMAGES.egg;
  return PET_IMAGES_BY_DESIGN[designId]?.[stageKey] || DEFAULT_PET_IMAGES[stageKey] || DEFAULT_PET_IMAGES.egg;
}
