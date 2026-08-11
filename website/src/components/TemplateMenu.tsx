import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { headingText } from "../lib/render-prose";
import { TemplateMenu as TemplateMenuStyles } from "./playground.arv";
import type { PlaygroundTemplateGroup } from "./Playground";

export interface TemplateMenuProps {
  groups: PlaygroundTemplateGroup[];
  value: string;
  onChange: (id: string) => void;
  /** Extra top option when a shared URL snippet is loaded (value ""). */
  sharedOptionLabel?: ReactNode;
  className?: string;
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TriggerChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M3 4.5 6 7.5 9 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SubmenuChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M4.5 3 7.5 6 4.5 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type PrimaryRow =
  | { kind: "shared"; label: ReactNode }
  | { kind: "group"; key: string; label: ReactNode; items: PlaygroundTemplateGroup["items"] };

function buildPrimaryRows(
  groups: PlaygroundTemplateGroup[],
  sharedOptionLabel?: ReactNode,
): PrimaryRow[] {
  const rows: PrimaryRow[] = [];
  if (sharedOptionLabel != null) {
    rows.push({ kind: "shared", label: sharedOptionLabel });
  }
  for (const group of groups) {
    rows.push({
      kind: "group",
      key: headingText(group.label),
      label: group.label,
      items: group.items,
    });
  }
  return rows;
}

function groupKeyForValue(groups: PlaygroundTemplateGroup[], value: string): string | null {
  for (const group of groups) {
    if (group.items.some((item) => item.id === value)) return headingText(group.label);
  }
  return null;
}

function selectedLabel(
  groups: PlaygroundTemplateGroup[],
  value: string,
  sharedOptionLabel?: ReactNode,
): ReactNode {
  if (value === "" && sharedOptionLabel != null) return sharedOptionLabel;
  for (const group of groups) {
    const hit = group.items.find((item) => item.id === value);
    if (hit) return hit.label;
  }
  return value;
}

/** Custom grouped template picker with flyout submenus per group. */
export function TemplateMenu(props: TemplateMenuProps) {
  const styles = TemplateMenuStyles();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const closeFlyoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rows = buildPrimaryRows(props.groups, props.sharedOptionLabel);
  const selectedGroupKey = groupKeyForValue(props.groups, props.value);
  const label = selectedLabel(props.groups, props.value, props.sharedOptionLabel);

  const [open, setOpen] = useState(false);
  const [primaryIndex, setPrimaryIndex] = useState(0);
  const [flyoutKey, setFlyoutKey] = useState<string | null>(null);
  const [submenuIndex, setSubmenuIndex] = useState(0);
  const [focusPane, setFocusPane] = useState<"primary" | "submenu">("primary");
  const focusPaneRef = useRef(focusPane);
  const flyoutKeyRef = useRef(flyoutKey);
  focusPaneRef.current = focusPane;
  flyoutKeyRef.current = flyoutKey;

  const flyoutGroup = rows.find((row) => row.kind === "group" && row.key === flyoutKey);
  const flyoutItems = flyoutGroup?.kind === "group" ? flyoutGroup.items : [];

  function clearFlyoutTimer() {
    if (closeFlyoutTimer.current != null) {
      clearTimeout(closeFlyoutTimer.current);
      closeFlyoutTimer.current = null;
    }
  }

  function openFlyout(key: string, itemIndex = 0) {
    clearFlyoutTimer();
    setFlyoutKey(key);
    setSubmenuIndex(itemIndex);
  }

  function scheduleCloseFlyout() {
    clearFlyoutTimer();
    closeFlyoutTimer.current = setTimeout(() => {
      setFlyoutKey(null);
      setFocusPane("primary");
    }, 140);
  }

  function closeMenu() {
    clearFlyoutTimer();
    setOpen(false);
    setFlyoutKey(null);
    setFocusPane("primary");
    triggerRef.current?.focus();
  }

  function choose(id: string) {
    props.onChange(id);
    closeMenu();
  }

  useEffect(() => {
    if (!open) return;
    const startKey = selectedGroupKey ?? (rows.find((r) => r.kind === "group")?.key ?? null);
    const startPrimary = Math.max(
      0,
      rows.findIndex((row) =>
        row.kind === "shared" ? props.value === "" : row.key === startKey,
      ),
    );
    setPrimaryIndex(startPrimary);
    setFocusPane("primary");
    if (startKey) {
      const group = rows.find((r) => r.kind === "group" && r.key === startKey);
      const itemIndex =
        group?.kind === "group"
          ? Math.max(
              0,
              group.items.findIndex((item) => item.id === props.value),
            )
          : 0;
      openFlyout(startKey, itemIndex);
    } else {
      setFlyoutKey(null);
    }
    primaryRef.current?.focus();

    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeMenu();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (focusPaneRef.current === "submenu" && flyoutKeyRef.current) {
        setFocusPane("primary");
        primaryRef.current?.focus();
        return;
      }
      closeMenu();
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      clearFlyoutTimer();
    };
  }, [open]);

