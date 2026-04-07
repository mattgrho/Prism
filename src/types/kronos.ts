export type KronosMode = 'adjuster' | 'consultant' | 'coverage';

export interface KronosMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  attachments?: KronosAttachment[];
}

export interface KronosAttachment {
  id: string;
  type: 'pdf' | 'image';
  name: string;
  url?: string;
  base64?: string;
  extractedText?: string;
  hasExtractedText?: boolean;
}

export interface KronosSession {
  id: string;
  userId: string;
  carrierId: string;
  mode: KronosMode;
  messages: KronosMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export const KRONOS_MODE_INFO: Record<KronosMode, { label: string; description: string; icon: string }> = {
  adjuster: {
    label: 'Adjuster Mode',
    description: 'AI responds as an insurance adjuster would to your supplements and estimates',
    icon: 'UserCheck'
  },
  consultant: {
    label: 'Contractor Consultant',
    description: 'Get strategic advice on how to respond based on adjuster feedback',
    icon: 'Briefcase'
  },
  coverage: {
    label: 'Coverage Mode',
    description: 'Upload damage photos for analysis and coverage determination',
    icon: 'Camera'
  }
};
