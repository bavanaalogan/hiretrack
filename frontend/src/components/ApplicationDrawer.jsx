import { useEffect, useState } from 'react';
import { api } from '../api.js';

function ScoreBar({ label, value }) {
  return (
    <div className="score-row">
      <span className="score-label">{label}</span>
      <div className="score-track"><div className="score-fill" style={{ width: `${value}%` }} /></div>
      <span className="score-val">{value}</span>
    </div>
  );
}

function EmailDraft({ draft }) {
  const [copied, setCopied] = useState(false);
  if (!draft) return null;
  const copy = () => {
    navigator.clipboard?.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="draft">
      <div className="draft-head">
        <strong>Email draft for candidate</strong>
        <button className="link-btn" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <div className="mono" style={{ marginBottom: 6 }}>Subject: {draft.subject}</div>
      <pre className="draft-body">{draft.body}</pre>
    </div>
  );
}

function ScheduleInterview({ appId, onScheduled }) {
  const [users, setUsers] = useState([]);
  const [interviewerId, setInterviewerId] = useState('');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { api.get('/users').then(setUsers).catch(() => {}); }, []);

  const schedule = async () => {
    setError('');
    try {
      const res = await api.post(`/applications/${appId}/interviews`, {
        interviewerId,
        scheduledAt: new Date(when).toISOString(),
      });
      onScheduled(res.emailDraft);
      setInterviewerId('');
      setWhen('');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="inset">
      <strong>Schedule an interview</strong>
      {error && <div className="error" style={{ marginTop: 8 }}>{error}</div>}
      <div className="field" style={{ marginTop: 10 }}>
        <label>Interviewer</label>
        <select value={interviewerId} onChange={(e) => setInterviewerId(e.target.value)}>
          <option value="">Select…</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
        </select>
      </div>
      <div className="field">
        <label>Date & time</label>
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </div>
      <button className="btn btn-primary" disabled={!interviewerId || !when} onClick={schedule}>Assign interview</button>
    </div>
  );
}

function ScorecardForm({ interviewId, onSubmitted }) {
  const [score, setScore] = useState(70);
  const [rec, setRec] = useState('YES');
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    try {
      const res = await api.post(`/interviews/${interviewId}/scorecard`, {
        overallScore: Number(score),
        recommendation: rec,
        comments,
      });
      onSubmitted(res);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="inset">
      <strong>Submit feedback</strong>
      {error && <div className="error" style={{ marginTop: 8 }}>{error}</div>}
      <div className="field" style={{ marginTop: 10 }}>
        <label>Overall score (0–100): {score}</label>
        <input type="range" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} />
      </div>
      <div className="field">
        <label>Recommendation</label>
        <select value={rec} onChange={(e) => setRec(e.target.value)}>
          <option value="STRONG_YES">Strong yes</option>
          <option value="YES">Yes</option>
          <option value="NO">No</option>
          <option value="STRONG_NO">Strong no</option>
        </select>
      </div>
      <div className="field">
        <label>Comments</label>
        <textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} />
      </div>
      <button className="btn btn-primary" onClick={submit}>Save feedback</button>
    </div>
  );
}

export default function ApplicationDrawer({ applicationId, onClose, onChanged }) {
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);
  const [decision, setDecision] = useState(null);

  const load = () => api.get(`/applications/${applicationId}`).then(setApp).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [applicationId]);

  const b = app?.matchBreakdown;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        {error && <div className="error">{error}</div>}
        {!app ? (
          <div className="empty">Loading…</div>
        ) : (
          <>
            <div className="drawer-head">
              <div>
                <h2>{app.candidate.name}</h2>
                <div className="subtle">{app.candidate.email} · {app.job.title}</div>
              </div>
              <button className="btn btn-ghost" onClick={onClose}>Close</button>
            </div>

            <div className="drawer-section">
              <div className="section-title">
                Match score
                {app.matchScore != null && (
                  <span className={`score-pill ${app.matchScore >= 70 ? 'good' : app.matchScore >= 50 ? 'mid' : 'low'}`}>
                    {app.matchScore}/100
                  </span>
                )}
                {app.flaggedForReview && <span className="badge on_hold" style={{ marginLeft: 8 }}>Flagged for review</span>}
              </div>
              {b ? (
                <div style={{ marginTop: 10 }}>
                  <ScoreBar label="Skill coverage" value={b.skillCoverage} />
                  <ScoreBar label="JD similarity" value={b.similarity} />
                  <ScoreBar label="Experience" value={b.experienceMatch} />
                  <div style={{ marginTop: 10, fontSize: 13 }}>
                    <div><span className="subtle">Matched:</span> {b.matchedSkills?.join(', ') || '—'}</div>
                    <div><span className="subtle">Missing:</span> {b.missingSkills?.join(', ') || '—'}</div>
                    <div className="subtle" style={{ marginTop: 4 }}>Detected experience: {b.yearsDetected} yrs</div>
                  </div>
                </div>
              ) : (
                <p className="subtle" style={{ marginTop: 8 }}>No resume scored for this application.</p>
              )}
            </div>

            <div className="drawer-section">
              <div className="section-title">Interviews</div>
              {app.interviews.length === 0 && <p className="subtle">No interviews scheduled.</p>}
              {app.interviews.map((iv) => (
                <div key={iv.id} className="iv-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>Round {iv.round} · {iv.interviewer.name}</strong>
                    <span className="badge">{iv.status.toLowerCase()}</span>
                  </div>
                  <div className="subtle">{new Date(iv.scheduledAt).toLocaleString()}</div>
                  {iv.scorecard ? (
                    <div style={{ marginTop: 8, fontSize: 13 }}>
                      <span className="score-pill good">{iv.scorecard.overallScore}/100</span>{' '}
                      {iv.scorecard.recommendation.replace('_', ' ').toLowerCase()}
                      {iv.scorecard.comments && <div className="subtle" style={{ marginTop: 4 }}>{iv.scorecard.comments}</div>}
                    </div>
                  ) : (
                    <ScorecardForm
                      interviewId={iv.id}
                      onSubmitted={(res) => { setDecision(res.decision); load(); onChanged?.(); }}
                    />
                  )}
                </div>
              ))}
              {decision && (
                <div className={`decision ${decision.shortlisted ? 'good' : 'low'}`}>
                  Round {decision.round} average {decision.average}/{decision.threshold} —{' '}
                  {decision.shortlisted ? 'meets the shortlist threshold.' : 'below the shortlist threshold.'}
                </div>
              )}
              <ScheduleInterview appId={app.id} onScheduled={(d) => { setDraft(d); load(); onChanged?.(); }} />
            </div>

            <EmailDraft draft={draft} />

            <div className="drawer-section">
              <div className="section-title">Activity</div>
              {app.activityLogs.map((log) => (
                <div key={log.id} className="activity-row">
                  <span>{log.action.replace(/_/g, ' ').toLowerCase()}{log.toStage ? ` → ${log.toStage.toLowerCase()}` : ''}</span>
                  <span className="mono">{new Date(log.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
