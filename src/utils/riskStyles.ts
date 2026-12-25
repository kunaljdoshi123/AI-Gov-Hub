import type {
  ActionPriority,
  ActionStatus,
  ConfirmedTier,
  RiskRatingBand,
  TierAlignmentStatus,
} from '../types/riskFramework';

export interface RiskBandVisualToken {
  label: string;
  textHex: string;
  bgHex: string;
  borderHex: string;
  solidBgHex: string;
  solidTextHex: string;
  textClass: string;
  softSurfaceClass: string;
  topRuleClass: string;
  matrixCellClass: string;
}

export const RISK_BAND_TOKENS: Record<RiskRatingBand, RiskBandVisualToken> = {
  Extreme: {
    label: 'Extreme',
    textHex: '#B42318',
    bgHex: '#FEF3F2',
    borderHex: '#FECDCA',
    solidBgHex: '#B42318',
    solidTextHex: '#FFFFFF',
    textClass: 'text-[#B42318]',
    softSurfaceClass: 'bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]',
    topRuleClass: 'bg-[#B42318]',
    matrixCellClass: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
  },
  High: {
    label: 'High',
    textHex: '#9A6B06',
    bgHex: '#FDF3D7',
    borderHex: '#F5D680',
    solidBgHex: '#E9A815',
    solidTextHex: '#16181D',
    textClass: 'text-[#9A6B06]',
    softSurfaceClass: 'bg-[#FDF3D7] text-[#9A6B06] border border-[#F5D680]',
    topRuleClass: 'bg-[#E5A91A]',
    matrixCellClass: 'bg-[#FDF3D7] text-[#9A6B06] border-[#F5D680]',
  },
  Medium: {
    label: 'Medium',
    textHex: '#1B52AA',
    bgHex: '#EBF2FE',
    borderHex: '#DCE8FA',
    solidBgHex: '#1B52AA',
    solidTextHex: '#FFFFFF',
    textClass: 'text-[#1B52AA]',
    softSurfaceClass: 'bg-[#EBF2FE] text-[#1B52AA] border border-[#DCE8FA]',
    topRuleClass: 'bg-[#1B52AA]',
    matrixCellClass: 'bg-[#EBF2FE] text-[#1B52AA] border-[#DCE8FA]',
  },
  Low: {
    label: 'Low',
    textHex: '#157F52',
    bgHex: '#ECFDF5',
    borderHex: '#A7F3D0',
    solidBgHex: '#157F52',
    solidTextHex: '#FFFFFF',
    textClass: 'text-[#157F52]',
    softSurfaceClass: 'bg-[#ECFDF5] text-[#157F52] border border-[#A7F3D0]',
    topRuleClass: 'bg-[#157F52]',
    matrixCellClass: 'bg-[#ECFDF5] text-[#157F52] border-[#A7F3D0]',
  },
};

export function getTierVisualToken(tier: ConfirmedTier): RiskBandVisualToken {
  if (tier === 'Not assessed') {
    return {
      label: 'Not assessed',
      textHex: '#667085',
      bgHex: '#F6F7F9',
      borderHex: '#E4E7EC',
      solidBgHex: '#344054',
      solidTextHex: '#FFFFFF',
      textClass: 'text-[#667085]',
      softSurfaceClass: 'bg-[#F6F7F9] text-[#525866] border border-[#E4E7EC]',
      topRuleClass: 'bg-[#98A2B3]',
      matrixCellClass: 'bg-[#F6F7F9] text-[#525866] border-[#E4E7EC]',
    };
  }
  return RISK_BAND_TOKENS[tier];
}

export function getPriorityTextClass(priority: ActionPriority): string {
  switch (priority) {
    case 'Urgent':
      return 'text-[#B42318] font-semibold';
    case 'High':
      return 'text-[#9A6B06] font-semibold';
    case 'Standard':
      return 'text-[#1B52AA] font-semibold';
  }
}

export function getActionStatusTextClass(status: ActionStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-[#157F52] font-semibold';
    case 'In Progress':
      return 'text-[#1B52AA] font-semibold';
    case 'Blocked':
    case 'Overdue':
      return 'text-[#B42318] font-semibold';
    case 'Not Started':
    default:
      return 'text-[#525866] font-medium';
  }
}

export function getAlignmentTextClass(status: TierAlignmentStatus): string {
  switch (status) {
    case 'Aligned':
      return 'text-[#157F52] font-semibold';
    case 'Escalated':
      return 'text-[#B42318] font-semibold';
    case 'De-escalated':
      return 'text-[#1B52AA] font-semibold';
    case 'Pending':
    default:
      return 'text-[#9A6B06] font-semibold';
  }
}
