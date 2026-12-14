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
};

export function TermList({ items, selectedId, onSelect }: TermListProps) {
  return (
    <ul className="vd-term-list">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="vd-term-row"
            aria-selected={item.id === selectedId}
            onClick={() => onSelect?.(item.id)}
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
