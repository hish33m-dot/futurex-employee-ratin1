import * as XLSX from 'xlsx';
import { Task, TaskType, TASK_POINTS, Employee } from './types';

// Calculate points for completed task based on duration and type
export function calculateTaskPoints(taskType: TaskType, durationMinutes: number): number {
  if (taskType === TaskType.Installation) {
    if (durationMinutes <= 15) {
      return 25;
    } else if (durationMinutes <= 45) {
      return 20;
    } else {
      const excess = durationMinutes - 45;
      const deductionBlocks = Math.floor(excess / 10);
      return Math.max(0, 20 - deductionBlocks * 5);
    }
  } else if (taskType === TaskType.Maintenance) {
    if (durationMinutes <= 30) {
      return Math.floor(durationMinutes / 5) * 3;
    } else {
      const excess = durationMinutes - 30;
      const deductionBlocks = Math.floor(excess / 10);
      return Math.max(0, 18 - deductionBlocks * 5);
    }
  } else {
    return TASK_POINTS[taskType] ?? 0;
  }
}

// Format Date to localized Arabic format
export function formatDate(isoString: string): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return date.toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Format Date to Input values (e.g. YYYY-MM-DDTHH:MM)
export function toLocalInputString(date: Date): string {
  const tzOffset = date.getTimezoneOffset() * 60000; // offset in milliseconds
  const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16);
  return localISOTime;
}

// Format duration between start and end times in Arabic
export function formatDuration(startIso: string, endIso?: string): string {
  if (!endIso) return 'قيد التنفيذ...';
  
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  const diffMs = Math.max(0, end - start);
  
  const diffMins = Math.round(diffMs / (1000 * 60));
  if (diffMins < 1) return 'أقل من دقيقة';
  if (diffMins < 60) return `${diffMins} دقيقة`;
  
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  
  if (mins === 0) {
    if (hours === 1) return 'ساعة واحدة';
    if (hours === 2) return 'ساعتان';
    if (hours <= 10) return `${hours} ساعات`;
    return `${hours} ساعة`;
  }
  
  const hoursText = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : hours <= 10 ? `${hours} ساعات` : `${hours} ساعة`;
  return `${hoursText} و ${mins} دقيقة`;
}

// Check if a date string falls in Today, This Week, or This Month
export function isToday(isoString: string): boolean {
  const date = new Date(isoString);
  const today = new Date();
  return date.getDate() === today.getDate() &&
         date.getMonth() === today.getMonth() &&
         date.getFullYear() === today.getFullYear();
}

export function isThisWeek(isoString: string): boolean {
  const date = new Date(isoString);
  const now = new Date();
  
  // Start of this week (assume Saturday or Sunday as start of Arab week)
  // Let's take Saturday as the start of the week
  const todayDay = now.getDay(); // 0 is Sunday, 6 is Saturday
  const diffToSaturday = todayDay === 6 ? 0 : todayDay + 1; // days since Saturday
  
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - diffToSaturday);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  
  const dateTime = date.getTime();
  return dateTime >= startOfWeek.getTime() && dateTime < endOfWeek.getTime();
}

export function isThisMonth(isoString: string): boolean {
  const date = new Date(isoString);
  const today = new Date();
  return date.getMonth() === today.getMonth() &&
         date.getFullYear() === today.getFullYear();
}