  useEffect(() => {
    if (!open || focusPane !== "submenu") return;
    submenuRef.current?.focus();
    const el = submenuRef.current?.querySelector<HTMLElement>(`[data-sub-index="${submenuIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, focusPane, submenuIndex, flyoutKey]);

  useEffect(() => {
    if (!open || focusPane !== "primary") return;
    const el = primaryRef.current?.querySelector<HTMLElement>(
      `[data-primary-index="${primaryIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [open, focusPane, primaryIndex]);

  function onTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function onPrimaryKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    function focusRow(index: number) {
      setPrimaryIndex(index);
      const row = rows[index];
      if (row?.kind === "group") {
        const selectedIdx = row.items.findIndex((item) => item.id === props.value);
        openFlyout(row.key, selectedIdx >= 0 ? selectedIdx : 0);
      } else {
        clearFlyoutTimer();
        setFlyoutKey(null);
      }
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusRow(Math.min(primaryIndex + 1, rows.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusRow(Math.max(primaryIndex - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      focusRow(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusRow(rows.length - 1);
    } else if (event.key === "ArrowRight" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const row = rows[primaryIndex];
      if (!row) return;
      if (row.kind === "shared") {
        choose("");
        return;
      }
      const selectedIdx = Math.max(
        0,
        row.items.findIndex((item) => item.id === props.value),
      );
      openFlyout(row.key, selectedIdx >= 0 ? selectedIdx : 0);
      setFocusPane("submenu");
    }
  }

  function onSubmenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSubmenuIndex((i) => Math.min(i + 1, flyoutItems.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSubmenuIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setSubmenuIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setSubmenuIndex(Math.max(0, flyoutItems.length - 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setFocusPane("primary");
      primaryRef.current?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const item = flyoutItems[submenuIndex];
      if (item) choose(item.id);
    }
  }

  return (
    <div ref={rootRef} className={`${styles.root} ${props.className ?? ""}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        data-open={open}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
      >
        <span className={styles.triggerLabel}>{label}</span>
        <span className={styles.chevron}>
          <TriggerChevronIcon />
        </span>
      </button>
      {open ? (
        <div className={styles.panel} id={listId}>
          <div
            ref={primaryRef}
            className={styles.panelScroll}
            role="menu"
            tabIndex={-1}
            aria-label={headingText(
              <fbt desc="Playground template menu — primary list label">{"Template groups"}</fbt>,
            )}
            onKeyDown={onPrimaryKeyDown}
            onMouseLeave={scheduleCloseFlyout}
          >
            {rows.map((row, index) => {
              if (row.kind === "shared") {
                return (
                  <button
                    key="shared"
                    type="button"
                    role="menuitem"
                    data-primary-index={index}
                    className={styles.option}
                    data-selected={props.value === ""}
                    data-active={primaryIndex === index && focusPane === "primary"}
                    onMouseEnter={() => {
                      clearFlyoutTimer();
                      setPrimaryIndex(index);
                      setFlyoutKey(null);
                    }}
                    onClick={() => choose("")}
                  >
                    <span className={styles.check}>
                      <CheckIcon />
                    </span>
                    <span className={styles.optionLabel}>{row.label}</span>
                  </button>
                );
              }

              const isFlyout = flyoutKey === row.key;
              return (
                <button
                  key={row.key}
                  type="button"
                  role="menuitem"
                  data-kind="group"
                  data-primary-index={index}
                  className={styles.option}
                  data-active={(primaryIndex === index && focusPane === "primary") || isFlyout}
                  aria-haspopup="menu"
                  aria-expanded={isFlyout}
                  onMouseEnter={() => {
                    setPrimaryIndex(index);
                    const selectedIdx = row.items.findIndex((item) => item.id === props.value);
                    openFlyout(row.key, selectedIdx >= 0 ? selectedIdx : 0);
                    setFocusPane("primary");
                  }}
                  onClick={() => {
                    setPrimaryIndex(index);
                    const selectedIdx = row.items.findIndex((item) => item.id === props.value);
                    openFlyout(row.key, selectedIdx >= 0 ? selectedIdx : 0);
                    setFocusPane("submenu");
                  }}
                >
                  <span className={styles.optionLabel}>{row.label}</span>
                  <span className={styles.submenuChevron}>
                    <SubmenuChevronIcon />
                  </span>
                </button>
              );
            })}
          </div>

          {flyoutItems.length > 0 ? (
            <div
              ref={submenuRef}
              className={styles.submenu}
              role="menu"
              tabIndex={-1}
              aria-label={flyoutKey ?? undefined}
              onKeyDown={onSubmenuKeyDown}
              onMouseEnter={clearFlyoutTimer}
              onMouseLeave={scheduleCloseFlyout}
            >
              {flyoutItems.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  data-sub-index={index}
                  className={styles.option}
                  data-selected={props.value === item.id}
                  data-active={submenuIndex === index && focusPane === "submenu"}
                  aria-checked={props.value === item.id}
                  onMouseEnter={() => {
                    setSubmenuIndex(index);
                    setFocusPane("submenu");
                  }}
                  onClick={() => choose(item.id)}
                >
                  <span className={styles.check}>
                    <CheckIcon />
                  </span>
                  <span className={styles.optionLabel}>{item.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
