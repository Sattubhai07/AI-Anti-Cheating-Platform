import React, { useEffect, useState, useRef } from 'react';
import s from './Watermark.module.css';
const gen = () => Array.from({length:6}, () => ({
  top:`${Math.random()*80}%`, left:`${Math.random()*72}%`,
  opacity:(Math.random()*0.04+0.03).toFixed(3)
}));
const Watermark = ({ email }) => {
    const [pos, setPos] = useState(gen);
    const t = useRef(null);
    useEffect(() => {
        setPos(gen());
        t.current = setInterval(() => setPos(gen()), 18000);
        return () => clearInterval(t.current);
    }, []);
    if (!email) return null;
    const label = `${email} • CONFIDENTIAL`;
    return (
        <div className={s.layer} aria-hidden="true">
            {pos.map((p,i) => (
                <div key={i} className={s.text} style={{top:p.top,left:p.left,opacity:p.opacity}}>
                    {label}
                </div>
            ))}
        </div>
    );
};
export default Watermark;
