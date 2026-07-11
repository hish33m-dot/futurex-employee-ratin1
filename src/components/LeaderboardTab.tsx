import React, { useState, useMemo } from 'react';
import { Trophy, CalendarDays, CalendarRange, CalendarCheck, Award } from 'lucide-react';
import { Employee, Task, LeaderboardEntry } from '../types';
import { isToday, isThisWeek, isThisMonth } from '../utils';
import { motion } from 'motion/react';

interface LeaderboardTabProps {
  employees: Employee[];
  tasks: Task[];
}

export default function LeaderboardTab({ employees, tasks }: LeaderboardTabProps) {
  // Tabs for periods
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');

  // Completed tasks only
  const completedTasks = useMemo(() => tasks.filter(t => t.status === 'completed'), [tasks]);

  // Compute leaderboards dynamically
  const leaderboardData = useMemo<LeaderboardEntry[]>(() => {
    // 1. Filter tasks based on period
    const filteredTasks = completedTasks.filter((task) => {
      const dateStr = task.endTime || task.startTime;
      if (period === 'day') return isToday(dateStr);
      if (period === 'week') return isThisWeek(dateStr);
      return isThisMonth(dateStr);
    });

    // 2. Aggregate points and count by Employee
    const aggregates: Record<string, { name: string; points: number; count: number }> = {};
    
    // Initialize with all existing employees to ensure everyone is displayed (even with 0 points)
    employees.forEach(emp => {
      aggregates[emp.id] = { name: emp.name, points: 0, count: 0 };
    });

    // Sum up
    filteredTasks.forEach((task) => {
      if (aggregates[task.employeeId]) {
        aggregates[task.employeeId].points += task.points;
        aggregates[task.employeeId].count += 1;
      } else {
        // Employee might have been deleted, but keep record for historical purposes
        aggregates[task.employeeId] = {
          name: task.employeeName,
          points: task.points,
          count: 1,
        };
      }
    });

    // Convert to entries and sort
    const entries: LeaderboardEntry[] = Object.keys(aggregates).map((empId) => ({
      rank: 1, // calculated below
      employeeId: empId,
      employeeName: aggregates[empId].name,
      totalPoints: aggregates[empId].points,
      taskCount: aggregates[empId].count,
    }));

    // Sort by points (primary) and task count (secondary)
    entries.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      return b.taskCount - a.taskCount;
    });

    // Assign ranks, handling ties beautifully
    let currentRank = 1;
    for (let i = 0; i < entries.length; i++) {
      if (i > 0 && entries[i].totalPoints < entries[i - 1].totalPoints) {
        currentRank = i + 1;
      }
      entries[i].rank = currentRank;
    }

    return entries;
  }, [employees, completedTasks, period]);

  // Render Rank Medal
  const renderRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return (
          <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 font-extrabold flex items-center justify-center border border-amber-200 shadow-xs">
            🥇
          </div>
        );
      case 2:
        return (
          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-extrabold flex items-center justify-center border border-slate-200 shadow-xs">
            🥈
          </div>
        );
      case 3:
        return (
          <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-800 font-extrabold flex items-center justify-center border border-orange-150 shadow-xs">
            🥉
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-slate-50 text-slate-500 font-bold flex items-center justify-center border border-slate-100">
            {rank}
          </div>
        );
    }
  };

  const periodConfig = {
    day: {
      title: 'بطل اليوم',
      desc: 'النقاط المسجلة اليوم فقط',
      icon: CalendarDays,
      activeColor: 'bg-blue-700 text-white',
    },
    week: {
      title: 'نجم الأسبوع',
      desc: 'النقاط المسجلة هذا الأسبوع',
      icon: CalendarRange,
      activeColor: 'bg-blue-700 text-white',
    },
    month: {
      title: 'متصدر الشهر',
      desc: 'النقاط المسجلة هذا الشهر',
      icon: CalendarCheck,
      activeColor: 'bg-blue-700 text-white',
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Tab Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-blue-700" />
            <span>لوحة الصدارة والتميز</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">تحديث تلقائي وفوري للنقاط والترتيب بعد كل مهمة مكتملة حسب مدة الإنجاز</p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold self-start sm:self-auto">
          {(['day', 'week', 'month'] as const).map((p) => {
            const Icon = periodConfig[p].icon;
            const isActive = period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg transition-all cursor-pointer ${
                  isActive
                    ? periodConfig[p].activeColor + ' shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{p === 'day' ? 'اليوم' : p === 'week' ? 'الأسبوع' : 'الشهر'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Board Content */}
      <div className="p-6">
        {leaderboardData.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="font-bold text-slate-700 text-sm">لا يوجد بيانات لعرضها</h4>
            <p className="text-xs text-slate-400 mt-1">سجل بعض المهام المكتملة لعرض لوحة الصدارة.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Top Table Columns Legend */}
            <div className="hidden sm:grid grid-cols-12 text-xs font-black text-slate-400 px-4 pb-3 border-b border-slate-150">
              <div className="col-span-2">الترتيب</div>
              <div className="col-span-4">اسم الموظف المبادر</div>
              <div className="col-span-3 text-center">مجموع النقاط</div>
              <div className="col-span-3 text-center">المهام المنجزة</div>
            </div>

            {/* Sorted Employees list */}
            {leaderboardData.map((entry, idx) => {
              const isTop = entry.rank <= 3 && entry.totalPoints > 0;
              return (
                <motion.div
                  key={entry.employeeId}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  className={`grid grid-cols-12 items-center text-xs p-3.5 sm:px-4 rounded-xl border transition-all ${
                    isTop
                      ? entry.rank === 1
                        ? 'bg-blue-50/20 border-blue-100 hover:border-blue-200'
                        : entry.rank === 2
                        ? 'bg-slate-50/50 border-slate-200 hover:border-slate-300'
                        : 'bg-amber-50/10 border-amber-100 hover:border-amber-200'
                      : 'bg-white border-slate-100 hover:border-slate-200'
                  }`}
                >
                  {/* Rank Column */}
                  <div className="col-span-3 sm:col-span-2 flex items-center gap-3">
                    {renderRankBadge(entry.rank)}
                  </div>

                  {/* Employee Name Column */}
                  <div className="col-span-5 sm:col-span-4 flex items-center gap-2">
                    <span className="font-black text-slate-800 text-sm sm:text-xs">
                      {entry.employeeName}
                    </span>
                    {entry.rank === 1 && entry.totalPoints > 0 && (
                      <span className="text-[9px] bg-blue-700 text-white font-extrabold px-1.5 py-0.5 rounded-md animate-pulse">
                        متصدر 👑
                      </span>
                    )}
                  </div>

                  {/* Total Points */}
                  <div className="col-span-2 sm:col-span-3 text-center">
                    <span className={`text-sm sm:text-base font-black ${
                      entry.totalPoints > 0 ? 'text-blue-700' : 'text-slate-400'
                    }`}>
                      {entry.totalPoints} <span className="text-[10px] font-medium text-slate-400">نقطة</span>
                    </span>
                  </div>

                  {/* Task Count */}
                  <div className="col-span-2 sm:col-span-3 text-center">
                    <span className={`text-sm sm:text-base font-black ${
                      entry.taskCount > 0 ? 'text-slate-700' : 'text-slate-400'
                    }`}>
                      {entry.taskCount} <span className="text-[10px] font-medium text-slate-400">عملية</span>
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Decorative ranking footer quote */}
      <div className="bg-slate-50 p-4 border-t border-slate-100 text-center text-xs text-slate-400 font-medium">
        ⭐ تتم التحديثات والترتيب تلقائياً فور تسجيل أو إكمال أي مهمة جديدة من قبل المشرف.
      </div>
    </div>
  );
}

