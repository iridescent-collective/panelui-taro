// Adapted from PanelUI Native under the MIT license. See UPSTREAM-SYNC.md.
import { forwardRef, useId, useMemo, type ComponentProps } from "react";
import { ScrollView, View } from "@tarojs/components";
import { tv } from "../../lib/variants";
import type { VariantProps } from "../../vendor/tailwind-variants/lite";
import { useToday } from "../Calendar/use-today";
import { Text } from "../primitives/Text";
import { cn } from "../../lib/utils";
import {
  addDays,
  isSameDay,
  localeWeekStart,
  longDate,
  normalizeWeekStart,
  startOfDay,
  weekdayNames,
  type DateLocale,
} from "../../lib/date";
import { AnimatedPressable } from "../../primitives/animated-pressable";
import type { ViewRef } from "../../primitives/refs";

/** The colour of a mark, from the theme's roles. */
export type WeekStripTone = "primary" | "success" | "warning" | "destructive" | "info" | "muted";

/** What a day shows beneath its number, and in its corner. */
export interface WeekStripMarks {
  /** Up to three dots, one per kind of thing on the day. */
  dots?: WeekStripTone[];
  /** A short label in place of the dots, such as "3 free". Wins over `dots`. */
  label?: string;
  /** A small dot in the top corner, for a day that needs attention. */
  corner?: WeekStripTone;
}

const TONE: Record<WeekStripTone, string> = {
  primary: "bg-[var(--panel-primary)]",
  success: "bg-[var(--panel-success)]",
  warning: "bg-[var(--panel-warning)]",
  destructive: "bg-[var(--panel-destructive)]",
  info: "bg-[var(--panel-info)]",
  muted: "bg-[var(--panel-muted-foreground)]",
};

const weekStripVariants = tv({
  slots: {
    // Always the full row: seven equal columns need a width to share, and a
    // strip sized to its contents squeezes the weekday names until they wrap.
    root: "flex w-full flex-row gap-1 self-stretch",
    cell: "relative flex min-w-0 flex-1 flex-col items-center rounded-[var(--panel-radius-2xl)] border-[2px] border-solid border-transparent",
    weekday: "text-xs font-medium text-[color:var(--panel-muted-foreground)]",
    number: "font-semibold text-[color:var(--panel-foreground)]",
    marks: "flex h-3 flex-row items-center justify-center gap-1",
    dot: "size-1.5 rounded-full",
    label: "text-xs text-[color:var(--panel-muted-foreground)]",
    corner: "absolute end-1.5 top-1.5 size-1.5 rounded-full",
  },
  variants: {
    size: {
      sm: { cell: "gap-0.5 py-2", number: "text-base" },
      md: { cell: "gap-1 py-2.5", number: "text-lg" },
    },
    selected: {
      true: {
        cell: "bg-[var(--panel-primary)]",
        weekday: "text-[color:var(--panel-primary-foreground)] opacity-70",
        number: "text-[color:var(--panel-primary-foreground)]",
        label: "text-[color:var(--panel-primary-foreground)] opacity-80",
      },
    },
    today: {
      true: { cell: "border-[var(--panel-border)] bg-[var(--panel-muted)]" },
    },
    dim: {
      true: { cell: "opacity-40" },
    },
  },
  defaultVariants: { size: "md" },
});

/** How big the strip's days are. */
export type WeekStripSize = NonNullable<VariantProps<typeof weekStripVariants>["size"]>;

/** The width of one day when the strip scrolls, per size. */
const SCROLL_CELL: Record<WeekStripSize, number> = { sm: 48, md: 56 };

export interface WeekStripProps extends Omit<ComponentProps<typeof View>, "children"> {
  className?: string;
  /** The selected day. */
  value?: Date | null;
  /** Called with the day that was pressed. */
  onValueChange?: (day: Date) => void;
  /**
   * Which week to show, as any day inside it. Defaults to the week of `value`,
   * or this week. Ignored when `scroll` is set.
   */
  week?: Date;
  /**
   * Lay out `length` days from `start` in fixed-width cells that scroll
   * sideways, instead of the seven days of one week filling the row.
   */
  scroll?: boolean;
  /** The first day of a scrolling strip. Defaults to today. */
  start?: Date;
  /** How many days a scrolling strip holds. Default 14. */
  length?: number;
  /**
   * The first day of the week, 0 for Sunday to 6 for Saturday, or `auto` to
   * ask the locale. Default 0.
   */
  weekStartsOn?: number | "auto";
  /** The locale for weekday names and spoken dates. Defaults to the device's. */
  locale?: DateLocale;
  /** How big the days are. `sm` suits a header; `md` is the default. */
  size?: WeekStripSize;
  /** Days that cannot be picked. They are faded and do not respond. */
  disabled?: (day: Date) => boolean;
  /** Days that are faded but can still be picked, such as days in the past. */
  faded?: (day: Date) => boolean;
  /** What each day shows beneath its number and in its corner. */
  marks?: (day: Date) => WeekStripMarks | undefined;
  /** The day counted as today. Defaults to the current date. */
  today?: Date;
}

