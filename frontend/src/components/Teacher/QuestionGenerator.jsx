import React, { useState } from 'react';
import { generateQuestionsAI } from '../../api';
import s from './QuestionGenerator.module.css';

const DIFFS = ['beginner','intermediate','advanced'];
const TYPES = ['general','technical','aptitude','science','mathematics','language','history'];

const QuestionGenerator = ({ onAdd }) => {
    const [topic,  setTopic]   = useState('');
    const [count,  setCount]   = useState(5);
    const [diff,   setDiff]    = useState('intermediate');
    const [type,   setType]    = useState('general');
    const [loading,setLoading] = useState(false);
    const [err,    setErr]     = useState('');
    const [qs,     setQs]      = useState([]);
    const [copied, setCopied]  = useState(false);

    const generate = async () => {
        if (!topic.trim() || topic.trim().length < 3) { setErr('Enter a topic (min 3 chars).'); return; }
        setErr(''); setLoading(true); setQs([]);
        try {
            const r = await generateQuestionsAI({ topic: topic.trim(), count, difficulty: diff, examType: type });
            setQs(r.data.questions);
        } catch(e) { setErr(e.response?.data?.message || 'Generation failed. Check GEMINI_API_KEY in backend .env'); }
        finally { setLoading(false); }
    };

    const copy = () => {
        const txt = qs.map((q,i)=>
            `Q${i+1}: ${q.question_text}\nA) ${q.option_a}\nB) ${q.option_b}\nC) ${q.option_c}\nD) ${q.option_d}\nAnswer: ${q.correct_option.toUpperCase()}\n`
        ).join('\n');
        navigator.clipboard.writeText(txt).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); });
    };

    return (
        <div className={s.page}>
            <h2 className={s.h1}>🤖 AI Question Generator</h2>
            <p className={s.sub}></p>

            <div className={s.card}>
                {err && <div className={s.err}>{err}</div>}
                <div className={s.g2}>
                    <div className={`${s.grp} ${s.full}`}>
                        <label className={s.lbl}>Topic *</label>
                        <input className={s.inp} value={topic} onChange={e=>setTopic(e.target.value)}
                            placeholder="e.g., Photosynthesis, Python Lists, World War 2..."
                            onKeyDown={e=>e.key==='Enter'&&generate()} />
                    </div>
                    <div className={s.grp}><label className={s.lbl}>No. of Questions</label>
                        <input type="number" min="1" max="20" className={s.inp} value={count}
                            onChange={e=>setCount(Math.min(20,Math.max(1,parseInt(e.target.value)||5)))} /></div>
                    <div className={s.grp}><label className={s.lbl}>Difficulty</label>
                        <select className={s.sel} value={diff} onChange={e=>setDiff(e.target.value)}>
                            {DIFFS.map(d=><option key={d} value={d}>{d.charAt(0).toUpperCase()+d.slice(1)}</option>)}
                        </select></div>
                    <div className={s.grp}><label className={s.lbl}>Exam Type</label>
                        <select className={s.sel} value={type} onChange={e=>setType(e.target.value)}>
                            {TYPES.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
                        </select></div>
                </div>
                <button className={s.genBtn} onClick={generate} disabled={loading}>
                    {loading?<><span className={s.spin}/>Generating with AI...</>:'✨ Generate Questions'}
                </button>
                {!loading&&qs.length===0&&<div className={s.tip}>💡 Tip: Be specific — "Binary Search Trees in Data Structures" beats "DSA"</div>}
            </div>

            {qs.length > 0 && (
                <div className={s.card}>
                    <div className={s.rHdr}>
                        <div><div className={s.rTitle}>Generated Questions</div>
                            <div className={s.rMeta}>{qs.length} questions · {topic} · {diff}</div></div>
                        <div className={s.btns}>
                            {onAdd&&<button onClick={()=>{onAdd(qs);alert(`✅ ${qs.length} questions added!`);}} className={s.addBtn}>+ Add All to Exam</button>}
                            <button onClick={copy} className={s.cpyBtn}>{copied?'✅ Copied!':'📋 Copy All'}</button>
                        </div>
                    </div>
                    {qs.map((q,i)=>(
                        <div key={i} className={s.qCard}>
                            <div className={s.qNum}>Q{i+1} · {q.marks} mark{q.marks!==1?'s':''}</div>
                            <div className={s.qText}>{q.question_text}</div>
                            <div className={s.opts}>
                                {['a','b','c','d'].map(o=>(
                                    <div key={o} className={`${s.opt} ${q.correct_option===o?s.optOk:''}`}>
                                        <span className={s.optKey}>{o.toUpperCase()}.</span>
                                        <span>{q[`option_${o}`]}</span>
                                        {q.correct_option===o&&<span className={s.cor}>✓</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
export default QuestionGenerator;
