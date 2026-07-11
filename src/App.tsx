import React, { useState, useEffect, useMemo } from 'react';
import { LayoutDashboard, Users, Trophy, FileText, Info, Award, CircleHelp } from 'lucide-react';
import { Employee, Task, TaskType, TASK_POINTS } from './types';
import { loadEmployees, saveEmployees, loadTasks, saveTasks } from './data';
import { isToday, calculateTaskPoints } from './utils';

// Import our modular components
import Header from './components/Header';
import DashboardStatsCard from './components/DashboardStatsCard';
import TaskRegistration from './components/TaskRegistration';
import LeaderboardTab from './components/LeaderboardTab';
import EmployeeManager from './components/EmployeeManager';
import ReportsView from './components/ReportsView';
import AboutCard from './components/AboutCard';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'employees' | 'leaderboard' | 'reports' | 'about'>('dashboard');

  // User Role State
  const [userRole, setUserRole] = useState<'admin' | 'supervisor' | 'employee'>(() => {
    const saved = localStorage.getItem('futurex_user_role');
    return (saved as 'admin' | 'supervisor' | 'employee') || 'supervisor';
  });

  const handleSetUserRole = (role: 'admin' | 'supervisor' | 'employee') => {
    setUserRole(role);
    localStorage.setItem('futurex_user_role', role);
  };

  // Application Data State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Load Initial Data
  useEffect(() => {
    setEmployees(loadEmployees());
    setTasks(loadTasks());
  }, []);

  // Save changes to localStorage on State modification
  const updateEmployeesAndPersist = (newEmployees: Employee[]) => {
    setEmployees(newEmployees);
    saveEmployees(newEmployees);
  };

  const updateTasksAndPersist = (newTasks: Task[]) => {
    setTasks(newTasks);
    saveTasks(newTasks);
  };

  // --- ACTIONS ---

  // 1. Employee Actions
  const handleAddEmployee = (name: string, phone?: string) => {
    const newEmp: Employee = {
      id: `emp-${Date.now()}`,
      name,
      phone,
      joinedAt: new Date().toISOString()
    };
    const updated = [...employees, newEmp];
    updateEmployeesAndPersist(updated);
  };

  const handleEditEmployee = (id: string, name: string, phone?: string) => {
    const updated = employees.map(emp => {
      if (emp.id === id) {
        return { ...emp, name, phone };
      }
      return emp;
    });
    updateEmployeesAndPersist(updated);

    // Also update any snapshots of employee names in previous tasks for data consistency!
    const updatedTasks = tasks.map(task => {
      if (task.employeeId === id) {
        return { ...task, employeeName: name };
      }
      return task;
    });
    updateTasksAndPersist(updatedTasks);
  };

  const handleDeleteEmployee = (id: string) => {
    const updated = employees.filter(emp => emp.id !== id);
    updateEmployeesAndPersist(updated);
    // Note: Historical tasks remain for reporting & leaderboard integrity, but can no longer be added.
  };

  // 2. Task Actions
  const handleStartTask = (
    employeeId: string,
    taskType: TaskType,
    startTime: string,
    notes?: string,
    subscriberName?: string,
    subscriberPhone?: string,
    assignedDate?: string
  ) => {
    const employeeName = employees.find(e => e.id === employeeId)?.name || 'موظف مجهول';
    const newTask: Task = {
      id: `task-${Date.now()}`,
      employeeId,
      employeeName,
      taskType,
      startTime,
      status: 'active',
      points: TASK_POINTS[taskType],
      notes,
      subscriberName,
      subscriberPhone,
      assignedDate: assignedDate || startTime
    };
    const updated = [newTask, ...tasks];
    updateTasksAndPersist(updated);
  };

  const handleCompleteTask = (id: string, endTime: string) => {
    const updated = tasks.map(task => {
      if (task.id === id) {
        const now = new Date(endTime).getTime();
        const start = new Date(task.startTime).getTime();
        
        // Calculate total pause time up to now
        const currentPauseMs = (task.status === 'paused' && task.pausedAt)
          ? (now - new Date(task.pausedAt).getTime())
          : 0;
        const totalPauseTimeMs = (task.totalPausedMs || 0) + currentPauseMs;
        
        const durationMs = (now - start) - totalPauseTimeMs;
        const durationMinutes = Math.max(0, Math.round(durationMs / 60000));
        const calculatedPoints = calculateTaskPoints(task.taskType, durationMinutes);
        return {
          ...task,
          endTime,
          status: 'completed' as const,
          points: calculatedPoints,
          totalPausedMs: totalPauseTimeMs,
          pausedAt: undefined
        };
      }
      return task;
    });
    updateTasksAndPersist(updated);
  };

  const handlePauseTask = (id: string, reason: string) => {
    const updated = tasks.map(task => {
      if (task.id === id) {
        return {
          ...task,
          status: 'paused' as const,
          pausedAt: new Date().toISOString(),
          pauseReason: reason
        };
      }
      return task;
    });
    updateTasksAndPersist(updated);
  };

  const handleResumeTask = (id: string) => {
    const updated = tasks.map(task => {
      if (task.id === id) {
        const now = new Date().getTime();
        const pausedAtTime = task.pausedAt ? new Date(task.pausedAt).getTime() : now;
        const diffMs = now - pausedAtTime;
        const newTotalPausedMs = (task.totalPausedMs || 0) + diffMs;
        return {
          ...task,
          status: 'active' as const,
          pausedAt: undefined,
          totalPausedMs: newTotalPausedMs
        };
      }
      return task;
    });
    updateTasksAndPersist(updated);
  };

  const handleCancelActiveTask = (id: string) => {
    const updated = tasks.filter(task => task.id !== id);
    updateTasksAndPersist(updated);
  };

  const handleRegisterCompletedTask = (
    employeeId: string,
    taskType: TaskType,
    startTime: string,
    endTime: string,
    notes?: string,
    subscriberName?: string,
    subscriberPhone?: string,
    assignedDate?: string
  ) => {
    const employeeName = employees.find(e => e.id === employeeId)?.name || 'موظف مجهول';
    const durationMs = new Date(endTime).getTime() - new Date(startTime).getTime();
    const durationMinutes = Math.max(0, Math.round(durationMs / 60000));
    const calculatedPoints = calculateTaskPoints(taskType, durationMinutes);

    const newTask: Task = {
      id: `task-${Date.now()}`,
      employeeId,
      employeeName,
      taskType,
      startTime,
      endTime,
      status: 'completed',
      points: calculatedPoints,
      notes,
      subscriberName,
      subscriberPhone,
      assignedDate: assignedDate || startTime
    };
    const updated = [newTask, ...tasks];
    updateTasksAndPersist(updated);
  };

  const handleDeleteTaskHistory = (id: string) => {
    const updated = tasks.filter(task => task.id !== id);
    updateTasksAndPersist(updated);
  };

  // --- DERIVED STATISTICS ---

  const activeTasks = useMemo(() => {
    return tasks.filter(t => t.status === 'active' || t.status === 'paused');
  }, [tasks]);

  const completedTasksToday = useMemo(() => {
    return tasks.filter(t => t.status === 'completed' && isToday(t.endTime || t.startTime));
  }, [tasks]);

  const pointsToday = useMemo(() => {
    return completedTasksToday.reduce((sum, task) => sum + task.points, 0);
  }, [completedTasksToday]);

  // Employee of the Day Calculation
  const employeeOfTheDayName = useMemo(() => {
    if (completedTasksToday.length === 0) return '';
    
    // Aggregate points today by employee
    const scoresToday: Record<string, { name: string; points: number }> = {};
    completedTasksToday.forEach(task => {
      if (!scoresToday[task.employeeId]) {
        scoresToday[task.employeeId] = { name: task.employeeName, points: 0 };
      }
      scoresToday[task.employeeId].points += task.points;
    });

    let bestName = '';
    let maxPoints = 0;

    Object.values(scoresToday).forEach(score => {
      if (score.points > maxPoints) {
        maxPoints = score.points;
        bestName = score.name;
      }
    });

    return maxPoints > 0 ? bestName : '';
  }, [completedTasksToday]);

  // Main navigation items
  const navItems = [
    { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
    { id: 'leaderboard', label: 'لوحة الصدارة', icon: Trophy },
    { id: 'reports', label: 'التقارير الميدانية', icon: FileText },
    { id: 'employees', label: 'شؤون الموظفين', icon: Users },
    { id: 'about', label: 'عن التطبيق', icon: Info },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-6">
      {/* Dynamic Header */}
      <Header
        employeeCount={employees.length}
        activeTasksCount={activeTasks.length}
        userRole={userRole}
        onRoleChange={handleSetUserRole}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Navigation Tabs (Desktop only) */}
        <div className="hidden md:flex bg-white p-1 rounded-2xl border border-slate-100 shadow-sm max-w-2xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Switchboard content */}
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <>
              {/* Top Stats Overview Row */}
              <DashboardStatsCard
                employeeCount={employees.length}
                tasksTodayCount={completedTasksToday.length}
                pointsToday={pointsToday}
                employeeOfTheDayName={employeeOfTheDayName}
              />

              {/* Task registrations and Active field monitoring */}
              <TaskRegistration
                employees={employees}
                activeTasks={activeTasks}
                onStartTask={handleStartTask}
                onCompleteTask={handleCompleteTask}
                onPauseTask={handlePauseTask}
                onResumeTask={handleResumeTask}
                onCancelActiveTask={handleCancelActiveTask}
                onRegisterCompletedTask={handleRegisterCompletedTask}
                userRole={userRole}
              />
            </>
          )}

          {activeTab === 'employees' && (
            <EmployeeManager
              employees={employees}
              onAddEmployee={handleAddEmployee}
              onEditEmployee={handleEditEmployee}
              onDeleteEmployee={handleDeleteEmployee}
            />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardTab
              employees={employees}
              tasks={tasks}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              tasks={tasks}
              onDeleteTaskHistory={handleDeleteTaskHistory}
              userRole={userRole}
              employees={employees}
            />
          )}

          {activeTab === 'about' && (
            <AboutCard />
          )}
        </div>
      </main>

      {/* Sticky Bottom Navigation Bar (Mobile / PWA Viewport) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] px-3 py-2 flex justify-around items-center z-40">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-all cursor-pointer ${
                isActive ? 'text-blue-700' : 'text-slate-400'
              }`}
            >
              <Icon className={`w-5.5 h-5.5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              <span className={`text-[10px] mt-1 font-bold ${isActive ? 'text-blue-700' : 'text-slate-400'}`}>
                {item.label.split(' ')[0]} {/* single word for small screen labels */}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
