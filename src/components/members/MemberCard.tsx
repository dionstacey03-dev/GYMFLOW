import React from 'react';
import { Phone, Calendar, ChevronRight } from 'lucide-react';
import type { Member } from '../../types/gym';
import { ClayCard, MemberAvatar, StatusBadge } from '../ui/ClayPrimitives';
import { daysRemaining, formatDate } from '../../utils/formatters';

interface MemberCardProps {
  member: Member;
  onClick: () => void;
}

export function MemberCard({ member, onClick }: MemberCardProps) {
  const remaining = daysRemaining(member.membershipExpiryDate);

  return (
    <ClayCard className="hover:-translate-y-0.5 transition-transform duration-150">
      <button type="button" onClick={onClick} className="w-full text-left space-y-3 cursor-pointer">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <MemberAvatar name={member.fullName} src={member.avatarUrl} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--gf-text)] truncate">{member.fullName}</p>
              <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular truncate">
                {member.memberCode} · {member.planName}
              </p>
            </div>
          </div>
          <StatusBadge status={member.status} />
        </div>

        <div className="pt-2 border-t border-[var(--gf-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gf-text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5" />
            {member.phone}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar className="w-3.5 h-3.5" />
            Expires {formatDate(member.membershipExpiryDate)}
            {member.status === 'active' && remaining <= 10 && remaining >= 0 && ` (${remaining}d)`}
          </span>
          <ChevronRight className="w-4 h-4 text-[var(--gf-primary)] ml-auto" />
        </div>
      </button>
    </ClayCard>
  );
}
