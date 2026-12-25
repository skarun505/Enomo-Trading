import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AuditLog } from '../types';

interface AuditTabProps {
  auditLogs: AuditLog[];
  securityLogs?: any[];
  cardBg: string;
  subText: string;
  isLight: boolean;
  accentClass?: string;
}

export const AuditTab: React.FC<AuditTabProps> = ({
  auditLogs,
  securityLogs,
  cardBg,
  subText,
  isLight,
  accentClass = 'text-emerald-400',
}) => {
  const rowCls = isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e121b] border-[#262c3e]';
  const showSecurity = Array.isArray(securityLogs);

  return (
    <div className={showSecurity ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : ''}>
      <div className={`border rounded-2xl p-4 ${cardBg}`}>
        <h3 className="text-sm font-black mb-3">Operations Audit Log ({auditLogs.length})</h3>
        <div className="space-y-2 max-h-[520px] overflow-y-auto">
          {auditLogs.map((l) => (
            <div key={l.id} className={`p-3 rounded-xl border text-xs ${rowCls}`}>
              <div className="flex justify-between font-bold">
                <span className={accentClass}>{l.action}</span>
                <span className={subText}>{new Date(l.timestamp).toLocaleString()}</span>
              </div>
              <div className="mt-1">{l.details}</div>
              <div className={`text-[10px] mt-0.5 ${subText}`}>
                By {l.actorName} ({l.actorRole})
              </div>
            </div>
          ))}
        </div>
      </div>

      {showSecurity && (
        <div className={`border rounded-2xl p-4 ${cardBg}`}>
          <h3 className="text-sm font-black mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            SecurityFirewall Logs ({securityLogs.length})
          </h3>
          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {securityLogs.map((s, idx) => (
              <div key={idx} className={`p-3 rounded-xl border text-xs ${rowCls}`}>
                <div className="flex justify-between font-bold">
                  <span className="text-rose-400">{s.event || s.type}</span>
                  <span className={subText}>
                    {s.timestamp ? new Date(s.timestamp).toLocaleString() : ''}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px]">
                  {s.details || s.detail || s.ip || JSON.stringify(s)}
                </div>
                {s.endpoint && (
                  <div className={`text-[10px] mt-0.5 ${subText}`}>Endpoint: {s.endpoint}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