export const WeekStrip = forwardRef<ViewRef, WeekStripProps>(
  (
    {
      className,
      value,
      onValueChange,
      week,
      scroll = false,
      start,
      length = 14,
      weekStartsOn = 0,
      locale,
      size = "md",
      disabled,
      faded,
      marks,
      today: todayProp,
      ...props
    },
    ref,
  ) => {
    const currentDate = useToday();
    const first =
      weekStartsOn === "auto" ? localeWeekStart(locale) : normalizeWeekStart(weekStartsOn);
    const today = startOfDay(todayProp ?? currentDate);
    // Indexed by `getDay()`, so a day of any week finds its own name.
    const names = useMemo(() => weekdayNames(locale, 0), [locale]);

    const anchor = (week ?? value ?? today).getTime();
    const startTime = (start ?? today).getTime();
    const days = useMemo(() => {
      if (scroll) {
        const from = startOfDay(new Date(startTime));
        return Array.from(
          { length: Number.isFinite(length) ? Math.max(1, Math.trunc(length)) : 14 },
          (_unused, index) => addDays(from, index),
        );
      }
      const day = startOfDay(new Date(anchor));
      const back = (day.getDay() - first + 7) % 7;
      const from = addDays(day, -back);
      return Array.from({ length: 7 }, (_unused, index) => addDays(from, index));
    }, [scroll, startTime, length, anchor, first]);

    const scrollId = `panelui-week-${useId().replaceAll(":", "")}`;
    const slots = weekStripVariants({ size });

    const cells = days.map((day) => {
      const selected = isSameDay(day, value);
      const isToday = isSameDay(day, today);
      const off = disabled?.(day) ?? false;
      const dim = off || (faded?.(day) ?? false);
      const mark = marks?.(day);
      const dots = (mark?.dots ?? []).slice(0, 3);
      const styles = weekStripVariants({ size, selected, today: isToday && !selected, dim });
      const spoken = [longDate(day, locale), mark?.label].filter(Boolean).join(", ");

      return (
        <AnimatedPressable
          key={day.getTime()}
          id={`${scrollId}-${day.getTime()}`}
          accessibilityRole="button"
          accessibilityLabel={spoken}
          accessibilityState={{ selected, disabled: off }}
          disabled={off}
          onPress={() => onValueChange?.(day)}
          style={scroll ? { width: `${SCROLL_CELL[size] * 2}rpx` } : undefined}
          className={cn(styles.cell(), scroll && "flex-none")}
        >
          <Text numberOfLines={1} className={styles.weekday()}>
            {names[day.getDay()]}
          </Text>
          <Text className={styles.number()}>{day.getDate()}</Text>
          <View className={styles.marks()}>
            {mark?.label ? (
              <Text numberOfLines={1} className={styles.label()}>
                {mark.label}
              </Text>
            ) : (
              dots.map((tone, index) => (
                // On the selected fill a tone could vanish into it, so every
                // dot takes the fill's own foreground there.
                <View
                  key={index}
                  className={cn(
                    styles.dot(),
                    selected ? "bg-[var(--panel-primary-foreground)]" : TONE[tone],
                  )}
                />
              ))
            )}
          </View>
          {mark?.corner ? (
            <View
              className={cn(
                styles.corner(),
                selected ? "bg-[var(--panel-primary-foreground)]" : TONE[mark.corner],
              )}
            />
          ) : null}
        </AnimatedPressable>
      );
    });

    if (scroll) {
      const selectedDay = days.find((day) => isSameDay(day, value));
      return (
        <View ref={ref} className={cn("w-full self-stretch", className)} {...props}>
          <ScrollView
            scrollX
            enhanced
            showScrollbar={false}
            scrollIntoView={selectedDay ? `${scrollId}-${selectedDay.getTime()}` : undefined}
          >
            <View className={cn(slots.root(), "w-max")}>{cells}</View>
          </ScrollView>
        </View>
      );
    }

    return (
      <View ref={ref} className={slots.root({ className })} {...props}>
        {cells}
      </View>
    );
  },
);

WeekStrip.displayName = "WeekStrip";
