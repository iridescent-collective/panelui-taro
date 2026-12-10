// @vitest-environment happy-dom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { Button } from "../src/components/Button";
import { Dialog } from "../src/components/Dialog";
import { PanelUIProvider } from "../src/components/Provider";
import { setElementMeasurement } from "./taro-api";
import { dispatchTaroEvent, TARO_TEST_EVENTS } from "./taro-components";
import { readTaroStyle } from "./taro-style";

afterEach(() => vi.useRealTimers());
it("Taro click and source press aliases each invoke their caller once and open the same dialog", () => {
  const clicked = vi.fn();
  render(
    <PanelUIProvider reducedMotion>
      <Dialog>
        <Dialog.Trigger>
          <Button onClick={clicked}>打开</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>标题</Dialog.Title>
          <Dialog.Close>
            <Button>关闭</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  fireEvent.click(screen.getByRole("button", { name: "打开" }));
  expect(clicked).toHaveBeenCalledOnce();
  expect(screen.getByRole("dialog").textContent).toContain("标题");
  fireEvent.click(screen.getByRole("button", { name: "关闭" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("controlled close refusal keeps the dialog and rearms the native back guard", () => {
  const changed = vi.fn();
  const { container } = render(
    <PanelUIProvider>
      <Dialog open onOpenChange={changed}>
        <Dialog.Content>受控</Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  const guard = container.querySelector("section");
  if (!guard) {
    throw new Error("Missing page guard");
  }
  act(() => dispatchTaroEvent(guard, TARO_TEST_EVENTS.beforeLeave, {}));
  expect(changed).toHaveBeenCalledWith(false);
  expect(screen.getByRole("dialog").textContent).toBe("受控");
  act(() => dispatchTaroEvent(guard, TARO_TEST_EVENTS.afterLeave, {}));
  expect(container.querySelector("section")).not.toBe(guard);
});
it("a pinned dialog ignores the backdrop and creates no active back handler", () => {
  const changed = vi.fn();
  const { container } = render(
    <PanelUIProvider>
      <Dialog open onOpenChange={changed}>
        <Dialog.Content dismissible={false}>固定</Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  expect(screen.queryByRole("button", { name: "Close dialog" })).toBeNull();
  expect(changed).not.toHaveBeenCalled();
  const guard = container.querySelector("section");
  if (!guard) {
    throw new Error("Missing page guard");
  }
  act(() => dispatchTaroEvent(guard, TARO_TEST_EVENTS.beforeLeave, {}));
  expect(changed).not.toHaveBeenCalled();
});
it("rapid exit reversal cancels teardown while panel footer bleeds exactly the source padding", () => {
  vi.useFakeTimers();
  const { rerender } = render(
    <PanelUIProvider>
      <Dialog open>
        <Dialog.Content>
          <Dialog.Footer variant="panel" data-testid="footer">
            底栏
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  expect(readTaroStyle(screen.getByTestId("footer"))).toContain(
    '"marginLeft":"-40rpx"'
  );
  rerender(
    <PanelUIProvider>
      <Dialog open={false}>
        <Dialog.Content>内容</Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  act(() => vi.advanceTimersByTime(75));
  rerender(
    <PanelUIProvider>
      <Dialog open>
        <Dialog.Content>再次打开</Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  act(() => vi.advanceTimersByTime(150));
  expect(screen.getByRole("dialog").textContent).toBe("再次打开");
});

it("keeps a direct footer outside the scrolling body and names the dismiss control", () => {
  render(
    <PanelUIProvider reducedMotion>
      <Dialog defaultOpen>
        <Dialog.Content closeLabel="Dismiss schedule" contentClassName="body-gap">
          <Dialog.Title>Schedule title</Dialog.Title>
          <Dialog.Footer><button>Save schedule</button></Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  const body = screen.getByText("Schedule title").closest(".body-gap");
  expect(body).not.toBeNull();
  expect(body?.contains(screen.getByText("Save schedule"))).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Dismiss schedule" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("gives the native scroll-view the measured height available above the footer", async () => {
  const draw = (text: string) => (
    <PanelUIProvider reducedMotion>
      <Dialog defaultOpen>
        <Dialog.Content contentClassName="bounded-body">
          <Dialog.Title>{text}</Dialog.Title>
          <Dialog.Footer>Actions</Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </PanelUIProvider>
  );
  const view = render(draw("Long content"));
  const body = document.querySelector(".bounded-body");
  const scroll = body?.parentElement;
  const viewport = scroll?.parentElement;
  if (!body?.id || !viewport?.id) throw new Error("Missing scroll measurements");
  setElementMeasurement(body.id, { height: 800, width: 280, top: 0, left: 0 });
  setElementMeasurement(viewport.id, { height: 320, width: 280, top: 0, left: 0 });
  await act(async () => view.rerender(draw("Longer content")));
  expect(readTaroStyle(viewport)).toContain('"height":"1600rpx"');
  expect(readTaroStyle(scroll ?? null)).toContain('"height":"640rpx"');
  expect(scroll?.textContent).toBe("Longer content");
});