// Generate reports filtered by selection & export to professional excel sheet
export function exportTasksToExcel(tasks: Task[], filterType: 'daily' | 'weekly' | 'monthly', employees?: Employee[]) {
  const filtered = tasks.filter(task => {
    if (task.status !== 'completed') return false;
    const dateStr = task.endTime || task.startTime;
    if (filterType === 'daily') return isToday(dateStr);
    if (filterType === 'weekly') return isThisWeek(dateStr);
    return isThisMonth(dateStr);
  });

  const labelMap = {
    daily: 'اليومي',
    weekly: 'الأسبوعي',
    monthly: 'الشهري'
  };

  // Get all unique employees from system list, or extract from tasks if empty
  const employeeMap = new Map<string, { id: string, name: string, phone: string }>();
  if (employees) {
    employees.forEach(emp => {
      employeeMap.set(emp.id, { id: emp.id, name: emp.name, phone: emp.phone || '-' });
    });
  }
  
  filtered.forEach(task => {
    if (!employeeMap.has(task.employeeId)) {
      employeeMap.set(task.employeeId, { id: task.employeeId, name: task.employeeName, phone: '-' });
    }
  });

  // Setup stats objects for each employee
  const employeeStats: Record<string, {
    id: string;
    name: string;
    totalPoints: number;
    completedTasksCount: number;
    installCount: number;
    maintenanceCount: number;
    withdrawalCount: number;
    portsCount: number;
    clickCount: number;
    deliveryCount: number;
    supportCount: number;
    totalDurationMinutes: number;
    averageDurationMinutes: number;
    tasks: Task[];
  }> = {};

  employeeMap.forEach((emp, empId) => {
    employeeStats[empId] = {
      id: empId,
      name: emp.name,
      totalPoints: 0,
      completedTasksCount: 0,
      installCount: 0,
      maintenanceCount: 0,
      withdrawalCount: 0,
      portsCount: 0,
      clickCount: 0,
      deliveryCount: 0,
      supportCount: 0,
      totalDurationMinutes: 0,
      averageDurationMinutes: 0,
      tasks: []
    };
  });

  // Calculate scores and counts per employee
  filtered.forEach(task => {
    const stats = employeeStats[task.employeeId];
    if (!stats) return;

    stats.completedTasksCount += 1;
    stats.totalPoints += task.points;
    stats.tasks.push(task);

    // Track Task Type counts (translating correctly to counts)
    if (task.taskType === TaskType.Installation) stats.installCount += 1;
    else if (task.taskType === TaskType.Maintenance) stats.maintenanceCount += 1;
    else if (task.taskType === TaskType.Collection) stats.withdrawalCount += 1;
    else if (task.taskType === TaskType.Ports) stats.portsCount += 1;
    else if (task.taskType === TaskType.Click) stats.clickCount += 1;
    else if (task.taskType === TaskType.Delivery) stats.deliveryCount += 1;
    else if (task.taskType === TaskType.Support) stats.supportCount += 1;

    // Duration calculation
    const start = new Date(task.startTime).getTime();
    const end = task.endTime ? new Date(task.endTime).getTime() : start;
    const activeMs = (end - start) - (task.totalPausedMs || 0);
    const mins = Math.max(0, Math.round(activeMs / 60000));
    stats.totalDurationMinutes += mins;
  });

  // Calculate averages
  employeeMap.forEach((emp, empId) => {
    const stats = employeeStats[empId];
    if (stats && stats.completedTasksCount > 0) {
      stats.averageDurationMinutes = Math.round(stats.totalDurationMinutes / stats.completedTasksCount);
    }
  });

  // Sort employees by Points descending, with tie-breaker by task count
  const sortedEmployees = Object.values(employeeStats).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    return b.completedTasksCount - a.completedTasksCount;
  });

  // Sort each employee's tasks in chronological order (earliest to latest)
  sortedEmployees.forEach(emp => {
    emp.tasks.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  });

  // Prepare 2D Array for SheetJS
  const worksheetData: any[][] = [];

  // Sheet Headers
  worksheetData.push([`تقرير الأداء الميداني والتقييم - المخطط ${labelMap[filterType]}`]);
  worksheetData.push([`تاريخ التصدير: ${new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`]);
  worksheetData.push([]); // Spacer row

  // Loop through and write each ranked employee card block
  sortedEmployees.forEach((emp, index) => {
    const rankNum = index + 1;

    // Employee main metrics header
    worksheetData.push([
      "الترتيب (المرتبة)",
      "اسم الموظف المبادر",
      "إجمالي نقاط التقييم",
      "المهام المكتملة",
      "عدد التنصيب",
      "عدد الصيانة",
      "عدد السحب",
      "عدد المنافذ",
      "عدد الكلك",
      "عدد الدلفري",
      "عدد الدعم",
      "متوسط مدة المهمة"
    ]);

    // Employee values row
    worksheetData.push([
      `المركز #${rankNum}`,
      emp.name,
      `${emp.totalPoints} نقطة`,
      `${emp.completedTasksCount} مهمة`,
      emp.installCount,
      emp.maintenanceCount,
      emp.withdrawalCount,
      emp.portsCount,
      emp.clickCount,
      emp.deliveryCount,
      emp.supportCount,
      emp.completedTasksCount > 0 ? `${emp.averageDurationMinutes} دقيقة` : '-'
    ]);

    // Subscriber task logs title
    worksheetData.push([
      "",
      `تفاصيل وسجلات المهام المنجزة للموظف (${emp.name}) بالترتيب الزمني:`
    ]);

    // Task details headers
    worksheetData.push([
      "", // spacing indent column
      "رقم المهمة",
      "اسم المشترك",
      "رقم الهاتف",
      "نوع المهمة",
      "تاريخ الإسناد",
      "وقت البدء",
      "وقت الانتهاء",
      "مدة العمل الفعلي",
      "مدة التوقف المؤقت",
      "النقاط المستحقة",
      "حالة المهمة"
    ]);

    // Task details records
    if (emp.tasks.length === 0) {
      worksheetData.push([
        "",
        "-",
        "لا توجد عمليات مسجلة ومكتملة لهذا الموظف خلال الفترة المحددة",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-"
      ]);
    } else {
      emp.tasks.forEach((task, tIndex) => {
        const start = new Date(task.startTime).getTime();
        const end = task.endTime ? new Date(task.endTime).getTime() : start;
        const activeMs = (end - start) - (task.totalPausedMs || 0);
        const activeMins = Math.max(0, Math.round(activeMs / 60000));
        const activeDurationText = activeMins < 1 ? 'أقل من دقيقة' : `${activeMins} دقيقة`;
        
        const pauseMins = task.totalPausedMs ? Math.max(1, Math.round(task.totalPausedMs / 60000)) : 0;
        const pauseDurationText = pauseMins > 0 ? `${pauseMins} دقيقة` : '0 دقيقة';

        worksheetData.push([
          "", // Indent
          tIndex + 1,
          task.subscriberName || '-',
          task.subscriberPhone || '-',
          task.taskType,
          formatDate(task.assignedDate || task.startTime),
          formatDate(task.startTime),
          task.endTime ? formatDate(task.endTime) : 'غير مكتمل',
          activeDurationText,
          pauseDurationText,
          `${task.points} ن`,
          'مكتمل'
        ]);
      });
    }

    // Spacer block
    worksheetData.push([]);
    worksheetData.push([]);
  });

  // Calculate high quality analytics for Grand Summary
  const dailyScores: Record<string, number> = {};
  const weeklyScores: Record<string, number> = {};
  const monthlyScores: Record<string, number> = {};
  const employeeIdToName: Record<string, string> = {};

  filtered.forEach(task => {
    const empId = task.employeeId;
    employeeIdToName[empId] = task.employeeName;
    
    // Group Daily YYYY-MM-DD
    const dateStr = task.startTime.split('T')[0];
    const dailyKey = `${empId}_${dateStr}`;
    dailyScores[dailyKey] = (dailyScores[dailyKey] || 0) + task.points;
    
    // Group Weekly YYYY-MM-DD start of week
    const d = new Date(task.startTime);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(d.setDate(diff));
    const weekStr = startOfWeek.toISOString().split('T')[0];
    const weeklyKey = `${empId}_${weekStr}`;
    weeklyScores[weeklyKey] = (weeklyScores[weeklyKey] || 0) + task.points;
    
    // Group Monthly YYYY-MM
    const monthStr = task.startTime.substring(0, 7);
    const monthlyKey = `${empId}_${monthStr}`;
    monthlyScores[monthlyKey] = (monthlyScores[monthlyKey] || 0) + task.points;
  });

  let bestDailyScore = 0;
  let bestDailyEmployee = 'لا يوجد';
  let bestDailyDate = '-';
  Object.entries(dailyScores).forEach(([key, score]) => {
    if (score > bestDailyScore) {
      bestDailyScore = score;
      const [empId, date] = key.split('_');
      bestDailyEmployee = employeeIdToName[empId] || 'موظف مجهول';
      bestDailyDate = date;
    }
  });

  let bestWeeklyScore = 0;
  let bestWeeklyEmployee = 'لا يوجد';
  let bestWeeklyDetails = '-';
  Object.entries(weeklyScores).forEach(([key, score]) => {
    if (score > bestWeeklyScore) {
      bestWeeklyScore = score;
      const [empId, weekStart] = key.split('_');
      bestWeeklyEmployee = employeeIdToName[empId] || 'موظف مجهول';
      bestWeeklyDetails = `الأسبوع من ${weekStart}`;
    }
  });

  let bestMonthlyScore = 0;
  let bestMonthlyEmployee = 'لا يوجد';
  let bestMonthlyDetails = '-';
  Object.entries(monthlyScores).forEach(([key, score]) => {
    if (score > bestMonthlyScore) {
      bestMonthlyScore = score;
      const [empId, month] = key.split('_');
      bestMonthlyEmployee = employeeIdToName[empId] || 'موظف مجهول';
      bestMonthlyDetails = `شهر ${month}`;
    }
  });

  // Build grand summary section rows
  worksheetData.push(["========================================================================================="]);
  worksheetData.push(["ملخص تقرير الأداء الميداني العام والتقييم المتكامل للفترة"]);
  worksheetData.push(["========================================================================================="]);
  worksheetData.push(["إجمالي عدد الكوادر والموظفين بالتقرير", sortedEmployees.length]);
  worksheetData.push(["إجمالي عدد العمليات والمهام المكتملة", filtered.length]);
  worksheetData.push(["إجمالي نقاط التقييم الموزعة", filtered.reduce((s, t) => s + t.points, 0)]);

  const topEmpObj = sortedEmployees[0];
  if (topEmpObj && topEmpObj.totalPoints > 0) {
    worksheetData.push(["أفضل موظف أداءً وصاحب الصدارة", `${topEmpObj.name} (بمجموع ${topEmpObj.totalPoints} نقطة)`]);
  } else {
    worksheetData.push(["أفضل موظف أداءً وصاحب الصدارة", "لا يوجد"]);
  }

  worksheetData.push(["أفضل نتيجة نقاط يومية مسجلة لموظف", bestDailyScore > 0 ? `${bestDailyEmployee} - ${bestDailyScore} نقطة بتاريخ ${bestDailyDate}` : "لا يوجد"]);
  worksheetData.push(["أفضل نتيجة نقاط أسبوعية مسجلة لموظف", bestWeeklyScore > 0 ? `${bestWeeklyEmployee} - ${bestWeeklyScore} نقطة (${bestWeeklyDetails})` : "لا يوجد"]);
  worksheetData.push(["أفضل نتيجة نقاط شهرية مسجلة لموظف", bestMonthlyScore > 0 ? `${bestMonthlyEmployee} - ${bestMonthlyScore} نقطة (${bestMonthlyDetails})` : "لا يوجد"]);
  worksheetData.push(["========================================================================================="]);

  // Convert 2D Array to SheetJS Worksheet
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Configure RTL for arabic display in Excel
  if (!worksheet['!views']) worksheet['!views'] = [];
  worksheet['!views'].push({ RTL: true });

  // Align Title and Subtitle across 12 columns
  worksheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 11 } }
  ];

  // Set highly professional, readable column widths
  const maxProps = [15, 25, 20, 20, 15, 25, 25, 25, 20, 20, 15, 15];
  worksheet['!cols'] = maxProps.map(width => ({ wch: width }));

  // Create workbook & write file
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, `تقرير الأداء ${labelMap[filterType]}`);

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `FutureX_Report_${filterType}_${dateStr}.xlsx`);
}

// Format milliseconds to HH:MM:SS
export function formatMsToHMS(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
