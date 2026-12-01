import React from "react";
import s from "./CreateExam.module.css";


import {
  Trash2,
  CheckCircle2,
  AlertCircle,
  GripVertical,
} from "lucide-react";

const QuestionCard = ({
  q,
  i,
  qs,
  selectedQs,
  toggleSelect,
  setSelectedQs,
  setQs,
  upQ,
  attributes,
  listeners,
  setActivatorNodeRef,
  isDragging,
}) => {
  return (
    <>
      <div className={s.questionIndex}>
        {qs.length > 1 && (
          <label className={s.qCheckbox}  onPointerDown={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={selectedQs.has(i)}
              onChange={() => toggleSelect(i)}
            />
            <span className={s.checkMark}></span>
          </label>
        )}
        <div
          ref={setActivatorNodeRef}
          className={s.gripIcon}
          {...listeners}
          {...attributes}
        >
          <GripVertical size={16} opacity={0.55} />
        </div>
        <span className={s.qNum}>{i + 1}</span>
      </div>

       <div className={s.questionBody}>
        <div className={s.questionTopBar} {...listeners} {...attributes}>
          <div className={s.questionMeta}>
            <span className={s.qBadge}>MCQ</span>
            <span
              className={`${s.qStatus} ${q.question_text && q.option_a && q.option_b && q.option_c && q.option_d ? s.qStatusComplete : s.qStatusIncomplete}`}
            >
              {q.question_text &&
              q.option_a &&
              q.option_b &&
              q.option_c &&
              q.option_d ? (
                <>
                  <CheckCircle2 size={12} /> Complete
                </>
              ) : (
                <>
                  <AlertCircle size={12} /> Draft
                </>
              )}
            </span>
            <span className={s.qMarks}>
              {q.marks} mark
              {q.marks > 1 ? "s" : ""}
            </span>
          </div>
          {qs.length > 1 && selectedQs.size === 0 && (
            <button
         
              type="button"
              className={s.qRemove}
               onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setQs((prev) => prev.filter((_, j) => j !== i));

                setSelectedQs((prev) => {
                  const next = new Set();

                  [...prev].forEach((index) => {
                    if (index === i) return;

                    next.add(index > i ? index - 1 : index);
                  });

                  return next;
                });
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <div className={s.questionField}>
          <label>Question Statement</label>
          <textarea
          
            value={q.question_text}
            onChange={(e) => upQ(i, "question_text", e.target.value)}
            placeholder="Enter your question here..."
            rows={3}
          />
        </div>

        <div className={s.optionsGrid}>
          {["a", "b", "c", "d"].map((opt) => (
            <div key={opt} className={s.optionItem}>
              <label>Option {opt.toUpperCase()}</label>
              <input
               
                value={q[`option_${opt}`]}
                onChange={(e) => upQ(i, `option_${opt}`, e.target.value)}
                placeholder={`Option ${opt.toUpperCase()}`}
              />
            </div>
          ))}
        </div>

        <div className={s.questionSettings}>
          <div className={s.settingField}>
            <label>Correct Answer</label>
            <select
           
              value={q.correct_option}
              onChange={(e) => upQ(i, "correct_option", e.target.value)}
            >
              {["a", "b", "c", "d"].map((o) => (
                <option key={o} value={o}>
                  Option {o.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className={s.settingField}>
            <label>Marks</label>
            <input
           
              type="number"
              min={1}
              value={q.marks}
              onChange={(e) => upQ(i, "marks", Number(e.target.value))}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default React.memo(QuestionCard, (prev, next) => {
  return (
    prev.q === next.q &&
    prev.i === next.i &&
    prev.isDragging === next.isDragging &&
    prev.selectedQs === next.selectedQs
  );
});
