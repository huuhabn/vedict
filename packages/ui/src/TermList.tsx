export type TermListItem = {
  id: string;
  headword: string;
  meaning: string;
  definition?: string;
  targetLang: string;
  domain: string;
  domainCode?: string;
  ipa?: string;
  standard?: string;
  example?: string;
};

export type TermListProps = {
  items: TermListItem[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  onActivate?: (id: string) => void;
};

export function TermList({ items, selectedId, onSelect, onActivate }: TermListProps) {
  return (
    <ul className="vd-term-list">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="vd-term-row"
            data-term-id={item.id}
            aria-selected={item.id === selectedId}
            onClick={() => onSelect?.(item.id)}
            onDoubleClick={() => onActivate?.(item.id)}
          >
            <span className="vd-term-headword">{item.headword}</span>
            <span className="vd-term-meta">
              {item.meaning} · EN → {item.targetLang.toUpperCase()} · {item.domain}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
