import {
  BarChart3,
  IndianRupee,
  Kanban,
  List,
  Settings,
} from 'lucide-react';
import type { ActiveTab } from '../../types/picnic';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  const items: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'board', label: 'Board', icon: <Kanban className="w-4 h-4" /> },
    { id: 'list', label: 'List', icon: <List className="w-4 h-4" /> },
    { id: 'expenditure', label: 'Expenses', icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'summary', label: 'Summary', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DFE1E6] grid grid-cols-5 md:hidden">
      {items.map((item) => {
        const active = item.id === activeTab;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`flex flex-col items-center justify-center py-2 text-xs gap-0.5 cursor-pointer border-t-2 ${
              active
                ? 'text-[#0052CC] border-[#0052CC] font-semibold'
                : 'text-[#5E6C84] border-transparent'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
