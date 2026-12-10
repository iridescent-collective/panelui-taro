import { getWindowInfo } from "@tarojs/taro";
import { useEffect, useRef } from "react";

import { useCanvasHold } from "../../primitives/use-canvas-hold";
import { readCanvasPoints } from "../../primitives/canvas-touch";
import { useChart } from "./context";

export const useMirrorPointer = (hold: number, resolvePoint?: (x: number, y: number) => number) => {
  const latestResolver = useRef(resolvePoint);
  latestResolver.current = resolvePoint;
  const context = useChart("MirrorAreaChart pointer");
  const latest = useRef(context);
  latest.current = context;
  const contact = useRef<{
    identifier: number;
    index: number;
    scale: number;
  } | null>(null);
  const finish = () => {
    if (!contact.current) {
      return;
    }
    contact.current = null;
    latest.current.setActiveIndexJS(-1);
  };
  useEffect(() => finish, []);
  const resolve = (x: number, y: number) => {
    const { current } = contact;
    if (!current) {
      return;
    }
    const owner = latest.current;
    let next = -1;
    if (latestResolver.current) {
      next = latestResolver.current(x * current.scale, y * current.scale);
    } else if (owner.data.length) {
      next = Math.round(
        Math.max(
          0,
          Math.min(
            1,
            (x * current.scale - owner.plot.left) / (owner.plot.width || 1)
          )
        ) *
          (owner.data.length - 1)
      );
    }
    if (next < 0 || next === current.index) {
      return;
    }
    current.index = next;
    owner.setActiveIndexJS(next);
  };
  const onTouchStart = (event: unknown) => {
    finish();
    const [point, extra] = readCanvasPoints(event);
    if (!point || extra || latest.current.status === "loading") {
      return;
    }
    contact.current = {
      identifier: point.identifier,
      index: -1,
      scale: 375 / getWindowInfo().windowWidth,
    };
    resolve(point.x, point.y);
  };
  const onTouchMove = (event: unknown) => {
    if (!contact.current) {
      return;
    }
    const [point, extra] = readCanvasPoints(event);
    if (!point || extra || point.identifier !== contact.current.identifier) {
      finish();
      return;
    }
    resolve(point.x, point.y);
  };
  const pointer = useCanvasHold({
    onTouchCancel: finish,
    onTouchEnd: finish,
    onTouchMove,
    onTouchStart,
  }, hold);
  useEffect(() => {
    pointer.onTouchCancel();
  }, [
    context.data,
    context.status,
    context.plot.width,
    context.plot.left,
    context.plot.height,
    context.plot.top,
  ]);
  return pointer;
};
