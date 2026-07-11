import React from 'react';
import { Award, Zap } from 'lucide-react';

interface HeaderProps {
  employeeCount: number;
  activeTasksCount: number;
  userRole: 'admin' | 'supervisor' | 'employee';
  onRoleChange: (role: 'admin' | 'supervisor' | 'employee') => void;
}

export default function Header({ employeeCount, activeTasksCount, userRole, onRoleChange }: HeaderProps) {
  const [currentDate, setCurrentDate] = React.useState<string>('');

  React.useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      };
      setCurrentDate(now.toLocaleDateString('ar-EG', options));
    };

    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-blue-700 text-white sticky top-0 z-40 shadow-md px-6 py-4 border-b border-blue-800">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
            <Award className="w-6 h-6 text-blue-700 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black tracking-tight italic">FutureX</h1>
              <span className="text-xs bg-blue-800 text-blue-100 font-bold px-3 py-1 rounded-full border border-blue-600">
                تقييم الموظفين
              </span>
            </div>
            <p className="text-xs text-blue-200 font-medium mt-0.5">نظام المتابعة الميدانية وحساب النقاط الذكي للمشرف</p>
          </div>
        </div>

        {/* Info Indicators & Current Time */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Active indicator */}
          <div className="flex items-center gap-2 bg-blue-800/80 text-blue-100 px-3.5 py-1.5 rounded-xl border border-blue-600/50">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-blue-200">الدور:</span>
              <select
                value={userRole}
                onChange={(e) => onRoleChange(e.target.value as 'admin' | 'supervisor' | 'employee')}
                className="bg-transparent text-white font-extrabold outline-none cursor-pointer border-none p-0 text-xs focus:ring-0 leading-none h-auto w-auto"
              >
                <option value="admin" className="bg-blue-900 text-white">مدير النظام (Admin)</option>
                <option value="supervisor" className="bg-blue-900 text-white">المشرف (Supervisor)</option>
                <option value="employee" className="bg-blue-900 text-white">الموظف (Employee)</option>
              </select>
            </div>
          </div>

          {/* Date Indicator */}
          <div className="text-blue-100 bg-blue-800/60 px-3.5 py-2 rounded-xl border border-blue-600/30 font-semibold">
            {currentDate}
          </div>

          {/* Quick Counter tags */}
          <div className="hidden lg:flex items-center gap-1.5 bg-blue-800 text-blue-100 px-3 py-2 rounded-xl border border-blue-600/20">
            <span className="font-extrabold text-amber-300">{employeeCount}</span>
            <span>موظفين</span>
          </div>

          {activeTasksCount > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-500 text-slate-900 px-3 py-2 rounded-xl border border-amber-400 font-black animate-pulse">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>{activeTasksCount} مهام جارية</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

