import React from "react";
import { Composition } from "remotion";
import { TitleCard } from "./Video";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MyComp"
      component={TitleCard}
      durationInFrames={150}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        title: "Hello from AI + GitHub",
      }}
    />
  );
};
