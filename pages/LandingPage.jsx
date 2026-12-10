import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Users,
  ClipboardCheck,
  Award,
  FileSpreadsheet,
  BarChart3,
  GraduationCap,
  ShoppingBag,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./LandingPage.css";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Course setup",
    text: "Create courses with type, trainer, level, duration and dates in one form.",
  },
  {
    icon: Users,
    title: "Student enrollment",
    text: "Enroll a whole batch at once by uploading a simple Excel sheet.",
  },
  {
    icon: ClipboardCheck,
    title: "Feedback surveys",
    text: "Students rate each course, and trainers' results are gathered for review.",
  },
  {
    icon: Award,
    title: "Certificates",
    text: "Completion certificates are generated and ready to download as PDF.",
  },
];

const STEPS = [
  {
    icon: BookOpen,
    title: "Create the course",
    text: "The admin adds the course, assigns a trainer and sets the schedule.",
  },
  {
    icon: FileSpreadsheet,
    title: "Enroll students",
    text: "Upload the students' Excel sheet to add the whole batch.",
  },
  {
    icon: ClipboardCheck,
    title: "Collect feedback",
    text: "Students complete the course survey from their dashboard.",
  },
  {
    icon: Award,
    title: "Issue certificates",
    text: "Certificates become available to students and admins as PDF.",
  },
];

