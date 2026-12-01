import React, { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createExam, generateQuestionsAI, parseQuestionBank } from "../../api";
import s from "./CreateExam.module.css";
import SortableQuestion from "./SortableQuestion";
import ExamSummarySidebar from "./ExamSummarySidebar";
import QuestionCard from "./QuestionCard";
import PremiumModal from "../Common/PremiumModal";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  MeasuringStrategy,
} from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";

import { motion, AnimatePresence } from "framer-motion";

import {
  FilePlus2,
  Sparkles,
  Clock3,
  ShieldAlert,
  CalendarClock,
  BrainCircuit,
  ClipboardList,
  ClipboardCheck,
  Wand2,
  Target,
  Zap,
  Copy,
  Trash2,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  FileText,
  Plus,
  Layout,
  Cpu,
  Lightbulb,
  BarChart3,
  Timer,
  ShieldCheck,
  PlayCircle,
} from "lucide-react";

const blank = () => ({
  id: crypto.randomUUID(),

  question_text: "",

  option_a: "",

  option_b: "",

  option_c: "",

  option_d: "",

  correct_option: "a",

  marks: 1,
});

const parsePastedText = (text) => {
  const questions = [];
  text = text.replace(/\r/g, "");
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length);

  let current = null;

  const pushCurrent = () => {
    if (!current) return;
    if (current.question_text) {
      if (!current.option_a) current.option_a = "";
      if (!current.option_b) current.option_b = "";
      if (!current.option_c) current.option_c = "";
      if (!current.option_d) current.option_d = "";
      questions.push(current);
    }
  };

  for (let raw of lines) {
    const line = raw.trim();

    if (
      /^Q(uestion)?\s*\d+/i.test(line) ||
      /^Q\d+/i.test(line) ||
      /^\d+[\.\)]/.test(line)
    ) {
      pushCurrent();
      current = blank();
      current.question_text = line
        .replace(/^Question\s*\d+[:.)-]*/i, "")
        .replace(/^Q\s*\d+[:.)-]*/i, "")
        .replace(/^Q\d+[:.)-]*/i, "")
        .replace(/^\d+[:.)-]*/, "")
        .trim();
      continue;
    }

    if (!current) continue;

    let m = line.match(/^\(?A[\).\:-]?\)?\s*(.+)/i);
    if (m) {
      current.option_a = m[1].trim();
      continue;
    }

    m = line.match(/^\(?B[\).\:-]?\)?\s*(.+)/i);
    if (m) {
      current.option_b = m[1].trim();
      continue;
    }

    m = line.match(/^\(?C[\).\:-]?\)?\s*(.+)/i);
    if (m) {
      current.option_c = m[1].trim();
      continue;
    }

    m = line.match(/^\(?D[\).\:-]?\)?\s*(.+)/i);
    if (m) {
      current.option_d = m[1].trim();
      continue;
    }

    m = line.match(
      /^(Answer|Ans|Correct|Correct Answer|Key)\s*[:\-]?\s*([A-D])/i,
    );
    if (m) {
      current.correct_option = m[2].toLowerCase();
      continue;
    }

    m = line.match(/^Marks?\s*[:=]?\s*(\d+)/i);
    if (m) {
      current.marks = Number(m[1]);
      continue;
    }

    if (
      !current.option_a &&
      !current.option_b &&
      !current.option_c &&
      !current.option_d
    ) {
      current.question_text += " " + line;
    }
  }

  pushCurrent();
  return questions;
};

const DIFFS = ["beginner", "intermediate", "advanced"];
const TYPES = [
  "general",
  "technical",
  "aptitude",
  "science",
  "mathematics",
  "language",
  "history",
];

