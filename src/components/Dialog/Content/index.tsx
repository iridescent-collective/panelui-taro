import { ScrollView, View } from "@tarojs/components";
import { Children, isValidElement, useMemo, type ReactNode } from "react";

import { useBackHandler } from "../../../hooks/use-back-handler";
import { useElementLayout } from "../../../hooks/use-element-layout";
import { usePresence } from "../../../hooks/use-presence";
import { usePanelReducedMotion } from "../../../hooks/use-reduced-motion";
import { useWindowMetrics } from "../../../hooks/use-window-metrics";
import { mergeStyle } from "../../../lib/styles";
import { cn } from "../../../lib/utils";
import { ModalPortal } from "../../../primitives/portal";
import { Scrim } from "../../../primitives/scrim";
import { textChildren } from "../../primitives/Text";
import { DialogContext, useDialog } from "../context";
import { DialogFooter } from "../footer";
import type { DialogContentProps } from "../types";

const EXIT_DURATION = 150;

const DialogScrollableBody = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const content = useElementLayout(true, children);
  const contentHeight = content.layout?.height;
  const viewportInput = useMemo(
    () => ({ children, className, contentHeight }),
    [children, className, contentHeight],
  );
  const viewport = useElementLayout(true, viewportInput);
  const viewportHeight = viewport.layout?.height;

  return (
    <View
      id={viewport.id}
      className="min-h-0 w-full shrink overflow-hidden"
      style={{
        height: contentHeight === undefined ? undefined : `${contentHeight * 2}rpx`,
      }}
    >
      <ScrollView
        scrollY
        enhanced
        bounces={false}
        // WeChat needs an explicit height on the native scroll-view. The host
        // flexes around the footer and supplies that height after layout.
        style={{
          height: viewportHeight === undefined ? undefined : `${viewportHeight * 2}rpx`,
        }}
      >
        <View id={content.id} className={cn("flex flex-col gap-[12px]", className)}>
          {textChildren(children)}
        </View>
      </ScrollView>
    </View>
  );
};

const DialogLayer = ({
  dismissible = true,
  unstyled = false,
  exitDuration: _exitDuration,
  overlayClassName,
  blur = false,
  scrollable = true,
  contentClassName,
  closeLabel = "Close dialog",
  style,
  className,
  children,
  ...props
}: DialogContentProps) => {
  const { open, setOpen } = useDialog("Dialog.Content");
  const reduced = usePanelReducedMotion();
  const { height, insets } = useWindowMetrics();
  const topPadding = insets.top + 24;
  const bottomPadding = insets.bottom + 24;
  const maxHeight = Math.max(0, height - topPadding - bottomPadding);
  const backdropActive = open && dismissible;
  useBackHandler(backdropActive, () => setOpen(false));

  let body: ReactNode = textChildren(children);
  const footers: ReactNode[] = [];
  if (scrollable) {
    const content: ReactNode[] = [];
    for (const child of Children.toArray(children)) {
      if (isValidElement(child) && child.type === DialogFooter) {
        footers.push(child);
      } else {
        content.push(child);
      }
    }
    body = <DialogScrollableBody className={contentClassName}>{content}</DialogScrollableBody>;
  }
  return (
    <View
      className={cn(
        "fixed inset-0 z-[1000] flex items-center justify-center p-[48px]",
        !unstyled &&
          !reduced &&
          (open ? "panelui-dialog-layer--enter" : "panelui-dialog-layer--exit"),
      )}
      style={{ paddingTop: `${topPadding * 2}rpx`, paddingBottom: `${bottomPadding * 2}rpx` }}
      catchMove
    >
      <Scrim blur={blur} data-state={open ? "open" : "closed"} className={overlayClassName} />
      <View
        className="absolute inset-0"
        role={backdropActive ? "button" : undefined}
        aria-role={backdropActive ? "button" : undefined}
        aria-label={backdropActive ? closeLabel : undefined}
        aria-hidden={!backdropActive}
        onClick={(event) => {
          event.stopPropagation();
          if (dismissible && open) {
            setOpen(false);
          }
        }}
      />
      <View
        {...props}
        data-state={open ? "open" : "closed"}
        role="dialog"
        aria-role="dialog"
        aria-modal
        aria-hidden={!open}
        style={mergeStyle({ maxHeight: `${maxHeight * 2}rpx` }, style)}
        className={cn(
          !unstyled &&
            "relative flex w-full max-w-[768px] min-h-0 flex-col rounded-[var(--panel-radius-2xl)] border-[2px] border-solid border-[var(--panel-border)] bg-[var(--panel-popover)] p-[40px] shadow-lg",
          !unstyled && !scrollable && "gap-[12px]",
          !unstyled &&
            !reduced &&
            (open ? "panelui-dialog-panel--enter" : "panelui-dialog-panel--exit"),
          className,
        )}
      >
        {body}
        {footers}
      </View>
    </View>
  );
};
export const DialogContent = (props: DialogContentProps) => {
  const context = useDialog("Dialog.Content");
  const reduced = usePanelReducedMotion();
  const present = usePresence(context.open, reduced ? 0 : (props.exitDuration ?? EXIT_DURATION));
  if (!present) {
    return null;
  }
  return (
    <ModalPortal interactive={context.open}>
      <DialogContext.Provider value={context}>
        <DialogLayer {...props} />
      </DialogContext.Provider>
    </ModalPortal>
  );
};
