import {
  BarChart3,
  IndianRupee,
  Kanban,
  List,
  Settings,
} from 'lucide-react';
import type { ActiveTab, PicnicEdition } from '../../types/picnic';
import { EditionMetrics, formatINR, formatSignedINR } from '../../utils/calculations';

interface SidebarProps {
  edition: PicnicEdition | null;
  metrics: EditionMetrics | null;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function Sidebar({
  edition,
  metrics,
  activeTab,
  onSelectTab,
}: SidebarProps) {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'board',
      label: 'Collection Board',
      icon: <Kanban className="w-4 h-4" />,
      badge: edition?.participants.length,
    },
    {
      id: 'list',
      label: 'Collection List',
      icon: <List className="w-4 h-4" />,
    },
    {
      id: 'expenditure',
      label: 'Expenditure Sheet',
      icon: <IndianRupee className="w-4 h-4" />,
      badge: edition?.expenses.length,
    },
    {
      id: 'summary',
      label: 'Summary & Settlement',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Edition Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <aside className="hidden md:flex w-56 shrink-0 bg-[#FAFBFC] border-r border-[#DFE1E6] p-3 flex-col justify-between gap-4">
      <div className="space-y-4">
        {edition && (
          <div className="px-2.5 py-2 rounded bg-white border border-[#DFE1E6]">
            <div className="text-xs font-mono text-[#5E6C84]">{edition.keyPrefix}</div>
            <div className="text-sm font-semibold text-[#172B4D] truncate">
              {edition.title}
            </div>
            <div className="text-xs text-[#5E6C84] mt-0.5 truncate">
              {formatINR(edition.perHeadFee)} / person • {edition.venue || 'Venue TBD'}
            </div>
          </div>
        )}

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-[#0052CC] border border-blue-200'
                    : 'text-[#42526E] hover:bg-[#EBECF0] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[#F4F5F7] text-[#5E6C84] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {metrics && (
        <div className="p-2.5 rounded bg-white border border-[#DFE1E6] space-y-2 text-xs">
          <div className="font-semibold text-[#5E6C84] uppercase tracking-wider">
            Quick Pulse
          </div>
          <div className="flex justify-between">
            <span className="text-[#5E6C84]">Carry Forward</span>
            <span
              className={`font-semibold tabular-nums ${
                metrics.carryForward > 0
                  ? 'text-emerald-700'
                  : metrics.carryForward < 0
                    ? 'text-rose-700'
                    : 'text-[#172B4D]'
              }`}
            >
              {formatSignedINR(metrics.carryForward)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5E6C84]">Collected</span>
            <span className="font-semibold tabular-nums">
              {formatINR(metrics.collected)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5E6C84]">Total Spent</span>
            <span className="font-semibold tabular-nums">
              {formatINR(metrics.totalSpent)}
            </span>
          </div>
          <div className="pt-1.5 border-t border-[#DFE1E6] flex justify-between">
            <span className="text-[#5E6C84]">Net Balance</span>
            <span
              className={`font-bold tabular-nums ${
                metrics.netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatSignedINR(metrics.netBalance)}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
