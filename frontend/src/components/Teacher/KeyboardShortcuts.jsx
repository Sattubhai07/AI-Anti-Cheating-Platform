import s from "./KeyboardShortcuts.module.css";

import {
  Keyboard,
  CornerDownLeft,
  Plus,
  CheckSquare,
  Square,
  Trash2,
  Lightbulb,
  X,
} from "lucide-react";

const shortcuts = [
  {
    keys: ["Ctrl", "Enter"],
    icon: <CornerDownLeft size={16} />,
    action: "Publish Exam",
  },
  {
    keys: ["Ctrl", "Q"],
    icon: <Plus size={16} />,
    action: "Add Question",
  },
  {
    keys: ["Ctrl", "A"],
    icon: <CheckSquare size={16} />,
    action: "Select All",
  },
  {
    keys: ["Ctrl", "Shift", "D"],
    icon: <Square size={16} />,
    action: "Deselect All",
  },
  {
    keys: ["Delete"],
    icon: <Trash2 size={16} />,
    action: "Delete Selected",
  },
  {
    keys: ["Esc"],
    icon: <X size={16} />,
    action: "Close Popup",
  },
];

export default function KeyboardShortcuts() {
  return (
    <div className={s.card}>

      <div className={s.header}>
        <Keyboard size={18} />
        <span>Keyboard Shortcuts</span>
      </div>

      <div className={s.list}>

        {shortcuts.map((item) => (

          <div
            key={item.action}
            className={s.row}
          >

            <div className={s.keys}>

              {item.keys.map((key) => (

                <span
                  key={key}
                  className={s.key}
                >
                  {key}
                </span>

              ))}

            </div>

            <div className={s.action}>

              {item.icon}

              <span>{item.action}</span>

            </div>

          </div>

        ))}

      </div>

      <div className={s.tip}>
           <Lightbulb 
      size={18} 
      color="#facc15" 
      fill="#facc15" 
      style={{ filter: 'drop-shadow(0 0 12px #fae281)' }} 
    /> Work faster using keyboard shortcuts.
      </div>

    </div>
  );
}