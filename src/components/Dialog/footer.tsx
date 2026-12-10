import { View } from "@tarojs/components";

import { mergeStyle } from "../../lib/styles";
import type { DialogFooterProps } from "./types";
import { dialogFooterVariants } from "./variants";

const DIALOG_PADDING = 20;
export const DialogFooter = ({ className, variant, style, ...props }: DialogFooterProps) => (
  <View
    {...props}
    className={dialogFooterVariants({ className, variant })}
    style={
      variant === "panel"
        ? mergeStyle(
            {
              marginBottom: `${-DIALOG_PADDING * 2}rpx`,
              marginLeft: `${-DIALOG_PADDING * 2}rpx`,
              marginRight: `${-DIALOG_PADDING * 2}rpx`,
              paddingBottom: "32rpx",
              paddingLeft: `${DIALOG_PADDING * 2}rpx`,
              paddingRight: `${DIALOG_PADDING * 2}rpx`,
              paddingTop: "32rpx",
            },
            style,
          )
        : style
    }
  />
);
