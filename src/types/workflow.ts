export type StepType = 'click' | 'type' | 'scroll' | 'navigate' | 'custom';

export interface Workflow {
  id: string;
  docId?: string; // Platinum Tracking ID
  title: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  status: 'recording' | 'editing' | 'published';
  steps: Step[];
  brand?: BrandConfig;
  tags: string[];
}

export interface Step {
  id: string;
  order: number;
  type: StepType;
  title: string;
  description: string;
  screenshotDataUrl: string;
  element?: {
    selector: string;
    tagName: string;
    text: string;
    boundingRect: DOMRect | null;
    pageUrl: string;
    pageTitle: string;
  };
  quiz?: {
    question: string;
    options: string[];
    answerIndex: number;
  };
  branches?: Branch[];
  annotations?: Annotation[];
  blurZones?: BlurZone[];
  translations?: Record<string, { title: string; description: string }>;
  audioDataUrl?: string;
  videoDataUrl?: string; // Platinum: Action Bursts (GIF/WebM)
}

export interface Branch {
  id: string;
  label: string;
  targetStepId: string;
}

export interface Annotation {
  id: string;
  type: 'highlight' | 'arrow' | 'callout' | 'circle';
  x: number;
  y: number;
  width?: number;
  height?: number;
  text?: string;
  color: string;
}

export interface BlurZone {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BrandConfig {
  workspaceName: string;
  logoDataUrl: string;
  primaryColor: string;
  accentColor: string;
  secondaryColor?: string;
  headingColor?: string;
  backgroundColor: string;
  fontFamily: 'Outfit' | 'Roboto' | 'Georgia' | 'Courier New';
  footerText: string;
  logoAlignment: 'left' | 'center' | 'right';
  logoSize: 'small' | 'medium' | 'large';
  layout: 'standard' | 'split' | 'compact' | 'eco';
  certifiedAuthority?: string;
  isPlatinum?: boolean;
}
