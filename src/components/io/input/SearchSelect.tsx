import ReactDOM from "react-dom";
import {ChangeEvent, forwardRef, KeyboardEvent, useId, RefObject, useEffect, useRef, useState} from "react";
import clsx from "clsx";
import {SelectOption} from "../output/Select.tsx";
import {nonNil, Optional, PlainValue, State} from "../../../domain/types/steoreotype.ts";
import {titleCase} from "../../../utils/texts.ts";

interface SearchableSelectProps {
    text: string;
    hasError: boolean;
    value?: PlainValue;
    options: SelectOption[];
    onSearch?: (criteria: string) => void;
    onSelect: (value: Optional<PlainValue>) => void;
    className?: string;
    portal?: boolean;
    /** Id del campo (para enlazarlo con un `<label htmlFor>` y su `aria-describedby`). */
    id?: string;
    describedBy?: string;
    /** Milisegundos de espera antes de invocar `onSearch` (evita una petición por tecla). */
    searchDelay?: number;
    /**
     * Para filtros que siempre tienen una opción elegida: al cerrar la lista el texto vuelve a la opción de `value`
     * (aunque cambie desde fuera o quede una búsqueda a medias), Tab la cierra y las flechas la desplazan.
     */
    keepSelection?: boolean;
}

export const SearchSelect = forwardRef<HTMLInputElement, SearchableSelectProps>(
    (props: SearchableSelectProps, inputRef) => {
        const {options, onSelect, onSearch, value, hasError, className, text, portal = false, searchDelay = 300, id, describedBy, keepSelection = false} = props;
        const [isFirst, setIsFirst]: State<boolean> = useState(true);
        const [isOpen, setIsOpen]: State<boolean> = useState(false);
        const listId = useId();
        const optionId = (index: number) => `${listId}-option-${index}`;
        const [searchTerm, setSearchTerm]: State<string> = useState('');
        const dropdownRef: RefObject<HTMLDivElement> = useRef(null);
        const listRef: RefObject<HTMLUListElement> = useRef(null);
        const localInputRef = useRef<HTMLInputElement | null>(null);
        const [portalRect, setPortalRect] = useState<{left: number; top: number; width: number} | null>(null);
        const [highlightedIndex, setHighlightedIndex]: State<number> = useState(-1);
        const searchTimeout = useRef<number | undefined>(undefined);
        const onSearchRef = useRef(onSearch);

        useEffect(() => {
            onSearchRef.current = onSearch;
        }, [onSearch]);

        useEffect(() => () => window.clearTimeout(searchTimeout.current), []);

        const selectedText = options.find((option) => String(option.value) === String(value))?.description ?? '';

        useEffect(() => {
            if (!keepSelection || isOpen) return;
            window.clearTimeout(searchTimeout.current);
            onSearchRef.current?.('');
            setSearchTerm(selectedText);
        }, [keepSelection, isOpen, selectedText]);

        useEffect(() => {
            if (!keepSelection || !isOpen || highlightedIndex < 0) return;
            document.getElementById(`${listId}-option-${highlightedIndex}`)?.scrollIntoView({block: "nearest"});
        }, [keepSelection, isOpen, highlightedIndex, listId]);

        const handleSearch = (event: ChangeEvent<HTMLInputElement>) => {
            const term = event.target.value;
            if (keepSelection) setIsOpen(true);
            setIsFirst(false);
            setSearchTerm(term);
            window.clearTimeout(searchTimeout.current);
            if (onSearchRef.current) {
                searchTimeout.current = window.setTimeout(() => onSearchRef.current?.(term), searchDelay);
            }
            if (!term.trim()) onSelect(undefined);
            setHighlightedIndex(-1);
        };

        const handleOptionClick = (option: SelectOption) => {
            setSearchTerm(option.description);
            setIsOpen(false);
            onSelect(option.value);
        };

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            if (!dropdownRef.current?.contains(target) && !listRef.current?.contains(target)) {
                setIsOpen(false);
            }
        };

        useEffect(() => {
            document.addEventListener("mousedown", handleClickOutside);
            return () => {
                document.removeEventListener("mousedown", handleClickOutside);
            };
        }, []);

        useEffect(() => setHighlightedIndex(-1), [options]);

        useEffect(() => {
            if (value && isFirst) {
                const selected = options.find(
                    o => o.value?.toString().toLowerCase() === value?.toString().toLowerCase()
                );
                setSearchTerm(selected?.description ?? '');
            }
        }, [value, options]);

        const syncPortalPosition = () => {
            const element = localInputRef.current;
            if (!element) return;
            const rect = element.getBoundingClientRect();
            setPortalRect({left: rect.left, top: rect.bottom + 8, width: rect.width});
        };

        useEffect(() => {
            if (!portal || !isOpen) return;
            syncPortalPosition();
            const handle = () => syncPortalPosition();
            window.addEventListener("scroll", handle, true);
            window.addEventListener("resize", handle);
            return () => {
                window.removeEventListener("scroll", handle, true);
                window.removeEventListener("resize", handle);
            };
        }, [portal, isOpen]);

        const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
            if (keepSelection && event.key === "Tab") {
                setIsOpen(false);
                return;
            }

            if (!isOpen) {
                setIsOpen(true);
                return;
            }

            if (event.key === "Escape") {
                event.preventDefault();
                setIsOpen(false);
                return;
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();
                setHighlightedIndex(prev => Math.min(prev + 1, options.length - 1));
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();
                setHighlightedIndex(prev => Math.max(prev - 1, 0));
            }

            if (event.key === "Enter" && nonNil(highlightedIndex) && highlightedIndex >= 0) {
                event.preventDefault();
                handleOptionClick(options[highlightedIndex]);
            }
        };

        return (
            <div className="relative w-full" ref={dropdownRef}>
                <div>
                    <input
                        ref={(node) => {
                            localInputRef.current = node;
                            if (typeof inputRef === "function") inputRef(node);
                            else if (inputRef) (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
                        }}
                        type="text"
                        value={searchTerm}
                        onChange={handleSearch}
                        onKeyDown={handleKeyDown}
                        onFocus={() => setIsOpen(true)}
                        className={clsx("input select select-sm search-select-input", className, {
                            "border-red-500": hasError,
                        })}
                        placeholder={text}
                        role="combobox"
                        id={id}
                        aria-label={id ? undefined : text}
                        aria-describedby={describedBy}
                        aria-expanded={isOpen}
                        aria-haspopup="listbox"
                        aria-controls={isOpen ? listId : undefined}
                        aria-activedescendant={isOpen && highlightedIndex >= 0 ? optionId(highlightedIndex) : undefined}
                        aria-invalid={hasError || undefined}
                    />
                </div>

                {isOpen && (portal ? ReactDOM.createPortal(
                    <ul
                        id={listId}
                        role="listbox"
                        ref={listRef}
                        className="search-select-dropdown z-[9999]"
                        style={{
                            position: "fixed",
                            left: portalRect?.left ?? 0,
                            top: portalRect?.top ?? 0,
                            width: portalRect?.width ?? undefined,
                            maxHeight: "min(50vh, 320px)",
                        }}
                    >
                        {options.length > 0 ? (
                            options.map((option, index) => (
                                <li
                                    key={String(option.value ?? option.description ?? index)}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={index === highlightedIndex}
                                    onClick={() => handleOptionClick(option)}
                                    className={clsx("search-select-option cursor-pointer", {
                                        "search-select-option-active": index === highlightedIndex,
                                    })}
                                >
                                    {titleCase(option.description)}
                                </li>
                            ))
                        ) : (
                            <li role="option" aria-disabled="true" aria-selected="false" className="search-select-option">
                                No hay opciones disponibles
                            </li>
                        )}
                    </ul>,
                    document.body
                ) : (
                    <ul id={listId} role="listbox" ref={listRef} className="search-select-dropdown" style={{maxHeight: "min(50vh, 320px)"}}>
                        {options.length > 0 ? (
                            options.map((option, index) => (
                                <li
                                    key={String(option.value ?? option.description ?? index)}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={index === highlightedIndex}
                                    onClick={() => handleOptionClick(option)}
                                    className={clsx("search-select-option cursor-pointer", {
                                        "search-select-option-active": index === highlightedIndex,
                                    })}
                                >
                                    {titleCase(option.description)}
                                </li>
                            ))
                        ) : (
                            <li role="option" aria-disabled="true" aria-selected="false" className="search-select-option">No hay opciones disponibles</li>
                        )}
                    </ul>
                ))}
            </div>
        );
    }
);
