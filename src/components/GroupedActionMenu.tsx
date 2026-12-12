import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, MoreVertical, X } from 'lucide-react';

export interface GroupedActionItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  badge?: string | number;
  active?: boolean;
  tone?: 'default' | 'danger' | 'accent' | 'emerald';
  hidden?: boolean;
}

export interface GroupedActionSection {
  title?: string;
  items: GroupedActionItem[];
}

interface GroupedActionMenuProps {
  label: string;
  sections: GroupedActionSection[];
  icon?: React.ReactNode;
  badge?: string | number;
  buttonId?: string;
  title?: string;
  triggerVariant?: 'default' | 'primary' | 'dark' | 'emerald' | 'compact' | 'icon';
  size?: 'md' | 'sm';
  placement?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  menuWidthClass?: string;
  stopPropagation?: boolean;
  hideChevronOnIcon?: boolean;
  usePortal?: boolean;
}

const WIDTH_CLASS_PX: Record<string, number> = {
  'w-56': 224,
  'w-60': 240,
  'w-64': 256,
  'w-72': 288,
  'w-76': 304,
  'w-80': 320,
};

export const GroupedActionMenu: React.FC<GroupedActionMenuProps> = ({
  label,
  sections,
  icon,
  badge,
  buttonId,
  title,
  triggerVariant = 'default',
  size = 'md',
  placement = 'bottom-right',
  menuWidthClass = 'w-72',
  stopPropagation = false,
  hideChevronOnIcon = false,
  usePortal = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [portalStyle, setPortalStyle] = useState<React.CSSProperties>({});
  const [resolvedTop, setResolvedTop] = useState(placement.startsWith('top'));
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const visibleSections = sections
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => !item.hidden),
    }))
    .filter((sec) => sec.items.length > 0);

  const updatePortalPosition = useCallback(() => {
    if (!usePortal || !triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const preferTop = placement.startsWith('top');
    const preferLeft = placement.endsWith('left');

    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = preferTop
      ? spaceAbove >= 200 || spaceAbove > spaceBelow
      : spaceBelow < 240 && spaceAbove > spaceBelow;
    setResolvedTop(openAbove);

    const estimatedWidth = WIDTH_CLASS_PX[menuWidthClass] || 288;
    const measuredWidth = menuRef.current?.offsetWidth || estimatedWidth;
    const panelWidth = Math.min(measuredWidth, vw - 16);

    const rawLeft = preferLeft ? rect.left : rect.right - panelWidth;
    const clampedLeft = Math.max(8, Math.min(rawLeft, vw - panelWidth - 8));

    const style: React.CSSProperties = {
      position: 'fixed',
      zIndex: 120,
      left: `${clampedLeft}px`,
      maxWidth: 'calc(100vw - 16px)',
      maxHeight: `${Math.max(200, Math.min(460, openAbove ? spaceAbove : spaceBelow))}px`,
    };

    if (openAbove) {
      style.bottom = `${Math.max(8, vh - rect.top + 6)}px`;
    } else {
      style.top = `${Math.max(8, rect.bottom + 6)}px`;
    }

    setPortalStyle(style);
  }, [menuWidthClass, placement, usePortal]);

  useLayoutEffect(() => {
    if (isOpen && usePortal) {
      updatePortalPosition();
    }
  }, [isOpen, updatePortalPosition, usePortal]);

  useEffect(() => {
    if (!isOpen) return;
    if (usePortal) {
      updatePortalPosition();
    }

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTrigger = containerRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      if (!inTrigger && !inMenu) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleWindowChange = () => {
      if (usePortal) {
        updatePortalPosition();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleWindowChange);
    window.addEventListener('scroll', handleWindowChange, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleWindowChange);
      window.removeEventListener('scroll', handleWindowChange, true);
    };
  }, [isOpen, updatePortalPosition, usePortal]);

  if (visibleSections.length === 0) return null;

  const isIconTrigger = triggerVariant === 'icon';

  const getTriggerClasses = () => {
    if (isIconTrigger) {
      return `px-2 py-1.5 rounded-lg border transition-all cursor-pointer inline-flex items-center justify-center shrink-0 shadow-2xs ${
        isOpen
          ? 'bg-amber-500 text-slate-950 border-amber-600 ring-2 ring-amber-400/50'
          : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-amber-300'
      }`;
    }

    const sizePadding =
      size === 'sm' ? 'px-2.5 py-1.5 rounded-xl text-[11px]' : 'px-3.5 py-2 rounded-xl text-xs';

    if (triggerVariant === 'primary') {
      return `${sizePadding} bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold border border-amber-600/80 shadow-sm flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        isOpen ? 'ring-2 ring-amber-400/60' : ''
      }`;
    }

    if (triggerVariant === 'dark') {
      return `${sizePadding} font-bold border shadow-sm flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        isOpen
          ? 'bg-amber-500 text-slate-950 border-amber-600 ring-2 ring-amber-400/50'
          : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-amber-400/50'
      }`;
    }

    if (triggerVariant === 'emerald') {
      return `${sizePadding} bg-emerald-600 hover:bg-emerald-500 text-white font-bold border border-emerald-700 shadow-sm flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        isOpen ? 'ring-2 ring-emerald-400/50' : ''
      }`;
    }

    if (triggerVariant === 'compact') {
      return `${sizePadding} font-bold border shadow-2xs flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        isOpen
          ? 'bg-amber-500 text-slate-950 border-amber-600 ring-2 ring-amber-400/50'
          : 'bg-slate-800 hover:bg-slate-900 text-white border-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-white dark:border-amber-400/50'
      }`;
    }

    // Default section toolbar trigger: crisp high-contrast dark slate button that clearly stands out on both light & dark canvases
    return `${sizePadding} font-bold border shadow-sm flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
      isOpen
        ? 'bg-amber-500 text-slate-950 border-amber-600 ring-2 ring-amber-400/50'
        : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-amber-400/55'
    }`;
  };

  const inlinePlacementClasses: Record<NonNullable<GroupedActionMenuProps['placement']>, string> = {
    'bottom-right': 'right-0 top-full mt-2',
    'bottom-left': 'left-0 top-full mt-2',
    'top-right': 'right-0 bottom-full mb-2',
    'top-left': 'left-0 bottom-full mb-2',
  };

  const isTopAnimation = usePortal ? resolvedTop : placement.startsWith('top');
  const isDarkTrigger =
    !isOpen &&
    (triggerVariant === 'default' || triggerVariant === 'dark' || triggerVariant === 'compact');

  const menuContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          role="menu"
          initial={{ opacity: 0, y: isTopAnimation ? 6 : -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: isTopAnimation ? 4 : -4, scale: 0.97 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          style={usePortal ? portalStyle : undefined}
          onClick={(e) => {
            if (stopPropagation) e.stopPropagation();
          }}
          className={`${
            usePortal ? '' : `absolute ${inlinePlacementClasses[placement]} z-[120] max-h-[75vh]`
          } ${menuWidthClass} max-w-[calc(100vw-1rem)] bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-xl border-2 border-slate-300 dark:border-amber-400/60 shadow-[0_22px_50px_-10px_rgba(15,23,42,0.42)] dark:shadow-[0_24px_56px_-10px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col`}
        >
          {/* High-visibility menu header */}
          <div className="px-3 py-2 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between gap-2 border-b-2 border-amber-500 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {icon && (
                <span className="shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5 [&>svg]:text-amber-400">
                  {icon}
                </span>
              )}
              <span className="text-[11px] font-bold uppercase tracking-wider truncate">
                {label}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                if (stopPropagation) e.stopPropagation();
                setIsOpen(false);
              }}
              aria-label="Fermer le menu"
              className="p-0.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-1.5 overflow-y-auto flex-1 min-h-0">
            {visibleSections.map((section, sIdx) => (
              <div
                key={section.title || `sec-${sIdx}`}
                className={
                  sIdx > 0
                    ? 'mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700'
                    : ''
                }
              >
                {section.title && (
                  <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    {section.title}
                  </div>
                )}

                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const toneClasses =
                      item.tone === 'danger'
                        ? 'text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60'
                        : item.tone === 'accent'
                        ? 'text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                        : item.tone === 'emerald'
                        ? 'text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                        : 'text-slate-900 dark:text-white hover:bg-amber-50/80 dark:hover:bg-slate-700/80';

                    const iconBoxClasses =
                      item.tone === 'danger'
                        ? 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800/70'
                        : item.active
                        ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40'
                        : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700';

                    return (
                      <button
                        key={item.id}
                        id={item.id}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={(e) => {
                          if (stopPropagation) e.stopPropagation();
                          if (item.disabled) return;
                          setIsOpen(false);
                          item.onClick();
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${toneClasses} ${
                          item.active ? 'bg-amber-50/70 dark:bg-slate-700/70' : ''
                        }`}
                      >
                        {item.icon && (
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${iconBoxClasses}`}
                          >
                            {item.icon}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold truncate">
                              {item.label}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {item.badge !== undefined &&
                                item.badge !== null &&
                                item.badge !== '' && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[10px] font-bold tabular-nums">
                                    {item.badge}
                                  </span>
                                )}
                              {item.active && (
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                            </div>
                          </div>
                          {item.description && (
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                              {item.description}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div
      ref={containerRef}
      className="relative inline-flex"
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title={title || label}
        onClick={(e) => {
          if (stopPropagation) e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={getTriggerClasses()}
      >
        {isIconTrigger ? (
          <>
            {icon || <MoreVertical className="w-4 h-4 stroke-[2.25]" />}
            {!hideChevronOnIcon && (
              <ChevronDown
                className={`w-3 h-3 ml-0.5 transition-transform duration-150 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            )}
          </>
        ) : (
          <>
            {icon && (
              <span
                className={`shrink-0 ${
                  isOpen
                    ? '[&>svg]:text-slate-950'
                    : isDarkTrigger
                    ? '[&>svg]:text-amber-400'
                    : ''
                }`}
              >
                {icon}
              </span>
            )}
            <span>{label}</span>
            {badge !== undefined && badge !== null && badge !== '' && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                  isOpen || triggerVariant === 'primary'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {badge}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </>
        )}
      </button>

      {usePortal && typeof document !== 'undefined'
        ? createPortal(menuContent, document.body)
        : menuContent}
    </div>
  );
};
