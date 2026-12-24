import React from "react";
import { Composition } from "remotion";
import { Stickman2D } from "./Stickman2D";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={Stickman2D}
        durationInFrames={720}
        fps={24}
        width={1080}
        height={1920}
      />
    </>
  );
};

