import React, { useState } from "react";
import { QrCode, CheckCircle2, Copy, X } from "lucide-react";
import apiClient from "../apis/apiClient";

interface KHQRModalProps {
  orderId: number | string;
  orderNumber: string;
  totalAmount: number;
  onPaymentSuccess: () => void;
  onClose: () => void;
}

/**
 * KHQR BAKONG / ABA SCAN PAYMENT MODAL COMPONENT
 * ===============================================
 * Renders an interactive Cambodian KHQR scan frame with ABA/Bakong branding,
 * total amount calculation in USD, and automatic payment confirmation.
 */
export const KHQRModal: React.FC<KHQRModalProps> = ({
  orderId,
  orderNumber,
  totalAmount,
  onPaymentSuccess,
  onClose,
}) => {
  const [verifying, setVerifying] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmError, setConfirmError] = useState<string>("");
  const [qrFailed, setQrFailed] = useState<boolean>(false);

  const dummyKhqrRef = `KHQR-ABA-${orderNumber}-${Date.now().toString().slice(-6)}`;

  const handleCopyRef = () => {
    navigator.clipboard.writeText(dummyKhqrRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmPayment = async () => {
    setVerifying(true);
    setConfirmError("");
    try {
      // The server records this as a payment claim and an admin confirms receipt.
      // The amount is taken from the order on the server, so it is not sent from here.
      await apiClient.post("/payments", {
        order_id: orderId,
        payment_method_code: "khqr",
      });
      onPaymentSuccess();
    } catch (err: any) {
      setConfirmError(
        err?.response?.data?.message ||
          "We could not submit your payment. Check your connection and try again."
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      style={{ backgroundColor: "rgba(0, 0, 0, 0.75)", backdropFilter: "blur(6px)" }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: "440px" }}>
        <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
          {/* KHQR Red Header Banner */}
          <div
            className="p-3 text-white d-flex justify-content-between align-items-center"
            style={{ backgroundColor: "#E61938" }}
          >
            <div className="d-flex align-items-center gap-2">
              <QrCode size={24} />
              <span className="fw-bold fs-5 tracking-wide">KHQR BAKONG PAYMENT</span>
            </div>
            <button
              onClick={onClose}
              className="btn btn-sm btn-link text-white text-decoration-none p-0"
              aria-label="Close"
            >
              <X size={22} />
            </button>
          </div>

          {/* Body */}
          <div className="modal-body p-4 text-center bg-white">
            <div className="small text-muted fw-bold mb-1 text-uppercase">Scan to Pay with Any Bank App</div>
            <div className="fs-2 fw-extrabold text-danger mb-3" style={{ color: "#E61938" }}>
              ${Number(totalAmount).toFixed(2)}
            </div>

            {/* Real Uploaded KHQR Frame */}
            <div className="p-2 border border-2 border-danger rounded-4 bg-white d-inline-block shadow-sm mb-3 position-relative">
              {qrFailed ? (
                <div className="alert alert-warning small mb-0" style={{ width: "240px" }} role="alert">
                  The KHQR code could not be loaded. Please do not pay yet; refresh or contact the store.
                </div>
              ) : (
                <img
                  decoding="async"
                  src="/Image/my_khqr.jpg"
                  onError={() => setQrFailed(true)}
                  alt="Bakong KHQR Code"
                  className="img-fluid rounded-3"
                  style={{ width: "240px", height: "auto", maxHeight: "300px", objectFit: "contain" }}
                />
              )}
              <div className="mt-2 small fw-bold text-dark">KP COMPUTER STORE (USD)</div>
            </div>

            {/* KHQR Ref & Details */}
            <div className="p-3 bg-light rounded-3 text-start small mb-4 border">
              <div className="d-flex justify-content-between mb-1">
                <span className="text-secondary fw-semibold">Order Number:</span>
                <span className="fw-bold text-dark">{orderNumber}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary fw-semibold">KHQR Ref:</span>
                <div className="d-flex align-items-center gap-1">
                  <code className="text-danger fw-bold">{dummyKhqrRef}</code>
                  <button
                    onClick={handleCopyRef}
                    className="btn btn-sm btn-link text-secondary p-0"
                    title="Copy KHQR Ref"
                  >
                    <Copy size={14} />
                  </button>
                  {copied && <span className="text-success small fw-bold">Copied!</span>}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            {confirmError && (
              <div className="alert alert-danger py-2 small mb-3" role="alert">{confirmError}</div>
            )}
            <button
              onClick={handleConfirmPayment}
              disabled={verifying || qrFailed}
              className="btn btn-danger w-100 py-3 rounded-3 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2"
              style={{ backgroundColor: "#E61938", borderColor: "#E61938" }}
            >
              {verifying ? (
                <>
                  <div className="spinner-border spinner-border-sm text-white" role="status"></div>
                  Verifying Payment...
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  I Have Completed Payment
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
