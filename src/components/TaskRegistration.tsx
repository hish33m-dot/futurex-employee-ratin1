import React, { useState, useEffect } from 'react';
import { Play, CheckCircle2, Clock, Calendar, PlusCircle, AlertCircle, Trash2 } from 'lucide-react';
import { Employee, Task, TaskType, TASK_POINTS } from '../types';
import { toLocalInputString, formatDuration, formatMsToHMS } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

interface TaskRegistrationProps {
  employees: Employee[];
  activeTasks: Task[];
  onStartTask: (
    employeeId: string,
    taskType: TaskType,
    startTime: string,
    notes?: string,
    subscriberName?: string,
    subscriberPhone?: string,
    assignedDate?: string
  ) => void;
  onCompleteTask: (id: string, endTime: string) => void;
  onPauseTask: (id: string, reason: string) => void;
  onResumeTask: (id: string) => void;
  onCancelActiveTask: (id: string) => void;
  onRegisterCompletedTask: (
    employeeId: string,
    taskType: TaskType,
    startTime: string,
    endTime: string,
    notes?: string,
    subscriberName?: string,
    subscriberPhone?: string,
    assignedDate?: string
  ) => void;
  userRole: 'admin' | 'supervisor' | 'employee';
}

export default function TaskRegistration({
  employees,
  activeTasks,
  onStartTask,
  onCompleteTask,
  onPauseTask,
  onResumeTask,
  onCancelActiveTask,
  onRegisterCompletedTask,
  userRole,
}: TaskRegistrationProps) {
  // Tabs: Register Active Task vs Register Completed Task
  const [regMode, setRegMode] = useState<'active' | 'completed'>('active');

  // Input states
  const [employeeId, setEmployeeId] = useState('');
  const [taskType, setTaskType] = useState<TaskType>(TaskType.Installation);
  const [notes, setNotes] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [subscriberPhone, setSubscriberPhone] = useState('');
  const [assignedDateVal, setAssignedDateVal] = useState('');

  // Manual Edit flag and times
  const [manualStartTime, setManualStartTime] = useState(false);
  const [startTimeVal, setStartTimeVal] = useState('');
  const [endTimeVal, setEndTimeVal] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  // Pause states
  const [showPauseDialog, setShowPauseDialog] = useState<string | null>(null);
  const [pauseReason, setPauseReason] = useState('');
  const [pauseError, setPauseError] = useState('');

  const handleConfirmPause = () => {
    if (!pauseReason.trim()) {
      setPauseError('سبب التوقف مطلوب.');
      return;
    }
    if (showPauseDialog) {
      onPauseTask(showPauseDialog, pauseReason.trim());
      setShowPauseDialog(null);
      setPauseReason('');
      setPauseError('');
    }
  };

  // Reset inputs when switching modes
  useEffect(() => {
    setEmployeeId(employees[0]?.id || '');
    setNotes('');
    setStartTimeVal(toLocalInputString(new Date()));
    setEndTimeVal(toLocalInputString(new Date(Date.now() + 60 * 60 * 1000))); // default +1 hr
    setManualStartTime(false);
    setError('');
    setSuccess('');
    setSubscriberName('');
    setSubscriberPhone('');
    setAssignedDateVal(toLocalInputString(new Date()));
  }, [regMode, employees]);

  // Live timer tick for active tasks
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000); // refresh every 1s
    return () => clearInterval(timer);
  }, []);

  const handleStartActiveTask = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!employeeId) {
      setError('يرجى تحديد الموظف أولاً.');
      return;
    }

    // Check if employee already has an active task running
    const hasActive = activeTasks.some(task => task.employeeId === employeeId);
    if (hasActive) {
      const empName = employees.find(e => e.id === employeeId)?.name || 'هذا الموظف';
      setError(`تنبيه: ${empName} لديه مهمة جارية حالياً! يجب إكمالها أولاً.`);
      return;
    }

    const startISO = manualStartTime ? new Date(startTimeVal).toISOString() : new Date().toISOString();
    const assignedISO = assignedDateVal ? new Date(assignedDateVal).toISOString() : startISO;
    onStartTask(
      employeeId,
      taskType,
      startISO,
      notes.trim() || undefined,
      subscriberName.trim() || undefined,
      subscriberPhone.trim() || undefined,
      assignedISO
    );

    setNotes('');
    setSubscriberName('');
    setSubscriberPhone('');
    setAssignedDateVal(toLocalInputString(new Date()));
    setSuccess('تم تسجيل خروج الموظف وتفعيل المهمة بنجاح! 🚀');
    setManualStartTime(false);
    
    // Auto clear success
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleLogCompletedTask = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!employeeId) {
      setError('يرجى اختيار الموظف أولاً.');
      return;
    }

    const start = new Date(startTimeVal).getTime();
    const end = new Date(endTimeVal).getTime();

    if (isNaN(start) || isNaN(end)) {
      setError('يرجى إدخال تواريخ وأوقات صحيحة.');
      return;
    }

    if (end <= start) {
      setError('وقت الانتهاء يجب أن يكون بعد وقت البدء.');
      return;
    }

    const startISO = new Date(startTimeVal).toISOString();
    const assignedISO = assignedDateVal ? new Date(assignedDateVal).toISOString() : startISO;

    onRegisterCompletedTask(
      employeeId,
      taskType,
      startISO,
      new Date(endTimeVal).toISOString(),
      notes.trim() || undefined,
      subscriberName.trim() || undefined,
      subscriberPhone.trim() || undefined,
      assignedISO
    );

    setNotes('');
    setSubscriberName('');
    setSubscriberPhone('');
    setAssignedDateVal(toLocalInputString(new Date()));
    setSuccess('تم تسجيل المهمة المنجزة وإضافة نقاط التقييم بنجاح! 🎉');
    
    setTimeout(() => setSuccess(''), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Column 1: Task Registration Form */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
        <div>
          {/* Header & Mode Switcher */}
          <div className="border-b border-slate-100 pb-5 mb-5">
            <h2 className="text-lg font-extrabold text-slate-800">تسجيل وإسناد المهام</h2>
            <p className="text-xs text-slate-500 mt-0.5">سجل مهام موظفيك لحساب النقاط تلقائياً</p>
            
            {/* Custom Segmented Controller */}
            <div className="flex bg-slate-100 p-1 rounded-xl mt-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => setRegMode('active')}
                className={`flex-1 py-2.5 rounded-lg transition-all cursor-pointer text-center ${
                  regMode === 'active'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                مهمة نشطة (خروج الآن)
              </button>
              <button
                type="button"
                onClick={() => setRegMode('completed')}
                className={`flex-1 py-2.5 rounded-lg transition-all cursor-pointer text-center ${
                  regMode === 'completed'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                تسجيل مهمة سابقة منجزة
              </button>
            </div>
          </div>

          {/* Feedback messages */}
          {error && (
            <div className="mb-4 bg-red-50 text-red-700 text-xs p-3.5 rounded-xl border border-red-100 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span className="font-medium">{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-4 bg-emerald-50 text-emerald-800 text-xs p-3.5 rounded-xl border border-emerald-100 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="font-bold">{success}</span>
            </div>
          )}

          {employees.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs font-bold leading-relaxed">
              يرجى إضافة موظفين أولاً في تبويب "الموظفين" لتتمكن من إسناد المهام.
            </div>
          ) : (
            <form onSubmit={regMode === 'active' ? handleStartActiveTask : handleLogCompletedTask} className="space-y-4">
              {/* Employee Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">اسم الموظف *</label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800 bg-white cursor-pointer font-bold"
                >
                  <option value="" disabled>-- اختر الموظف --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Type Grid / Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع المهمة والنقاط *</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(TASK_POINTS) as TaskType[]).map((type) => {
                    const points = TASK_POINTS[type];
                    const isSelected = taskType === type;
                    const isDynamic = type === TaskType.Installation || type === TaskType.Maintenance;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setTaskType(type)}
                        className={`p-3 rounded-xl border text-xs font-bold text-right transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 border-blue-400 text-blue-700 ring-1 ring-blue-100'
                            : 'bg-white border-slate-100 hover:border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{type}</span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                            isSelected ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'
                          }`}>
                            +{points} ن{isDynamic && '*'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {/* Scoring info card if dynamic task is selected */}
                {(taskType === TaskType.Installation || taskType === TaskType.Maintenance) && (
                  <div className="mt-2.5 p-3.5 bg-blue-50/40 border border-blue-100 rounded-xl text-[10.5px] text-blue-800 leading-relaxed">
                    {taskType === TaskType.Installation ? (
                      <div>
                        <span className="font-bold block mb-1">قواعد نقاط التنصيب (الأساس 20 نقطة، بحد أقصى 45 دقيقة):</span>
                        <ul className="list-disc list-inside space-y-0.5 pr-1">
                          <li>إنجاز سريع (15 دقيقة أو أقل): <span className="font-bold text-emerald-700">+5 نقاط إضافية (المجموع 25 ن)</span></li>
                          <li>إنجاز قياسي (من 16 إلى 45 دقيقة): <span className="font-bold">20 نقطة كاملة</span></li>
                          <li>تأخر عن 45 دقيقة: <span className="font-bold text-red-600">خصم 5 نقاط عن كل 10 دقائق إضافية</span></li>
                        </ul>
                      </div>
                    ) : (
                      <div>
                        <span className="font-bold block mb-1">قواعد نقاط الصيانة (بحد أقصى 18 نقطة، حتى 30 دقيقة):</span>
                        <ul className="list-disc list-inside space-y-0.5 pr-1">
                          <li>كسب تدريجي: <span className="font-bold">3 نقاط عن كل 5 دقائق</span> عمل حتى 30 دقيقة</li>
                          <li>تأخر عن 30 دقيقة: <span className="font-bold text-red-600">خصم 5 نقاط عن كل 10 دقائق إضافية</span> من الحد الأقصى (18 ن)</li>
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Start Time block */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">وقت البدء</label>
                  {regMode === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualStartTime(!manualStartTime);
                        if (!manualStartTime) {
                          setStartTimeVal(toLocalInputString(new Date()));
                        }
                      }}
                      className="text-[11px] text-blue-700 hover:underline font-extrabold cursor-pointer"
                    >
                      {manualStartTime ? 'العودة للتوقيت التلقائي' : 'تعديل التوقيت يدوياً'}
                    </button>
                  )}
                </div>

                {(regMode === 'completed' || manualStartTime) ? (
                  <div className="relative">
                    <input
                      type="datetime-local"
                      required
                      value={startTimeVal}
                      onChange={(e) => setStartTimeVal(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800"
                    />
                    <Calendar className="absolute left-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                ) : (
                  <div className="bg-slate-50 text-slate-500 text-xs px-3.5 py-2.5 rounded-xl border border-slate-100 flex items-center gap-2 font-medium">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>تلقائي (تسجيل وقت الانطلاق فوراً)</span>
                  </div>
                )}
              </div>

              {/* End Time block (Completed Mode Only) */}
              {regMode === 'completed' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">وقت الانتهاء</label>
                  <div className="relative">
                    <input
                      type="datetime-local"
                      required
                      value={endTimeVal}
                      onChange={(e) => setEndTimeVal(e.target.value)}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800"
                    />
                    <Calendar className="absolute left-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              )}

              {/* Subscriber Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">اسم المشترك (اختياري)</label>
                  <input
                    type="text"
                    value={subscriberName}
                    onChange={(e) => setSubscriberName(e.target.value)}
                    placeholder="مثال: أحمد علي"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">هاتف المشترك (اختياري)</label>
                  <input
                    type="text"
                    value={subscriberPhone}
                    onChange={(e) => setSubscriberPhone(e.target.value)}
                    placeholder="مثال: 07701234567"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800 font-medium text-left font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Assigned Date & Time */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">تاريخ وتوقيت الإسناد (اختياري)</label>
                <div className="relative">
                  <input
                    type="datetime-local"
                    value={assignedDateVal}
                    onChange={(e) => setAssignedDateVal(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800"
                  />
                  <Calendar className="absolute left-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">ملاحظات إضافية (اختياري)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="اكتب تفاصيل أو موقع المهمة..."
                  rows={2}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800 resize-none font-medium"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-700 hover:bg-blue-800 text-white font-extrabold text-xs py-3.5 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {regMode === 'active' ? (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>انطلاق الموظف وتفعيل المهمة</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>حفظ المهمة واحتساب النقاط</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Column 2: Active Tasks Running List */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="border-b border-slate-100 pb-5 mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800">المهام النشطة والجارية</h2>
            <p className="text-xs text-slate-500 mt-0.5">الموظفون المتواجدون في الميدان حالياً</p>
          </div>
          <span className="bg-amber-50 text-amber-800 text-xs font-black px-3 py-1 rounded-full border border-amber-200">
            {activeTasks.length} قيد التنفيذ
          </span>
        </div>

        {activeTasks.length === 0 ? (
          <div className="text-center py-24 text-slate-400 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-100">
            <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-spin" style={{ animationDuration: '8s' }} />
            <h4 className="font-bold text-slate-700 text-sm">لا يوجد مهام قيد التنفيذ حالياً</h4>
            <p className="text-xs text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
              عند خروج موظف لأداء عمل ميداني، قم بتسجيله من النموذج المقابل لمتابعة الوقت المباشر.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {activeTasks.map((task) => {
              const nowTime = Date.now();
              const start = new Date(task.startTime).getTime();
              
              // Calculate live pause times
              const currentPauseMs = (task.status === 'paused' && task.pausedAt)
                ? (nowTime - new Date(task.pausedAt).getTime())
                : 0;
              const totalPauseTimeMs = (task.totalPausedMs || 0) + currentPauseMs;
              const activeWorkTimeMs = (nowTime - start) - totalPauseTimeMs;

              const isPaused = task.status === 'paused';

              return (
                <div
                  key={task.id}
                  className="bg-white border border-slate-100 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 hover:border-blue-100 hover:shadow-xs transition-all relative overflow-hidden"
                >
                  {/* Accent line */}
                  <div className={`absolute right-0 top-0 bottom-0 w-1.5 ${isPaused ? 'bg-amber-500' : 'bg-blue-700'}`}></div>

                  {/* Left Area: Employee / Task Info */}
                  <div className="pr-3 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-black text-sm text-slate-800">{task.employeeName}</h4>
                      <span className="text-[10px] bg-blue-50 text-blue-800 border border-blue-100 px-2 py-0.5 rounded-md font-extrabold">
                        {task.taskType}
                      </span>
                      {isPaused ? (
                        <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md font-extrabold flex items-center gap-1 animate-pulse">
                          <Clock className="w-2.5 h-2.5 text-amber-600" />
                          موقوف مؤقتاً
                        </span>
                      ) : (
                        <span className="text-[10px] bg-blue-50 text-blue-800 border border-blue-100 px-2 py-0.5 rounded-md font-extrabold flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5 text-blue-600 animate-spin" style={{ animationDuration: '3s' }} />
                          قيد التنفيذ
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 font-mono">
                      الانطلاق: {new Date(task.startTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </p>

                    {task.notes && (
                      <p className="text-xs text-slate-500 italic mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 max-w-md">
                        {task.notes}
                      </p>
                    )}

                    {isPaused && task.pauseReason && (userRole === 'admin' || userRole === 'supervisor') && (
                      <div className="mt-2 text-xs bg-red-50 text-red-800 p-2.5 rounded-lg border border-red-100 max-w-md">
                        <span className="font-bold">سبب التوقف:</span> {task.pauseReason}
                      </div>
                    )}
                  </div>

                  {/* Right Area: Duration & Action button */}
                  <div className="flex flex-col sm:flex-row items-center justify-between xl:justify-end gap-4 border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100 w-full xl:w-auto">
                    <div className="text-right flex gap-4 pl-4 border-l border-slate-100 w-full sm:w-auto">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">وقت العمل النشط</p>
                        <p className="text-xs font-black text-emerald-700 font-mono mt-0.5">
                          {formatMsToHMS(activeWorkTimeMs)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold">التوقف الإجمالي</p>
                        <p className="text-xs font-black text-red-600 font-mono mt-0.5">
                          {formatMsToHMS(totalPauseTimeMs)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      {/* Pause / Resume action */}
                      {!isPaused ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPauseReason('');
                            setPauseError('');
                            setShowPauseDialog(task.id);
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                          <span>إيقاف مؤقت</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onResumeTask(task.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          <span>استئناف</span>
                        </button>
                      )}

                      {/* End task - auto points */}
                      <button
                        type="button"
                        onClick={() => onCompleteTask(task.id, new Date().toISOString())}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>إكمال المهمة</span>
                      </button>

                      {/* Cancel task */}
                      {userRole !== 'employee' && (
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(task.id)}
                          className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-xl border border-transparent transition-colors cursor-pointer"
                          title="إلغاء المهمة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-slate-800 text-base">هل أنت متأكد من حذف هذه المهمة؟</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                سيتم إزالة هذه المهمة النشطة نهائياً ولن يتم تسجيلها في سجلات العمل المنجز.
              </p>

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onCancelActiveTask(showDeleteConfirm);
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

      {/* Pause Task Dialog Modal */}
      <AnimatePresence>
        {showPauseDialog && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-sm rounded-2xl shadow-xl overflow-hidden p-6 text-right"
              dir="rtl"
            >
              <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="font-extrabold text-slate-800 text-base text-center">إيقاف مؤقت للمهمة</h3>
              <p className="text-xs text-slate-500 mt-2 text-center leading-relaxed">
                يرجى إدخال سبب الإيقاف المؤقت للمتابعة. (مطلوب)
              </p>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">سبب التوقف</label>
                <textarea
                  required
                  value={pauseReason}
                  onChange={(e) => {
                    setPauseReason(e.target.value);
                    if (e.target.value.trim()) setPauseError('');
                  }}
                  placeholder="مثال: استراحة غداء، انتظار وصول العميل، نقص مواد..."
                  rows={3}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800 resize-none font-medium"
                />
                {pauseError && (
                  <p className="text-red-500 text-[10px] font-bold mt-1">{pauseError}</p>
                )}
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={handleConfirmPause}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  حفظ وإيقاف مؤقت
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPauseDialog(null);
                    setPauseReason('');
                    setPauseError('');
                  }}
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