const CreateExam = () => {
  const [exam, setExam] = useState({
    title: "",
    duration_mins: 30,
    total_marks: 10,
    violation_limit: 3,
    start_time: "",
  });
  const [qs, setQs] = useState([blank()]);
  const [tab, setTab] = useState("manual");
  const [loading, setLoading] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiDiff, setAiDiff] = useState("intermediate");
  const [aiType, setAiType] = useState("general");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiErr, setAiErr] = useState("");
  const [aiQs, setAiQs] = useState([]);
  const [pasteText, setPasteText] = useState("");
  const [parseErr, setParseErr] = useState("");
  const [parsedQs, setParsedQs] = useState([]);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const editorAreaRef = useRef(null);
  const scrollFrame = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedQs, setSelectedQs] = useState(new Set());
  const [activeId, setActiveId] = useState(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const [modal, setModal] = useState({
    open: false,
    type: "info",
    title: "",
    message: "",
    onConfirm: null,
  });

  useEffect(() => {
    const handleShortcut = (e) => {
      // ESC → Close Modal

      if (e.key === "Escape" && modal.open) {
        setModal((m) => ({
          ...m,
          open: false,
        }));

        return;
      }

      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();

        publishExam();
      }
      if (e.ctrlKey && e.key.toLowerCase() === "q") {
        e.preventDefault();

        setQs((prev) => [...prev, blank()]);

        return;
      }
      if (e.key === "Delete" && selectedQs.size > 0 && !modal.open) {
        e.preventDefault();

        bulkDelete();

        return;
      }

      const tag = document.activeElement?.tagName;

      const editing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.ctrlKey && e.key.toLowerCase() === "a" && !editing) {
        e.preventDefault();

        selectAllQs();

        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();

        setSelectedQs(new Set());

        return;
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, [modal.open, loading, selectedQs, qs]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3,
      },
    }),
  );

  const handleDragMove = ({ active }) => {
    const container = editorAreaRef.current;
    const rect = active?.rect?.current?.translated;
    if (!container || !rect) return;

    const box = container.getBoundingClientRect();
    const edge = 90; // kitne px near edge se scroll start ho
    const maxSpeed = 20; // scroll speed

    let speed = 0;
    if (rect.bottom > box.bottom - edge) {
      speed =
        maxSpeed * Math.min(1, (rect.bottom - (box.bottom - edge)) / edge);
    } else if (rect.top < box.top + edge) {
      speed = -maxSpeed * Math.min(1, (box.top + edge - rect.top) / edge);
    }

    cancelAnimationFrame(scrollFrame.current);
    if (speed !== 0) {
      const step = () => {
        container.scrollTop += speed;
        scrollFrame.current = requestAnimationFrame(step);
      };
      scrollFrame.current = requestAnimationFrame(step);
    }
  };

  const handleDragEnd = ({ active, over }) => {
    cancelAnimationFrame(scrollFrame.current);
    setActiveId(null);
    if (!over) return;

    if (active.id === over.id) return;

    setQs((items) => {
      const oldIndex = items.findIndex((q) => q.id === active.id);
      const newIndex = items.findIndex((q) => q.id === over.id);

      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const upQ = useCallback((i, f, v) => {
    setQs((prev) => {
      const next = [...prev];

      next[i] = {
        ...next[i],

        [f]: v,
      };

      return next;
    });
  }, []);

  const toggleSelect = useCallback((i) => {
    setSelectedQs((prev) => {
      const next = new Set(prev);

      if (next.has(i)) next.delete(i);
      else next.add(i);

      return next;
    });
  }, []);

  const selectAllQs = () => {
    setSelectedQs(new Set(qs.map((_, i) => i)));
  };

  const bulkDelete = () => {
    showModal({
      type: "confirm",
      title: "Delete Questions?",
      message: `Are you sure you want to delete ${selectedQs.size} selected question(s)?`,
      onConfirm: () => {
        setQs(qs.filter((_, i) => !selectedQs.has(i)));
        setSelectedQs(new Set());
      },
    });

    return;
  };

  const showModal = ({ type = "info", title, message, onConfirm = null }) => {
    setModal({
      open: true,
      type,
      title,
      message,
      onConfirm,
    });
  };

  const publishExam = () => {
    if (loading) return;

    const fakeEvent = {
      preventDefault: () => {},
    };

    submit(fakeEvent);
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    if (qs.filter((q) => q.question_text).length === 0) {
      showModal({
        type: "error",
        title: "Validation Error",
        message: "At least one question is required before publishing.",
      });

      return;
    }
    setLoading(true);
    try {
      await createExam({
        ...exam,
        questions: qs.filter((q) => q.question_text),
      });
      showModal({
        type: "success",
        title: "Success",
        message: "Examination published successfully.",
      });
      navigate("/teacher/dashboard");
    } catch (er) {
      showModal({
        type: "error",
        title: "Publish Failed",
        message: er.response?.data?.message || "Failed to publish examination.",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateAI = async () => {
    if (!aiTopic.trim()) {
      setAiErr("Topic required.");
      return;
    }
    setAiErr("");
    setAiLoading(true);
    setAiQs([]);
    try {
      const r = await generateQuestionsAI({
        topic: aiTopic.trim(),
        count: aiCount,
        difficulty: aiDiff,
        examType: aiType,
      });
      setAiQs(r.data.questions);
    } catch (e) {
      setAiErr(
        e.response?.data?.message ||
          "AI failed. Check GEMINI_API_KEY in backend .env",
      );
    } finally {
      setAiLoading(false);
    }
  };

const addAiToExam = () => {
  const aiQsWithId = aiQs.map((q) => ({
    id: crypto.randomUUID(),   // 👈 add
    correct_option: "a",
    marks: 1,
    ...q,    
  }));

  setQs((p) => [...p.filter((q) => q.question_text), ...aiQsWithId]);
  setTab("manual");
  setAiQs([]);
  showModal({
    type: "success",
    title: "Questions Added",
    message: `${aiQsWithId.length} AI generated questions were added successfully.`,
  });
};

  const extractTextFromFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await parseQuestionBank(file);
      if (!res.success) {
        setUploading(false);
        showModal({
          type: "error",
          title: "Import Failed",
          message: res.message,
        });
        return;
      }
      const text = res.text;
      setPasteText(text);
      const parsed = parsePastedText(text);
      if (parsed.length === 0) {
        setParseErr("No valid questions found.");
        setParsedQs([]);
      } else {
        setParseErr("");
        setParsedQs(parsed);
        setImportSuccess(true);

        setTimeout(() => {
          setImportSuccess(false);
        }, 3000);
      }
    } catch (err) {
      showModal({
        type: "error",
        title: "Parsing Failed",
        message: err.message || "Unable to parse file.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleParse = () => {
    setParseErr("");
    if (!pasteText.trim()) {
      setParseErr("Paste your questions first.");
      return;
    }
    const parsed = parsePastedText(pasteText);
    if (parsed.length === 0) {
      setParseErr("Could not parse. Check the format example below.");
      return;
    }
    setParsedQs(parsed);
    setImportSuccess(true);

    setTimeout(() => {
      setImportSuccess(false);
    }, 3000);
  };

  const addParsedToExam = () => {
    setQs((p) => [...p.filter((q) => q.question_text), ...parsedQs]);
    setTab("manual");
    setParsedQs([]);
    setPasteText("");
    setImportSuccess(false);
    showModal({
      type: "success",
      title: "Questions Imported",
      message: `${parsedQs.length} questions were imported successfully.`,
    });
  };

  const previewCard = (q, i, key) => (
    <div key={i} className={s.previewCard}>
      <div className={s.previewHeader}>
        <div className={s.previewHeaderLeft}>
          <span className={s.previewNumber}>Question {i + 1}</span>

          <span className={s.previewType}>MCQ</span>

          <span className={s.previewMarks}>{q.marks || 1} Mark</span>
        </div>

        <div className={s.previewActions}>
          <button
            type="button"
            className={s.copyBtn}
            onClick={() =>
              navigator.clipboard.writeText(
                `${q.question_text}

A. ${q.option_a}
B. ${q.option_b}
C. ${q.option_c}
D. ${q.option_d}

Answer: ${q.correct_option?.toUpperCase()}`,
              )
            }
          >
            <Copy size={15} />
          </button>
        </div>
      </div>
      <div className={s.previewQ}>{q.question_text}</div>
      <div className={s.previewOpts}>
        {["a", "b", "c", "d"].map((o) => (
          <span
            key={o}
            className={`${s.previewOpt} ${
              q.correct_option === o ? s.previewCorrect : ""
            }`}
          >
            <span className={s.optionLetter}>{o.toUpperCase()}</span>

            <span className={s.optionValue}>{q[`option_${o}`]}</span>

            {q.correct_option === o && <CheckCircle2 size={15} />}
          </span>
        ))}
      </div>
    </div>
  );
  const activeQuestion = qs.find((q) => q.id === activeId);
  const completionPercent = Math.min(
    100,
    Math.round(
      (exam.title ? 25 : 0) +
        (qs.length ? 25 : 0) +
        (exam.start_time ? 25 : 0) +
        (exam.total_marks ? 25 : 0),
    ),
  );

  return (
    <div className={s.page}>
      <form onSubmit={submit}>
        <div className={s.container}>
          <div className={s.workspace}>
            <div className={s.editorArea} ref={editorAreaRef}>
              {/* Header */}
              <motion.header
                className={s.header}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className={s.headerOrb1}></div>
                <div className={s.headerOrb2}></div>
                <div className={s.headerOrb3}></div>
                <div className={s.headerContent}>
                  <div className={s.headerBadge}>
                    <ShieldCheck size={14} />
                    Secure Examination Studio
                  </div>
                  <h1 className={s.headerTitle}>Create Examination</h1>
                  <p className={s.headerDesc}>
                    Design, generate, and publish secure assessments with AI
                    assistance and real-time monitoring.
                  </p>
                  <div className={s.headerFeatures}>
                    <span>
                      <Zap size={12} /> AI Assisted
                    </span>
                    <span>
                      <ShieldCheck size={12} /> Secure Proctoring
                    </span>
                    <span>
                      <Clock3 size={12} /> Real-time
                    </span>
                  </div>
                </div>
                <div className={s.headerVisual}>
                  <div className={s.headerRing}></div>
                  <div className={s.headerRing2}></div>
                  <div className={s.headerIcon}>
                    <FilePlus2 size={28} strokeWidth={1.5} />
                  </div>
                  <div className={`${s.headerFloatCard} ${s.float1}`}>
                    <ShieldCheck size={16} />
                    <span>Secure</span>
                  </div>
                  <div className={`${s.headerFloatCard} ${s.float2}`}>
                    <Zap size={16} />
                    <span>AI Powered</span>
                  </div>
                  <div className={`${s.headerFloatCard} ${s.float3}`}>
                    <Clock3 size={16} />
                    <span>Real-time</span>
                  </div>
                </div>
              </motion.header>

              {/* Exam Config */}
              <motion.section
                className={s.card}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              >
                <div className={s.cardHeader}>
                  <div className={s.cardHeaderIcon}>
                    <Layout size={22} />
                  </div>
                  <div>
                    <span className={s.cardTag}>Configuration</span>
                    <h2 className={s.cardTitle}>Exam Details</h2>
                  </div>
                </div>

                <div className={s.configGrid}>
                  <div
                    className={s.fieldGroup}
                    style={{ gridColumn: "1 / -1" }}
                  >
                    <label>Examination Title</label>
                    <input
                      value={exam.title}
                      onChange={(e) =>
                        setExam({ ...exam, title: e.target.value })
                      }
                      placeholder="e.g. Advanced Mathematics — Mid Term 2026"
                    />
                  </div>

                  <div className={s.fieldGroup}>
                    <label>
                      <Timer size={14} />
                      Duration (mins)
                    </label>
                    <input
                      type="number"
                      value={exam.duration_mins}
                      min={5}
                      onChange={(e) =>
                        setExam({ ...exam, duration_mins: e.target.value })
                      }
                    />
                  </div>

                  <div className={s.fieldGroup}>
                    <label>
                      <BarChart3 size={14} />
                      Total Marks
                    </label>
                    <input
                      type="number"
                      value={exam.total_marks}
                      min={1}
                      onChange={(e) =>
                        setExam({ ...exam, total_marks: e.target.value })
                      }
                    />
                  </div>

                  <div className={s.fieldGroup}>
                    <label>
                      <CalendarClock size={14} />
                      Start Time
                    </label>
                    <div className={s.dateInputWrap}>
                      <CalendarClock size={16} className={s.dateInputIcon} />
                      <input
                        type="datetime-local"
                        value={exam.start_time}
                        onChange={(e) =>
                          setExam({ ...exam, start_time: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className={s.fieldGroup}>
                    <label>
                      <ShieldAlert size={14} />
                      Violation Limit
                    </label>
                    <input
                      type="number"
                      value={exam.violation_limit}
                      min={1}
                      onChange={(e) =>
                        setExam({ ...exam, violation_limit: e.target.value })
                      }
                    />
                  </div>
                </div>
              </motion.section>

              {/* Question Builder */}
              <section className={s.card}>
                <div className={s.cardHeader}>
                  <div
                    className={s.cardHeaderIcon}
                    style={{
                      background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                    }}
                  >
                    <BrainCircuit size={22} />
                  </div>
                  <div className={s.cardHeaderMeta}>
                    <span className={s.cardTag}>Question Builder</span>
                    <h2 className={s.cardTitle}>Build Questions</h2>
                    <p className={s.cardSubtitle}>
                      {qs.filter((q) => q.question_text).length} of {qs.length}{" "}
                      questions completed
                    </p>
                  </div>
                  {qs.length > 1 && (
                    <button
                      type="button"
                      className={s.bulkToggle}
                      onClick={() =>
                        selectedQs.size > 0
                          ? setSelectedQs(new Set())
                          : setSelectedQs(new Set(qs.map((_, i) => i)))
                      }
                    >
                      {selectedQs.size > 0
                        ? `${selectedQs.size} Selected`
                        : "Select Multiple"}
                    </button>
                  )}
                  <div className={s.cardHeaderStat}>
                    <span className={s.statNum}>{qs.length}</span>
                    <span className={s.statLabel}>Questions</span>
                  </div>
                </div>

                {/* Tabs */}
                <div className={s.tabs}>
                  <button
                    type="button"
                    className={`${s.tab} ${tab === "manual" ? s.tabActive : ""}`}
                    onClick={() => setTab("manual")}
                  >
                    <ClipboardList size={16} />
                    Manual
                    {tab === "manual" && <div className={s.tabIndicator} />}
                  </button>
                  <button
                    type="button"
                    className={`${s.tab} ${tab === "ai" ? s.tabActive : ""}`}
                    onClick={() => setTab("ai")}
                  >
                    <Sparkles size={16} />
                    AI Studio
                    {tab === "ai" && <div className={s.tabIndicator} />}
                  </button>
                  <button
                    type="button"
                    className={`${s.tab} ${tab === "paste" ? s.tabActive : ""}`}
                    onClick={() => setTab("paste")}
                  >
                    <UploadCloud size={16} />
                    Import
                    {tab === "paste" && <div className={s.tabIndicator} />}
                  </button>
                </div>

                {/* Manual Tab */}
                {tab === "manual" && (
                  <div className={s.builderBody}>
                    {qs.length === 0 ? (
                      <div className={s.emptyState}>
                        <ClipboardList size={54} />

                        <h3>No Questions Added</h3>

                        <p>
                          Questions that you create manually will appear here.
                          Use the <strong>Add New Question</strong> button below
                          to begin building your examination.
                        </p>
                      </div>
                    ) : (
                      <div className={s.questionsList}>
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          measuring={{
                            droppable: {
                              strategy: MeasuringStrategy.BeforeDragging,
                            },
                          }}
                          autoScroll={false}
                          onDragStart={({ active }) => setActiveId(active.id)}
                          onDragMove={handleDragMove}
                          onDragEnd={handleDragEnd}
                        >
                          <SortableContext
                            items={qs.map((q) => q.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            {qs.map((q, i) => (
                              <SortableQuestion key={q.id} id={q.id}>
                                {({
                                  attributes,
                                  listeners,
                                  setActivatorNodeRef,
                                  isDragging,
                                }) => (
                                  <QuestionCard
                                    q={q}
                                    i={i}
                                    qs={qs}
                                    selectedQs={selectedQs}
                                    toggleSelect={toggleSelect}
                                    setSelectedQs={setSelectedQs}
                                    setQs={setQs}
                                    upQ={upQ}
                                    attributes={attributes}
                                    listeners={listeners}
                                    setActivatorNodeRef={setActivatorNodeRef}
                                    isDragging={isDragging}
                                  />
                                )}
                              </SortableQuestion>
                            ))}
                          </SortableContext>
                          <DragOverlay
                            dropAnimation={{
                              duration: 180,
                              easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
                            }}
                          >
                            {activeQuestion ? (
                              <div className={s.dragOverlay}>
                                <div className={s.dragOverlayInner}>
                                  <span className={s.dragOverlayTitle}>
                                    Question{" "}
                                    {qs.findIndex((q) => q.id === activeId) + 1}
                                  </span>
                                  <p className={s.dragOverlayText}>
                                    {activeQuestion.question_text ||
                                      "Untitled Question"}
                                  </p>
                                </div>
                              </div>
                            ) : null}
                          </DragOverlay>
                        </DndContext>
                      </div>
                    )}

                    <AnimatePresence>
                      {selectedQs.size > 0 && (
                        <motion.div
                          className={s.bulkBar}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                        >
                          <span>
                            <strong>{selectedQs.size}</strong> of {qs.length}{" "}
                            selected
                          </span>
                          <div className={s.bulkActions}>
                            <button type="button" onClick={selectAllQs}>
                              Select All
                            </button>
                            <button
                              type="button"
                              className={s.bulkDelete}
                              onClick={bulkDelete}
                            >
                              <Trash2 size={14} /> Delete Selected
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedQs(new Set())}
                            >
                              Cancel
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className={s.builderActions}>
                      <button
                        type="button"
                        className={s.addQuestionBtn}
                        onClick={() => setQs([...qs, blank()])}
                      >
                        <Plus size={18} />
                        Add New Question
                      </button>

                      <button
                        type="submit"
                        className={s.publishBtn}
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <div className={s.publishSpinner}></div>
                            Publishing...
                          </>
                        ) : (
                          <>
                            <PlayCircle size={18} />
                            Publish Examination
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Tab */}
                {tab === "ai" && (
                  <div className={s.builderBody}>
                    <motion.div
                      className={s.aiPanel}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className={s.aiPanelHeader}>
                        <div className={s.aiPanelIcon}>
                          <Cpu size={28} />
                        </div>
                        <div>
                          <div className={s.aiPanelTag}>
                            <Sparkles size={12} />
                            AI Powered
                            <span className={s.betaPill}>BETA</span>
                          </div>
                          <h3 className={s.aiPanelTitle}>AI Question Studio</h3>
                          <p className={s.aiPanelDesc}>
                            Describe your topic and let AI generate
                            curriculum-ready MCQs in seconds.
                          </p>
                        </div>
                      </div>

                      <div className={s.aiPromptBox}>
                        <label className={s.aiPromptLabel}>
                          <Lightbulb size={14} />
                          Describe your examination topic
                        </label>
                        <textarea
                          value={aiTopic}
                          onChange={(e) => setAiTopic(e.target.value)}
                          placeholder="Example: Generate intermediate-level questions on Java Collections Framework covering List, Set, Map interfaces and their implementations..."
                          rows={4}
                        />
                        <div className={s.aiPromptFooter}>
                          <span className={s.charCount}>
                            {aiTopic.length} chars
                          </span>
                          <span className={s.aiHint}>
                            Be specific for better results
                          </span>
                        </div>
                      </div>

                      <div className={s.aiSuggestions}>
                        <span className={s.suggestionLabel}>
                          Quick prompts:
                        </span>
                        {[
                          "Java Collections Framework",
                          "Operating System Memory Management",
                          "DBMS Normalization & ACID",
                          "Computer Networks OSI Model",
                        ].map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            className={s.suggestionChip}
                            onClick={() =>
                              setAiTopic(
                                `Generate ${aiCount} ${aiDiff} level MCQs on ${prompt}`,
                              )
                            }
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>

                      <div className={s.aiControls}>
                        <div className={s.aiControl}>
                          <label>Questions</label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={aiCount}
                            onChange={(e) => setAiCount(Number(e.target.value))}
                          />
                        </div>
                        <div className={s.aiControl}>
                          <label>Difficulty</label>
                          <select
                            value={aiDiff}
                            onChange={(e) => setAiDiff(e.target.value)}
                          >
                            {DIFFS.map((d) => (
                              <option key={d} value={d}>
                                {d.charAt(0).toUpperCase() + d.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className={s.aiControl}>
                          <label>Category</label>
                          <select
                            value={aiType}
                            onChange={(e) => setAiType(e.target.value)}
                          >
                            {TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className={s.aiAction}>
                        <button
                          type="button"
                          className={`${s.generateBtn} ${aiLoading ? s.generating : ""}`}
                          onClick={generateAI}
                          disabled={aiLoading}
                        >
                          {aiLoading ? (
                            <>
                              <div className={s.spinner}></div>
                              Generating...
                            </>
                          ) : (
                            <>
                              <Wand2 size={18} />
                              Generate Questions
                            </>
                          )}
                        </button>
                        {aiErr && <div className={s.fieldError}>{aiErr}</div>}
                        {aiLoading && (
                          <div className={s.aiLoadingCard}>
                            <div className={s.aiLoadingHeader}>
                              <div className={s.aiLoadingIcon}>
                                <Cpu size={26} />
                              </div>

                              <div>
                                <h4>AI is generating your examination</h4>

                                <p>
                                  Please wait while Gemini prepares your
                                  questions.
                                </p>
                              </div>
                            </div>

                            <div className={s.aiProgress}>
                              <div className={s.aiProgressBar}></div>
                            </div>

                            <div className={s.aiSteps}>
                              <div className={s.aiStep}>
                                <CheckCircle2 size={16} />
                                Reading prompt
                              </div>

                              <div className={s.aiStep}>
                                <BrainCircuit size={16} />
                                Understanding syllabus
                              </div>

                              <div className={s.aiStep}>
                                <Sparkles size={16} />
                                Generating MCQs
                              </div>

                              <div className={s.aiStep}>
                                <ShieldCheck size={16} />
                                Validating questions
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                    {!aiLoading && aiQs.length === 0 && (
                      <div className={s.emptyState}>
                        <Sparkles size={54} />

                        <h3>AI Question Generator</h3>

                        <p>
                          Enter a topic, choose difficulty and let AI generate a
                          complete question bank.
                        </p>
                      </div>
                    )}
                    {aiQs.length > 0 && (
                      <div className={s.generatedSection}>
                        <div className={s.generatedHeader}>
                          <div className={s.generatedInfo}>
                            <div className={s.generatedIcon}>
                              <Sparkles size={26} />
                            </div>

                            <div>
                              <h3 className={s.generatedTitle}>
                                Generated Questions
                              </h3>

                              <div className={s.generatedMeta}>
                                <span>
                                  <ClipboardList size={14} />
                                  {aiQs.length} Questions
                                </span>

                                <span>
                                  <Target size={14} />

                                  {aiDiff.charAt(0).toUpperCase() +
                                    aiDiff.slice(1)}
                                </span>

                                <span>
                                  <ShieldCheck size={14} />
                                  Ready to Import
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className={s.generatedButtons}>
                            <button
                              type="button"
                              className={s.copyAllBtn}
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  aiQs
                                    .map(
                                      (q, index) =>
                                        `Q${index + 1}. ${q.question_text}

A. ${q.option_a}
B. ${q.option_b}
C. ${q.option_c}
D. ${q.option_d}

Answer: ${q.correct_option?.toUpperCase()}

`,
                                    )
                                    .join("\n"),
                                );
                              }}
                            >
                              <Copy size={16} />
                              Copy All
                            </button>

                            <button
                              type="button"
                              className={s.importBtn}
                              onClick={addAiToExam}
                            >
                              <FilePlus2 size={16} />
                              Import All
                            </button>
                          </div>
                        </div>
                        <div className={s.generatedGrid}>
                          {aiQs.map((q, i) => previewCard(q, i, "ai"))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Import Tab */}
                {tab === "paste" && (
                  <div className={s.builderBody}>
                    <div className={s.importHero}>
                      <div className={s.importHeroLeft}>
                        <div className={s.importHeroIcon}>
                          <UploadCloud size={30} />
                        </div>

                        <div>
                          <span className={s.importHeroTag}>IMPORT STUDIO</span>

                          <h3 className={s.importHeroTitle}>
                            Import Question Bank
                          </h3>

                          <p className={s.importHeroDesc}>
                            Upload PDF, DOCX or TXT files. Questions will be
                            detected automatically and prepared for review
                            before importing.
                          </p>
                        </div>
                      </div>

                      <div className={s.importHeroStats}>
                        <div>
                          <FileText size={18} />

                          <span>PDF</span>
                        </div>

                        <div>
                          <FileText size={18} />

                          <span>DOCX</span>
                        </div>

                        <div>
                          <FileText size={18} />

                          <span>TXT</span>
                        </div>
                      </div>
                    </div>
                    <motion.div
                      className={s.importPanel}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className={s.importDropzoneWrapper}>
                        <div
                          className={`${s.dropzone} ${dragging ? s.dropzoneActive : ""}`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragging(true);
                          }}
                          onDragLeave={() => setDragging(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragging(false);
                            extractTextFromFile(e.dataTransfer.files[0]);
                          }}
                          onClick={() => fileInputRef.current.click()}
                        >
                          <input
                            type="file"
                            hidden
                            ref={fileInputRef}
                            accept=".pdf,.doc,.docx,.txt"
                            onChange={(e) =>
                              extractTextFromFile(e.target.files[0])
                            }
                          />
                          <div className={s.dropzoneIcon}>
                            <UploadCloud size={36} />
                          </div>
                          <h4 className={s.dropzoneTitle}>
                            {uploading && (
                              <div className={s.uploadProgressCard}>
                                <div className={s.uploadProgressHeader}>
                                  <Cpu size={22} />

                                  <div>
                                    <strong>Processing Question Bank</strong>

                                    <span>
                                      Extracting text and identifying
                                      questions...
                                    </span>
                                  </div>
                                </div>

                                <div className={s.uploadProgressTrack}>
                                  <div className={s.uploadProgressFill}></div>
                                </div>

                                <div className={s.uploadProgressSteps}>
                                  <span>Reading File</span>

                                  <span>Parsing Content</span>

                                  <span>Building Preview</span>
                                </div>
                              </div>
                            )}
                          </h4>
                          <p className={s.dropzoneDesc}>
                            Supports PDF, DOCX, TXT up to 20MB
                          </p>
                          <button type="button" className={s.browseBtn}>
                            Browse Files
                          </button>
                          <div className={s.formatChips}>
                            <span>PDF</span>
                            <span>DOCX</span>
                            <span>TXT</span>
                          </div>
                        </div>
                      </div>

                      {uploading && (
                        <div className={s.uploadingState}>
                          <div className={s.spinner}></div>
                          <p>Extracting and analyzing questions...</p>
                        </div>
                      )}
                      {importSuccess && (
                        <div className={s.importSuccessBanner}>
                          <CheckCircle2 size={18} />
                          <span>
                            Questions parsed successfully. Review and import
                            them below.
                          </span>
                        </div>
                      )}
                      {parseErr && (
                        <div className={s.parseError}>
                          <AlertCircle size={16} />
                          {parseErr}
                        </div>
                      )}
                      {parsedQs.length === 0 && (
                        <div className={s.importHint}>
                          <FileText size={44} />

                          <h3>No Question Bank Imported</h3>

                          <p>
                            Upload a PDF, DOCX or TXT file. Questions will
                            automatically appear here.
                          </p>
                        </div>
                      )}
                      {parsedQs.length > 0 && (
                        <div className={s.importResults}>
                          <div className={s.importResultHeader}>
                            <div className={s.importResultLeft}>
                              <div className={s.importResultIcon}>
                                <ClipboardCheck size={28} />
                              </div>

                              <div>
                                <span className={s.importResultTag}>
                                  QUESTION BANK READY
                                </span>

                                <h3 className={s.importResultTitle}>
                                  {parsedQs.length} Questions Parsed
                                  Successfully
                                </h3>

                                <p className={s.importResultDesc}>
                                  Review detected questions before importing
                                  them into this examination.
                                </p>
                              </div>
                            </div>

                            <div className={s.importResultStats}>
                              <span>
                                <CheckCircle2 size={15} />
                                Ready
                              </span>

                              <span>
                                <FileText size={15} />
                                Imported File
                              </span>
                            </div>
                          </div>
                          <div className={s.importStats}>
                            <div className={s.importStat}>
                              <FileText size={20} />
                              <strong>{parsedQs.length}</strong>
                              <span>Questions</span>
                            </div>
                            <div className={s.importStat}>
                              <CheckCircle2 size={20} />
                              <strong>Ready</strong>
                              <span>Status</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={s.importBtn}
                            onClick={addParsedToExam}
                          >
                            <FilePlus2 size={16} />
                            Import {parsedQs.length} Questions
                          </button>
                        </div>
                      )}
                    </motion.div>
                  </div>
                )}
              </section>

              {/* Finish Section */}
              <section className={s.finishCard}>
                <div className={s.finishContent}>
                  <div className={s.finishBadge}>
                    <PlayCircle size={14} />
                    Ready to Publish
                  </div>
                  <h2 className={s.finishTitle}>Review & Publish</h2>
                  <p className={s.finishDesc}>
                    Double-check your configuration and question set before
                    making this examination live for students.
                  </p>
                </div>
                <div className={s.finishStats}>
                  <div className={s.finishStat}>
                    <strong>{qs.filter((q) => q.question_text).length}</strong>
                    <span>Questions</span>
                  </div>
                  <div className={s.finishStat}>
                    <strong>{exam.total_marks}</strong>
                    <span>Marks</span>
                  </div>
                  <div className={s.finishStat}>
                    <strong>{exam.duration_mins}</strong>
                    <span>Minutes</span>
                  </div>
                </div>
              </section>
            </div>

            {/* Sidebar */}
            <div className={s.sidebar}>
              <ExamSummarySidebar
                exam={exam}
                qs={qs}
                completionPercent={completionPercent}
              />
            </div>
          </div>
        </div>
        <PremiumModal
          open={modal.open}
          type={modal.type}
          title={modal.title}
          message={modal.message}
          onConfirm={() => {
            modal.onConfirm?.();

            setModal((m) => ({
              ...m,
              open: false,
            }));
          }}
          onCancel={() =>
            setModal((m) => ({
              ...m,
              open: false,
            }))
          }
        />
      </form>
    </div>
  );
};

export default CreateExam;
