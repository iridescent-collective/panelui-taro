import { View } from "@tarojs/components";

import { useMemo } from "react";

import { useElementLayout } from "../../hooks/use-element-layout";
import { mergeStyle } from "../../lib/styles";
import { cn } from "../../lib/utils";
import { textChildren } from "../primitives/Text";
import { SectionRailBar } from "./bar";
import { ALIGNMENT } from "./constants";
import { SectionRailContent } from "./content";
import { SectionRailContext } from "./context";
import { SectionRailItem } from "./item";
import { SectionRailTrigger } from "./trigger";
import type { SectionRailProps } from "./types";
import { useSectionRailState } from "./use-state";

export type {
  SectionRailProps,
  SectionRailTriggerProps,
  SectionRailBarProps,
  SectionRailContentProps,
  SectionRailItemProps,
  SectionRailPlacement,
  SectionRailAlign,
  SectionRailEdges,
} from "./types";
const SectionRailRoot = ({
  className,
  placement = "right",
  align = "center",
  haptics = false,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  closeDelay = 300,
  offset = 12,
  edges,
  id,
  children,
  style,
  ...props
}: SectionRailProps) => {
  const state = useSectionRailState({
    children,
    closeDelay,
    defaultOpen,
    defaultValue,
    haptics,
    onOpenChange,
    onValueChange,
    open,
    value,
  });
  const top = edges?.top ?? 0;
  const bottom = edges?.bottom ?? 0;
  const side = (edges?.[placement] ?? 0) + offset;
  const measurementInput = useMemo(
    () => ({ align, bottom, children, className, open: state.open, placement, side, style, top }),
    [align, bottom, children, className, state.open, placement, side, style, top]
  );
  const rail = useElementLayout(true, measurementInput, id, false);
  const context = { ...state, align, placement, anchor: rail.layout };
  return (
    <SectionRailContext.Provider value={context}>
      <View
        {...props}
        id={rail.id}
        className={cn(
          "panelui-sectionrail-root absolute flex flex-col",
          ALIGNMENT[align],
          placement === "right" ? "right-[0px]" : "left-[0px]",
          className
        )}
        style={mergeStyle(
          {
            pointerEvents: "none",
            [placement]: `${side * 2}rpx`,
            bottom: `${bottom * 2}rpx`,
            top: `${top * 2}rpx`,
          },
          style
        )}
      >
        {textChildren(children)}
      </View>
    </SectionRailContext.Provider>
  );
};
export const SectionRail = Object.assign(SectionRailRoot, {
  Bar: SectionRailBar,
  Content: SectionRailContent,
  Item: SectionRailItem,
  Trigger: SectionRailTrigger,
});
