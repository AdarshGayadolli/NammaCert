import { useEffect, useState } from "react";
import { X, Star, MessageSquareText, Send } from "lucide-react";
import api from "../../src/services/api";
import { toast } from "./Toast";
import "./SurveyModal.css";

// Course feedback pop-up.
// Question types from the backend: rating (1-5 stars), single_choice, multi_choice, text.
// After a successful submit the course is completed and the certificate can be downloaded.

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

const getQuestionId = (question, index) =>
  question.questionId || question._id || question.id || String(index);

const questionTypeOf = (question) => {
  if (question.type) return question.type;
  const options = question.options || question.choices || [];
  return options.length > 0 ? "single_choice" : "text";
};

const isAnswered = (value) =>
  Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && String(value).trim() !== "";

export default function SurveyModal({
  open,
  courseId,
  course,
  onClose,
  onSurveyCompleted,
}) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [survey, setSurvey] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [missing, setMissing] = useState([]);
  const [error, setError] = useState("");
  const [hoverRating, setHoverRating] = useState({});

  useEffect(() => {
    if (open && courseId) {
      fetchSurvey();
    }
  }, [open, courseId]);

  // Esc closes the pop-up
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  const fetchSurvey = async () => {
    try {
      setLoading(true);
      setError("");
      setQuestions([]);
      setAnswers({});
      setMissing([]);

      const response = await api.get(`/student/courses/${courseId}/survey`);
      const data = response.data.data || response.data;

      setSurvey(data);
      setQuestions(data.questions || data.surveyQuestions || data.data || []);
    } catch (err) {
      console.error(err);

      // Survey already completed
      if (err.response?.status === 409) {
        toast.info("You have already submitted feedback for this course.");
        if (onSurveyCompleted) onSurveyCompleted(courseId);
        onClose();
        return;
      }

      setError(err?.response?.data?.message || "Unable to load the feedback form.");
    } finally {
      setLoading(false);
    }
  };

  const setAnswer = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setMissing((prev) => prev.filter((id) => id !== questionId));
  };

  const toggleMulti = (questionId, option) => {
    const current = Array.isArray(answers[questionId]) ? answers[questionId] : [];
    setAnswer(
      questionId,
      current.includes(option) ? current.filter((o) => o !== option) : [...current, option]
    );
  };

  const handleSubmit = async () => {
    // required questions must be answered (optional ones may stay empty)
    const notAnswered = questions
      .map((q, i) => ({ q, id: getQuestionId(q, i) }))
      .filter(({ q, id }) => q.required !== false && !isAnswered(answers[id]))
      .map(({ id }) => id);

    if (notAnswered.length > 0) {
      setMissing(notAnswered);
      toast.error(
        notAnswered.length === 1
          ? "Please answer the highlighted question."
          : `Please answer the ${notAnswered.length} highlighted questions.`
      );
      const first = document.getElementById(`survey-q-${notAnswered[0]}`);
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = {
      answers: questions
        .map((question, index) => {
          const questionId = getQuestionId(question, index);
          const value = answers[questionId];
          return isAnswered(value)
            ? { questionId, answer: typeof value === "string" ? value.trim() : value }
            : null;
        })
        .filter(Boolean),
    };

    try {
      setSubmitting(true);
      await api.post(`/student/courses/${courseId}/survey`, payload);

      toast.success(
        "Thank you! Your feedback is submitted. Your certificate is now ready in Finished Courses."
      );
      if (onSurveyCompleted) onSurveyCompleted(courseId);
      onClose();
    } catch (err) {
      console.error("Survey submit error:", err);

      if (err.response?.status === 409) {
        toast.info("You have already submitted feedback for this course.");
        if (onSurveyCompleted) onSurveyCompleted(courseId);
        onClose();
        return;
      }

      const data = err.response?.data;
      toast.error(
        Array.isArray(data?.errors) && data.errors.length
          ? data.errors.join(" | ")
          : data?.message || "Failed to submit feedback. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const answeredCount = questions.filter((q, i) => isAnswered(answers[getQuestionId(q, i)])).length;

  return (
    <div
      className="survey-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="survey-modal" role="dialog" aria-modal="true" aria-labelledby="survey-title">
        {/* HEADER */}
        <div className="survey-header">
          <div className="survey-header-icon">
            <MessageSquareText size={20} />
          </div>
          <div className="survey-header-text">
            <h2 id="survey-title">Course Feedback</h2>
            <p>
              {course?.title || survey?.title || "Course"}
              <span> · {courseId}</span>
            </p>
          </div>
          <button
            type="button"
            className="survey-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="survey-body">
          {loading && (
            <div className="survey-state">
              <span className="survey-spinner" />
              Loading feedback form...
            </div>
          )}

          {!loading && error && (
            <div className="survey-state survey-state-error">
              <p>{error}</p>
              <button type="button" className="survey-btn survey-btn-light" onClick={fetchSurvey}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && questions.length === 0 && (
            <div className="survey-state">No feedback questions for this course yet.</div>
          )}

          {!loading && !error && questions.length > 0 && (
            <>
              <p className="survey-intro">
                Your feedback helps us improve. Questions marked
                <span className="survey-required"> *</span> are required.
              </p>

              {questions.map((question, index) => {
                const questionId = getQuestionId(question, index);
                const type = questionTypeOf(question);
                const text = question.text || question.question || question.title || `Question ${index + 1}`;
                const options = question.options || question.choices || [];
                const value = answers[questionId];
                const isMissing = missing.includes(questionId);
                const hovered = hoverRating[questionId] || 0;

                return (
                  <div
                    id={`survey-q-${questionId}`}
                    className={`survey-question ${isMissing ? "survey-question-missing" : ""}`}
                    key={questionId}
                  >
                    <p className="survey-question-title">
                      <span className="survey-question-no">{index + 1}</span>
                      {text}
                      {question.required !== false && <span className="survey-required"> *</span>}
                    </p>

                    {type === "rating" && (
                      <div className="survey-stars" onMouseLeave={() => setHoverRating((h) => ({ ...h, [questionId]: 0 }))}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`survey-star ${(hovered || value) >= n ? "survey-star-on" : ""}`}
                            onClick={() => setAnswer(questionId, n)}
                            onMouseEnter={() => setHoverRating((h) => ({ ...h, [questionId]: n }))}
                            aria-label={`${n} star${n > 1 ? "s" : ""}`}
                          >
                            <Star size={28} />
                          </button>
                        ))}
                        <span className="survey-star-label">
                          {RATING_LABELS[hovered || value || 0] || "Tap a star"}
                        </span>
                      </div>
                    )}

                    {type === "single_choice" && (
                      <div className="survey-options">
                        {options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={`survey-option ${value === option ? "survey-option-on" : ""}`}
                            onClick={() => setAnswer(questionId, option)}
                          >
                            <span className="survey-dot" />
                            {option}
                          </button>
                        ))}
                      </div>
                    )}

                    {type === "multi_choice" && (
                      <div className="survey-options">
                        {options.map((option) => {
                          const on = Array.isArray(value) && value.includes(option);
                          return (
                            <button
                              key={option}
                              type="button"
                              className={`survey-option ${on ? "survey-option-on" : ""}`}
                              onClick={() => toggleMulti(questionId, option)}
                            >
                              <span className="survey-check" />
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {type === "text" && (
                      <textarea
                        className="survey-textarea"
                        rows={3}
                        maxLength={1000}
                        placeholder={question.required === false ? "Optional - write your comments" : "Write your answer"}
                        value={value || ""}
                        onChange={(e) => setAnswer(questionId, e.target.value)}
                      />
                    )}

                    {isMissing && <p className="survey-missing-text">Please answer this question.</p>}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className="survey-footer">
          {!loading && !error && questions.length > 0 && (
            <span className="survey-progress">
              {answeredCount} of {questions.length} answered
            </span>
          )}
          <button type="button" className="survey-btn survey-btn-light" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          {!loading && !error && questions.length > 0 && (
            <button type="button" className="survey-btn" onClick={handleSubmit} disabled={submitting}>
              <Send size={15} />
              {submitting ? "Submitting..." : "Submit Feedback"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}