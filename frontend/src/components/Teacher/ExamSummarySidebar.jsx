import s from "./ExamSummarySidebar.module.css";
import KeyboardShortcuts from "./KeyboardShortcuts";

import {
  Activity,
  CheckCircle2,
  Circle,
  Clock3,
  BookOpen,
  Trophy,
  ShieldCheck,
} from "lucide-react";

const ExamSummarySidebar = ({ exam, qs, completionPercent }) => {
  const completedQuestions = qs.filter((q) => q.question_text?.trim()).length;

  return (
    <aside className={s.sidebar}>
      {/* HEALTH */}

      <div className={s.healthCard}>
        <div className={s.healthTop}>
          <div className={s.healthIcon}>
            <ShieldCheck size={20} />
          </div>

          <div>
            <span className={s.healthTag}>EXAM HEALTH</span>

            <h3>Ready to Build</h3>
          </div>
        </div>

        <div className={s.healthStatus}>
          <span className={s.dot}></span>
          All required information looks good.
        </div>
      </div>

      {/* COMPLETION */}

      <div className={s.card}>
        <div className={s.percent}>
          <div className={s.title}>
            <Activity size={18} />
            Completion
          </div>
          <div className={s.number}>{completionPercent}%</div>
        </div>
        <div className={s.progress}>
          <div
            className={s.progressFill}
            style={{
              width: `${completionPercent}%`,
            }}
          />
        </div>

        <div className={s.progressChecklist}>
          <div className={s.checkItem}>
            {exam.title ? (
              <CheckCircle2 size={16} color="#22c55e" />
            ) : (
              <Circle size={16} color="#cbd5e1" />
            )}
            <span>Exam Title</span>
          </div>

          <div className={s.checkItem}>
            {completedQuestions ? (
              <CheckCircle2 size={16} color="#22c55e" />
            ) : (
              <Circle size={16} color="#cbd5e1" />
            )}
            <span>Questions Added</span>
          </div>

          <div className={s.checkItem}>
            {exam.start_time ? (
              <CheckCircle2 size={16} color="#22c55e" />
            ) : (
              <Circle size={16} color="#cbd5e1" />
            )}
            <span>Schedule</span>
          </div>

          <div className={s.checkItem}>
            {exam.total_marks ? (
              <CheckCircle2 size={16} color="#22c55e" />
            ) : (
              <Circle size={16} color="#cbd5e1" />
            )}
            <span>Total Marks</span>
          </div>
        </div>
      </div>
      {/* LIVE STATS */}

      <div className={s.card}>
        <div className={s.title}>
          <BookOpen size={18} />
          Live Statistics
        </div>

        <div className={s.stats}>
          <div>
            <BookOpen size={20} />

            <strong>{completedQuestions}</strong>

            <span>Questions</span>
          </div>

          <div>
            <Trophy size={20} />

            <strong>{exam.total_marks}</strong>

            <span>Marks</span>
          </div>

          <div>
            <Clock3 size={20} />

            <strong>{exam.duration_mins}</strong>

            <span>Minutes</span>
          </div>
        </div>
      </div>
       <KeyboardShortcuts />
    </aside>
  );
};

export default ExamSummarySidebar;
