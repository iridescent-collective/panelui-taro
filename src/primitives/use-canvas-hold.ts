import { getWindowInfo } from "@tarojs/taro";
import { useCallback, useEffect, useRef, useState } from "react";

import { readCanvasPoints, type CanvasPoint } from "./canvas-touch";

export const CHART_READOUT_HOLD = 180;
const HOLD_MOVEMENT_LIMIT = 10;

interface CanvasPointer {
  onTouchStart: (event: unknown) => void;
  onTouchMove: (event: unknown) => void;
  onTouchEnd: () => void;
  onTouchCancel: () => void;
}

interface Contact {
  start: CanvasPoint;
  current: CanvasPoint;
  active: boolean;
  scale: number;
}

export function useCanvasHold(pointer: CanvasPointer, delay: number) {
  const latest = useRef(pointer);
  latest.current = pointer;
  const contact = useRef<Contact | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reading, setReading] = useState(false);
  const clear = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const active = contact.current?.active ?? false;
    contact.current = null;
    return active;
  }, []);
  const cancel = useCallback(() => {
    if (clear()) {
      setReading(false);
      latest.current.onTouchCancel();
    }
  }, [clear]);
  useEffect(() => {
    cancel();
  }, [cancel, delay]);
  useEffect(
    () => () => {
      clear();
    },
    [clear],
  );

  const start = (event: unknown) => {
    cancel();
    const [point, extra] = readCanvasPoints(event);
    if (!point || extra) {
      return;
    }
    const next: Contact = {
      start: point,
      current: point,
      active: false,
      scale: 375 / getWindowInfo().windowWidth,
    };
    contact.current = next;
    const activate = () => {
      if (contact.current !== next) {
        return;
      }
      timer.current = null;
      next.active = true;
      setReading(true);
      latest.current.onTouchStart({ touches: [next.current] });
    };
    if (delay > 0) {
      timer.current = setTimeout(activate, delay);
    } else {
      activate();
    }
  };

  const move = (event: unknown) => {
    const touch = contact.current;
    if (!touch) {
      return;
    }
    const [point, extra] = readCanvasPoints(event);
    if (!point || extra || point.identifier !== touch.start.identifier) {
      cancel();
      return;
    }
    if (touch.active) {
      latest.current.onTouchMove(event);
    } else if (
      Math.hypot(point.x - touch.start.x, point.y - touch.start.y) * touch.scale >
      HOLD_MOVEMENT_LIMIT
    ) {
      cancel();
    } else {
      touch.current = point;
    }
  };

  return {
    onTouchStart: start,
    onTouchMove: move,
    onTouchCancel: cancel,
    onTouchEnd: () => {
      if (clear()) {
        setReading(false);
        latest.current.onTouchEnd();
      }
    },
    disableScroll: reading,
  };
}
