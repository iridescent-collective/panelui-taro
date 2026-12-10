import type { CSSProperties } from "react";

import type { ComboboxAnchor, ComboboxProps } from "./types";

export const comboboxPosition = (
  anchor: ComboboxAnchor,
  screenHeight: number,
  keyboardHeight: number,
  offset: number,
  flip: boolean,
  contentWidth: ComboboxProps["contentWidth"],
  screenWidth: number,
  measuredWidth = anchor.width
): CSSProperties => {
  const below =
    screenHeight - keyboardHeight - (anchor.y + anchor.height) - offset;
  const edge = 8;
  const available = Math.max(0, screenWidth - edge * 2);
  const minimum = Math.min(anchor.width, available);
  const clampedWidth = Math.max(0, Math.min(
    available,
    typeof contentWidth === "number"
      ? contentWidth
      : contentWidth === "content" ? Math.max(minimum, measuredWidth) : anchor.width
  ));
  const left = Math.max(Math.min(anchor.x, screenWidth - edge - clampedWidth), Math.min(anchor.x, edge));
  return {
    ...(contentWidth === "content"
      ? { minWidth: `${minimum * 2}rpx`, maxWidth: `${available * 2}rpx` }
      : { width: `${clampedWidth * 2}rpx` }),
    left: `${left * 2}rpx`,
    ...(flip
      ? { bottom: `${(screenHeight - anchor.y + offset) * 2}rpx` }
      : { top: `${(anchor.y + anchor.height + offset) * 2}rpx` }),
    maxHeight: `${Math.max((flip ? anchor.y : below) - offset, 160) * 2}rpx`,
    position: "fixed" as const,
    zIndex: 1,
  };
};
export const comboboxCatchers = (anchor: ComboboxAnchor): CSSProperties[] => [
  { height: `${Math.max(anchor.y, 0) * 2}rpx`, left: 0, right: 0, top: 0 },
  { bottom: 0, left: 0, right: 0, top: `${(anchor.y + anchor.height) * 2}rpx` },
  {
    height: `${anchor.height * 2}rpx`,
    left: 0,
    top: `${anchor.y * 2}rpx`,
    width: `${Math.max(anchor.x, 0) * 2}rpx`,
  },
  {
    height: `${anchor.height * 2}rpx`,
    left: `${(anchor.x + anchor.width) * 2}rpx`,
    right: 0,
    top: `${anchor.y * 2}rpx`,
  },
];
