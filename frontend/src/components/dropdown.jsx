import React, { useEffect, useId, useMemo, useRef, useState } from "react";

/**
 * Custom accessible Select component with optional search filtering.
 * Uses strictly built-in Tailwind gray & green classes.
 *
 * @param {Object} props
 * @param {Array<{ value: string | number, label: string, description?: string, disabled?: boolean }>} props.options
 * @param {string | number | null} [props.value]
 * @param {(value: any) => void} props.onChange
 * @param {string} [props.placeholder="Select an option"]
 * @param {string} [props.searchPlaceholder="Search options..."]
 * @param {boolean} [props.searchable=false]
 * @param {string} [props.label]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.name]
 * @param {string} [props.className=""]
 */
export default function DropDown({
  options = [],
  value,
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Search options...",
  searchable = false,
  label,
  error,
  disabled = false,
  name,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef(null);
  const listRef = useRef(null);
  const searchInputRef = useRef(null);
  const buttonId = useId();
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [options, searchable, searchQuery]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset search & focus input when dropdown opens/closes
  useEffect(() => {
    if (isOpen) {
      if (searchable) {
        setSearchQuery("");
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    } else {
      setSearchQuery("");
    }
  }, [isOpen, searchable]);

  // Sync highlighted option when menu opens or filtered results change
  useEffect(() => {
    if (isOpen) {
      const idx = filteredOptions.findIndex(
        (opt) => opt.value === value && !opt.disabled
      );
      setHighlightedIndex(
        idx >= 0 ? idx : filteredOptions.findIndex((opt) => !opt.disabled)
      );
    }
  }, [isOpen, filteredOptions, value]);

  // Keep highlighted item scrolled into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listRef.current) {
      const item = listRef.current.children[highlightedIndex];
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  const moveHighlight = (step) => {
    if (filteredOptions.length === 0) return;
    let next = highlightedIndex;
    for (let i = 0; i < filteredOptions.length; i++) {
      next = (next + step + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next].disabled) {
        setHighlightedIndex(next);
        break;
      }
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    switch (e.key) {
      case "Enter":
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else if (
          highlightedIndex >= 0 &&
          filteredOptions[highlightedIndex]
        ) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case " ":
        // Allow typing spaces inside the search input
        if (!isOpen) {
          e.preventDefault();
          setIsOpen(true);
        } else if (!searchable) {
          e.preventDefault();
          if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
            handleSelect(filteredOptions[highlightedIndex]);
          }
        }
        break;
      case "ArrowDown":
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else {
          moveHighlight(1);
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else {
          moveHighlight(-1);
        }
        break;
      case "Escape":
      case "Tab":
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label
          htmlFor={buttonId}
          className="mb-1.5 block text-sm font-medium text-gray-800"
        >
          {label}
        </label>
      )}

      {name && <input type="hidden" name={name} value={value ?? ""} />}

      <button
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all ${
          disabled
            ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-500 opacity-70"
            : error
            ? "border-gray-900 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900/20"
            : isOpen
            ? "border-green-600 bg-white text-gray-900 ring-2 ring-green-600/20"
            : "border-gray-300 bg-white text-gray-900 hover:border-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
        }`}
      >
        <span
          className={`truncate ${
            selectedOption ? "font-medium text-gray-900" : "text-gray-500"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <svg
          className={`h-4 w-4 shrink-0 text-gray-500 transition-transform duration-150 ${
            isOpen ? "rotate-180 text-green-700" : ""
          }`}
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 8l4 4 4-4"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="surface-card absolute z-40 mt-1.5 w-full overflow-hidden shadow-lg">
          {searchable && (
            <div className="border-b border-gray-200 bg-gray-50 p-2">
              <div className="relative flex items-center">
                <svg
                  className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="6" />
                  <path strokeLinecap="round" d="M13.5 13.5L17 17" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        d="M6 6l8 8M14 6l-8 8"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          )}

          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            className="max-h-60 overflow-auto p-1.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-gray-500">
                No matching options
              </li>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={String(option.value)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled}
                    onMouseEnter={() =>
                      !option.disabled && setHighlightedIndex(index)
                    }
                    onClick={() => handleSelect(option)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                      option.disabled
                        ? "cursor-not-allowed text-gray-400 opacity-60"
                        : isSelected
                        ? "bg-green-100 font-semibold text-green-900"
                        : isHighlighted
                        ? "bg-gray-100 text-gray-900"
                        : "text-gray-800 hover:bg-gray-100"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{option.label}</div>
                      {option.description && (
                        <div
                          className={`truncate text-xs ${
                            isSelected ? "text-green-700" : "text-gray-500"
                          }`}
                        >
                          {option.description}
                        </div>
                      )}
                    </div>

                    {isSelected && (
                      <svg
                        className="h-4 w-4 shrink-0 text-green-700"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 10.5l3.5 3.5L15 7"
                        />
                      </svg>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-gray-800">{error}</p>
      )}
    </div>
  );
}