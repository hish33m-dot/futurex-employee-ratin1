import * as XLSX from 'xlsx';
import { Task, TaskType, TASK_POINTS } from './types';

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
export function exportTasksToExcel(tasks: Task[], filterType: 'daily' | 'weekly' | 'monthly') {
  const filtered = tasks.filter(task => {
    if (task.status !== 'completed') return false;
    if (filterType === 'daily') return isToday(task.startTime);
    if (filterType === 'weekly') return isThisWeek(task.startTime);
    return isThisMonth(task.startTime);
  });

  const labelMap = {
    daily: 'اليومي',
    weekly: 'الأسبوعي',
    monthly: 'الشهري'
  };

  const excelRows = filtered.map((task, index) => {
    const start = new Date(task.startTime).getTime();
    const end = task.endTime ? new Date(task.endTime).getTime() : start;
    const activeMs = (end - start) - (task.totalPausedMs || 0);
    const activeMins = Math.max(0, Math.round(activeMs / 60000));
    const activeDurationText = activeMins < 1 ? 'أقل من دقيقة' : `${activeMins} دقيقة`;
    
    const pauseMins = task.totalPausedMs ? Math.max(1, Math.round(task.totalPausedMs / 60000)) : 0;
    const pauseDurationText = pauseMins > 0 ? `${pauseMins} دقيقة` : '0 دقيقة';

    return {
      'ت': index + 1,
      'اسم الموظف': task.employeeName,
      'نوع المهمة': task.taskType,
      'وقت البدء': formatDate(task.startTime),
      'وقت الانتهاء': task.endTime ? formatDate(task.endTime) : 'غير مكتمل',
      'مدة العمل الفعلي': activeDurationText,
      'مدة التوقف المؤقت': pauseDurationText,
      'سبب التوقف': task.pauseReason || 'لا يوجد',
      'النقاط المستحقة': task.points,
      'ملاحظات': task.notes || 'لا يوجد'
    };
  });

  // Create workbook and worksheet
  const worksheet = XLSX.utils.json_to_sheet(excelRows);
  
  // Configure RTL for sheet display
  if (!worksheet['!views']) worksheet['!views'] = [];
  worksheet['!views'].push({ RTL: true });

  // Columns Width Autofit
  const maxProps = [5, 25, 15, 30, 30, 20, 20, 25, 15, 30];
  worksheet['!cols'] = maxProps.map(width => ({ wch: width }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, `تقرير المهام ${labelMap[filterType]}`);

  // Save the file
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
