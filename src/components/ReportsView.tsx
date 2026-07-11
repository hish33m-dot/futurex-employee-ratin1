import React, { useState, useMemo } from 'react';
import { FileSpreadsheet, Search, Filter, Trash2, ShieldAlert } from 'lucide-react';
import { Task, Employee } from '../types';
import { formatDate, formatDuration, isToday, isThisWeek, isThisMonth, exportTasksToExcel } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

interface ReportsViewProps {
  tasks: Task[];
  onDeleteTaskHistory: (id: string) => void;
  userRole: 'admin' | 'supervisor' | 'employee';
  employees?: Employee[];
}

export default function ReportsView({ tasks, onDeleteTaskHistory, userRole, employees }: ReportsViewProps) {
  // Filters
  const [periodFilter, setPeriodFilter] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [searchQuery, setSearchQuery] = useState('');

  // Show a deletion confirm prompt
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  // Filter completed tasks according to state
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // 1. Only show completed tasks in reports
      if (task.status !== 'completed') return false;

      // 2. Filter by date period
      let matchesPeriod = false;
      const dateStr = task.endTime || task.startTime;
      if (periodFilter === 'daily') matchesPeriod = isToday(dateStr);
      else if (periodFilter === 'weekly') matchesPeriod = isThisWeek(dateStr);
      else matchesPeriod = isThisMonth(dateStr);

      if (!matchesPeriod) return false;

      // 3. Search query match
      if (searchQuery.trim() === '') return true;

      const query = searchQuery.toLowerCase();
      return (
        task.employeeName.toLowerCase().includes(query) ||
        task.taskType.toLowerCase().includes(query) ||
        (task.notes && task.notes.toLowerCase().includes(query))
      );
    });
  }, [tasks, periodFilter, searchQuery]);

  const handleExport = () => {
    exportTasksToExcel(tasks, periodFilter, employees);
  };

  const periodLabels = {
    daily: 'اليومي (اليوم)',
    weekly: 'الأسبوعي (هذا الأسبوع)',
    monthly: 'الشهري (هذا الشهر)',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header controls */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-700" />
            <span>التقارير وسجلات العمليات</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">تصدير تقارير المهام والتقييم الميداني إلى ملفات Excel</p>
        </div>

        {/* Actions row */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Period Filter Selectors */}
          <div className="flex bg-white border border-slate-200 p-1 rounded-xl text-xs font-bold shadow-xs">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodFilter(p)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  periodFilter === p
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {p === 'daily' ? 'يومي' : p === 'weekly' ? 'أسبوعي' : 'شهري'}
              </button>
            ))}
          </div>

          {/* Export to Excel Button */}
          <button
            type="button"
            onClick={handleExport}
            disabled={filteredTasks.length === 0}
            className={`flex items-center gap-1.5 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer ${
              filteredTasks.length > 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تصدير Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Input Bar */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="ابحث باسم الموظف أو نوع المهمة أو الموقع..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pr-9 pl-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 font-medium"
          />
          <Search className="absolute right-3 top-3.5 w-4 h-4 text-slate-400" />
        </div>

        <div className="text-xs text-slate-500 flex items-center justify-end font-bold">
          المهام المطابقة للتصفية:{' '}
          <span className="font-black text-blue-700 mx-1">{filteredTasks.length}</span> مهمة منجزة
        </div>
      </div>

      {/* Reports Table container */}
      <div className="overflow-x-auto">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Filter className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="font-bold text-slate-700 text-sm">لا يوجد مهام مطابقة لتصفيتك الحالية</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
              تأكد من اختيار الفترة الزمنية المناسبة {periodLabels[periodFilter]} أو التحقق من كلمة البحث المدخلة.
            </p>
          </div>
        ) : (
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/50 text-slate-500 font-black border-b border-slate-100">
                <th className="p-4 text-center w-12">ت</th>
                <th className="p-4">اسم الموظف المبادر</th>
                <th className="p-4">نوع المهمة</th>
                <th className="p-4">وقت البدء والانتهاء</th>
                <th className="p-4">المدة المستغرقة</th>
                <th className="p-4 text-center">النقاط</th>
                <th className="p-4 max-w-xs">ملاحظات ومواقع</th>
                {userRole !== 'employee' && (
                  <th className="p-4 text-center w-16">إجراء</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task, index) => (
                <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
                  {/* Row Counter */}
                  <td className="p-4 text-center text-slate-400 font-mono font-bold">
                    {index + 1}
                  </td>

                  {/* Employee Name */}
                  <td className="p-4 font-black text-slate-900">
                    {task.employeeName}
                  </td>

                  {/* Task Type Badge */}
                  <td className="p-4">
                    <span className="bg-blue-50 text-blue-800 border border-blue-100 px-2 py-1 rounded-md font-extrabold">
                      {task.taskType}
                    </span>
                  </td>

                  {/* Timestamps */}
                  <td className="p-4 text-slate-500 space-y-0.5 font-medium">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-emerald-600 font-extrabold">بدء:</span>
                      <span className="font-mono">{formatDate(task.startTime)}</span>
                    </div>
                    {task.endTime && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-red-500 font-extrabold">نهاية:</span>
                        <span className="font-mono">{formatDate(task.endTime)}</span>
                      </div>
                    )}
                  </td>

                  {/* Duration */}
                  <td className="p-4 font-bold text-slate-600 font-mono space-y-1 text-right">
                    <div>
                      <span className="text-[10px] text-slate-400">العمل الفعلي:</span>{' '}
                      {(() => {
                        const start = new Date(task.startTime).getTime();
                        const end = task.endTime ? new Date(task.endTime).getTime() : start;
                        const activeMs = (end - start) - (task.totalPausedMs || 0);
                        const mins = Math.max(0, Math.round(activeMs / 60000));
                        return mins < 1 ? 'أقل من دقيقة' : `${mins} دقيقة`;
                      })()}
                    </div>
                    {task.totalPausedMs ? (
                      <div className="text-red-500 text-[10px]">
                        <span>التوقف مؤقت:</span>{' '}
                        {Math.max(1, Math.round(task.totalPausedMs / 60000))} دقيقة
                      </div>
                    ) : null}
                  </td>

                  {/* Points Earned */}
                  <td className="p-4 text-center">
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 px-2.5 py-1 rounded-full font-black">
                      +{task.points} ن
                    </span>
                  </td>

                  {/* Notes / Locations */}
                  <td className="p-4 max-w-xs text-slate-500" title={task.notes}>
                    <div className="truncate">{task.notes || <span className="text-slate-300">-</span>}</div>
                    {task.pauseReason && (userRole === 'admin' || userRole === 'supervisor') && (
                      <div className="text-[10px] text-amber-600 font-bold mt-1 truncate" title={task.pauseReason}>
                        سبب التوقف: {task.pauseReason}
                      </div>
                    )}
                  </td>

                  {/* Actions (Delete record for mistake correction) */}
                  {userRole !== 'employee' && (
                    <td className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(task.id)}
                        className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                        title="حذف العملية"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Delete Record Prompt dialog */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-sm rounded-2xl shadow-xl overflow-hidden p-6 text-center"
            >
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">هل أنت متأكد من حذف هذه المهمة؟</h3>
              
              {/* Warning badge for completed task */}
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-medium text-right flex items-start gap-2">
                <span className="text-sm shrink-0">⚠️</span>
                <p className="leading-relaxed">
                  تنبيه: هذه المهمة مكتملة بالفعل. سيتم حذفها نهائياً من قاعدة البيانات، وخصم نقاطها من رصيد الموظف، وتحديث لوحة الصدارة والتقارير تلقائياً.
                </p>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteTaskHistory(showDeleteConfirm);
                    setShowDeleteConfirm(null);
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  نعم، حذف المهمة
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

