import { useEffect, useState } from "react";
import api from "../../src/services/api";
import "./Mechanical_Certificate.css";
import medinilogo from "../../src/assets/landingpageimages/medini_new_logo.png";
import faceArt from "../../src/assets/certificate/allcert.jpeg";
import signImg from "../../src/assets/certificate/sign.jpeg";
import { buildCertFromCourse, formatIssueDate } from "../../src/utils/certificateData";

// The QR, partner logo and seal are looked up in src/assets/certificate/ first,
// then in public/certificate/. A missing picture never breaks the build.
const certImages = import.meta.glob(
  "../../src/assets/certificate/{SKILLCERTVERIFY,skillcertverify,partner,certstamp}.png",
  { eager: true, import: "default" }
);

const pickImage = (...names) => {
  for (const name of names) {
    const found = certImages[`../../src/assets/certificate/${name}.png`];
    if (found) return found;
  }
  return `/certificate/${names[0]}.png`;
};

export default function Mechanical_Certificate({ courseId, course, autoPrint = true }) {
  const [loading, setLoading] = useState(!course);
  const [error, setError] = useState("");
  const [cert, setCert] = useState(null);

  useEffect(() => {
    if (course) {
      // We already have the course data (passed from FinishedCourse) —
      // build the certificate straight from it, no extra API call needed.
      setCert(buildCertFromCourse(course));
      setLoading(false);
      return;
    }

    if (courseId) {
      fetchCertificate();
    }
  }, [courseId, course]);

  const fetchCertificate = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/student/courses/${courseId}/certificate`
      );

      console.log("Certificate Response:", response.data);

      const data = response.data.data || response.data;

      setCert(data);
    } catch (err) {
      console.error("Failed to fetch certificate:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load certificate."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Auto-trigger the download once the certificate is rendered, so the
  // student only has to click "Download" once from the course list.
  useEffect(() => {
    if (autoPrint && !loading && !error && cert) {
      const timer = setTimeout(() => {
        window.print();
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [loading, error, cert]);

  if (loading) {
    return <p style={{ padding: "30px", color: "#666" }}>Loading certificate...</p>;
  }

  if (error) {
    return <p style={{ padding: "30px", color: "#b42318" }}>{error}</p>;
  }

  if (!cert) {
    return null;
  }

  const studentName = cert.studentName || cert.name || "";
  const department = cert.department || "";
  const college = cert.college || cert.collegeName || "";
  const usn = cert.usn || cert.aidNumber || cert.usnOrAid || "";
  const courseName = cert.courseName || cert.course?.title || "";
  const duration = cert.duration || "";
  const certificationNumber = cert.certificationNumber || cert.certNumber || "";
  const issuedDate = formatIssueDate(cert.issuedDate);

  const signatoryName = cert.signatoryName || "Pradeep Kallur";
  const signatoryTitle = cert.signatoryTitle || "Managing Director";
  const signatoryCompany = cert.signatoryCompany || "Medini Technologies";

  const Line = ({ value }) => (
    <span className="mechanical-cert-line">{value || "\u00A0"}</span>
  );

  // If a picture is not found, it is simply hidden.
  const qrImg = pickImage("SKILLCERTVERIFY", "skillcertverify");
  const partnerImg = cert.partnerLogo || pickImage("partner");
  const stampImg = pickImage("certstamp");
  const hideImage = (e) => {
    e.currentTarget.style.display = "none";
  };
  const hideParent = (e) => {
    e.currentTarget.parentElement.style.display = "none";
  };

  return (
    <div className="mechanical-cert-page-wrapper">
      <button className="mechanical-cert-download-btn no-print" onClick={handlePrint}>
        Download Certificate
      </button>

      <div className="mechanical-cert-container">
        {/* Left panel */}
        <div className="mechanical-cert-left">
          <img src={faceArt} alt="" className="mechanical-cert-face-art" />

          <img
            src={medinilogo}
            alt="Medini Technologies"
            className="mechanical-cert-logo"
          />

          <div className="mechanical-cert-qr">
              <img src={qrImg} alt="Verify this certificate" className="mechanical-cert-qr-img" onError={hideParent} />
              <span className="mechanical-cert-qr-url">https://skillcertverify.com</span>
            </div>

          <p className="mechanical-cert-footnote">
            Medini and Medini logo are the registered trademarks or trademarks
            of Medini, Inc., and/or its subsidiaries in India and/or other
            country. All other brand names or trademarks belong to their
            respective holders. Medini reserves the rights to alter the
            product and services offerings, specifications &amp; pricing at
            anytime without notice, and is not responsible for typographical
            or geographical errors that may appear in this document. The
            course content holds Medini's copyright.
          </p>
        </div>

        {/* Right panel */}
        <div className="mechanical-cert-right">
          <div className="mechanical-cert-banner">
            <h1 className="mechanical-cert-title">Certificate</h1>
          </div>

          <h2 className="mechanical-cert-subtitle">
            <span className="mechanical-cert-subtitle-spacer" aria-hidden="true">
              Certificate
            </span>
            of Completion
          </h2>

          <div className="mechanical-cert-body">
            <p className="mechanical-cert-tpl">
              This is to certify that Mr./Miss. <Line value={studentName} />,
            </p>

            <p className="mechanical-cert-tpl">
              from the department of “<Line value={department} />”
            </p>

            <p className="mechanical-cert-tpl">
              from <Line value={college} />, bearing USN.: <Line value={usn} />.
            </p>

            <p className="mechanical-cert-tpl">
              Has successfully completed the training program on{" "}
              <Line value={courseName} />.
            </p>

            <p className="mechanical-cert-tpl mechanical-cert-tpl-gap">
              The candidate has successfully fulfilled the requirements of the
              programme through {duration ? `${duration} of ` : ""}dedicated
              training and hands-on learning, demonstrating a commitment to
              skill development and practical excellence.
            </p>

            <p className="mechanical-cert-tpl mechanical-cert-tpl-gap">
              We appreciate the participant dedication, commitment &amp;
              successful completion of the program. We wish him/her success in
              his/her future endeavours.
            </p>

            <p className="mechanical-cert-tpl mechanical-cert-meta">
              Certification Number: <Line value={certificationNumber} /> | Issued
              on : {issuedDate}
            </p>
          </div>

          <div className="mechanical-cert-footer">
            <div className="mechanical-cert-partner">
              <img
                  src={partnerImg}
                  alt="Strategic Academic Partner"
                  className="mechanical-cert-partner-img"
                  onError={hideImage}
                />
              <span className="mechanical-cert-partner-label">Strategic Academic Partner</span>
            </div>

            <div className="mechanical-cert-signblock">
              <div className="mechanical-cert-sign-art">
                <img src={signImg} alt={signatoryName} className="mechanical-cert-sign-img" />
                <img src={stampImg} alt="" className="mechanical-cert-stamp" onError={hideImage} />
              </div>
              <p className="mechanical-cert-signatory-name">{signatoryName}</p>
              <p className="mechanical-cert-signatory-line">{signatoryTitle}</p>
              <p className="mechanical-cert-signatory-line mechanical-cert-signatory-company">{signatoryCompany}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}