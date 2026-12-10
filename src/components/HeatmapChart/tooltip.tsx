import { Canvas, View } from "@tarojs/components";
import { getWindowInfo } from "@tarojs/taro";
import { useEffect, useId, useRef } from "react";

import { cn } from "../../lib/utils";
import { readCanvasPoints } from "../../primitives/canvas-touch";
import { useCanvasHold } from "../../primitives/use-canvas-hold";
import { Text } from "../primitives/Text";
import { DEFAULT_HOLD, TOOLTIP_HEIGHT } from "./constants";
import { useHeatmap } from "./context";
import { defaultTooltipLabel, heatmapHit } from "./math";
import type { HeatmapTooltipProps } from "./types";

const useHeldPointer = (hold: number) => {
  const chart = useHeatmap("HeatmapChart pointer");
  const scale = useRef(1);
  const resolve = (event: unknown) => {
    const [point] = readCanvasPoints(event);
    if (!point) {
      return;
    }
    const cell = heatmapHit(point.x * scale.current, point.y * scale.current, chart.grid);
    if (cell) {
      chart.setActiveCell(chart.cellAt(cell.column, cell.row));
    }
  };
  const clear = () => chart.setActiveCell(null);
  const pointer = useCanvasHold({
    onTouchStart: (event) => {
      scale.current = 375 / getWindowInfo().windowWidth;
      resolve(event);
    },
    onTouchMove: resolve,
    onTouchCancel: clear,
    onTouchEnd: clear,
  }, hold);

  useEffect(() => {
    pointer.onTouchCancel();
  }, [chart.data, chart.grid.size, chart.grid.gap, chart.grid.columns, chart.grid.rows]);
  return pointer;
};
export const HeatmapTooltip = Object.assign(
  ({
    className,
    formatLabel,
    activateAfterLongPress = DEFAULT_HOLD,
  }: HeatmapTooltipProps) => {
    const { grid, activeCell } = useHeatmap("HeatmapChart.Tooltip");
    const pointer = useHeldPointer(activateAfterLongPress);
    const id = `panel-heatmap-touch-${useId().replaceAll(":", "")}`;
    const step = grid.size + grid.gap;
    let label: string | null = null;
    if (activeCell) {
      label = formatLabel
        ? formatLabel(activeCell)
        : defaultTooltipLabel(activeCell);
    }
    const anchorX = activeCell ? activeCell.column * step + grid.size / 2 : 0;
    const flipped = anchorX > grid.width / 2;
    const below = (activeCell?.row ?? 0) < 2;
    let anchorY = 0;
    if (activeCell) {
      anchorY = below
        ? activeCell.row * step + grid.size + 6
        : activeCell.row * step - TOOLTIP_HEIGHT - 6;
    }
    return (
      <>
        <Canvas
          id={id}
          type="2d"
          aria-hidden
          className="panel-heatmap-pointer absolute inset-0 h-full w-full"
          {...pointer}
        />
        {activeCell && label ? (
          <View
            className={cn(
              "absolute rounded-[var(--panel-radius-lg)] border-[2px] border-solid border-[var(--panel-border)] bg-[var(--panel-popover)] px-[16px] py-[8px] shadow-md",
              className
            )}
            style={{
              pointerEvents: "none",
              top: `${anchorY * 2}rpx`,
              ...(flipped
                ? { right: `${(grid.width - anchorX) * 2}rpx` }
                : { left: `${anchorX * 2}rpx` }),
            }}
          >
            <Text
              size="xs"
              className="text-[color:var(--panel-popover-foreground)]"
            >
              {label}
            </Text>
          </View>
        ) : null}
      </>
    );
  },
  { displayName: "HeatmapChart.Tooltip", slot: "tooltip" as const }
);
