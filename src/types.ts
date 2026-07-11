export enum TaskType {
  Installation = 'تنصيب',
  Maintenance = 'صيانة',
  Collection = 'سحب',
  Ports = 'منافذ',
  Click = 'كلك',
  Delivery = 'دلفري',
  Support = 'دعم'
}

export const TASK_POINTS: Record<TaskType, number> = {
  [TaskType.Installation]: 20,
  [TaskType.Maintenance]: 18,
  [TaskType.Collection]: 14,
  [TaskType.Ports]: 10,
  [TaskType.Click]: 8,
  [TaskType.Delivery]: 5,
  [TaskType.Support]: 4,
};

export interface Employee {
  id: string;
  name: string;
  phone?: string;
  joinedAt: string; // ISO string
}

export interface Task {
  id: string;
  employeeId: string;
  employeeName: string; // snapshot of name at the time
  taskType: TaskType;
  startTime: string; // ISO string
  endTime?: string; // ISO string (when completed)
  status: 'active' | 'completed' | 'paused';
  points: number;
  notes?: string;
  pausedAt?: string; // ISO string when paused
  totalPausedMs?: number; // total accumulated pause duration in milliseconds
  pauseReason?: string; // reason for current/last pause
  subscriberName?: string; // Subscriber name
  subscriberPhone?: string; // Subscriber phone number
  assignedDate?: string; // Date task was assigned
}

export interface LeaderboardEntry {
  rank: number;
  employeeId: string;
  employeeName: string;
  totalPoints: number;
  taskCount: number;
}

export interface DashboardStats {
  employeeCount: number;
  tasksTodayCount: number;
  pointsToday: number;
  employeeOfTheDayName: string;
}
