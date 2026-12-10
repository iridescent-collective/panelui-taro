// @vitest-environment happy-dom

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { WeekHoursGrid } from "../src/components/WeekHoursGrid";
import { WeekStrip } from "../src/components/WeekStrip";

import { readTaroStyle } from "./taro-style";

it("shows a Monday-first week with selectable faded days and disabled dates", () => {
  const change = vi.fn();
  render(
    <WeekStrip
      value={new Date(2026, 11, 9)}
      today={new Date(2026, 11, 8)}
      locale="en-US"
      weekStartsOn={1}
      onValueChange={change}
      disabled={(day) => day.getDate() === 8}
      faded={(day) => day.getDate() === 7}
      marks={(day) => (day.getDate() === 9 ? { label: "3 free" } : undefined)}
    />,
  );
  const days = screen.getAllByRole("button");
  expect(days).toHaveLength(7);
  expect(days[0]?.getAttribute("aria-label")).toContain("Monday");
  expect(days[1]?.getAttribute("aria-disabled")).toBe("true");
  expect(days[2]?.getAttribute("aria-selected")).toBe("true");
  expect(days[2]?.getAttribute("aria-label")).toContain("3 free");
  fireEvent.click(days[1]);
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(days[0]);
  expect(change).toHaveBeenCalledExactlyOnceWith(new Date(2026, 11, 7));
});

it("clips hour blocks to the visible range and omits blocks from off rows", () => {
  const choose = vi.fn();
  render(
    <WeekHoursGrid
      from={6}
      to={22}
      rows={[
        {
          key: "mon",
          label: "Mon",
          selected: true,
          blocks: [
            { start: 4, end: 10 },
            { start: 21.5, end: 26 },
          ],
        },
        { key: "sun", label: "Sun", off: true, blocks: [{ start: 9, end: 17 }] },
      ]}
      ticks={[6, 14, 22]}
      onSelect={choose}
    />,
  );
  const mon = screen.getByRole("button", { name: "Mon, 06:00 to 10:00, 21:30 to 22:00" });
  expect(mon.getAttribute("aria-selected")).toBe("true");
  expect([...mon.querySelectorAll(".absolute")].map(readTaroStyle)).toEqual([
    '{"left":"0%","width":"25%"}',
    '{"left":"96.875%","width":"3.125%"}',
  ]);
  fireEvent.click(screen.getByRole("button", { name: "Sun, off" }));
  expect(choose).toHaveBeenCalledExactlyOnceWith("sun");
});
