import { Award, Printer, X } from 'lucide-react';
import React from 'react';
import type { Certificate } from '../types';
import { BrandMark } from './BrandMark';

interface CertificateModalProps {
  certificate: Certificate;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ certificate, onClose }) => {
  const issuedDate = new Date(certificate.issuedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Action Bar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">
            <Award className="w-4 h-4 text-sky-600" />
            <span>Official Course Completion Certificate</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Close certificate"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Canvas */}
        <div className="certificate-printable p-5 sm:p-10 bg-white">
          <div className="border-2 border-[#0B1F3A] rounded-xl p-6 sm:p-10 relative">
            <div className="border border-slate-200 rounded-lg p-6 sm:p-8 text-center space-y-6">
              <div className="flex flex-col items-center gap-3">
                <BrandMark />
                <p className="text-xs font-mono tracking-widest uppercase text-slate-500">
                  Certificate of Completion
                </p>
              </div>

              <div className="space-y-2 py-2">
                <p className="text-sm text-slate-600">This is to certify that</p>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#0B1F3A] tracking-tight text-balance">
                  {certificate.studentName}
                </h2>
                <p className="text-xs font-mono text-slate-500">
                  Profile ID: {certificate.studentIdentifier}
                </p>
              </div>

              <div className="space-y-1.5 max-w-xl mx-auto">
                <p className="text-sm text-slate-600">
                  has successfully completed all prescribed curriculum modules and video lectures for the program
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
                  {certificate.courseTitle}
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  Batch Code: {certificate.courseCode}
                </p>
              </div>

              <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left sm:text-center items-end">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{certificate.instructor}</p>
                  <p className="text-xs text-slate-500">Lead Instructor</p>
                </div>

                <div className="flex flex-col items-start sm:items-center">
                  <div className="w-12 h-12 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center mb-1.5">
                    <Award className="w-6 h-6 text-sky-300" />
                  </div>
                  <p className="text-[11px] font-mono text-slate-500">
                    {certificate.certificateNumber}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{issuedDate}</p>
                  <p className="text-xs text-slate-500">Date of Issue · PIT</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
