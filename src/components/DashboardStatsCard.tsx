import React from 'react';
import { Users, CheckCircle2, TrendingUp, Trophy } from 'lucide-react';
import { motion } from 'motion/react';

interface StatsProps {
  employeeCount: number;
  tasksTodayCount: number;
  pointsToday: number;
  employeeOfTheDayName: string;
}

export default function DashboardStatsCard({
  employeeCount,
  tasksTodayCount,
  pointsToday,
  employeeOfTheDayName
}: StatsProps) {
  
  const statsList = [
    {
      id: 'stat-employees',
      title: 'إجمالي الموظفين',
      value: `${employeeCount} / 9`,
      desc: 'الحد الأقصى للنظام 9 موظفين',
      icon: Users,
      textColor: 'text-blue-700',
      borderColor: 'border-slate-100',
      lightBg: 'bg-slate-50',
      badge: '+1 نشط',
      badgeColor: 'text-green-600 bg-green-50'
    },
    {
      id: 'stat-tasks',
      title: 'مهام اليوم المنجزة',
      value: tasksTodayCount,
      desc: 'إجمالي المهام المكتملة اليوم',
      icon: CheckCircle2,
      textColor: 'text-blue-700',
      borderColor: 'border-slate-100',
      lightBg: 'bg-slate-50',
      badge: 'مهمة مكتملة',
      badgeColor: 'text-slate-400 font-medium italic'
    },
    {
      id: 'stat-points',
      title: 'نقاط اليوم المحتسبة',
      value: pointsToday,
      desc: 'مجموع النقاط الممنوحة اليوم',
      icon: TrendingUp,
      textColor: 'text-blue-700',
      borderColor: 'border-slate-100',
      lightBg: 'bg-slate-50',
      badge: 'نقطة',
      badgeColor: 'text-blue-500 font-bold bg-blue-50/50 px-2 py-0.5 rounded'
    },
    {
      id: 'stat-trophy',
      title: 'موظف اليوم المتصدر',
      value: employeeOfTheDayName || 'لا يوجد مهام اليوم',
      desc: 'صاحب أعلى نقاط من مهام اليوم',
      icon: Trophy,
      textColor: 'text-blue-800',
      borderColor: 'border-blue-200',
      lightBg: 'bg-blue-50/70',
      highlight: true
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statsList.map((stat, index) => {
        const Icon = stat.icon;
        
        if (stat.highlight) {
          return (
            <motion.div
              key={stat.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden"
            >
              <div className="w-12 h-12 bg-blue-200 rounded-full flex items-center justify-center text-2xl shrink-0 shadow-xs">
                🏆
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs text-blue-700 font-extrabold">{stat.title}</span>
                <span className="text-base font-black text-slate-800 truncate mt-1">
                  {stat.value}
                </span>
                <span className="text-[10px] text-blue-600/80 font-semibold mt-0.5">{stat.desc}</span>
              </div>
            </motion.div>
          );
        }

        return (
          <motion.div
            key={stat.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between"
          >
            <div>
              <span className="text-xs text-slate-500 font-bold block mb-1.5">{stat.title}</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-extrabold text-blue-700 tracking-tight">{stat.value}</span>
                {stat.badge && (
                  <span className={`text-xs mb-1 font-bold ${stat.badgeColor}`}>{stat.badge}</span>
                )}
              </div>
            </div>
            
            <div className="text-[10px] text-slate-400 font-medium mt-3 pt-2 border-t border-slate-50">
              {stat.desc}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

