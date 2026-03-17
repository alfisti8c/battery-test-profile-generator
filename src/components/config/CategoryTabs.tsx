import { useTestProfile } from '../../context/TestProfileContext.tsx';

interface Props {
  selectedCategoryId: string | null;
  onSelect: (id: string) => void;
}

export default function CategoryTabs({ selectedCategoryId, onSelect }: Props) {
  const { profile } = useTestProfile();

  return (
    <div className="flex gap-1 overflow-x-auto pb-1">
      {profile.categories.map((cat) => {
        const isSelected = cat.id === selectedCategoryId;
        return (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className={`
              px-3 py-2 text-xs font-medium rounded-t-lg border border-b-0 whitespace-nowrap transition-colors
              ${isSelected
                ? 'bg-white text-blue-700 border-gray-300'
                : 'bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200'}
              ${!cat.enabled ? 'opacity-50' : ''}
            `}
          >
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-gray-400'}`} />
              {cat.displayName}
            </span>
          </button>
        );
      })}
    </div>
  );
}
