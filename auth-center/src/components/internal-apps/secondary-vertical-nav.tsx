"use client";

import { useRef, type ComponentType, type KeyboardEvent, type ReactNode, type SVGProps } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";

export type SecondaryNavItem = {
  value: string;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  endContent?: ReactNode;
};

export function SecondaryVerticalNav({
  ariaLabel,
  items,
  value,
  onChange,
  panelIdPrefix,
  className,
  children,
}: {
  ariaLabel: string;
  items: readonly SecondaryNavItem[];
  value: string;
  onChange: (nextValue: string) => void;
  panelIdPrefix: string;
  className?: string;
  children: ReactNode;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );
  const activeItem = items[selectedIndex] ?? items[0];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let targetIndex: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      targetIndex = (index + 1) % items.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      targetIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      targetIndex = 0;
    } else if (event.key === "End") {
      targetIndex = items.length - 1;
    }

    if (targetIndex === null) return;
    event.preventDefault();
    const nextItem = items[targetIndex];
    if (!nextItem) return;
    onChange(nextItem.value);
    tabRefs.current[targetIndex]?.focus();
  }

  return (
    <div className={["internal-app-sublayout", className].filter(Boolean).join(" ")}>
      <nav className="internal-app-vnav" aria-label={ariaLabel}>
        <div
          className="internal-app-vtab-list"
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation="vertical"
        >
          {items.map((item, index) => {
            const isSelected = item.value === activeItem?.value;
            const ItemIcon = item.icon;
            return (
              <button
                key={item.value}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`${panelIdPrefix}-tab-${item.value}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`${panelIdPrefix}-panel-${item.value}`}
                tabIndex={isSelected ? 0 : -1}
                className="internal-app-vtab"
                onClick={() => onChange(item.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <span className="internal-app-vtab-leading">
                  {ItemIcon && <Icon icon={ItemIcon} size="sm" color={isSelected ? "primary" : "secondary"} />}
                  <Text type="inherit" color="inherit" maxLines={1}>
                    {item.label}
                  </Text>
                </span>
                {item.endContent}
              </button>
            );
          })}
        </div>
      </nav>

      <div
        id={`${panelIdPrefix}-panel-${activeItem?.value ?? "default"}`}
        role="tabpanel"
        aria-labelledby={`${panelIdPrefix}-tab-${activeItem?.value ?? "default"}`}
        tabIndex={0}
        style={{ minInlineSize: 0 }}
      >
        {children}
      </div>
    </div>
  );
}
