// Adapted from PanelUI Native under the MIT license. See UPSTREAM-SYNC.md.
import { forwardRef, type ComponentProps } from "react";
import { View } from "@tarojs/components";
import { tv } from "../../lib/variants";
import { Text } from "../primitives/Text";
import { cn } from "../../lib/utils";
import { AnimatedPressable } from "../../primitives/animated-pressable";
import type { ViewRef } from "../../primitives/refs";

/** The colour of a block, from the theme's roles. */
export type WeekHoursTone = "primary" | "muted" | "success" | "warning" | "destructive" | "info";

/** One filled stretch of a row. */
export interface WeekHoursBlock {
  /** Where it starts, in hours: 9.5 is half past nine. */
  start: number;
  /** Where it ends, in hours. */
  end: number;
  /** Its colour. Default `primary`. Use `muted` for time taken by someone else. */
  tone?: WeekHoursTone;
}

/** One row of the grid: a day, a room or a person. */
export interface WeekHoursRow {
  /** Identifies the row; it is what `onSelect` is called with. */
  key: string;
  /** The text at the start of the row, such as "Mon". */
  label: string;
  /** The filled stretches. */
  blocks: WeekHoursBlock[];
  /** Draws the row faded with no blocks, for a day that is not worked. */
  off?: boolean;
  /** Outlines the row, for the one being edited. */
  selected?: boolean;
  /** What a screen reader says for the row's label, when it differs from the text. */
  accessibilityLabel?: string;
}

/** One entry under the grid, explaining a tone. */
export interface WeekHoursLegendItem {
  label: string;
  /** The tone it explains. Default `primary`. */
  tone?: WeekHoursTone;
}

const TONE: Record<WeekHoursTone, string> = {
  primary: "bg-[var(--panel-primary)]",
  muted: "bg-[var(--panel-muted-foreground-opacity-40)]",
  success: "bg-[var(--panel-success)]",
  warning: "bg-[var(--panel-warning)]",
  destructive: "bg-[var(--panel-destructive)]",
  info: "bg-[var(--panel-info)]",
};

const weekHoursGridVariants = tv({
  slots: {
    root: "flex w-full flex-col gap-2 self-stretch",
    row: "flex flex-row items-center gap-3 rounded-[var(--panel-radius-lg)]",
    label: "w-14 text-sm font-medium text-[color:var(--panel-foreground)]",
    bar: "relative h-6 flex-1 overflow-hidden rounded-[var(--panel-radius-md)] border-[2px] border-solid border-transparent bg-[var(--panel-muted)]",
    block: "absolute inset-y-0 rounded-[var(--panel-radius-sm)]",
    ticks: "flex flex-row items-center gap-3",
    tickSpacer: "w-14",
    tickRow: "flex flex-1 flex-row justify-between",
    tick: "text-xs text-[color:var(--panel-muted-foreground)]",
    legend: "flex flex-row flex-wrap items-center gap-x-4 gap-y-1 pt-1",
    legendItem: "flex flex-row items-center gap-1.5",
    swatch: "size-2.5 rounded-[var(--panel-radius-sm)]",
    legendLabel: "text-xs text-[color:var(--panel-muted-foreground)]",
  },
  variants: {
    off: {
      true: { label: "text-[color:var(--panel-muted-foreground)]", bar: "opacity-50" },
    },
    selected: {
      true: { bar: "border-[var(--panel-primary)]" },
    },
  },
});

export interface WeekHoursGridProps extends Omit<ComponentProps<typeof View>, "children"> {
  className?: string;
  /** The rows, top to bottom. */
  rows: WeekHoursRow[];
  /** The first visible hour. Default 0. */
  from?: number;
  /** The last visible hour. Default 24. */
  to?: number;
  /**
   * The labels under the bars, spread evenly from `from` to `to`. Numbers are
   * written as two-digit hours; strings are shown as given.
   */
  ticks?: (number | string)[];
  /** The entries under the grid, explaining each tone. */
  legend?: WeekHoursLegendItem[];
  /** Makes each row a button, called with the row's `key`. */
  onSelect?: (key: string) => void;
  /** What a screen reader says for a row marked `off`. Default "off". */
  offLabel?: string;
}

/** 9.5 as "09:30". */
function clock(hours: number): string {
  const whole = Math.floor(hours);
  const minutes = Math.round((hours - whole) * 60);
  const h = minutes === 60 ? whole + 1 : whole;
  const m = minutes === 60 ? 0 : minutes;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const WeekHoursGrid = forwardRef<ViewRef, WeekHoursGridProps>(
  (
    { className, rows, from = 0, to = 24, ticks, legend, onSelect, offLabel = "off", ...props },
    ref,
  ) => {
    const span = Math.max(to - from, 1e-6);
    const slots = weekHoursGridVariants();

    return (
      <View ref={ref} className={slots.root({ className })} {...props}>
        {rows.map((row) => {
          const styles = weekHoursGridVariants({ off: !!row.off, selected: !!row.selected });
          const shown = row.off
            ? []
            : row.blocks
                .map((block) => ({
                  ...block,
                  start: Math.max(block.start, from),
                  end: Math.min(block.end, to),
                }))
                .filter((block) => block.end > block.start);
          const spoken = [
            row.accessibilityLabel ?? row.label,
            ...(row.off
              ? [offLabel]
              : shown.map((block) => `${clock(block.start)} to ${clock(block.end)}`)),
          ].join(", ");

          const content = (
            <>
              <Text className={styles.label()} numberOfLines={1}>
                {row.label}
              </Text>
              <View className={styles.bar()}>
                {shown.map((block, index) => (
                  <View
                    key={index}
                    className={cn(styles.block(), TONE[block.tone ?? "primary"])}
                    style={{
                      left: `${((block.start - from) / span) * 100}%`,
                      width: `${((block.end - block.start) / span) * 100}%`,
                    }}
                  />
                ))}
              </View>
            </>
          );

          return onSelect ? (
            <AnimatedPressable
              key={row.key}
              accessibilityRole="button"
              accessibilityLabel={spoken}
              accessibilityState={{ selected: !!row.selected }}
              onPress={() => onSelect(row.key)}
              className={styles.row()}
            >
              {content}
            </AnimatedPressable>
          ) : (
            <View key={row.key} aria-label={spoken} className={styles.row()}>
              {content}
            </View>
          );
        })}

        {ticks && ticks.length > 0 ? (
          <View className={slots.ticks()} aria-hidden>
            <View className={slots.tickSpacer()} />
            <View className={slots.tickRow()}>
              {ticks.map((tick, index) => (
                <Text key={index} className={slots.tick()}>
                  {typeof tick === "number" ? String(tick).padStart(2, "0") : tick}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        {legend && legend.length > 0 ? (
          <View className={slots.legend()}>
            {legend.map((item) => (
              <View key={item.label} className={slots.legendItem()}>
                <View className={cn(slots.swatch(), TONE[item.tone ?? "primary"])} />
                <Text className={slots.legendLabel()}>{item.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  },
);

WeekHoursGrid.displayName = "WeekHoursGrid";
