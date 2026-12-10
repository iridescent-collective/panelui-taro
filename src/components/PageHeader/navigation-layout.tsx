import { View } from "@tarojs/components";
import { cloneElement, useEffect } from "react";
import type { ComponentProps, ReactElement } from "react";

import { useElementLayout } from "../../hooks/use-element-layout";
import { mergeStyle } from "../../lib/styles";

/** Keep navigation measurement out of ordinary upstream profile headers. */
export const PageHeaderNavigationLayout = ({
  children,
  fixed,
  placeholder,
}: {
  children: ReactElement<ComponentProps<typeof View>>;
  fixed: boolean;
  placeholder: boolean;
}) => {
  const { id, style } = children.props;
  const measurePlaceholder = fixed && placeholder;
  const measurement = useElementLayout(measurePlaceholder, children, id);
  const measuredHeight = measurement.layout?.height;
  const height =
    typeof measuredHeight === "number" && Number.isFinite(measuredHeight) && measuredHeight > 0
      ? `${measuredHeight * 2}rpx`
      : undefined;
  const hasMeasurement = height !== undefined;
  const { refresh } = measurement;

  useEffect(() => {
    if (!measurePlaceholder || hasMeasurement) {
      return;
    }
    let active = true;
    let delay = 16;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const retry = () => {
      refresh(
        () => active,
        (layout) => {
          if (active && (!layout || !Number.isFinite(layout.height) || layout.height <= 0)) {
            timer = setTimeout(retry, delay);
            delay = Math.min(delay * 2, 250);
          }
        },
      );
    };
    retry();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [hasMeasurement, measurePlaceholder, refresh]);

  // Keep the real header in flow until we can pin it and leave an equal spacer.
  const pinHeader = fixed && (!placeholder || hasMeasurement);
  return (
    <>
      {cloneElement(children, {
        id: measurement.id,
        style: pinHeader
          ? mergeStyle({ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100 }, style)
          : style,
      })}
      {measurePlaceholder && hasMeasurement ? (
        <View
          className="panel-page-header-placeholder w-full shrink-0"
          style={{ height }}
          aria-hidden
        />
      ) : null}
    </>
  );
};
