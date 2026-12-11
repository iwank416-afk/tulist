import React from 'react';

interface PillBtnProps {
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  active?: boolean;
}

export function PillBtn({ onClick, icon: Icon, title, active = false }: PillBtnProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-full transition-colors ${
        active
          ? 'bg-sky-100 text-sky-700'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <Icon className="w-3.5 h-3.5 stroke-[2]" />
    </button>
  );
}

export function Divider() {
  return <div className="w-px h-4 bg-slate-200 mx-0.5" />;
}