export default function LandingPage() {
  // Sections fade in as they scroll into view
  useEffect(() => {
    const items = document.querySelectorAll(".lp-reveal");

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar />

      <div className="lp" id="home">
        {/* ================= HERO ================= */}
        <section className="lp-hero">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy">
              <span className="lp-eyebrow">NammaCert by Medini Technologies</span>

              <h1 className="lp-hero-title">
                Training and certificates,
                <br />
                <span>managed in one place.</span>
              </h1>

              <p className="lp-hero-text">
                Plan courses, enroll students, collect feedback and issue
                completion certificates through one simple, connected
                workflow.
              </p>

              <div className="lp-hero-actions">
                <Link to="/login" className="lp-btn lp-btn-primary">
                  Login to your account
                  <ArrowRight size={16} />
                </Link>
                <a href="#how-it-works" className="lp-btn lp-btn-ghost">
                  See how it works
                </a>
              </div>

              <ul className="lp-hero-points">
                <li><CheckCircle2 size={15} /> Academic &amp; retail courses</li>
                <li><CheckCircle2 size={15} /> Excel student upload</li>
                <li><CheckCircle2 size={15} /> PDF certificates</li>
              </ul>
            </div>

            {/* Product preview (built with HTML/CSS) */}
            <div className="lp-hero-visual" aria-hidden="true">
              <div className="lp-preview">
                <div className="lp-preview-head">
                  <span className="lp-dot" />
                  <span className="lp-dot" />
                  <span className="lp-dot" />
                  <span className="lp-preview-label">Course overview</span>
                </div>

                <div className="lp-preview-body">
                  <div className="lp-preview-course">
                    <div className="lp-preview-icon">
                      <GraduationCap size={20} />
                    </div>
                    <div>
                      <strong>Python Programming</strong>
                      <span>Academic · Intermediate · 48 Hours</span>
                    </div>
                  </div>

                  <div className="lp-preview-rows">
                    <div className="lp-preview-row">
                      <span>Students enrolled</span>
                      <b>Excel upload</b>
                    </div>
                    <div className="lp-preview-row">
                      <span>Feedback survey</span>
                      <b className="lp-tag lp-tag-blue">Collected</b>
                    </div>
                    <div className="lp-preview-row">
                      <span>Certificates</span>
                      <b className="lp-tag lp-tag-green">Ready</b>
                    </div>
                  </div>

                  <div className="lp-preview-progress">
                    <div className="lp-preview-progress-top">
                      <span>Course progress</span>
                      <span>Completed</span>
                    </div>
                    <div className="lp-bar"><i /></div>
                  </div>
                </div>
              </div>

              <div className="lp-float lp-float-cert">
                <Award size={18} />
                <div>
                  <strong>Certificate of Completion</strong>
                  <span>Download as PDF</span>
                </div>
              </div>

              <div className="lp-float lp-float-survey">
                <BarChart3 size={18} />
                <div>
                  <strong>Trainer report</strong>
                  <span>Ratings &amp; feedback</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURES ================= */}
        <section className="lp-section" id="platform">
          <div className="lp-container">
            <div className="lp-section-head lp-reveal">
              <span className="lp-kicker">What the platform does</span>
              <h2>Everything a training program needs</h2>
              <p>
                From the first course detail to the final certificate, every
                step is handled in the same system.
              </p>
            </div>

            <div className="lp-features">
              {FEATURES.map(({ icon: Icon, title, text }, i) => (
                <article
                  key={title}
                  className="lp-feature lp-reveal"
                  style={{ transitionDelay: `${i * 80}ms` }}
                >
                  <div className="lp-feature-icon">
                    <Icon size={20} />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================= HOW IT WORKS ================= */}
        <section className="lp-section lp-section-tinted" id="how-it-works">
          <div className="lp-container">
            <div className="lp-section-head lp-reveal">
              <span className="lp-kicker">How it works</span>
              <h2>Four steps from course to certificate</h2>
            </div>

            <ol className="lp-steps">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li
                  key={title}
                  className="lp-step lp-reveal"
                  style={{ transitionDelay: `${i * 100}ms` }}
                >
                  <div className="lp-step-top">
                    <span className="lp-step-number">{String(i + 1).padStart(2, "0")}</span>
                    <div className="lp-step-icon">
                      <Icon size={18} />
                    </div>
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ================= COURSE FORMATS ================= */}
        <section className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head lp-reveal">
              <span className="lp-kicker">Course formats</span>
              <h2>Built for academic and retail training</h2>
            </div>

            <div className="lp-formats">
              <article className="lp-format lp-reveal">
                <div className="lp-format-icon">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3>Academic courses</h3>
                  <p>
                    For colleges and institutes. Record the institute, trainer,
                    level, duration and schedule; the certificate prints the
                    student's department, college and USN.
                  </p>
                </div>
              </article>

              <article
                className="lp-format lp-reveal"
                style={{ transitionDelay: "100ms" }}
              >
                <div className="lp-format-icon lp-format-icon-alt">
                  <ShoppingBag size={22} />
                </div>
                <div>
                  <h3>Retail courses</h3>
                  <p>
                    For product-focused training. Link the course to the
                    product along with its trainer, level and duration.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ================= ABOUT ================= */}
        <section className="lp-section lp-section-tinted" id="about">
          <div className="lp-container lp-about">
            <div className="lp-about-copy lp-reveal">
              <span className="lp-kicker">About NammaCert</span>
              <h2>Less time coordinating, more time learning</h2>
              <p>
                NammaCert is Medini Technologies' platform for organizing
                training from course setup through completion. Course details,
                student enrollment, learner feedback and certificates live in
                one connected workflow.
              </p>
              <p>
                Whether a program is academic or product-focused, NammaCert
                keeps the important information easy to manage and the
                learning journey easy to follow.
              </p>
            </div>

            <div className="lp-about-roles">
              <div className="lp-role lp-reveal">
                <div className="lp-role-head">
                  <ShieldCheck size={18} />
                  <h3>For administrators</h3>
                </div>
                <ul>
                  <li>Create courses and add trainers</li>
                  <li>Enroll students from an Excel sheet</li>
                  <li>Review trainer feedback and ratings</li>
                  <li>Download certificates in bulk</li>
                </ul>
              </div>

              <div
                className="lp-role lp-reveal"
                style={{ transitionDelay: "100ms" }}
              >
                <div className="lp-role-head">
                  <GraduationCap size={18} />
                  <h3>For students</h3>
                </div>
                <ul>
                  <li>See assigned courses in one place</li>
                  <li>Give feedback on each course</li>
                  <li>Download completion certificates</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
        <section className="lp-cta-wrap">
          <div className="lp-container">
            <div className="lp-cta lp-reveal">
              <div>
                <h2>Ready to get started?</h2>
                <p>Sign in to manage your courses or view your certificates.</p>
              </div>
              <Link to="/login" className="lp-btn lp-btn-light">
                Login
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= FOOTER ================= */}
        <footer className="lp-footer">
          <div className="lp-container lp-footer-inner">
            <span>© {new Date().getFullYear()} Medini Technologies · NammaCert</span>
            <nav>
              <a href="#home">Home</a>
              <a href="#about">About</a>
              <Link to="/login">Login</Link>
            </nav>
          </div>
        </footer>
      </div>
    </>
  );
}